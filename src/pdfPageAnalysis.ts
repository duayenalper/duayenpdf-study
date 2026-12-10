import {tableKeyCandidates} from './tableKeys';
import {answerKeyHeadingLine,isKeyPage,pageTest,testId,taramaTestId} from './answerKey';
import {analyzeColumns,questionStarts,columnKeys,sharedStems,questionRegions,type PositionedText} from './pdfLayout';

/** PDF.js positions use baseline y, not top. Ignore glyphs wholly outside the visible page.
 * Keep partially visible fragments at their true anchor; region cropping remains normalized. */
export function visiblePositioned(items:PositionedText[]):PositionedText[]{
 return items.filter(i=>{
  if(!Number.isFinite(i.x)||!Number.isFinite(i.y)||!Number.isFinite(i.w??0)||!Number.isFinite(i.h??0))return false;
  const w=Math.max(0,i.w??.004),h=Math.max(0,i.h??.004);
  return i.x<1&&i.x+w>0&&i.y>0&&i.y-h<1;
 });
}

/** The same pure analysis is used by the offline UI and corpus runner. */
export function analyzePdfPage(input:PositionedText[],rawText:string,page:number,previousTest?:string){
 const positioned=visiblePositioned(input),columns=analyzeColumns(positioned);
 const table=tableKeyCandidates(positioned,page+1);
 const isAnswerKey=isKeyPage(rawText)||table.length>0;
 const heading=answerKeyHeadingLine(rawText)>=0?positioned.find(x=>answerKeyHeadingLine(x.text)>=0):undefined;
 const answerKeyStartY=!isAnswerKey&&heading?heading.y:undefined;
 const starts=questionStarts(positioned,columns).filter(s=>answerKeyStartY===undefined||s.y<answerKeyStartY-.005);
 let nextTest=previousTest;
 if(!isAnswerKey){
  const top=positioned.filter(x=>x.y<.18);
  // Explicit numbered test scope outranks its subject label on MEBI pages.
  const rowScope=rawText.split(/\r?\n/).slice(0,6).map(taramaTestId).find(Boolean);
  const detected=rowScope||top.map(x=>taramaTestId(x.text)).find(Boolean)||
   (previousTest?.startsWith('test-')&&top.some(x=>/tarama/i.test(x.text))&&!starts.some(s=>s.number===1)?previousTest:undefined)||
   top.filter(x=>!x.text.includes('/')).map(x=>testId(x.text)).find(t=>t?.startsWith('subject-'))||
   top.map(x=>testId(x.text)).find(Boolean)||pageTest(rawText);
  if(detected)nextTest=detected;
  else if(starts.some(s=>s.number===1)&&typeof nextTest==='string')nextTest=undefined;
 }
 const questionItems=answerKeyStartY===undefined?positioned:positioned.filter(x=>x.y<answerKeyStartY);
 const regions=isAnswerKey?[]:questionRegions(questionItems,starts,columns,page,nextTest,'pdf');
 const shared=sharedStems(questionItems,starts,regions);
 return {text:rawText,regions,shared,keyCandidates:table.length?table:columnKeys(positioned,page+1),isAnswerKey,answerKeyStartY,nextTest,questionItems,filteredCount:input.length-positioned.length};
}
