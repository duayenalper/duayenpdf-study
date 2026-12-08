import {chromium,webkit,devices} from 'playwright';
import {performance} from 'node:perf_hooks';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chooseRole} from './choose-role.mjs';
import {previewUrl} from './test-origin.mjs';
import {stat,mkdir,writeFile} from 'node:fs/promises';
const [file,expectedArg,expectedKeys,keyPage,expectedMulti]=process.argv.slice(2);
if(!file)throw Error('PDF yolu ve isteğe bağlı beklenen soru sayısı gerekli');
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const browser=await (engine==='webkit'?webkit:chromium).launch();
try{
 const page=await browser.newPage(engine==='webkit'?devices['iPhone 13']:{viewport:{width:390,height:844}});
 const crashes=[];page.on('crash',()=>crashes.push('page crashed'));
 const cdp=engine==='chromium'?await page.context().newCDPSession(page):null;
 async function heap(){return cdp?Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize/1048576):null}
 async function responsiveness(reset=false){
  return page.evaluate(reset=>{
   if(!globalThis.__pdfLag){let previous=performance.now();globalThis.__pdfLag={max:0};setInterval(()=>{const now=performance.now();globalThis.__pdfLag.max=Math.max(globalThis.__pdfLag.max,now-previous-50);previous=now},50)}
   const max=Math.round(globalThis.__pdfLag.max);if(reset)globalThis.__pdfLag.max=0;return max;
  },reset);
 }
 page.setDefaultTimeout(180000);
 await page.goto(new URL('/duayenpdf-study/',previewUrl).href);
 await chooseRole(page,'coach');
 await page.getByRole('button',{name:'Programlar sekmesi',exact:true}).click();
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();
 await page.getByRole('button',{name:'Devam',exact:true}).click();
 await page.getByRole('button',{name:'PDF / ZIP soru materyali hazırla'}).click();
 await responsiveness(true);const t=performance.now();await page.locator('input[accept="application/pdf"]').setInputFiles(file);
 await page.getByRole('heading',{name:/\d+ soru bulundu/}).waitFor();
 const text=await page.getByRole('heading',{name:/\d+ soru bulundu/}).textContent();
 const detected=Number(text.match(/\d+/)[0]);console.log(JSON.stringify({fileBytes:(await stat(file)).size,engine,detected,openAndDetectMs:Math.round(performance.now()-t),detectMaxTimerDelayMs:await responsiveness(),detectJsHeapMiB:await heap()}));
 if(expectedArg&&detected!==Number(expectedArg))throw Error('Beklenen '+expectedArg+', tespit '+detected);
 if(!detected)throw Error('Soru tespit edilemedi');
 await responsiveness(true);const start=performance.now();await page.getByRole('button',{name:'Soruları hazırla',exact:true}).click();
 await page.getByRole('button',{name:'Programa materyal olarak kaydet',exact:true}).waitFor();
 console.log(JSON.stringify({prepareMs:Math.round(performance.now()-start),prepareMaxTimerDelayMs:await responsiveness(),prepareJsHeapMiB:await heap(),questions:detected}));
 const multiPart=await page.locator('details').evaluateAll(nodes=>nodes.filter(n=>n.querySelectorAll('img.preview').length>1).length);console.log(JSON.stringify({multiPartQuestions:multiPart}));if(expectedMulti!==undefined)assert.equal(multiPart,Number(expectedMulti));
 const suggestions=await page.locator('.key-suggestion').allTextContents();const proposed=suggestions.filter(x=>x.startsWith('Öneri:')).length;console.log(JSON.stringify({proposedKeys:proposed}));if(expectedKeys&&proposed!==Number(expectedKeys))throw Error('Beklenen anahtar '+expectedKeys+', öneri '+proposed);
 if(keyPage){
  // The same row may be split into multiple text lines by recent Poppler
  // releases when a diagonal watermark crosses the key. Use word boxes.
  const reference=execFileSync('pdftotext',['-f',keyPage,'-l',keyPage,'-bbox',file,'-'],{encoding:'utf8'});
  const words=[...reference.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="[\d.]+">([^<]+)<\/word>/g)]
   .map(m=>({left:+m[1],y:+m[2],right:+m[3],text:m[4]}));
  const letters=words.filter(w=>/^[A-E]$/.test(w.text));
  const pairs=words.filter(w=>/^\d{1,3}\.$/.test(w.text)).flatMap(n=>{
   const row=letters.filter(l=>Math.abs(l.y-n.y)<1&&l.left-n.right>2&&l.left-n.right<36);
   return row.length===1?[{number:parseInt(n.text,10),x:n.right,y:n.y,letter:row[0].text}]:[];
  });
  const columns=pairs.filter(r=>r.number===1).map(r=>r.x).sort((a,b)=>a-b);
  const expected=columns.flatMap(x=>{
   const rows=pairs.filter(r=>Math.abs(r.x-x)<1).sort((a,b)=>a.y-b.y);
   assert(rows.every((r,i)=>r.number===i+1),'Non-consecutive reference column at '+x);
   return rows.map(r=>r.letter);
  });
  assert.equal(expected.length,proposed,'Reference answer count');
  assert.deepEqual(suggestions.map(x=>x.replace('Öneri: ','')),expected,'Answer key differs from independent PDF text extraction');
  console.log('PASS independent answer-key comparison',expected.length);
 }
 if(process.env.PDF_SAMPLE_DIR){
  const previews=await page.locator('details[data-source-page]').evaluateAll(nodes=>nodes.map(n=>({page:Number(n.dataset.sourcePage),question:parseInt(n.querySelector('summary').textContent,10)})));
  const pages=[...new Set(previews.map(p=>p.page))].sort((a,b)=>a-b);
  assert(pages.length,'No mapped PDF pages');
  const extra=(process.env.PDF_SAMPLE_PAGES??'').split(',').filter(Boolean).map(Number);
  assert(extra.every(p=>pages.includes(p)),'Extra sample page contains no recognized question');
  const shared=await page.locator('details[data-source-page]').evaluateAll(nodes=>nodes.filter(n=>n.querySelectorAll('img.preview').length>1).map(n=>Number(n.dataset.sourcePage)));
  const selected=new Set([pages[0],pages[Math.floor(pages.length/2)],pages.at(-1),...extra,...shared.slice(0,1)]);
  await mkdir(process.env.PDF_SAMPLE_DIR,{recursive:true});
  for(const {page:source,question} of previews.filter(p=>selected.has(p.page))){
   const parts=await page.locator('details[data-source-page]').filter({has:page.locator('summary').getByText(question+'. soru',{exact:true})}).locator('img.preview').evaluateAll(images=>images.map(img=>img.getAttribute('src')));
   assert(parts.length,'No crop for question '+question);
   for(const [i,part] of parts.entries()){
    assert(part.startsWith('data:image/png;base64,'));
    await writeFile(process.env.PDF_SAMPLE_DIR+'/p'+source+'-q'+question+'-'+(i+1)+'.png',Buffer.from(part.split(',')[1],'base64'));
   }
  }
  console.log('Sampled source pages:',[...selected].join(', '));
 }
 await page.getByRole('button',{name:'Programa materyal olarak kaydet',exact:true}).click();
 await chooseRole(page,'student');
 await page.locator('input[accept="application/pdf"]').setInputFiles(file);
 await page.getByRole('button',{name:'Deneme başlat',exact:true}).click();
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await page.locator('.swipe-hint').waitFor();
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet',exact:true}).click();
 await page.getByRole('button',{name:/Devam et →/}).waitFor();
 await page.reload();
 await page.getByRole('button',{name:/Devam et →/}).first().click();
 await page.getByRole('radio',{name:'A',exact:true,checked:true}).waitFor();
 assert.deepEqual(crashes,[]);
 console.log('PASS preparation, optical answer and saved attempt after reload');
}finally{await browser.close()}
