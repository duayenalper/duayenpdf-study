import type {Attempt} from './storage';
import {localDay,outcome,codeOf} from './learning';

// One durable record per attempt and question. Dates are local calendar dates at capture time.
export type QuestionActivity={
 firstSeen:number;
 lastSeen:number;
 answerDay?:string;
 blankDay?:string;
 milliseconds:Record<string,number>;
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

export function trackQuestion(a:Attempt,questionId:string,at:number,interval?:[number,number],mark=false):Attempt{
 const existing=a.activity?.[questionId];
 const answered=!!a.answers[questionId];
 const record:QuestionActivity={firstSeen:existing?.firstSeen??at,lastSeen:at,milliseconds:{...existing?.milliseconds},answerDay:existing?.answerDay,blankDay:existing?.blankDay};
 if(mark){
  if(answered){
   record.answerDay??=localDay(new Date(at));
   delete record.blankDay;
  }else{
   delete record.answerDay;
   record.blankDay??=localDay(new Date(at));
  }
 }
 if(interval)for(const [day,ms] of Object.entries(splitTime(...interval)))record.milliseconds[day]=(record.milliseconds[day]||0)+ms;
 return {...a,activity:{...a.activity,[questionId]:record}};
}

export function dailyRecords(attempts:Attempt[],day:string):ActivityRecord[]{
 const seen=new Set<string>();
 const records:ActivityRecord[]=[];
 for(const a of [...attempts].sort((a,b)=>a.start-b.start||a.id.localeCompare(b.id))){
  for(const q of a.bank.questions){
   const activity=a.activity?.[q.id];
   const repeated=seen.has(q.id);
   const answer=activity?.answerDay===day&&!!a.answers[q.id];
   const blank=activity?.blankDay===day&&!a.answers[q.id];
   const milliseconds=activity?.milliseconds[day]||0;
   if(activity&&(answer||blank||milliseconds))records.push({
    id:JSON.stringify([a.id,q.id,day]),attemptId:a.id,programId:a.programId,taskId:a.taskId,questionId:q.id,materialId:a.bank.id,
    section:q.section,objective:q.objective,day,timestamp:activity.firstSeen,
    answer:answer?a.answers[q.id]:undefined,result:answer||blank?outcome(a,q):undefined,
    confidence:answer||blank?codeOf(a,q)?.id:undefined,repeated,milliseconds
   });
   if(a.answers[q.id])seen.add(q.id);
  }
 }
 return records;
}

export function dailyStats(attempts:Attempt[],day:string){
 const records=dailyRecords(attempts,day);
 const answers=records.filter(r=>r.answer);
 return {
  unique:new Set(answers.map(r=>r.questionId)).size,
  total:answers.length, repeated:answers.filter(r=>r.repeated).length,
  correct:answers.filter(r=>r.result==='Doğru').length,
  wrong:answers.filter(r=>r.result==='Yanlış').length,
  unknown:answers.filter(r=>r.result==='Anahtar yok').length,
  blank:records.filter(r=>r.result==='Boş').length,
  milliseconds:records.reduce((sum,r)=>sum+r.milliseconds,0)
 };
}
