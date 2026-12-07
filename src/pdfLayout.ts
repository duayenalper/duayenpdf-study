import {testId,type KeyCandidate} from './answerKey';
export type PositionedText={text:string;x:number;y:number};
export type QuestionStart={x:number;y:number;number:number};

const choiceToken=(text:string)=>{
 const t=text.trim();
 const m=t.match(/^([A-E])(?:[.)]\s*\S|[.)]\s*$|$)/);
 return m?m[1]:null;
};

/** True when the band between this start and the next has at least two A–E choice markers. */
export function hasQuestionChoices(items:PositionedText[],start:QuestionStart,endY:number,x0:number,x1:number):boolean{
 const letters=new Set<string>();
 for(const i of items){
  if(i.y<=start.y+.004||i.y>=endY-.004||i.x<x0||i.x>=x1)continue;
  const letter=choiceToken(i.text);
  if(letter)letters.add(letter);
 }
 return letters.size>=2;
}

/** Crop floor just below the last A–E choice in the band (null if none). */
export function lastChoiceFloor(items:PositionedText[],y0:number,y1:number,x0:number,x1:number):number|null{
 let maxY=-1;
 for(const i of items){
  if(i.y<=y0+.004||i.y>=y1-.002||i.x<x0||i.x>=x1)continue;
  if(!choiceToken(i.text))continue;
  maxY=Math.max(maxY,i.y);
 }
 if(maxY<0)return null;
 return Math.min(y1,maxY+.038);
}

// Exclude explicitly labelled booklet instructions. Numbered sub-items are
// removed only when a complete consecutive run exists on the same page.
export function questionStarts(items:PositionedText[]):QuestionStart[]{
 const starts=items.flatMap(i=>{
  const m=i.text.match(/^\s*(\d{1,3})[.)]/);
  if(!m||/^\s*\d{1,3}[.)]\s*(?:Bu testte\b|Cevaplarınızı(?=\s|[,.:]))/iu.test(i.text))return [];
  return [{x:i.x,y:i.y,number:+m[1]}];
 });
 const ordered=[...starts].sort((a,b)=>Number(a.x>.48)-Number(b.x>.48)||a.y-b.y);
 // Keep every candidate unless the outlier is indented relative to the
 // other numbers in its column AND interrupts an otherwise consecutive run.
 return ordered.filter((s,i)=>{
  const previous=ordered[i-1],next=ordered[i+1];
  if(!previous||!next||next.number!==previous.number+1||s.number===previous.number+1)return true;
  const peers=ordered.filter(t=>t!==s&&Number(t.x>.48)===Number(s.x>.48));
  return !peers.some(t=>s.x-t.x>.019);
 });
}

/**
 * Drop numbered preamble before the first consecutive 1,2,3… run.
 * Continuation pages without a fresh "1" are left unchanged.
 */
export function trimBeforeSequentialRun(starts:QuestionStart[]):QuestionStart[]{
 if(starts.length<3)return starts;
 for(let i=0;i<starts.length;i++){
  if(starts[i].number!==1)continue;
  let n=1,j=i;
  while(j+1<starts.length&&starts[j+1].number===n+1){n++;j++}
  if(n>=3)return starts.slice(i);
 }
 return starts;
}

/**
 * Document-wide: remove regions before the first solid 1,2,3… sequence
 * (handles cover/instruction pages that leaked numbered lines).
 */
export function prunePreambleRegions(pages:{regions:{number?:number;test?:string}[]}[]):void{
 type Flat={pi:number;ri:number;number:number;test?:string};
 const flat:Flat[]=[];
 for(let pi=0;pi<pages.length;pi++){
  pages[pi].regions.forEach((r,ri)=>{
   if(typeof r.number==='number')flat.push({pi,ri,number:r.number,test:r.test});
  });
 }
 let cut=-1;
 for(let i=0;i<flat.length;i++){
  if(flat[i].number!==1)continue;
  let n=1,j=i;
  while(j+1<flat.length&&flat[j+1].number===n+1){
   const a=flat[j],b=flat[j+1];
   if(a.test&&b.test&&a.test!==b.test)break;
   n++;j++;
  }
  if(n>=3){cut=i;break}
 }
 if(cut<=0)return;
 const remove=new Set(flat.slice(0,cut).map(f=>f.pi+':'+f.ri));
 for(let pi=0;pi<pages.length;pi++){
  pages[pi].regions=pages[pi].regions.filter((_,ri)=>!remove.has(pi+':'+ri));
 }
}

