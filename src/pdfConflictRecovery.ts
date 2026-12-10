import {analyzeColumns,analyzeColumnsRobust,questionStarts,questionRegions,type PositionedText} from './pdfLayout';
import type {Region} from './storage';
import type {KeyCandidate} from './answerKey';

const compact=(s:string)=>s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
const subjects:Record<string,string>={matematik:'mat',turkce:'turkce',temelmatematik:'mat',fenbilimleri:'fen',sosyalbilimler:'sosyal',sosyalbilimler1:'edebiyat',sosyalbilimler2:'sosyal2',ingilizce:'ing'};
/** Read a single rendered booklet number and explicit footer subject,
 * never infer the subject from the order of a damaged source PDF. */
export function visibleBookletScope(header:string,footer:string,allowedNumbers:number[],keys:KeyCandidate[]):string|undefined{
 const found=[...new Set([...header.matchAll(/\b(\d{1,3})\s*\.\s*DENEME\b/giu)].map(m=>Number(m[1])))];
 if(found.length!==1||!allowedNumbers.includes(found[0]))return;
 const subjectIds=[...new Set(footer.split(/\r?\n/).flatMap(row=>{
  const m=compact(row).match(/^(?:tyt|ayt|ydt)([a-z0-9]+)testi$/);return m&&subjects[m[1]]?[subjects[m[1]]]:[]
 }))];
 if(subjectIds.length!==1)return;
 const scope='exam:'+found[0]+':'+subjectIds[0];
 return keys.some(k=>k.validatedScope&&k.test===scope)?scope:undefined
}

/** Candidate boxes from rendered OCR only. A single OCR pass is not
 * sufficient to score a question from a conflicting text layer. */
export function visibleBookletCandidates(items:PositionedText[],page:number,scope:string,keys:KeyCandidate[]):Region[]{
 const body=items.filter(i=>i.y>=.07&&i.y<.94&&i.x>=0&&i.x<1&&i.text.trim());
 const expected=new Set(keys.filter(k=>k.validatedScope&&k.test===scope).map(k=>k.number));
 const build=(cols:ReturnType<typeof analyzeColumns>)=>questionRegions(body,questionStarts(body,cols),cols,page,scope,'ocr').filter(r=>r.number!==undefined&&expected.has(r.number)&&r.choiceCount===5);
 const classic=build(analyzeColumns(body)),robust=build(analyzeColumnsRobust(body));
 const regions=robust.length>classic.length?robust:classic;
 return regions.filter(r=>regions.filter(q=>q.number===r.number).length===1)
}
const overlap=(a:Region,b:Region)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
export function reconcileVisibleBookletPasses(first:Region[],second:Region[],existing:Region[]):Region[]{
 const result:Region[]=[];
 for(const r of first){
  const matches=second.filter(q=>q.page===r.page&&q.number===r.number&&q.test===r.test&&q.choiceCount===r.choiceCount);
  if(matches.length!==1||first.filter(q=>q.test===r.test&&q.number===r.number).length!==1)continue;
  const q=matches[0],inter=overlap(r,q);
  if(inter/(r.w*r.h+q.w*q.h-inter)<.75)continue;
  // Preserve the union of the two crop estimates rather than clipping a diagram.
  const x=Math.min(r.x,q.x),y=Math.min(r.y,q.y),w=Math.max(r.x+r.w,q.x+q.w)-x,h=Math.max(r.y+r.h,q.y+q.h)-y;
  const merged={...r,x,y,w,h};
  if(![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<=0||h<=0||x+w>1.000001||y+h>1.000001)continue;
  if([...existing,...result].some(a=>!a.shared&&((a.test===r.test&&a.number===r.number)||(a.page===r.page&&overlap(a,merged)>.12*Math.min(a.w*a.h,w*h)))))continue;
  result.push(merged)
 }
 return result
}

/** Conflicting pages can repeat an identity. Do not choose by page order. */
export function uniqueVisibleBookletRecovery(regions:Region[]):Region[]{
 return regions.filter(r=>regions.filter(q=>q.test===r.test&&q.number===r.number).length===1)
}
