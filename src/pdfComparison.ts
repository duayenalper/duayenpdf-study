import {extractKeys, manualKeys, matchKeys, type KeyMatch} from './answerKey';
import type {Page} from './pdf';
import {inPdfRange, indexPdfQuestions, type IndexedPdfQuestion, type PdfRange, type PdfSelection} from './pdfPreparation';
import {ENGINE_WINDOW, validBox, validNumber, withPdfEngine, type Box, type Engine, type Reply} from './pdfEngineWorker';
import type {Region} from './storage';

export const engineNames = {pdfjs:'PDF.js',go:'Go',rust:'Rust'} as const;
export type ComparisonEngine = keyof typeof engineNames;
export type EngineResult = {
 questions:IndexedPdfQuestion[];
 matches:Record<string,KeyMatch>;
 duration:number;
 notes:string[];
};

export function baselineComparison(pages:Page[],regions:Region[][],range:PdfRange,manual:string,choiceCount:number):EngineResult {
 const started=performance.now();
 const indexed=indexPdfQuestions(pages,regions);
 const questions=inPdfRange(indexed,range);
 const auto=matchKeys(indexed,extractKeys(pages));
 const explicit=matchKeys(questions,manualKeys(manual));
 const matches=Object.fromEntries(questions.map(q=>{
  const m=manual.trim()&&explicit[q.id]?.status!=='missing'?explicit[q.id]:auto[q.id];
  return [q.id,usableMatch(q,m,choiceCount)];
 }));
 const duration=performance.now()-started+pages.slice(range.from-1,range.to).reduce((ms,p)=>ms+(p.analysisMs??0),0);
 return {questions,matches,duration,notes:[]};
}

function usableMatch(q:IndexedPdfQuestion,m:KeyMatch|undefined,choiceCount:number):KeyMatch {
 const limit=q.rs[0]?.choiceCount??choiceCount;
 if(m?.letter&&'ABCDE'.slice(0,limit).includes(m.letter))return m;
 return m?.status==='ambiguous'?m:{status:'missing'};
}

function sameCrop(r:Region,b:Box){
 const width=Math.max(0,Math.min(r.x+r.w,b[2])-Math.max(r.x,b[0]));
 const height=Math.max(0,Math.min(r.y+r.h,b[3])-Math.max(r.y,b[1]));
 return width*height>=0.5*Math.min(r.w*r.h,(b[2]-b[0])*(b[3]-b[1]));
}

async function windowRegions(send:(body:object)=>Promise<Reply>,pages:Page[],range:PdfRange,lastReadable:number){
 const regions:Region[][]=[];
 let unreadable=range.to-lastReadable;
 let rejected=0;
 for(let first=range.from-1;first<lastReadable;first+=ENGINE_WINDOW){
  const end=Math.min(first+ENGINE_WINDOW,lastReadable);
  const response=await send({kind:'analyze',first,end});
  if(!Array.isArray(response.pages))throw Error('Motor sayfa kayıtları eksik.');
  const seen=new Set<number>();
  for(const p of response.pages){
   if(!Number.isSafeInteger(p.page)||p.page<first||p.page>=end||seen.has(p.page)||p.status!=='OK')continue;
   seen.add(p.page);
   const base=pages[p.page];
   if(!base?.image||base.isAnswerKey||p.key_heading)continue;
   const candidates=(p.questions??[]).filter(q=>!q.review&&validNumber(q.number)&&validBox(q.box)&&/^(ABCD|ABCDE)$/.test(q.labels)
    &&(base.answerKeyStartY===undefined||q.box[3]<=base.answerKeyStartY));
   rejected+=(p.questions??[]).length-candidates.length;
   for(const q of candidates){
    const [x,y,right,bottom]=q.box;
    regions.push([{page:p.page,x,y,w:right-x,h:bottom-y,number:q.number,choiceCount:q.labels.length===4?4:5}]);
   }
  }
  unreadable+=end-first-seen.size;
 }
 return {regions,unreadable,rejected};
}

