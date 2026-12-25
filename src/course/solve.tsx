import type {ReactNode} from 'react'
import {mutateMany,readMany,type Attempt,type Bank} from '../storage'
import {MathText,Visual} from './MathContent'
import {completeAttempt,createAttempt} from '../attemptLifecycle'
import {patchAttempt} from '../dataMerge'

import {courseInkKey,initialCourseProgress,type CourseProgress} from './progress'

export type CourseItem={
 id:string;num?:number;stem:string;visual?:string|null;answer:string;solution?:string;hint?:string;
 letter?:string;options?:{letter:string;value:string}[]
}
export type CourseSolveRequest={
 key:string;title:string;items:CourseItem[];testId?:string;review?:boolean;before?:string[];after?:string;
 complete:(progress:CourseProgress,finished:boolean)=>void;
}
export function findCourseResult(request:CourseSolveRequest,attempts:readonly Attempt[]){
 const {testId,items}=request
 if(!testId)return undefined
 // The first submission is the source result even if its full set was retried later.
 return attempts.filter(a=>a.finished&&a.bank.questions.length===items.length&&
  items.every((item,i)=>a.bank.questions[i].id===item.id&&a.bank.questions[i].sourceTest===testId))
  .sort((a,b)=>a.finished!-b.finished!||a.id.localeCompare(b.id))[0]
}

export async function loadCourseAttempt(request:CourseSolveRequest,id:string,prompt:boolean):Promise<Attempt>{
 const {key,items,title,testId}=request
 const data=await readMany([key,...items.map(item=>courseInkKey(key,item.id))])
 const progress=data[key] as CourseProgress|undefined
 const questions:Bank['questions']=[]
 const raster=testId?await import('./questionImage'):undefined
 for(const [i,item] of items.entries()){
  const labels=item.options?.map(o=>o.letter)??[]
  if(testId&&(!item.letter||!labels.includes(item.letter)))throw Error('Fasikül testinin cevap anahtarı eksik.')
  const asset=raster&&await raster.courseQuestionImage(item)
  questions.push({
   id:item.id,section:'TYT Matematik',number:i+1,sourceNumber:item.num,sourceTest:testId,
   images:asset?[asset.image]:[],accessibleText:asset?.accessibleText,labels,answer:item.letter,
   solution:item.solution&&raster?.plainMath(item.solution),
  })
 }
 const bank:Bank={id,title,questions}
 const answers:Attempt['answers']={},ink:Attempt['ink']={}
 for(const item of items){
  const saved=progress?.marks?.[item.id],drawings=data[courseInkKey(key,item.id)]
  if(testId&&saved&&item.options?.some(o=>o.letter===saved))answers[item.id]=saved
  else if(testId&&progress?.blanked?.includes(item.id))answers[item.id]=''
  if(Array.isArray(drawings))ink[item.id]=drawings as Attempt['ink'][string]
 }
 const index=testId?Math.max(0,items.findIndex(item=>item.id===progress?.testPositions?.[testId])):0
 return createAttempt(bank,{id,index,answers,ink,start:Date.now(),prompt})
}

export type CourseEdits={marks:Set<string>;ink:Set<string>}

export async function saveCourseAttempt(request:CourseSolveRequest,before:Attempt,after:Attempt,complete?:{step?:string;seen?:string[];submit?:boolean;edits?:CourseEdits}){
 const {key,items,testId}=request
 const changedMarks=testId?items.filter(q=>(complete?.edits?.marks.has(q.id)??(before.answers[q.id]!==after.answers[q.id]))):[]
 const changedInk=items.filter(q=>complete?.edits?.ink.has(q.id)??(before.ink[q.id]!==after.ink[q.id]))
 const moved=before.index!==after.index
 if(!complete&&!moved&&!changedMarks.length&&!changedInk.length)return
 const finished=testId&&complete?.submit?Date.now():undefined
 return mutateMany(finished?[key,'attempts']:[key],values=>{
  let progress=(values[key] as CourseProgress|undefined)??initialCourseProgress
  const latest=(values.attempts??[]) as Attempt[]
  if(testId&&progress.submitted.includes(testId)){
   return {values:{},result:{progress,attempts:finished?latest:undefined,attempt:findCourseResult(request,latest)}}
  }
  const next:Record<string,unknown>={}
  if(changedMarks.length||moved||complete){
   const marks={...progress.marks},blanked=new Set(progress.blanked??[])
   for(const q of changedMarks){
    marks[q.id]=after.answers[q.id]??''
    if(after.answers[q.id]==='')blanked.add(q.id)
    else blanked.delete(q.id)
   }
   progress={...progress,marks,
    step:complete?.step??progress.step,seen:[...new Set([...progress.seen,...(complete?.seen??[])])],
    submitted:testId&&complete?.submit?[...new Set([...progress.submitted,testId])]:progress.submitted}
   if(blanked.size)progress.blanked=[...blanked]
   else delete progress.blanked
   if(testId&&(moved||complete))progress.testPositions={...progress.testPositions,[testId]:items[after.index].id}
   next[key]=progress
  }
  for(const q of changedInk)next[courseInkKey(key,q.id)]=after.ink[q.id]??[]
  const attempt=finished?completeAttempt(after,finished):undefined
  const attempts=attempt?patchAttempt(undefined,attempt,latest):undefined
  if(attempts)next.attempts=attempts
  return {values:next,result:{progress,attempts,attempt}}
 })
}

export function CourseQuestion({item}:{item:CourseItem}):ReactNode{
 return <div className="course-exam-question"><p><MathText text={item.stem}/></p><Visual code={item.visual}/>
  {!!item.options?.length&&<ol className="course-exam-choices">{item.options.map(option=><li key={option.letter}><b>{option.letter}</b><MathText text={option.value}/></li>)}</ol>}
 </div>
}

export function CourseQuestionHelp({item,reveal,show}:{item:CourseItem;reveal:number;show:()=>void}){
 return <div className="course-exam-help">
  {reveal>0&&<div role="status" className="course-exam-explanation">{reveal===1&&item.hint?<><b>İpucu </b><MathText text={item.hint}/></>:<><b>Çözüm </b><MathText text={item.answer}/>{item.solution&&<p><MathText text={item.solution}/></p>}</>}</div>}
  {reveal<2&&<button type="button" onClick={show}>{item.hint&&reveal===0?'İpucu':'Çözümü gör'}</button>}
 </div>
}
