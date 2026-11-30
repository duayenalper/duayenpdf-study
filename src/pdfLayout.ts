import {testId,type KeyCandidate} from './answerKey';
export type PositionedText={text:string;x:number;y:number};
export type QuestionStart={x:number;y:number;number:number};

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
