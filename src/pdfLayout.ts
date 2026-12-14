import {testId,type KeyCandidate} from './answerKey';
export type PositionedText={text:string;x:number;y:number;w?:number;h?:number};
export type QuestionStart={x:number;y:number;number:number};
export type PageColumns={gutterX:number;isSingleColumn:boolean;leftStart:number;rightStart:number};

export function hasGraphicOperators(fnArray:readonly number[],ops:Record<string,number>):boolean{
 const graphicOps=new Set(['constructPath','paintXObject','paintImageXObject','paintInlineImageXObject','paintImageMaskXObject','paintImageXObjectRepeat','paintImageMaskXObjectRepeat','paintInlineImageXObjectGroup','paintImageMaskXObjectGroup','paintSolidColorImageMask'].map(name=>ops[name]));
 return fnArray.some(op=>graphicOps.has(op));
}

export function verticalCrop(yMin:number,yMax:number,padding=.008):{y:number;h:number}{
 const y=Math.max(0,yMin-padding);
 return {y,h:Math.max(.025,yMax-y)};
}

// Some embedded fonts expose glyph IDs as C0 control characters instead of
// Unicode. Recover only the unambiguous numeric-marker pattern, never prose.
export function normalizeMarker(text:string):string{
 return text.replace(/^[\x13-\x1c]{1,3}\x11(?=\s|$)/,m=>[...m].map(c=>String.fromCharCode(c.charCodeAt(0)+29)).join(''));
}
const startNumber=(text:string)=>normalizeMarker(text).match(/^\s*(\d{1,3})[.)]/);

/** Reassemble adjacent numeric glyph fragments, and accept an isolated
 * number without punctuation only beside same-baseline question text. */
function markerItems(items:PositionedText[]):PositionedText[]{
 const result:PositionedText[]=[];
 const consumed=new Set<PositionedText>();
 for(const i of [...items].sort((a,b)=>a.x-b.x)){
  if(consumed.has(i))continue;
  if(!/^\d{1,3}$/.test(i.text)||i.y<.10||i.y>.88){result.push(i);continue}
  const end=i.x+(i.w??.008*i.text.length);
  const suffix=items.find(j=>j!==i&&!consumed.has(j)&&Math.abs(j.y-i.y)<.002&&j.x>=end-.002&&j.x<end+.004&&/^\d{0,2}[.)]$/.test(j.text)&&i.text.length+j.text.length<=4);
  if(suffix){result.push({...i,text:i.text+suffix.text,w:suffix.x+(suffix.w??.008)-i.x});consumed.add(suffix);continue}
  const stem=items.some(j=>Math.abs(j.y-i.y)<.002&&j.x>end+.007&&j.x<end+.045&&/^[\p{L}–—-]/u.test(j.text)&&j.text.length>=8);
  const neighbor=items.some(j=>{const m=startNumber(j.text);return m&&Math.abs(j.x-i.x)<.012&&Math.abs(+m[1]-Number(i.text))===1});

  result.push(stem&&neighbor?{...i,text:i.text+'.'}:i);
 }
 return result;
}

/** Find a normalized gutter from text occupancy, only treating the page as two-column
 * when question-number anchors occur on both sides of the candidate axis.
 */
export function analyzeColumns(items:PositionedText[]):PageColumns{
 const anchors=markerItems(items).flatMap(i=>startNumber(i.text)?[i.x]:[]);
 const bins=32,occupancy=new Array<number>(bins).fill(0);
 for(const item of items){
  const width=item.w??Math.max(.004,item.text.length*.0045);
  const from=Math.max(0,item.x),to=Math.min(1,from+Math.max(.004,width));
  for(let bin=0;bin<bins;bin++){
   const x=.42+(.16*(bin+.5)/bins);
   if(x>=from&&x<=to)occupancy[bin]++;
  }
 }
 let gutterX=.5,best=Infinity;
 for(let bin=0;bin<bins;bin++){
  const x=.42+(.16*(bin+.5)/bins);
  // A gutter cannot sit on the right-hand question-number column.
  const near=anchors.some(a=>Math.abs(a-x)<.012);
  const score=occupancy[bin]+(near?1000:0)+Math.abs(x-.5)*.0001;
  if(score<best){best=score;gutterX=x}
 }
 const left=anchors.filter(x=>x<gutterX-.01),right=anchors.filter(x=>x>gutterX+.01);
 const isSingleColumn=!left.length||!right.length;
 const leftStart=isSingleColumn&&anchors.length?Math.min(...anchors):left.length?Math.min(...left):0;
 const rightStart=right.length?Math.min(...right):gutterX;
 return {gutterX,isSingleColumn,leftStart,rightStart};
}

