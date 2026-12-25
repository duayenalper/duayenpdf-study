import type {Completion} from './program';
import type {Attempt} from './storage';
import {emptyPrograms,validProgramData,type ProgramData} from './program';
import type {CoachQuestion} from './insights';
import type {Archive} from './backup';
import {sameAttempt,equal} from './storageCodec';

export class ConcurrentEditError extends Error{
 constructor(){super('Bu kayıt başka bir sekmede değiştirildi. Mevcut kayıt korundu; güncel veriyi yeniden açıp değişikliği tekrar uygulayın.');this.name='ConcurrentEditError'}
}
const same=equal;

// Only explicit changed/added records are written. Top-level collections never
// delete an entry just because an older tab did not know about it.
export function patchRecords<T>(base:T[],next:T[],stored:T[],key:(v:T)=>string):T[]{
 const before=new Map(base.map(v=>[key(v),v]));
 const merged=new Map(stored.map(v=>[key(v),v]));
 for(const row of next){
  const id=key(row),old=before.get(id),current=merged.get(id);
  if(same(old,row)||same(current,row))continue;
  if(!same(old,current))throw new ConcurrentEditError();
  merged.set(id,row);
 }
 return [...merged.values()];
}
function withoutTiming(attempt:Attempt):Attempt{
 const activity:Attempt['activity']={};
 for(const [id,record] of Object.entries(attempt.activity??{})){
  const {days,answerDay,blankDay}=record;
  if(answerDay||blankDay||Object.keys(days??{}).length){
   activity[id]={firstSeen:0,lastSeen:0,milliseconds:{},days,answerDay,blankDay};
  }
 }
 return {...attempt,times:{},activity};
}

function maxByKey(left:Record<string,number>,right:Record<string,number>){
 const merged={...left};
 for(const [key,value] of Object.entries(right))merged[key]=Math.max(merged[key]??0,value);
 return merged;
}

function mergeDailyTiming(next:Attempt,existing:Attempt):Attempt{
 // Simultaneous tab clocks can cover the same interval. Keep the larger
 // recorded total per question and day instead of adding overlapping time.
 const activity={...next.activity};
 for(const [id,stored] of Object.entries(existing.activity??{})){
  const proposed=activity[id];
  activity[id]=proposed?{
   ...proposed,
   firstSeen:Math.min(proposed.firstSeen,stored.firstSeen),
   lastSeen:Math.max(proposed.lastSeen,stored.lastSeen),
   milliseconds:maxByKey(proposed.milliseconds,stored.milliseconds),
  }:stored;
 }
 return {...next,times:maxByKey(next.times,existing.times),activity};
}

export function patchAttempt(base:Attempt|undefined,next:Attempt,stored:Attempt[]){
 const existing=stored.find(a=>a.id===next.id);
 if(!existing&&next.dailyDay&&stored.some(a=>a.dailyDay===next.dailyDay))throw new ConcurrentEditError();
 if(sameAttempt(base,next)&&existing)return stored;
 if(!sameAttempt(existing,next)&&!sameAttempt(base,existing)){
  if(!base?.dailyDay||base.dailyDay!==next.dailyDay||existing?.dailyDay!==base.dailyDay)throw new ConcurrentEditError();
  const baseline=withoutTiming(base);
  // A background clock cannot overwrite another tab's answer or finish.
  if(sameAttempt(baseline,withoutTiming(existing)))next=mergeDailyTiming(next,existing);
  else if(sameAttempt(baseline,withoutTiming(next)))next=existing;
  else throw new ConcurrentEditError();
 }
 return [next,...stored.filter(a=>a.id!==next.id)];
}
export function patchPrograms(base:ProgramData,next:ProgramData,stored:ProgramData,undo?:Completion):ProgramData{
 // Only the explicitly selected completion may be removed. Retain concurrent additions.
 const completions=stored.completions.filter(c=>{
  if(!undo||c.programId!==undo.programId||c.taskId!==undo.taskId)return true;
  if(!same(c,undo)||!base.completions.some(old=>same(old,undo)))throw new ConcurrentEditError();
  return false;
 });
 const result:ProgramData={...emptyPrograms(),...stored,
  drafts:patchRecords(base.drafts,next.drafts,stored.drafts,p=>p.id),
  received:patchRecords(base.received,next.received,stored.received,p=>p.id),
  completions:patchRecords(base.completions,next.completions,completions,c=>JSON.stringify([c.programId,c.taskId])),
  reports:patchRecords(base.reports??[],next.reports??[],stored.reports??[],r=>r.id),
  videoLibrary:patchRecords(base.videoLibrary??[],next.videoLibrary??[],stored.videoLibrary??[],r=>r.id),
  personalVideoTasks:patchRecords(base.personalVideoTasks??[],next.personalVideoTasks??[],stored.personalVideoTasks??[],r=>r.id),
  role:base.role===next.role?stored.role:next.role,
  activeId:base.activeId===next.activeId?stored.activeId:next.activeId
 };
 if(!validProgramData(result))throw Error('Program verileri kaydedilemedi: geçersiz veya çakışan kayıt.');
 return result;
}
export function patchCoachQuestions(base:CoachQuestion[],next:CoachQuestion[],stored:CoachQuestion[]){return patchRecords(base,next,stored,x=>x.questionId)}
export function patchArchive(base:Archive,next:Archive,stored:Archive):Archive{
 const result={...stored};
 for(const key of new Set([...Object.keys(base),...Object.keys(next)])){
  if(base[key]===next[key]||stored[key]===next[key])continue;
  if(base[key]!==stored[key])throw new ConcurrentEditError();
  if(next[key])result[key]=next[key];else delete result[key];
 }
 return result;
}
