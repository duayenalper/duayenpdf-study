import type {Attempt} from './storage';
import type {Program,ProgramData,Task} from './program';
import {taskProgress} from './taskProgress';

export const studyIntents={
 routine:'Düzen kurmak',
 review:'Yanlışları tekrar etmek',
 plan:'Planı takip etmek'
} as const;
export type StudyIntent=keyof typeof studyIntents;
export type StudyIntentPreference={version:1;value:StudyIntent|null};
export function validStudyIntent(value:unknown):value is StudyIntentPreference{
 const item=value as StudyIntentPreference|undefined;
 return item?.version===1&&(item.value===null||typeof item.value==='string'&&Object.prototype.hasOwnProperty.call(studyIntents,item.value));
}

export type TodayChoice=
 | {kind:'resume';attempt:Attempt}
 | {kind:'task';program:Program;task:Task}
 | {kind:'review'|'review-result'|'library'|'add'};

type Input={
 attempts:Attempt[];programs:ProgramData;day:string;now:number;
 hasBook:boolean|undefined;reviewDue:boolean;reviewFinished:boolean;
};

export function selectToday({attempts,programs,day,now,hasBook,reviewDue,reviewFinished}:Input){
 const unfinished=attempts.filter(a=>!a.finished&&(a.end===null||a.end>now));
 const resumable=unfinished.find(a=>a.end!==null)??unfinished[0];
 const program=programs.received.find(p=>p.id===programs.activeId);
 const tasks=program?.tasks.filter(t=>t.date===day).sort((a,b)=>a.order-b.order)??[];
 const progress=program?tasks.map(task=>({task,done:taskProgress(program,task,attempts,programs.completions).done})):[];
 const runnable:TodayChoice[]=program?progress.flatMap(({task,done})=>{
  if(done||task.kind==='video')return [];
  if(task.kind==='questions'&&(
   unfinished.some(attempt=>attempt.programId===program.id&&attempt.taskId===task.id)||
   !program.materials.find(bank=>bank.id===task.bankId)?.questions.some(q=>task.questionIds?.includes(q.id))
  ))return [];
  return [{kind:'task' as const,program,task}];
 }):[];
 const resume:TodayChoice|undefined=resumable?{kind:'resume',attempt:resumable}:undefined;
 const review:TodayChoice|undefined=reviewDue?{kind:'review'}:reviewFinished?{kind:'review-result'}:undefined;
 const main:TodayChoice=resume??runnable[0]??(reviewDue?review:undefined)??{kind:hasBook?'library':'add'};
 // Keep the one daily set reachable alongside the highest-priority work.
 const secondary:TodayChoice[]=[
  ...(review&&review!==main?[review]:[]),
  ...unfinished.filter(a=>a!==resumable).map(attempt=>({kind:'resume' as const,attempt})),
  ...runnable.filter(task=>task!==main)
 ].slice(0,2);
 return {main,secondary,resumable,firstVisit:hasBook===false&&!program&&attempts.length===0,
  plan:program?{title:program.title,total:tasks.length,done:progress.filter(row=>row.done).length}:undefined};
}