export function analyzeColumnsRobust(items:PositionedText[]):PageColumns{
 // Header test numbers and outer-margin pagination cannot define a
 // question column. The actual right-column anchor must stay right of
 // the gutter, even if the gap just beyond it has lower text occupancy.
 const anchors=markerItems(items).flatMap(i=>startNumber(i.text)&&i.y>=.07&&i.y<=.94&&i.x<.78?[i.x]:[]);
 const leftCandidates=anchors.filter(x=>x<.38);
 const rightCandidates=anchors.filter(x=>x>=.46&&x<.68);
 const mode=(xs:number[],target:number)=>[...xs].sort((a,b)=>
  xs.filter(x=>Math.abs(x-b)<.012).length-xs.filter(x=>Math.abs(x-a)<.012).length||
  Math.abs(a-target)-Math.abs(b-target))[0];
 const leftAnchor=mode(leftCandidates,.06);
 const rightAnchor=leftCandidates.length&&rightCandidates.length?mode(rightCandidates,leftAnchor+.46):undefined;
 const bins=32,occupancy=new Array<number>(bins).fill(0);
 for(const item of items){
  const width=item.w??Math.max(.004,item.text.length*.0045);
  const from=Math.max(0,item.x),to=Math.min(1,from+Math.max(.004,width));
  for(let bin=0;bin<bins;bin++){
   const x=.42+(.16*(bin+.5)/bins);
   if(x>=from&&x<=to)occupancy[bin]++;
  }
 }
 let gutterX=.5,best=Infinity;
 for(let bin=0;bin<bins;bin++){
  const x=.42+(.16*(bin+.5)/bins);
  // A gutter cannot sit on the right-hand question-number column.
  const near=anchors.some(a=>Math.abs(a-x)<.012);
  const score=occupancy[bin]+(near?1000:0)+(rightAnchor!==undefined&&x>=rightAnchor-.012?2000:0)+Math.abs(x-.5)*.0001;
  if(score<best){best=score;gutterX=x}
 }
 const left=anchors.filter(x=>x<gutterX-.01),right=anchors.filter(x=>x>gutterX+.01);
 const isSingleColumn=!left.length||!right.length;
 const leftStart=isSingleColumn&&anchors.length?Math.min(...anchors):left.length?Math.min(...left):0;
 const rightStart=right.length?Math.min(...right):gutterX;
 return {gutterX,isSingleColumn,leftStart,rightStart};
}

const choiceTokens=(text:string):string[]=>{
 const t=text.trim();
 if(/^[A-E](?:\s|$)/.test(t))return [t[0]];
 return [...t.matchAll(/(?:^|\s)([A-E])\s*[.)](?=\s|\S|$)/g)].map(m=>m[1]);
};

// Require an ordered, complete A–D or A–E sequence, not merely two letters.
function optionSequence(items:PositionedText[],start:QuestionStart,endY:number,x0:number,x1:number){
 const markers=items.filter(i=>i.y>=start.y-.002&&i.y<endY-.002&&i.x>=x0&&i.x<x1)
  .sort((a,b)=>Math.abs(a.y-b.y)<.003?a.x-b.x:a.y-b.y)
  .flatMap(i=>choiceTokens(i.text).map(letter=>({letter,item:i})));
 // Try the last plausible complete sequence. Stray A/B labels inside
 // diagrams or option text do not reset the already matched sequence.
 for(const expected of ['ABCDE','ABCD']){
  for(let j=markers.length-1;j>=0;j--){
   if(markers[j].letter!=='A')continue;
   const found=[markers[j]];
   for(let i=j+1;i<markers.length&&found.length<expected.length;i++)
    if(markers[i].letter===expected[found.length])found.push(markers[i]);
   if(found.length===expected.length)return found;
  }
 }
 return [];
}
export function hasQuestionChoices(items:PositionedText[],start:QuestionStart,endY:number,x0:number,x1:number):boolean{
 return optionSequence(items,start,endY,x0,x1).length>=4;
}

/**
 * Left edge of the question text, so the printed number and the blank hanging indent beside it
 * are cropped out (the number is kept only as metadata). Null when the number shares a text item
 * with the question or nothing safe can be derived.
 */
