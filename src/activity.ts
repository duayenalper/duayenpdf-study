import type {Attempt,Question} from './storage';
import {localDay,codeOf,explicitBlank,answerResult} from './learning';

export type DailyAnswer={timestamp:number;answer?:string;result:'Doğru'|'Yanlış'|'Boş'|'Anahtar yok';confidence?:string};
// One record per attempt/question; each local day has its own final snapshot.
export type QuestionActivity={
 firstSeen:number;
 lastSeen:number;
 // Legacy fields are retained for old readers; days is authoritative when present.
 answerDay?:string;
 blankDay?:string;
 milliseconds:Record<string,number>;
 days?:Record<string,DailyAnswer>;
};
export type ActivityRecord={
 id:string; programId?:string; taskId?:string; attemptId:string; questionId:string; materialId:string;
 section:string; objective?:string; day:string; timestamp:number;
 answer?:string; result?:string; confidence?:string; repeated:boolean; milliseconds:number;
};

export function splitTime(start:number,end:number):Record<string,number>{
 const result:Record<string,number>={};
 while(start<end){
  const date=new Date(start);
  const day=localDay(date);
  date.setHours(24,0,0,0);
  const stop=Math.min(end,date.getTime());
  result[day]=(result[day]||0)+stop-start;
  start=stop;
 }
 return result;
}
function snapshot(a:Attempt,q:Question,at:number):DailyAnswer{
 const answer=a.answers[q.id];
 const confidence=codeOf(a,q)?.id;
 return {timestamp:at,result:answer?answerResult(answer,q.answer):'Boş',...(answer?{answer}:{}),...(confidence?{confidence}:{})};
}
function snapshots(a:Attempt,q:Question,r:QuestionActivity):Record<string,DailyAnswer>{
 if(r.days)return r.days;
 // Older data has dates but no historical answer value. Freeze the available
 // value once, without inventing activity for undated attempts.
 const result:Record<string,DailyAnswer>={};
 if(r.answerDay&&a.answers[q.id])result[r.answerDay]=snapshot(a,q,r.firstSeen);
 if(r.blankDay&&!a.answers[q.id])result[r.blankDay]=snapshot(a,q,r.firstSeen);
 return result;
}
export function normalizeActivity(a:Attempt):Attempt{
 if(!a.activity)return a;
 let changed=false;
 const activity={...a.activity};
 for(const q of a.bank.questions){
  const r=activity[q.id];
  if(r&&!r.days){activity[q.id]={...r,days:snapshots(a,q,r)};changed=true}
 }
 return changed?{...a,activity}:a;
}
export function activityDays(a:Attempt):string[]{
 const days=new Set<string>();
 for(const q of a.bank.questions){const r=a.activity?.[q.id];if(r)for(const day of [...Object.keys(r.milliseconds),...Object.keys(snapshots(a,q,r))])days.add(day)}
 return [...days];
}
type Mark=boolean|'answer'|'confidence'|'visit';
export function trackQuestion(a:Attempt,questionId:string,at:number,interval?:[number,number],mark:Mark=false):Attempt{
 const existing=a.activity?.[questionId],q=a.bank.questions.find(q=>q.id===questionId);
 if(!q)return a;
 const day=localDay(new Date(at)),answered=!!a.answers[questionId];
 const days={...(existing?snapshots(a,q,existing):{})};
 const record:QuestionActivity={firstSeen:existing?.firstSeen??at,lastSeen:at,milliseconds:{...existing?.milliseconds},days};
 if(existing?.answerDay)record.answerDay=existing.answerDay;
 if(existing?.blankDay)record.blankDay=existing.blankDay;
 // An explicit choice/clear is a new action. Navigation and confidence clicks
 // only update today's snapshot or record an actually blank question.
 if(mark&&!answered&&!explicitBlank(a,q)){
  if(mark==='answer'){delete days[day];if(record.answerDay===day)delete record.answerDay}
 }else if(mark===true||mark==='answer'||(mark&&(days[day]||(!answered&&mark==='confidence')))){
  days[day]=snapshot(a,q,days[day]?.timestamp??at);
  if(answered){record.answerDay??=day;if(record.blankDay===day)delete record.blankDay}
  else{if(record.answerDay===day)delete record.answerDay;record.blankDay??=day}
 }
 if(interval)for(const [date,ms] of Object.entries(splitTime(...interval)))record.milliseconds[date]=(record.milliseconds[date]||0)+ms;
 return {...a,activity:{...a.activity,[questionId]:record}};
}

export function dailyRecords(attempts:Attempt[],day:string):ActivityRecord[]{
 const prior=new Set<string>(),records:ActivityRecord[]=[];
 const ordered=[...attempts].sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id));
 for(const a of ordered)for(const q of a.bank.questions){
  const r=a.activity?.[q.id];
  if(!r){if(a.answers[q.id]&&a.finished&&localDay(new Date(a.finished))<day)prior.add(q.id);continue}
  const history=snapshots(a,q,r);
  if(Object.entries(history).some(([d,s])=>d<day&&!!s.answer))prior.add(q.id);
  // Preserve legacy snapshots on disk. A legacy navigation-only blank
  // without a matching submission is not a scored result.
  const raw=history[day];
  const s=raw?.result==='Boş'&&(raw.confidence==='skip'||(!explicitBlank(a,q)&&!Object.keys(history).some(d=>d>day)))?undefined:raw;
  const milliseconds=r.milliseconds[day]||0;
  if(s||milliseconds)records.push({
   id:JSON.stringify([a.id,q.id,day]),attemptId:a.id,programId:a.programId,taskId:a.taskId,questionId:q.id,materialId:a.bank.id,
   section:q.section,objective:q.objective,day,timestamp:s?.timestamp??r.firstSeen,
   answer:s?.answer,result:s?.result,confidence:s?.confidence,repeated:false,milliseconds
  });
 }
 const order=new Map(ordered.map((a,i)=>[a.id,i]));
 records.sort((a,b)=>a.timestamp-b.timestamp||(order.get(a.attemptId)??0)-(order.get(b.attemptId)??0)||a.questionId.localeCompare(b.questionId));
 for(const r of records){r.repeated=prior.has(r.questionId);if(r.answer)prior.add(r.questionId)}
 return records;
}

export function dailyStats(attempts:Attempt[],day:string,scope:'activity'|'completed'='activity'){
 const activity=dailyRecords(attempts,day);
 const completed=new Set(attempts.filter(a=>a.finished).map(a=>a.id));
 const records=scope==='activity'?activity:activity.filter(r=>completed.has(r.attemptId));
 const answers=records.filter(r=>r.answer);
 return {
  unique:new Set(answers.map(r=>r.questionId)).size,
  total:answers.length, repeated:answers.filter(r=>r.repeated).length,
  correct:answers.filter(r=>r.result==='Doğru').length,
  wrong:answers.filter(r=>r.result==='Yanlış').length,
  unknown:answers.filter(r=>r.result==='Anahtar yok').length,
  blank:records.filter(r=>r.result==='Boş').length,
  milliseconds:activity.reduce((sum,r)=>sum+r.milliseconds,0)
 };
}