// ÖSYM prints a navigation/footer band below the question area. Restrict the
// exception to identified booklet pages and explicit footer text near the bottom.
export function questionPageBottom(items:PositionedText[],starts:QuestionStart[]):number{
 if(!items.some(i=>i.y<.18&&/^20\d{2}-(?:TYT|AYT)\//i.test(i.text)))return .97;
 const lastStart=Math.max(0,...starts.map(i=>i.y));
 const footer=items.filter(i=>i.y>.80&&i.y>lastStart+.05&&
  /^(?:Diğer sayfaya geçiniz|TEST BİTTİ|CEVAPLARINIZI KONTROL EDİNİZ|.{3,30} TESTİNE GEÇİNİZ)[.!]?$/iu.test(i.text));
 return footer.length?Math.min(.97,...footer.map(i=>i.y-.024)):.97;
}

// Multi-column answer sheets have repeated numbered vertical runs with one
// isolated letter at the same baseline and an identifiable subject heading.
export function columnKeys(items:PositionedText[],page:number):KeyCandidate[]{
 const numbers=items.filter(i=>/^\s*\d{1,3}[.)]\s*$/.test(i.text));
 const groups:PositionedText[][]=[];
 for(const n of [...numbers].sort((a,b)=>a.x-b.x)){
  const g=groups.find(g=>Math.abs(g[0].x-n.x)<.025);if(g)g.push(n);else groups.push([n]);
 }
 const runs=groups.filter(g=>g.length>=3).map(g=>g.sort((a,b)=>a.y-b.y));
 if(runs.length<2)return [];
 const result:KeyCandidate[]=[];
 for(let j=0;j<runs.length;j++){
  const g=runs[j],first=g[0],lo=j?(runs[j-1][0].x+first.x)/2:0,hi=j+1<runs.length?(runs[j+1][0].x+first.x)/2:1;
  if(g.some((n,i)=>Number(n.text.match(/\d+/)![0])!==i+1))return [];
  const header=items.filter(i=>i.x>=lo&&i.x<hi&&i.y<first.y&&i.y>first.y-.10&&!/^\d{2}[-./]\d{2}[-./]\d{4}$/.test(i.text.trim())).sort((a,b)=>a.y-b.y||a.x-b.x).map(i=>i.text.trim()).join(' ');
  const scope=testId(header);if(!scope)return [];
  for(const n of g){
   const letters=items.filter(i=>/^[A-E]$/.test(i.text.trim())&&Math.abs(i.y-n.y)<.004&&i.x>n.x&&i.x-n.x<.085);
   if(letters.length!==1)return [];
   result.push({number:Number(n.text.match(/\d+/)![0]),letter:letters[0].text.trim(),test:scope,page});
  }
 }
 return result;
}

import type {Region} from './storage';
export type SharedStem={first:number;last:number;region:Region};

// Only explicit consecutive question-range instructions with a shared-context
// phrase are eligible. Alternative-subject directions are not shared stems.
export function sharedStems(items:PositionedText[],starts:QuestionStart[],regions:Region[]):SharedStem[]{
 const result:SharedStem[]=[];
 for(const i of items){
  const m=i.text.match(/^\s*(\d{1,3})\s*[-–—]\s*(\d{1,3})\.\s*sorular[ıi]/iu);if(!m)continue;
  const first=+m[1],last=+m[2];if(last<=first||last-first>9)continue;
  const col=i.x>.48;
  const nearby=items.filter(t=>t.y>=i.y-.003&&t.y<i.y+.045&&(t.x>.48)===col).sort((a,b)=>a.y-b.y||a.x-b.x).map(t=>t.text).join(' ');
  if(!/(?:parça|metin|metne|bilgi|görsel|durum|açıklama|grafik|tablo).*göre/iu.test(nearby))continue;
  const start=starts.find(s=>s.number===first&&s.y>i.y&&(s.x>.48)===col);
  const q=regions.find(r=>r.number===first&&start&&Math.abs(r.y-start.y)<.001);if(!q)continue;
  const y=Math.max(0,i.y-.025);if(q.y-y<.035)continue;
  const region:Region={...q,y,h:q.y-y};
  // Stop the previous question at the new shared root, rather than including it.
  for(const r of regions)if(r!==q&&r.x===region.x&&r.y<y&&r.y+r.h>y)r.h=y-r.y;
  result.push({first,last,region});
 }
 return result;
}
export function groupPdfRegions(pages:{regions:Region[];shared?:SharedStem[]}[]):Region[][]{
 const stems=pages.flatMap(p=>p.shared??[]);
 return pages.flatMap(p=>p.regions.map(q=>{
  const stem=[...stems].reverse().find(s=>s.region.page<=q.page&&q.page-s.region.page<=3&&(q.page===s.region.page||q.test!==undefined)&&s.region.test===q.test&&q.number!==undefined&&q.number>=s.first&&q.number<=s.last);
  return stem?[q,{...stem.region,number:q.number,test:q.test,shared:true as const}]:[q];
 }));
}