export function questionContentLeft(items:PositionedText[],start:QuestionStart,endY:number,x0:number,x1:number):number|null{
 const numberItem=items.find(i=>Math.abs(i.x-start.x)<.01&&Math.abs(i.y-(start.y+.008))<.025&&/^\s*\d{1,3}[.)]?\s*$/.test(i.text));
 if(!numberItem)return null;
 let left=Infinity;
 for(const i of items){
  if(i===numberItem||i.y<start.y||i.y>=endY-.002||i.x<x0||i.x>=x1||i.x<=start.x+.012)continue;
  left=Math.min(left,i.x);
 }
 if(!Number.isFinite(left))return null;
 return Math.max(x0,left-.015);
}

/** Crop floor below the final complete D/E choice, including wrapped text. */
export function lastChoiceFloor(items:PositionedText[],y0:number,y1:number,x0:number,x1:number):number|null{
 const seq=optionSequence(items,{x:x0,y:y0,number:0},y1,x0,x1);
 if(!seq.length)return null;
 const last=seq[seq.length-1].item;
 // Include wrapped final choices; the next verified anchor is a hard limit.
 const following=items.filter(i=>i.x>=x0&&i.x<x1&&i.y>=last.y-.002&&i.y<y1-.002)
  .sort((a,b)=>a.y-b.y);
 let end=last.y+(last.h??.012);
 for(const i of following){
  if(i.y>end+.025||/^(?:Diğer sayfaya geçiniz|TEST BİTTİ|\d+\s*[.)]\s*$)/iu.test(i.text))break;
  end=Math.max(end,i.y+(i.h??.012));
 }
 return Math.min(y1,end+.008);
}

// Exclude explicitly labelled booklet instructions. Numbered sub-items are
// removed only when a complete consecutive run exists on the same page.
export function questionStarts(items:PositionedText[],columns=analyzeColumns(items)):QuestionStart[]{
 const starts=markerItems(items).flatMap(i=>{
  const m=startNumber(i.text);
  if(!m||/^\s*\d{1,3}[.)]\s*(?:Bu testte\b|Cevaplarınızı(?=\s|[,.:]))/iu.test(i.text))return [];
  const x0=columns.isSingleColumn?columns.leftStart:(i.x<columns.gutterX?columns.leftStart:columns.rightStart);
  const width=columns.isSingleColumn?1:(i.x<columns.gutterX?columns.gutterX:1)-x0;
  if(i.x<x0-.005||i.x-x0>width*.12)return [];
  return [{x:i.x,y:i.y,number:+m[1]}];
 });
 const ordered=[...starts].sort((a,b)=>(columns.isSingleColumn?0:Number(a.x>=columns.gutterX)-Number(b.x>=columns.gutterX))||a.y-b.y);
 // Keep every candidate unless the outlier is indented relative to the
 // other numbers in its column AND interrupts an otherwise consecutive run.
 return ordered.filter((s,i)=>{
  const peers=ordered.filter(t=>t!==s&&(columns.isSingleColumn||Number(t.x>=columns.gutterX)===Number(s.x>=columns.gutterX)));
  const before=peers.filter(t=>t.y<s.y&&s.x-t.x>.019).sort((a,b)=>b.y-a.y)[0];
  const after=peers.filter(t=>t.y>s.y&&s.x-t.x>.019).sort((a,b)=>a.y-b.y)[0];
  if(before&&after&&after.number===before.number+1&&Math.abs(before.x-after.x)<.019)return false;
  if(before&&!after&&s.number!==before.number+1&&peers.some(t=>t.y<before.y&&t.number===before.number-1&&Math.abs(t.x-before.x)<.019))return false;
  if(before&&!after&&peers.some(t=>t.y>before.y&&t.number===before.number&&Math.abs(t.x-s.x)<.01)&&peers.some(t=>t.y>before.y&&Math.abs(t.number-s.number)===1&&Math.abs(t.x-s.x)<.01))return false;
  if(before&&!after&&before.number>2&&s.number<before.number&&peers.some(t=>t.y>before.y&&Math.abs(t.x-s.x)<.01&&Math.abs(t.number-s.number)===1))return false;
  const previous=ordered[i-1],next=ordered[i+1];
  if(!previous||!next||next.number!==previous.number+1||s.number===previous.number+1)return true;
  return !peers.some(t=>s.x-t.x>.019);
 });
}

