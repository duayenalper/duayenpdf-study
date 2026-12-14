import type {Attempt} from './storage';
import {codeOf,outcome,submitted,isOpen,localDay,type Entry} from './learning';

export const intervals=[1,3,7,14,30] as const;
export type ReviewState={questionId:string;stage:number;due:string;lastDay:string;lastAttemptId:string;status:'learning'|'review'};
const nextDay=(day:string,days:number)=>{const date=new Date(day+'T00:00:00Z');date.setUTCDate(date.getUTCDate()+days);return date.toISOString().slice(0,10)};

// Completed attempts are the source of truth: restore and re-import are idempotent.
export function buildReviewSchedule(attempts:Attempt[]):Map<string,ReviewState>{
 const result=new Map<string,ReviewState>();
 for(const a of [...attempts].filter(a=>a.finished&&Number.isFinite(a.finished)&&Math.abs(a.finished)<=8640000000000000).sort((a,b)=>a.finished!-b.finished!||a.id.localeCompare(b.id))){
  const date=a.reviewedDay??localDay(new Date(a.finished!));
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date+'T00:00:00Z')))continue;
  const seen=new Set<string>();
  for(const q of a.bank.questions){
   if(!submitted(a,q)||seen.has(q.id))continue;seen.add(q.id);
   const outcomeValue=outcome(a,q),confidence=codeOf(a,q)?.id;
   if(outcomeValue==='Anahtar yok')continue;
   const old=result.get(q.id);
   const strong=outcomeValue==='Doğru'&&confidence!=='guess'&&confidence!=='unsure';
   let stage=0,due=date,status:ReviewState['status']='learning';
   if(strong){
    // Several successful answers on the same calendar day do not multiply the interval.
    if(old&&old.stage>0&&date<old.due){stage=old.stage;due=old.due;}else{stage=Math.min(intervals.length,(old?.stage??0)+1);due=nextDay(date,intervals[stage-1]);}
    status='review';
   }else{
    // First weak encounter can join today's review. Later failures return tomorrow.
    due=old?nextDay(date,1):date;
   }
   result.set(q.id,{questionId:q.id,stage,due,lastDay:date,lastAttemptId:a.id,status});
  }
 }
 return result;
}
function rank(e:Entry){
 const value=outcome(e.a,e.q),confidence=codeOf(e.a,e.q)?.id;
 if(value==='Yanlış')return confidence==='sure'?0:confidence==='unsure'?1:2;
 if(value==='Doğru'&&confidence==='guess')return 3;
 if(value==='Boş')return 4;
 if(value==='Doğru'&&confidence==='unsure')return 5;
 return 6;
}
export function eligibleReviews(entries:Entry[],archive:Record<string,string>,schedule:Map<string,ReviewState>){
 return entries.filter(e=>isOpen(e.a,e.q,archive)&&submitted(e.a,e.q)&&schedule.has(e.q.id)&&outcome(e.a,e.q)!=='Anahtar yok');
}
export function dueReviews(entries:Entry[],archive:Record<string,string>,schedule:Map<string,ReviewState>,day:string){
 return eligibleReviews(entries,archive,schedule).filter(e=>schedule.get(e.q.id)!.due<=day)
 .sort((a,b)=>schedule.get(a.q.id)!.due.localeCompare(schedule.get(b.q.id)!.due)||rank(a)-rank(b)||a.q.id.localeCompare(b.q.id));
}
export function reviewSummary(entries:Entry[],archive:Record<string,string>,schedule:Map<string,ReviewState>,day:string){
 const eligible=eligibleReviews(entries,archive,schedule);
 const future=eligible.map(e=>schedule.get(e.q.id)!.due).filter(d=>d>day).sort();
 return {due:eligible.length-future.length,future:future.length,next:future[0]};
}
