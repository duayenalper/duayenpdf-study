import type {Attempt,Question} from './storage';
import type {ProgramData} from './program';
import {codeOf,latestQuestions,outcome} from './learning';

export type Topic={subject:string;topic:string};
export type TopicStats=Topic&{total:number;correct:number;wrong:number;blank:number;unknown:number;missingKey:number;uncertainCorrect:number;confidentWrong:number;eligible:number;struggling:number};
export type CoachQuestion=Topic&{questionId:string;attemptId:string;bankTitle:string;number:number;note:string;state:'open'|'resolved';createdAt:number;updatedAt:number};
const fallback='Konu belirtilmemiş';
export function topicFor(a:Attempt,q:Question,programs?:ProgramData):Topic{
 const p=programs?.received.find(p=>p.id===a.programId)??programs?.drafts.find(p=>p.id===a.programId);
 const t=p?.tasks.find(t=>t.id===a.taskId);
 return {subject:t?.subject.trim()||q.section.trim()||'Ders belirtilmemiş',topic:q.objective?.trim()||t?.topic.trim()||fallback};
}
// Daily retests and standalone copies can lack task metadata; retain the last explicit topic.
export function topicIndex(attempts:Attempt[],programs?:ProgramData){
 const known=new Map<string,Topic>();
 for(const a of [...attempts].sort((a,b)=>(a.finished??a.start)-(b.finished??b.start)||a.id.localeCompare(b.id))){
  for(const q of a.bank.questions){const t=topicFor(a,q,programs);if(t.topic!==fallback||!known.has(q.id))known.set(q.id,t)}
 }
 return known;
}
export function buildTopicStats(attempts:Attempt[],programs?:ProgramData):TopicStats[]{
 const topics=topicIndex(attempts.filter(a=>a.finished),programs),groups=new Map<string,TopicStats>();
 for(const {a,q} of latestQuestions(attempts)){
  const t=topicFor(a,q,programs),topic=t.topic===fallback?topics.get(q.id)??t:t;
  const key=JSON.stringify([topic.subject,topic.topic]);
  let s=groups.get(key);
  if(!s){s={...topic,total:0,correct:0,wrong:0,blank:0,unknown:0,missingKey:0,uncertainCorrect:0,confidentWrong:0,eligible:0,struggling:0};groups.set(key,s)}
  const value=outcome(a,q),code=codeOf(a,q)?.id;
  s.total++;
  if(value==='Doğru')s.correct++;else if(value==='Yanlış')s.wrong++;else if(value==='Boş')s.blank++;else s.unknown++;
  if(!q.answer){s.missingKey++;continue}
  s.eligible++;
  const uncertain=value==='Doğru'&&(code==='guess'||code==='unsure');
  if(uncertain)s.uncertainCorrect++;
  if(value==='Yanlış'&&code==='sure')s.confidentWrong++;
  if(value==='Yanlış'||value==='Boş'||uncertain)s.struggling++;
 }
 return [...groups.values()].sort((a,b)=>(b.eligible?b.struggling/b.eligible:-1)-(a.eligible?a.struggling/a.eligible:-1)||b.eligible-a.eligible||a.subject.localeCompare(b.subject,'tr')||a.topic.localeCompare(b.topic,'tr'));
}
export function struggleHeat(s:Pick<TopicStats,'eligible'|'struggling'>):'none'|'low'|'mid'|'high'{
 if(!s.eligible)return 'none';
 const ratio=s.struggling/s.eligible;
 return ratio>=2/3?'high':ratio>=1/3?'mid':'low';
}
export function entriesForTopic(attempts:Attempt[],programs:ProgramData|undefined,subject:string,topic:string){
 const topics=topicIndex(attempts.filter(a=>a.finished),programs);
 return latestQuestions(attempts).filter(({a,q})=>{
  const t=topicFor(a,q,programs),resolved=t.topic===fallback?topics.get(q.id)??t:t;
  return resolved.subject===subject&&resolved.topic===topic;
 });
}
export function markQuestion(list:CoachQuestion[],a:Attempt,q:Question,topic:Topic,at:number):CoachQuestion[]{
 const old=list.find(x=>x.questionId===q.id);
 if(old?.state==='open')return list;
 const marker:CoachQuestion={questionId:q.id,attemptId:a.id,bankTitle:a.bank.title,number:q.number,...topic,note:old?.note??'',state:'open',createdAt:old?.createdAt??at,updatedAt:Math.max(old?.updatedAt??at,at)};
 return [...list.filter(x=>x.questionId!==q.id),marker];
}
export function editCoachQuestion(list:CoachQuestion[],id:string,patch:Partial<Pick<CoachQuestion,'note'|'state'>>,at:number){
 return list.map(x=>x.questionId===id?{...x,...patch,updatedAt:Math.max(x.updatedAt,at)}:x);
}
const str=(x:any)=>typeof x==='string'&&x.length<=10000;
const id=(x:any)=>str(x)&&x.length>0&&x.length<=200;
const n=(x:any)=>Number.isSafeInteger(x)&&x>=0;
export function validCoachQuestions(v:any):v is CoachQuestion[]{
 return Array.isArray(v)&&v.length<=50000&&v.every(x=>x&&typeof x==='object'&&id(x.questionId)&&id(x.attemptId)&&str(x.bankTitle)&&str(x.subject)&&str(x.topic)&&str(x.note)&&x.note.length<=2000&&n(x.number)&&n(x.createdAt)&&n(x.updatedAt)&&x.updatedAt>=x.createdAt&&['open','resolved'].includes(x.state))&&new Set(v.map(x=>x.questionId)).size===v.length;
}
export function mergeCoachQuestions(local:CoachQuestion[],incoming:CoachQuestion[]){
 const seen=new Set(local.map(x=>x.questionId));return [...local,...incoming.filter(x=>!seen.has(x.questionId))];
}