/** Build candidates only from a number plus an ordered four/five-choice group. */
export function questionRegions(items:PositionedText[],starts:QuestionStart[],columns:PageColumns,page:number,test:string|undefined,source:'pdf'|'ocr',_hasGraphics=false):Region[]{
 const two=!columns.isSingleColumn,bottom=questionPageBottom(items,starts),regions:Region[]=[];
 for(const col of two?[0,1]:[0]){
  const x0=two?(col===0?0:columns.gutterX):0,x1=two?(col===0?columns.gutterX:1):1;
  const group=starts.filter(s=>!two||Number(s.x>=columns.gutterX)===col).sort((a,b)=>a.y-b.y);
  group.forEach((s,j)=>{
   // An internal numbered list is not a boundary unless it also owns a
   // complete choice sequence. Search until a real following question.
   let nextIndex=j+1;
   while(nextIndex<group.length){
    const candidate=group[nextIndex];
    const candidateEnd=group[nextIndex+1]?.y??bottom;
    if(candidate.x<=s.x+.019||hasQuestionChoices(items,candidate,candidateEnd,x0,x1))break;
    nextIndex++;
   }
   const next=group[nextIndex]?.y??bottom;
   // Do not let an interior anchor claim the options already owned by an earlier question.
   if(regions.some(r=>r.page===page&&s.x>=r.x&&s.x<r.x+r.w&&s.y>=r.y&&s.y<r.y+r.h))return;
   const choices=optionSequence(items,s,next,x0,x1);
   if(choices.length<4)return;
   const top=Math.max(0,s.y-(source==='pdf'?.022:.008));
   const limit=Math.max(top,next-(source==='pdf'?.022:.008));
   const floor=lastChoiceFloor(items,s.y,next,x0,x1);
   const end=Math.min(limit,floor??limit);
   if(end<=top)return;
   regions.push({page,number:s.number,test,x:x0,y:top,w:x1-x0,h:end-top,choiceCount:choices.length as 4|5});
  });
 }
 return regions;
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

type KeyPair={number:number;letter:string;x:number;y:number};

function consecutiveRun(nums:number[]):boolean{
 if(nums.length<2)return false;
 return nums.every((n,i)=>i===0||n===nums[i-1]+1);
}

function headerScope(items:PositionedText[],yTop:number,yBottom:number,x0:number,x1:number):string|undefined{
 const band=items
  .filter(i=>i.y<yBottom&&i.y>yTop&&i.x>=x0&&i.x<x1&&!/^\d{1,3}[.)]?\s*$/.test(i.text)&&!/^[A-E]$/i.test(i.text.trim())&&!/^(?:soru|cevap|yanit)/i.test(i.text.trim())&&!/^\d{2}[-./]\d{2}[-./]\d{4}$/.test(i.text.trim()))
  .sort((a,b)=>a.y-b.y||a.x-b.x);
 for(let i=band.length;i>=1;i--){
  for(let j=0;j<=band.length-i;j++){
   const joined=band.slice(j,j+i).map(t=>t.text.trim()).join(' ');
   const id=testId(joined);if(id)return id;
  }
 }
 for(const t of band){const id=testId(t.text);if(id)return id}
 return undefined;
}

/**
 * Multi-column answer sheets: vertical number runs with a letter to the right.
 * Columns that continue (1–20 | 21–40 | 41–60) stitch left→right into one series.
 * Parallel columns that both restart at 1 stay separate subject scopes.
 * A new section header / number restart below starts the next series.
 */