export async function nativeComparison(file:File,pages:Page[],range:PdfRange,engine:Engine,signal:AbortSignal):Promise<EngineResult>{
 return withPdfEngine(file,engine,signal,async(opened,send)=>{
  const started=performance.now();
  const lastReadable=Math.min(range.to,opened.exactPrefix??0);
  if(lastReadable<range.from)throw Error('Seçilen sayfalar okunamadı.');
  const {regions,unreadable,rejected}=await windowRegions(send,pages,range,lastReadable);
  const questions=indexPdfQuestions(pages,regions);
  const matches:Record<string,KeyMatch>={};
  const notes:string[]=[];
  if(unreadable)notes.push(`${unreadable} sayfa okunamadı.`);
  if(rejected)notes.push(`${rejected} belirsiz soru bölgesi dışarıda kaldı.`);
  try{
   const response=await send({kind:'reverse-answers'});
   if(!Array.isArray(response.rows)||response.scan?.engine!==engine)throw Error('Motor anahtar kayıtları eksik.');
   const candidates=new Map<string,NonNullable<Reply['rows']>>();
   for(const row of response.rows){
    if(row.status!=='MATCH_CANDIDATE'||!validBox(row.question_box)||!/^[A-E]$/.test(row.choice))continue;
    const location=`${row.question_page}:${row.number}`;
    const entries=candidates.get(location)??[];
    entries.push(row);
    candidates.set(location,entries);
   }
   for(const q of questions){
    const samePageAndNumber=candidates.get(`${q.page}:${q.number}`)??[];
    const supported=samePageAndNumber.filter(r=>sameCrop(q.rs[0],r.question_box));
    // A plausible crop and a unique source row are required even to propose a key.
    if(supported.length===1)matches[q.id]=usableMatch(q,{status:'found',letter:supported[0].choice},5);
    else if(supported.length>1)matches[q.id]={status:'ambiguous'};
   }
   notes.push(`${response.scan.key_pages} anahtar sayfası · Belgede ${response.rows.length} cevap hücresi.`);
   if(response.scan.failed_pages)notes.push(`Anahtar taramasında ${response.scan.failed_pages} sayfa okunamadı.`);
  }catch(e){
   if(signal.aborted)throw e;
   notes.push('Cevap anahtarı taranamadı. Sorular anahtarsız kullanılabilir.');
  }
  return {questions,matches,duration:performance.now()-started,notes};
 });
}

export function cropRegions(pages:Page[],{rs}:IndexedPdfQuestion){
 return [...rs.filter(x=>x.shared&&!pages[x.page]?.isAnswerKey),...rs.filter(x=>!x.shared&&!pages[x.page]?.isAnswerKey)];
}

export function selectedPdfResult(engine:ComparisonEngine,result:EngineResult,confirmed:Record<string,string>):PdfSelection{
 if(engine==='pdfjs')return {questions:result.questions,matches:result.matches};
 const matches:Record<string,KeyMatch>={};
 for(const q of result.questions){
  const letter=confirmed[q.id];
  if(letter&&'ABCDE'.slice(0,q.rs[0]?.choiceCount??5).includes(letter)){
   matches[q.id]={status:'found',letter,source:'Elle doğrulandı'};
  }
 }
 return {questions:result.questions,matches};
}

export function comparisonRows(results:Partial<Record<ComparisonEngine,EngineResult>>){
 const rows=new Map<string,{id:string;page:number;number?:number;occurrence:number;questions:Partial<Record<ComparisonEngine,IndexedPdfQuestion>>}>();
 for(const engine of Object.keys(engineNames) as ComparisonEngine[]){
  const seen=new Map<string,number>();
  for(const q of results[engine]?.questions??[]){
   const marker=`${q.page}:${q.number??'no-number'}`;
   const occurrence=(seen.get(marker)??0)+1;
   seen.set(marker,occurrence);
   const id=`${marker}:${occurrence}`;
   const row=rows.get(id)??{id,page:q.page,number:q.number,occurrence,questions:{}};
   row.questions[engine]=q;
   rows.set(id,row);
  }
 }
 return [...rows.values()].sort((a,b)=>a.page-b.page||(a.number??Infinity)-(b.number??Infinity)||a.occurrence-b.occurrence);
}
