import type {Attempt} from './storage';
import {dailyRank,codeOf,outcome,submitted,isOpen,localDay,type Entry} from './learning';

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
   if(!validReview({a,q})||!submitted(a,q)||seen.has(q.id))continue;seen.add(q.id);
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
export function validReview({a,q}:Entry){
 if(!q||typeof q.id!=='string'||!q.id.trim()||typeof a.id!=='string'||!a.id.trim()||!a.answers||!a.flags)return false;
 const answer=a.answers[q.id];
 return !!a.finished&&codeOf(a,q)?.id!=='skip'&&Number.isInteger(q.number)&&q.number>0&&
  !!q.answer&&Array.isArray(q.labels)&&q.labels.length>=2&&q.labels.every(x=>typeof x==='string'&&x.trim())&&
  new Set(q.labels).size===q.labels.length&&q.labels.includes(q.answer)&&(!answer||q.labels.includes(answer))&&
  Array.isArray(q.images)&&q.images.length>0&&q.images.every(img=>typeof img==='string'&&/^data:image\/[^,]+,.+/.test(img.slice(0,128)));
}

export function dailySession(attempts:Attempt[],day:string){
 // A session carried over midnight also consumes its completion day.
 return attempts.find(a=>a.dailyDay&&!a.finished)??attempts.find(a=>a.dailyDay&&
  (a.dailyDay===day||(a.reviewedDay??localDay(new Date(a.finished!)))===day));
}

export function eligibleReviews(entries:Entry[],archive:Record<string,string>,schedule:Map<string,ReviewState>){
 const seen=new Set<string>();
 return entries.filter(({a,q})=>{
  if(seen.has(q.id)||schedule.get(q.id)?.lastAttemptId!==a.id||
     !validReview({a,q})||!isOpen(a,q,archive)||!submitted(a,q))return false;
  seen.add(q.id);
  return true;
 });
}
export function dueReviews(entries:Entry[],archive:Record<string,string>,schedule:Map<string,ReviewState>,day:string){
 return eligibleReviews(entries,archive,schedule).filter(e=>schedule.get(e.q.id)!.due<=day)
 .sort((a,b)=>schedule.get(a.q.id)!.due.localeCompare(schedule.get(b.q.id)!.due)||dailyRank(a)-dailyRank(b)||a.q.id.localeCompare(b.q.id));
}
export function reviewSummary(entries:Entry[],archive:Record<string,string>,schedule:Map<string,ReviewState>,day:string){
 const eligible=eligibleReviews(entries,archive,schedule);
 const future=eligible.map(e=>schedule.get(e.q.id)!.due).filter(d=>d>day).sort();
 return {due:eligible.length-future.length,future:future.length,next:future[0]};
}
