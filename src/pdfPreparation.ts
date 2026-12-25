import {isKeyPage,pageTest,type KeyMatch} from './answerKey';
import type {Page} from './pdf';
import type {Region} from './storage';

export const indexPdfQuestions=(source:Page[],sourceRegions:Region[][])=>{
 let scope:string|undefined;let prevNum:number|undefined;
 const scopes=source.map((p,pageIndex)=>{
  if(p.isAnswerKey||isKeyPage(p.text))return scope;
  const detected=pageTest(p.text);
  const nums=sourceRegions.flatMap(rs=>rs.filter(r=>!r.shared&&r.page===pageIndex)).map(r=>r.number).filter((n):n is number=>typeof n==='number');
  const restart=nums.includes(1)&&typeof prevNum==='number'&&prevNum>1;
  if(detected)scope=detected;
  else if(restart)scope=undefined;
  if(nums.length)prevNum=Math.max(...nums);
  return scope;
 });
 return sourceRegions.map((rs,i)=>({rs,id:String(i),number:rs[0]?.number,test:rs[0]?.test||scopes[rs[0]?.page],page:rs[0]?.page,y:rs[0]?.y}));
};

export type IndexedPdfQuestion = ReturnType<typeof indexPdfQuestions>[number];
export type PdfRange = {from:number;to:number};
export type PdfSelection = {questions:IndexedPdfQuestion[];matches:Record<string,KeyMatch>};

export function pdfRange(value:string,total:number):PdfRange|undefined{
 const match=/^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(value);
 if(!match)return;
 const from=Number(match[1]),to=Number(match[2]??match[1]);
 if(from>=1&&to>=from&&to<=total)return {from,to};
}
export function inPdfRange(questions:IndexedPdfQuestion[],{from,to}:PdfRange){
 return questions.filter(({rs})=>rs.some(r=>!r.shared&&r.page+1>=from&&r.page+1<=to));
}
