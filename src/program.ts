import {validVideoLibrary,validPersonalVideoTasks,mergeVideoLibrary,mergeVideoTasks,type VideoResource,type PersonalVideoTask} from './videoRecommendations';
import {previewRevision} from './revision';
import {validReport,mergeReports,type StudentReport} from './report';
import type {Bank,Attempt} from './storage';

export type TaskKind='questions'|'video'|'general';
export type Task={id:string,date:string,subject:string,topic:string,title:string,description:string,order:number,kind:TaskKind,target:number,minutes:number,bankId?:string,questionIds?:string[],teacher?:string,url?:string};
export type Program={id:string,version:number,title:string,coach:string,student:string,start:string,end:string,grade:string,exam:string,createdAt:number,tasks:Task[],materials:Bank[]};
export type Completion={programId:string,taskId:string,at:number,source:'student'};
export type ProgramData={drafts:Program[],received:Program[],completions:Completion[],activeId:string|null,role:'student'|'coach';reports?:StudentReport[];videoLibrary?:VideoResource[];personalVideoTasks?:PersonalVideoTask[]};
export const emptyPrograms=():ProgramData=>({drafts:[],received:[],completions:[],activeId:null,role:'student',reports:[],videoLibrary:[],personalVideoTasks:[]});
const obj=(x:any)=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const str=(x:any)=>typeof x==='string';
const id=(x:any)=>str(x)&&x.length>0&&x.length<=200;
const integer=(x:any)=>Number.isSafeInteger(x)&&x>=0;
const date=(x:any)=>str(x)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const distinct=(xs:any[])=>new Set(xs).size===xs.length;
export function youtube(url:string){try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password&&['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(u.hostname)}catch{return false}}
export function validProgram(p:any,strict=true):p is Program{
 if(!obj(p)||!id(p.id)||!integer(p.version)||p.version<1||!['title','coach','student','grade','exam'].every(k=>str(p[k]))||!date(p.start)||!date(p.end)||(strict&&p.start>p.end)||!integer(p.createdAt)||!Array.isArray(p.tasks)||!Array.isArray(p.materials))return false;
 if(strict&&(!p.title.trim()||!p.coach.trim()||!p.tasks.length))return false;
 if(!p.materials.every((b:any)=>obj(b)&&id(b.id)&&str(b.title)&&Array.isArray(b.questions)&&b.questions.length&&b.questions.every((q:any)=>obj(q)&&id(q.id)&&str(q.section)&&integer(q.number)&&Array.isArray(q.labels)&&q.labels.length&&q.labels.every(str)&&Array.isArray(q.images)&&q.images.length&&q.images.every((i:any)=>str(i)&&/^data:image\/(png|jpeg|webp);base64,/.test(i))&&(q.answer===undefined||q.answer===''||q.labels.includes(q.answer)))&&distinct(b.questions.map((q:any)=>q.id)))||!distinct(p.materials.map((b:any)=>b.id)))return false;
 return distinct(p.tasks.map((t:any)=>t?.id))&&p.tasks.every((t:any)=>{
  if(!obj(t)||!id(t.id)||!date(t.date)||!['subject','topic','title','description'].every(k=>str(t[k]))||!integer(t.order)||!integer(t.minutes)||!integer(t.target)||!['questions','video','general'].includes(t.kind))return false;
  if(!strict)return true;
  if(!t.title.trim()||!t.subject.trim()||t.date<p.start||t.date>p.end)return false;
  if(t.kind==='video')return str(t.teacher)&&str(t.url)&&youtube(t.url);
  if(t.kind==='questions'){const b=p.materials.find((b:Bank)=>b.id===t.bankId);return !!b&&Array.isArray(t.questionIds)&&t.questionIds.length>0&&distinct(t.questionIds)&&t.questionIds.every((i:string)=>b.questions.some((q:any)=>q.id===i))&&t.target>0&&t.target<=t.questionIds.length}
  return true;
 });
}
export function validProgramData(d:any):d is ProgramData{
 return obj(d)&&Array.isArray(d.drafts)&&d.drafts.every((p:any)=>validProgram(p,false))&&Array.isArray(d.received)&&d.received.every((p:any)=>validProgram(p))&&Array.isArray(d.completions)&&d.completions.every((c:any)=>obj(c)&&id(c.programId)&&id(c.taskId)&&integer(c.at)&&c.source==='student')&&(d.activeId===null||id(d.activeId))&&['student','coach'].includes(d.role)&&(d.reports===undefined||(Array.isArray(d.reports)&&d.reports.every(validReport)&&distinct(d.reports.map((r:StudentReport)=>r.id))))&&(d.videoLibrary===undefined||validVideoLibrary(d.videoLibrary))&&(d.personalVideoTasks===undefined||validPersonalVideoTasks(d.personalVideoTasks));
}
export function receive(d:ProgramData,p:Program):ProgramData{
 if(!validProgram(p))throw Error('Geçersiz program.');
 const previous=d.received.find(x=>x.id===p.id);
 const revision=previewRevision(previous,p);
 if(revision.status==='conflict')throw Error(revision.reason);
 if(revision.status==='older'||revision.status==='duplicate')return d;
 return {...d,activeId:p.id,received:[...d.received.filter(x=>x.id!==p.id),p]};
}
export function mergePrograms(local:ProgramData,incoming:ProgramData):ProgramData{
 let result={...local,drafts:[...local.drafts,...incoming.drafts.filter(p=>!local.drafts.some(x=>x.id===p.id))]};
 const conflicted=new Set<string>();
 for(const p of incoming.received){const revision=previewRevision(result.received.find(x=>x.id===p.id),p);if(revision.status==='conflict')conflicted.add(p.id);else result=receive(result,p);}
 return {...result,videoLibrary:mergeVideoLibrary(local.videoLibrary??[],incoming.videoLibrary??[]),personalVideoTasks:mergeVideoTasks(local.personalVideoTasks??[],incoming.personalVideoTasks??[]),reports:mergeReports(local.reports??[],incoming.reports??[]),activeId:local.activeId??(result.received.some(p=>p.id===incoming.activeId)?incoming.activeId:result.activeId),completions:[...local.completions,...incoming.completions.filter(c=>!conflicted.has(c.programId)&&!local.completions.some(x=>x.programId===c.programId&&x.taskId===c.taskId))]};
}
export function taskProgress(p:Program,t:Task,attempts:Attempt[],completions:Completion[]){
 const linked=attempts.filter(a=>a.programId===p.id&&a.taskId===t.id);
 const allowed=new Set(t.questionIds??[]);
 const count=new Set(linked.flatMap(a=>a.bank.questions.filter(q=>allowed.has(q.id)&&!!a.answers[q.id]).map(q=>q.id))).size;
 const done=t.kind==='questions'?t.target>0&&count>=t.target:completions.some(c=>c.programId===p.id&&c.taskId===t.id);
 return {count,done,started:done||linked.length>0};
}
