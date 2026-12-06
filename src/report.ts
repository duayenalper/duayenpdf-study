import {readFileText} from './fileRead';
import type {Program,Completion} from './program';
import {taskProgress} from './taskProgress';
import type {Attempt} from './storage';
import {dailyRecords,activityDays} from './activity';
import {codes,localDay} from './learning';
import type {FocusSession} from './focusSessions';

export type Metrics={unique:number;answered:number;correct:number;wrong:number;unknown:number;blank:number;milliseconds:number};
export type ReportTask={id:string;date:string;subject:string;topic:string;title:string;kind:'questions'|'video'|'general';target:number;answered:number;done:boolean;completionAt?:number;currentAnswered?:number;currentDone?:boolean;currentCompletionAt?:number};
export type ReportTopicHeat={subject:string;topic:string;struggling:number;eligible:number};
export type ReportEmoji={id:string;emoji:string;label:string;count:number};
export type ReportAnalysis={focusMilliseconds:number;activityMilliseconds:number;questionsSolved:number;topTopics:ReportTopicHeat[];emoji:ReportEmoji[]};
export type StudentReport={kind:'duayen-student-report';schema:1|2;id:string;createdAt:number;programId:string;programVersion:number;title:string;coach:string;student:string;start:string;end:string;metrics:Metrics;days:({day:string}&Metrics)[];tasks:ReportTask[];analysis?:ReportAnalysis};
const obj=(x:any)=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const text=(x:any)=>typeof x==='string'&&x.length<=10000;
const id=(x:any)=>text(x)&&x.length>0&&x.length<=200;
const n=(x:any)=>Number.isSafeInteger(x)&&x>=0;
const date=(x:any)=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
type RecordRow=ReturnType<typeof dailyRecords>[number];
function metrics(rows:RecordRow[]):Metrics{
 const answers=rows.filter(r=>r.answer);
 return {unique:new Set(answers.map(r=>r.questionId)).size,answered:answers.length,correct:answers.filter(r=>r.result==='Doğru').length,wrong:answers.filter(r=>r.result==='Yanlış').length,unknown:answers.filter(r=>r.result==='Anahtar yok').length,blank:rows.filter(r=>r.result==='Boş').length,milliseconds:rows.reduce((sum,r)=>sum+r.milliseconds,0)};
}
function topicHeat(rows:RecordRow[],tasks:ReportTask[]):ReportTopicHeat[]{
 const groups=new Map<string,ReportTopicHeat>();
 for(const t of tasks){
  if(t.kind!=='questions'||!t.target)continue;
  const key=JSON.stringify([t.subject,t.topic||'Konu belirtilmemiş']);
  const g=groups.get(key)??{subject:t.subject,topic:t.topic||'Konu belirtilmemiş',struggling:0,eligible:0};
  g.eligible+=t.target;
  g.struggling+=Math.max(0,t.target-t.answered);
  groups.set(key,g);
 }
 if(!groups.size){
  for(const r of rows){
   if(!r.answer||r.result==='Anahtar yok')continue;
   const subject=r.section||'Ders belirtilmemiş',topic=r.objective||'Konu belirtilmemiş';
   const key=JSON.stringify([subject,topic]);
   const g=groups.get(key)??{subject,topic,struggling:0,eligible:0};
   g.eligible++;
   if(r.result==='Yanlış'||r.result==='Boş'||(r.result==='Doğru'&&(r.confidence==='guess'||r.confidence==='unsure')))g.struggling++;
   groups.set(key,g);
  }
 }
 return [...groups.values()].sort((a,b)=>(b.eligible?b.struggling/b.eligible:0)-(a.eligible?a.struggling/a.eligible:0)||b.struggling-a.struggling||a.subject.localeCompare(b.subject,'tr')).slice(0,3);
}
function emojiDist(rows:RecordRow[]):ReportEmoji[]{
 const counts=new Map<string,number>();
 for(const r of rows){if(!r.confidence)continue;counts.set(r.confidence,(counts.get(r.confidence)??0)+1)}
 return codes.filter(c=>(counts.get(c.id)??0)>0).map(c=>({id:c.id,emoji:c.emoji,label:c.label,count:counts.get(c.id)!})).sort((a,b)=>b.count-a.count||a.label.localeCompare(b.label,'tr'));
}
function focusInRange(sessions:FocusSession[]|undefined,start:string,end:string){
 return (sessions??[]).filter(s=>s.day>=start&&s.day<=end).reduce((n,s)=>n+s.milliseconds,0);
}
const validTopic=(x:any)=>obj(x)&&text(x.subject)&&text(x.topic)&&n(x.struggling)&&n(x.eligible)&&x.struggling<=x.eligible;
const validEmoji=(x:any)=>obj(x)&&id(x.id)&&text(x.emoji)&&text(x.label)&&n(x.count)&&x.count>0;
export function validAnalysis(x:any):x is ReportAnalysis{
 return obj(x)&&n(x.focusMilliseconds)&&n(x.activityMilliseconds)&&n(x.questionsSolved)&&Array.isArray(x.topTopics)&&x.topTopics.length<=3&&x.topTopics.every(validTopic)&&Array.isArray(x.emoji)&&x.emoji.length<=20&&x.emoji.every(validEmoji)&&new Set(x.emoji.map((e:ReportEmoji)=>e.id)).size===x.emoji.length;
}
export function reportAnalysis(r:StudentReport):ReportAnalysis{
 if(r.analysis&&validAnalysis(r.analysis))return r.analysis;
 return {
  focusMilliseconds:0,
  activityMilliseconds:r.metrics.milliseconds,
  questionsSolved:r.metrics.unique,
  topTopics:topicHeat([],r.tasks),
  emoji:[]
 };
}
export function buildReport(p:Program,attempts:Attempt[],completions:Completion[],student:string,reportId:string,at:number,focusSessions:FocusSession[]=[]):StudentReport{
 const linked=attempts.filter(a=>a.programId===p.id);
 const dates=new Set<string>();
 for(const a of linked)for(const d of activityDays(a))if(d>=p.start&&d<=p.end)dates.add(d);
 const days=[...dates].sort().map(day=>({day,rows:dailyRecords(linked,day)}));
 const rows=days.flatMap(d=>d.rows);
 const tasks=p.tasks.map(t=>{
  const allowed=new Set(t.questionIds??[]);
  const answered=new Set(rows.filter(r=>r.taskId===t.id&&r.answer&&allowed.has(r.questionId)).map(r=>r.questionId)).size;
  const matching=completions.filter(c=>c.programId===p.id&&c.taskId===t.id).sort((a,b)=>a.at-b.at);
  const c=matching.find(c=>{const day=c.day??localDay(new Date(c.at));return day>=p.start&&day<=p.end});
  const current=taskProgress(p,t,linked,completions);
  return {id:t.id,date:t.date,subject:t.subject,topic:t.topic,title:t.title,kind:t.kind,target:t.kind==='questions'?t.target:0,answered,done:t.kind==='questions'?answered>=t.target:!!c,...(t.kind!=='questions'&&c?{completionAt:c.at}:{}),currentAnswered:t.kind==='questions'?current.count:0,currentDone:current.done,...(t.kind!=='questions'&&matching[0]?{currentCompletionAt:matching[0].at}:{})};
 });
 const m=metrics(rows);
 const analysis:ReportAnalysis={
  focusMilliseconds:focusInRange(focusSessions,p.start,p.end),
  activityMilliseconds:m.milliseconds,
  questionsSolved:m.unique,
  topTopics:topicHeat(rows,tasks),
  emoji:emojiDist(rows)
 };
 return {kind:'duayen-student-report',schema:2,id:reportId,createdAt:at,programId:p.id,programVersion:p.version,title:p.title,coach:p.coach,student,start:p.start,end:p.end,metrics:m,days:days.map(d=>({day:d.day,...metrics(d.rows)})),tasks,analysis};
}
const validMetrics=(x:any)=>obj(x)&&['unique','answered','correct','wrong','unknown','blank','milliseconds'].every(k=>n(x[k]))&&x.unique<=x.answered&&x.correct+x.wrong+x.unknown===x.answered;
export function validReport(r:any):r is StudentReport{
 const valid= obj(r)&&r.kind==='duayen-student-report'&&(r.schema===1||r.schema===2)&&id(r.id)&&id(r.programId)&&n(r.programVersion)&&r.programVersion>0&&n(r.createdAt)&&['title','coach','student'].every(k=>text(r[k]))&&date(r.start)&&date(r.end)&&r.start<=r.end&&validMetrics(r.metrics)&&Array.isArray(r.days)&&r.days.length<=3660&&r.days.every((d:any)=>validMetrics(d)&&date(d.day)&&d.day>=r.start&&d.day<=r.end)&&new Set(r.days.map((d:any)=>d.day)).size===r.days.length&&Array.isArray(r.tasks)&&r.tasks.length<=20000&&new Set(r.tasks.map((t:any)=>t?.id)).size===r.tasks.length&&r.tasks.every((t:any)=>obj(t)&&id(t.id)&&date(t.date)&&t.date>=r.start&&t.date<=r.end&&['subject','topic','title'].every(k=>text(t[k]))&&['questions','video','general'].includes(t.kind)&&n(t.target)&&n(t.answered)&&typeof t.done==='boolean'&&(t.completionAt===undefined||n(t.completionAt))&&(t.kind==='questions'?t.target>0&&t.done===(t.answered>=t.target):t.target===0&&t.answered===0&&t.done===(t.completionAt!==undefined)))&&(r.analysis===undefined||validAnalysis(r.analysis));
 if(!valid)return false;
 if(r.schema===2&&!r.tasks.every((t:any)=>n(t.currentAnswered)&&typeof t.currentDone==='boolean'&&(t.currentCompletionAt===undefined||n(t.currentCompletionAt))&&(t.kind==='questions'?t.currentDone===(t.currentAnswered>=t.target)&&t.currentCompletionAt===undefined:t.currentAnswered===0&&t.currentDone===(t.currentCompletionAt!==undefined))))return false;
 return (['answered','correct','wrong','unknown','blank','milliseconds'] as const).every(k=>r.days.reduce((sum:number,d:any)=>sum+d[k],0)===r.metrics[k])&&r.metrics.unique<=r.days.reduce((sum:number,d:any)=>sum+d.unique,0)&&r.days.every((d:any)=>d.unique<=r.metrics.unique);
}
export async function parseReport(file:Blob):Promise<StudentReport>{
 if(file.size>5*1024*1024)throw Error('Rapor dosyası çok büyük.');
 const r:unknown=JSON.parse(await readFileText(file));
 if(!validReport(r))throw Error('Geçersiz veya desteklenmeyen öğrenci raporu.');
 return r;
}
export function mergeReports(local:StudentReport[],incoming:StudentReport[]){
 const seen=new Set(local.map(r=>r.id));return [...local,...incoming.filter(r=>{if(seen.has(r.id))return false;seen.add(r.id);return true})];
}