export function columnKeys(items:PositionedText[],page:number):KeyCandidate[]{
 const numbers=items.filter(i=>/^\s*\d{1,3}[.)]?\s*$/.test(i.text)&&Number(i.text.match(/\d+/)![0])>0);
 const groups:PositionedText[][]=[];
 for(const n of [...numbers].sort((a,b)=>a.x-b.x||a.y-b.y)){
  const g=groups.find(g=>Math.abs(g[0].x-n.x)<.03);if(g)g.push(n);else groups.push([n]);
 }
 // Split a vertical column into consecutive runs when numbering restarts (second test below).
 const runs:PositionedText[][]=[];
 for(const g of groups.map(col=>[...col].sort((a,b)=>a.y-b.y))){
  let cur:PositionedText[]=[];
  for(const n of g){
   const num=Number(n.text.match(/\d+/)![0]);
   const prev=cur.length?Number(cur[cur.length-1].text.match(/\d+/)![0]):undefined;
   if(prev!==undefined&&num!==prev+1){
    if(cur.length>=3)runs.push(cur);
    cur=[];
   }
   cur.push(n);
  }
  if(cur.length>=3)runs.push(cur);
 }
 if(runs.length<2)return [];

 const pairsByRun:KeyPair[][]=[];
 for(const g of runs){
  const pairs:KeyPair[]=[];
  for(const n of g){
   const num=Number(n.text.match(/\d+/)![0]);
   const letters=items.filter(i=>/^[A-E]$/i.test(i.text.trim())&&Math.abs(i.y-n.y)<.006&&i.x>n.x&&i.x-n.x<.1);
   if(letters.length!==1){pairs.length=0;break}
   pairs.push({number:num,letter:letters[0].text.trim().toUpperCase(),x:n.x,y:n.y});
  }
  if(pairs.length>=3&&consecutiveRun(pairs.map(p=>p.number)))pairsByRun.push(pairs);
 }
 if(pairsByRun.length<2)return [];

 // Band runs that share a vertical range (same section row of columns).
 type Band={runs:KeyPair[][];y0:number;y1:number};
 const bands:Band[]=[];
 for(const run of [...pairsByRun].sort((a,b)=>a[0].y-b[0].y||a[0].x-b[0].x)){
  const y0=run[0].y,y1=run[run.length-1].y;
  const band=bands.find(b=>!(y1<b.y0-.04||y0>b.y1+.04));
  if(band){band.runs.push(run);band.y0=Math.min(band.y0,y0);band.y1=Math.max(band.y1,y1)}
  else bands.push({runs:[run],y0,y1});
 }

 // Re-split bands that are vertically far apart even if runs overlapped the loose window.
 const gapBands:Band[]=[];
 for(const band of bands.sort((a,b)=>a.y0-b.y0)){
  const prev=gapBands[gapBands.length-1];
  if(prev&&band.y0-prev.y1>=.06)gapBands.push({...band,runs:[...band.runs]});
  else if(prev&&band.y0-prev.y1<.06&&band.y0>prev.y1){
   // Close bands stay separate when each already forms a full 1…n restart.
   const prevStarts=prev.runs.map(r=>r[0].number);
   const nextStarts=band.runs.map(r=>r[0].number);
   if(prevStarts.includes(1)&&nextStarts.includes(1))gapBands.push({...band,runs:[...band.runs]});
   else{prev.runs.push(...band.runs);prev.y1=Math.max(prev.y1,band.y1)}
  }else gapBands.push({...band,runs:[...band.runs]});
 }

 const result:KeyCandidate[]=[];
 let prevBandBottom=-1;
 let cluster=0;
 for(const band of gapBands){
  if(prevBandBottom>=0&&band.y0-prevBandBottom>=.05)cluster++;
  const cols=[...band.runs].sort((a,b)=>a[0].x-b[0].x);
  const continuing=cols.length>=2&&cols.every((c,i)=>i===0||c[0].number===cols[i-1][cols[i-1].length-1].number+1);
  const parallel=cols.length>=2&&cols.every(c=>c[0].number===cols[0][0].number);

  if(continuing){
   const yHeaderTop=prevBandBottom>=0?prevBandBottom:Math.max(0,band.y0-.18);
   const scope=headerScope(items,yHeaderTop,band.y0,.0,1);
   const scope2=scope||headerScope(items,band.y0-.02,band.y0+.04,0,1);
   const test=scope2;
   for(const col of cols){
    for(const p of col)result.push({number:p.number,letter:p.letter,test,page,cluster,y:p.y});
   }
  }else if(parallel){
   for(let j=0;j<cols.length;j++){
    const col=cols[j];
    const lo=j?(cols[j-1][0].x+col[0].x)/2:0;
    const hi=j+1<cols.length?(cols[j+1][0].x+col[0].x)/2:1;
    const yHeaderTop=prevBandBottom>=0?prevBandBottom:Math.max(0,band.y0-.14);
    const scope=headerScope(items,yHeaderTop,band.y0+.02,lo,hi);
    if(!scope)return [];
    for(const p of col)result.push({number:p.number,letter:p.letter,test:scope,page,cluster,y:p.y});
   }
  }else{
   for(let j=0;j<cols.length;j++){
    const col=cols[j];
    const lo=j?(cols[j-1][0].x+col[0].x)/2:0;
    const hi=j+1<cols.length?(cols[j+1][0].x+col[0].x)/2:1;
    const scope=headerScope(items,Math.max(0,band.y0-.14),band.y0+.02,lo,hi)||headerScope(items,Math.max(0,band.y0-.18),band.y0,0,1);
    for(const p of col)result.push({number:p.number,letter:p.letter,test:scope,page,cluster,y:p.y});
   }
  }
  prevBandBottom=band.y1;
 }
 return result;
}

