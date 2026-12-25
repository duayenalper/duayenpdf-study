import type {ReactNode} from 'react'
import {mutateMany,readMany,type Attempt,type Bank,type Stroke} from '../storage'
import {MathText,Visual} from './MathContent'
import {localDay} from '../learning'

export type CourseProgress={step:string;seen:string[];marks:Record<string,string>;submitted:string[]}
export type CourseItem={
 id:string;num?:number;stem:string;visual?:string|null;answer:string;solution?:string;hint?:string;
 letter?:string;options?:{letter:string;value:string}[]
}
export type CourseSolveRequest={
 key:string;title:string;items:CourseItem[];testId?:string;before?:string[];after?:string;
 complete:(progress:CourseProgress,finished:boolean)=>void;
}
export const initialCourseProgress:CourseProgress={step:'formulas',seen:[],marks:{},submitted:[]}
const inkKey=(key:string,id:string)=>key+':ink:'+id

export async function loadCourseAttempt(request:CourseSolveRequest,id:string,prompt:boolean):Promise<Attempt>{
 const {key,items,title,testId}=request
 const data=await readMany([key,...items.map(item=>inkKey(key,item.id))])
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
  const saved=progress?.marks?.[item.id],drawings=data[inkKey(key,item.id)]
  if(testId&&saved&&item.options?.some(o=>o.letter===saved))answers[item.id]=saved
  if(Array.isArray(drawings))ink[item.id]=drawings as Stroke[]
 }
 return {id,bank,index:0,answers,ink,flags:{},times:{},start:Date.now(),end:null,prompt,feedback:'end'}
}

export type CourseEdits={marks:Set<string>;ink:Set<string>}

export async function saveCourseAttempt(request:CourseSolveRequest,before:Attempt,after:Attempt,complete?:{step?:string;seen?:string[];submit?:boolean;edits?:CourseEdits}){
 const {key,items,testId}=request
 const changedMarks=testId?items.filter(q=>(complete?.edits?.marks.has(q.id)??(before.answers[q.id]!==after.answers[q.id]))):[]
 const changedInk=items.filter(q=>complete?.edits?.ink.has(q.id)??(before.ink[q.id]!==after.ink[q.id]))
 if(!complete&&!changedMarks.length&&!changedInk.length)return
 const finished=testId&&complete?.submit?Date.now():undefined
 return mutateMany(finished?[key,'attempts']:[key],values=>{
  let progress=(values[key] as CourseProgress|undefined)??initialCourseProgress
  const next:Record<string,unknown>={}
  if(changedMarks.length||complete){
   const marks={...progress.marks}
   for(const q of changedMarks){
    if(after.answers[q.id])marks[q.id]=after.answers[q.id]
    else delete marks[q.id]
   }
   progress={...progress,marks,
    step:complete?.step??progress.step,seen:[...new Set([...progress.seen,...(complete?.seen??[])])],
    submitted:testId&&complete?.submit?[...new Set([...progress.submitted,testId])]:progress.submitted}
   next[key]=progress
  }
  for(const q of changedInk)next[inkKey(key,q.id)]=after.ink[q.id]??[]
  let attempts:Attempt[]|undefined
  if(finished){
   const latest=(values.attempts??[]) as Attempt[]
   const attempt:Attempt={...after,finished,reviewedDay:localDay(new Date(finished))}
   attempts=latest.some(row=>row.id===attempt.id)?latest:[attempt,...latest]
   next.attempts=attempts
  }
  return {values:next,result:{progress,attempts}}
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
