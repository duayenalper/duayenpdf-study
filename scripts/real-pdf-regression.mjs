import {chromium} from 'playwright';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {chooseRole} from './choose-role.mjs';
import {previewUrl,waitForAppCache} from './test-origin.mjs';
import {performance} from 'node:perf_hooks';
import {mkdir,writeFile} from 'node:fs/promises';
const [file,countArg,firstKeyPage,lastKeyPage=firstKeyPage]=process.argv.slice(2);
const count=Number(countArg);
if(!file||!count||!firstKeyPage)throw Error('Usage: node scripts/real-pdf-regression.mjs FILE COUNT FIRST_KEY_PAGE [LAST_KEY_PAGE]');
const text=execFileSync('pdftotext',['-layout','-f',firstKeyPage,'-l',lastKeyPage,file,'-'],{encoding:'utf8'});
let ref=[...text.matchAll(/\b(\d{1,3})\.\s*([A-E])\b/g)].map(m=>({number:+m[1],letter:m[2]}));
// Vertical parallel columns: independently extract geometry with Poppler.
if(ref.length!==count){
 const bbox=execFileSync('pdftotext',['-bbox','-f',firstKeyPage,'-l',lastKeyPage,file,'-'],{encoding:'utf8'});
 const words=[...bbox.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="[\d.]+">([^<]+)<\/word>/g)].map(m=>({left:+m[1],y:+m[2],right:+m[3],text:m[4]}));
 const pairs=words.filter(w=>/^\d{1,3}\.?$/.test(w.text)).flatMap(n=>{
  const row=words.filter(l=>/^[A-E]$/.test(l.text)&&Math.abs(l.y-n.y)<1&&l.left-n.right>2&&l.left-n.right<80);
  return row.length===1?[{number:parseInt(n.text),letter:row[0].text,x:n.right,y:n.y}]:[];
 });
 const starts=pairs.filter(p=>p.number===1).sort((a,b)=>a.y-b.y);
 ref=starts.flatMap((start,i)=>pairs.filter(p=>p.y>=start.y-1&&p.y<(starts[i+1]?.y??Infinity)-1).sort((a,b)=>a.number-b.number));
}
assert.equal(ref.length,count,'Independent key count');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 await page.goto(new URL('/duayenpdf-study/',previewUrl).href);
 await chooseRole(page,'coach');
 await waitForAppCache(page);
 await page.context().setOffline(true);
 await page.getByRole('button',{name:'Programlar sekmesi',exact:true}).click();
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();
 await page.getByRole('button',{name:'Devam',exact:true}).click();
 await page.getByRole('button',{name:'PDF / ZIP soru materyali hazırla'}).click();
 const started=performance.now();
 await page.locator('input[accept="application/pdf"]').setInputFiles(file);
 await page.getByRole('heading',{name:new RegExp('^'+count+' soru bulundu$')}).waitFor({timeout:120000});
 console.log('DETECT',count,Math.round(performance.now()-started),'ms');
 await page.getByRole('button',{name:'Soruları hazırla',exact:true}).click();
 await page.getByRole('button',{name:'Programa materyal olarak kaydet',exact:true}).waitFor({timeout:120000});
 const answers=await page.locator('.key-suggestion').allTextContents();
 assert.deepEqual(answers.map(x=>x.replace('Öneri: ','')),ref.map(x=>x.letter));
 const numbers=await page.locator('.key-row b').allTextContents();
 assert.deepEqual(numbers.map(x=>Number(x.match(/Soru (\d+)/)?.[1])),ref.map(x=>x.number));
 const optionCounts=await page.locator('.key-row select').evaluateAll(nodes=>nodes.map(n=>n.options.length-1));
 if(process.env.EXPECTED_CHOICES)assert.ok(optionCounts.every(n=>n===Number(process.env.EXPECTED_CHOICES)),JSON.stringify(optionCounts));
 const images=await page.locator('details[data-source-page] img.preview').count();
 assert.ok(images>=count);
 if(process.env.PDF_SAMPLE_DIR){
  await mkdir(process.env.PDF_SAMPLE_DIR,{recursive:true});
  const samples=await page.locator('details[data-source-page] img.preview').evaluateAll(nodes=>nodes.filter((_,i)=>i%Math.max(1,Math.floor(nodes.length/16))===0||i===nodes.length-1).map(n=>n.getAttribute('src')));
  for(const [i,src] of samples.entries())await writeFile(process.env.PDF_SAMPLE_DIR+'/'+count+'-'+i+'.png',Buffer.from(src.split(',')[1],'base64'));
 }
 console.log('PASS offline actual PDF',count,'questions, independent answers, printed numbers,',images,'crops',Math.round(performance.now()-started),'ms total');
}finally{await browser.close()}
