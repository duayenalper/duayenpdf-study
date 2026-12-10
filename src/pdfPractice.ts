import type {Region} from './storage';
import type {KeyCandidate} from './answerKey';
import type {PositionedText,SharedStem} from './pdfLayout';

const norm=(s:string)=>s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
/** Explicit source header only. Body prose containing "solved questions" is
 * not a reason to exclude a page. A conflicting test header is kept. */
export function solvedHeader(text:string,items:PositionedText[]):boolean{
 const head=norm(text.split(/\r?\n/).slice(0,5).join(' '));
 const top=norm(items.filter(i=>i.y<.13).map(i=>i.text).join(' '));
 const compact=(s:string)=>s.replace(/[^a-z0-9]/g,'');
 const solved=(s:string)=>/(?:c|d)ozumlu/.test(compact(s))&&/sor[u8]lar/.test(compact(s));
 if(!solved(head)||!solved(top))return false;
 // Source PDFs sometimes overlay a solved-example banner on actual test
 // pages. Any explicit TEST marker prevents automatic exclusion.
 if(/\bt\s*e\s*s\s*t\b/.test(head)||/\bt\s*e\s*s\s*t\b/.test(top))return false;
 return true
}
type PracticePage={regions:Region[];shared?:SharedStem[];practiceHeader?:boolean;practiceRegions?:Region[];practiceShared?:SharedStem[];reviewAnchors?:unknown[];isAnswerKey?:boolean};
/** Keep original pages available, but do not mix explicitly solved examples
 * with separately keyed tests. Never remove any region with a validated key. */
export function splitPracticePages(pages:PracticePage[],keys:KeyCandidate[]):void{
 if(!keys.some(k=>k.validatedScope&&k.test?.startsWith('table:')))return;
 const valid=new Set(keys.filter(k=>k.validatedScope&&k.test).map(k=>JSON.stringify([k.test,k.number])));
 for(const p of pages){
  if(!p.practiceHeader||p.isAnswerKey||!p.regions.length)continue;
  if(p.regions.some(r=>r.test&&r.number!==undefined&&valid.has(JSON.stringify([r.test,r.number]))))continue;
  p.practiceRegions=p.regions;p.practiceShared=p.shared;
  p.regions=[];p.shared=[];p.reviewAnchors=[];
 }
}

type HeaderConflictPage=PracticePage&{headerConflict?:boolean;headerConflictRegions?:Region[];headerConflictShared?:SharedStem[]};
/** Contradictory explicit booklet numbers indicate overlapping text layers.
 * Retain the source page for manual review, but do not mix unkeyed region
 * candidates into a validated booklet's question bank. */
export function splitHeaderConflicts(pages:HeaderConflictPage[],keys:KeyCandidate[]):void{
 if(!keys.some(k=>k.validatedScope&&k.test?.startsWith('exam:')))return;
 const valid=new Set(keys.filter(k=>k.validatedScope&&k.test).map(k=>JSON.stringify([k.test,k.number])));
 for(const p of pages){
  if(!p.headerConflict||p.isAnswerKey||!p.regions.length)continue;
  if(p.regions.some(r=>r.test&&r.number!==undefined&&valid.has(JSON.stringify([r.test,r.number]))))continue;
  p.headerConflictRegions=p.regions;p.headerConflictShared=p.shared;
  p.regions=[];p.shared=[];p.reviewAnchors=[]
 }
}
