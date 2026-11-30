import {chromium} from 'playwright';
import {performance} from 'node:perf_hooks';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {stat} from 'node:fs/promises';
const [file,expectedArg,expectedKeys,keyPage,expectedMulti]=process.argv.slice(2);
if(!file)throw Error('PDF yolu ve isteğe bağlı beklenen soru sayısı gerekli');
const browser=await chromium.launch();
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 page.setDefaultTimeout(180000);
 await page.goto('http://127.0.0.1:3000/duayenpdf-study/');
 const t=performance.now();await page.locator('input[accept="application/pdf"]').setInputFiles(file);
 await page.getByRole('heading',{name:/\d+ soru bulundu/}).waitFor();
 const text=await page.getByRole('heading',{name:/\d+ soru bulundu/}).textContent();
 const detected=Number(text.match(/\d+/)[0]);console.log(JSON.stringify({fileBytes:(await stat(file)).size,detected,detectMs:Math.round(performance.now()-t)}));
 if(expectedArg&&detected!==Number(expectedArg))throw Error('Beklenen '+expectedArg+', tespit '+detected);
 if(!detected)throw Error('Soru tespit edilemedi');
 const start=performance.now();await page.getByRole('button',{name:'Soruları hazırla',exact:true}).click();
 await page.getByRole('button',{name:'Deneme başlat',exact:true}).waitFor();
 const multiPart=await page.locator('details').evaluateAll(nodes=>nodes.filter(n=>n.querySelectorAll('img.preview').length>1).length);console.log(JSON.stringify({multiPartQuestions:multiPart}));if(expectedMulti!==undefined)assert.equal(multiPart,Number(expectedMulti));
 const suggestions=await page.locator('.key-suggestion').allTextContents();const proposed=suggestions.filter(x=>x.startsWith('Öneri:')).length;console.log(JSON.stringify({proposedKeys:proposed}));if(expectedKeys&&proposed!==Number(expectedKeys))throw Error('Beklenen anahtar '+expectedKeys+', öneri '+proposed);
 if(keyPage){
  const reference=execFileSync('pdftotext',['-f',keyPage,'-l',keyPage,'-layout',file,'-'],{encoding:'utf8'});
  const rows=reference.split('\n').flatMap(line=>[...line.matchAll(/\b(\d{1,3})\.\s+([A-E])(?=\s|$)/g)].map(m=>({number:+m[1],letter:m[2],x:m.index})));
  const columns=rows.filter(r=>r.number===1).map(r=>r.x).sort((a,b)=>a-b);
  const expected=columns.flatMap(x=>rows.filter(r=>Math.abs(r.x-x)<=2).sort((a,b)=>a.number-b.number).map(r=>r.letter));
  assert.equal(expected.length,proposed,'Reference answer count');
  assert.deepEqual(suggestions.map(x=>x.replace('Öneri: ','')),expected,'Answer key differs from independent PDF text extraction');
  console.log('PASS independent answer-key comparison',expected.length);
 }
 console.log(JSON.stringify({prepareMs:Math.round(performance.now()-start),questions:detected}));
 await page.getByRole('button',{name:'Deneme başlat',exact:true}).click();
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet',exact:true}).click();
 await page.getByRole('button',{name:/Devam et →/}).waitFor();
 console.log('PASS preparation, optical answer and saved attempt');
}finally{await browser.close()}