import type {Region} from './storage';
export type SharedStem={first:number;last:number;region:Region};

// Only explicit consecutive question-range instructions with a shared-context
// phrase are eligible. Alternative-subject directions are not shared stems.
export function sharedStems(items:PositionedText[],starts:QuestionStart[],regions:Region[],columns=analyzeColumns(items)):SharedStem[]{
 const result:SharedStem[]=[];
 for(const i of items){
  // Numeric glyph escapes can affect the range as well as question markers.
  // Decode only the range prefix, not arbitrary prose.
  const m=i.text.match(/^\s*([\d\x13-\x1c]{1,3})[.\x11]?\s*[-–—\x10]\s*([\d\x13-\x1c]{1,3})[.\x11]?\s+(?:sorular[ıi]|sorularda)(?=\s|[,.:\x0f]|$)/iu);if(!m)continue;
  const number=(s:string)=>Number(s.replace(/[\x13-\x1c]/g,c=>String.fromCharCode(c.charCodeAt(0)+29)));
  let first=number(m[1]),last=number(m[2]);if(first<1||last<=first||last-first>9)continue;
  const col=i.x>=columns.gutterX;
  const nearby=items.filter(t=>t.y>=i.y-.003&&t.y<i.y+.045&&(columns.isSingleColumn||(t.x>=columns.gutterX)===col)).sort((a,b)=>a.y-b.y||a.x-b.x).map(t=>t.text).join(' ');
  const passage=/(?:parça|metin|metne|bilgi|görsel|durum|açıklama|grafik|tablo).*göre/iu.test(nearby);
  // The damaged font may leave Turkish "soruları" and "göre" readable,
  // while the passage word is encoded. Require the explicit shared-root cue.
  const damagedPassage=/[\x10-\x1c]/.test(m[0])&&/sorular[ıi].{0,45}Saroaya\s+göre/iu.test(nearby);
  const cloze=/sorularda/i.test(nearby)&&/(?:parçada|Saroada)/iu.test(nearby)&&/numaralanm[ıi][şþ]\s+yerlere/iu.test(nearby);
  if(!passage&&!damagedPassage&&!cloze)continue;
  // A cloze instruction may itself have a misprinted range. Only repair it
  // when the passage contains a complete independent sequence of numbered
  // blanks and every number has a detected question on this page.
  if(cloze&&!regions.some(r=>r.number===first)){
   const firstQuestion=regions.filter(r=>r.y>i.y&&r.x<=i.x&&i.x<r.x+r.w).sort((a,b)=>a.y-b.y)[0];
   if(firstQuestion){
    const blanks=items.filter(t=>t.y>i.y&&t.y<firstQuestion.y+.01&&(columns.isSingleColumn||(t.x>=columns.gutterX)===col)).flatMap(t=>
     [...t.text.matchAll(/(?:\(\s*(\d{1,3})\s*\)|^([\x13-\x1c]{1,3})\s*)\s*(?:-{3,}|\x10{3,})/g)].map(b=>number(b[1]||b[2])));
    const unique=[...new Set(blanks)].sort((a,b)=>a-b);
    if(unique.length===last-first+1&&unique.every((n,j)=>n===unique[0]+j&&regions.some(r=>r.number===n))){
     first=unique[0];last=unique[unique.length-1];
    }
   }
  }
  const start=starts.find(s=>s.number===first&&s.y>i.y&&(columns.isSingleColumn||(s.x>=columns.gutterX)===col));
  const q=regions.find(r=>r.number===first&&start&&r.y<=start.y&&start.y-r.y<=.026);if(!q||!start)continue;
  const y=Math.max(0,i.y-.025);if(q.y-y<.035)continue;
  const end=cloze?Math.max(q.y,start.y-.012):q.y;
  const region:Region={...q,y,h:end-y};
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


