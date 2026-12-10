import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

registerHooks({resolve(specifier,context,next){
 if(specifier.startsWith('.')&&!/\.[a-z]+$/i.test(specifier)){
  try{return next(specifier+'.ts',context)}catch{}
 }
 return next(specifier,context);
}});
const {answerKeyHeadingLine,isKeyPage,pageTest,testId,extractKeys,matchKeys,testCoverage}=await import('../src/answerKey.ts');
const {analyzeColumns,questionStarts,questionRegions,columnKeys,sharedStems,groupPdfRegions}=await import('../src/pdfLayout.ts');
const [file,countArg,firstKeyPage,lastKeyPage=firstKeyPage,sharedArg]=process.argv.slice(2);
const count=Number(countArg);
if(!file||!count||!firstKeyPage)throw Error('Usage: node scripts/pdf-text-regression.mjs FILE COUNT FIRST_KEY_PAGE [LAST_KEY_PAGE] [SHARED_QUESTION_COUNT]');
const keyText=process.env.PDF_KEY_TEXT?readFileSync(process.env.PDF_KEY_TEXT,'utf8'):execFileSync('pdftotext',['-layout','-f',firstKeyPage,'-l',lastKeyPage,file,'-'],{encoding:'utf8'});
const expected=Array.from(keyText.matchAll(/\b(\d{1,3})\.\s*([A-E])\b/g),m=>[Number(m[1]),m[2]]);
assert.equal(expected.length,count,'Independent row-wise answer key count');
const doc=await pdfjs.getDocument({data:new Uint8Array(readFileSync(file)),standardFontDataUrl:'node_modules/pdfjs-dist/standard_fonts/',cMapUrl:'node_modules/pdfjs-dist/cmaps/',cMapPacked:true}).promise;
const pages=[];
let test;
try{
 for(let i=1;i<=doc.numPages;i++){
  const page=await doc.getPage(i),base=page.getViewport({scale:1});
  const scale=Math.min(2,Math.sqrt(4_000_000/(base.width*base.height)),4096/Math.max(base.width,base.height));
  const v=page.getViewport({scale});
  const items=(await page.getTextContent()).items.filter(x=>'str' in x);
  const rows=[];
  for(const item of items){
   const [x,y]=v.convertToViewportPoint(item.transform[4],item.transform[5]);
   let row=rows.find(r=>Math.abs(r.y-y)<5);
   if(!row){row={y,items:[]};rows.push(row)}
   row.items.push({x,text:item.str});
  }
  const text=rows.sort((a,b)=>a.y-b.y).map(r=>r.items.sort((a,b)=>a.x-b.x).map(i=>i.text).join(' ')).join('\n');
  const positioned=items.filter(i=>i.str.trim()).map(i=>{
   const [x,y]=v.convertToViewportPoint(i.transform[4],i.transform[5]);
   return {text:i.str.trim(),x:x/v.width,y:y/v.height,w:i.width*scale/v.width,h:i.height*scale/v.height};
  });
  const cols=analyzeColumns(positioned),isAnswerKey=isKeyPage(text);
  const heading=answerKeyHeadingLine(text)>=0?positioned.find(x=>answerKeyHeadingLine(x.text)>=0):undefined;
  const answerKeyStartY=!isAnswerKey&&heading?heading.y:undefined;
  const starts=questionStarts(positioned,cols).filter(s=>answerKeyStartY===undefined||s.y<answerKeyStartY-.005);
  if(!isAnswerKey){
   const top=positioned.filter(x=>x.y<.18);
   const detected=top.filter(x=>!x.text.includes('/')).map(x=>testId(x.text)).find(t=>t?.startsWith('subject-'))||top.map(x=>testId(x.text)).find(Boolean)||pageTest(text);
   if(detected)test=detected;
   else if(starts.some(s=>s.number===1)&&typeof test==='string')test=undefined;
  }
  const questionItems=answerKeyStartY===undefined?positioned:positioned.filter(x=>x.y<answerKeyStartY);
  const regions=isAnswerKey?[]:questionRegions(questionItems,starts,cols,i-1,test,'pdf');
  const shared=sharedStems(questionItems,starts,regions);
  pages.push({text,regions,shared,keyCandidates:columnKeys(positioned,i),isAnswerKey});
  page.cleanup();
 }
}finally{await doc.destroy()}
const groups=groupPdfRegions(pages),questions=groups.map((g,i)=>({...g[0],id:String(i)}));
assert.equal(questions.length,count,'Question regions');
const keys=extractKeys(pages),matches=matchKeys(questions,keys);
assert.deepEqual(questions.map(q=>[q.number,matches[q.id].letter]),expected,'Printed numbers and answers');
assert.ok(testCoverage(questions,keys).every(t=>t.missingNumbers.length===0),'No missing numbers');
if(sharedArg!==undefined)assert.equal(groups.filter(g=>g.length>1).length,Number(sharedArg),'Shared-root questions');
console.log('PASS PDF.js '+pdfjs.version+': '+count+' questions and all independent answers; '+groups.filter(g=>g.length>1).length+' shared-root questions');
