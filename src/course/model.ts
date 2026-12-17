import {read,save} from '../storage'
import type {StudyTrackId} from '../studyTrack'

export const subjects=['Matematik','Türkçe','Fizik','Kimya','Biyoloji','Tarih','Coğrafya','Felsefe','Din Kültürü','Edebiyat'] as const
// Unset profiles may preview YKS without changing their focus labels.
export function offersCourse(track:StudyTrackId){return !track||track==='yks'}
export type Panel={text:string[],formula?:string,table?:string[][],height?:number,figure?:string,caption?:string,note?:string[]}
export type Step=Panel & {number?:number,answer?:Panel,choices?:string[]}
export type Part={title:string,steps:Step[]}
export type Position={part:number,step:number}
export type Progress=Position & {done:number[],seen:string[]}
export const key='course:yks:tyt:math:tk:v1'
export const id=({part,step}:Position)=>part+'-'+step
export const initial:Progress={part:0,step:0,done:[],seen:[]}
export async function restore(parts:Part[]){
 const p=await read<Progress>(key)
 if(!p||!Number.isInteger(p.part)||!Number.isInteger(p.step)||!parts[p.part]?.steps[p.step]||!Array.isArray(p.done)||!Array.isArray(p.seen))return initial
 return p
}
export function advance(parts:Part[],p:Progress):Progress{
 const last=p.step===parts[p.part].steps.length-1
 const seen=Array.from(new Set([...p.seen,id(p)]))
 const done=parts[p.part].steps.every((_,step)=>seen.includes(id({part:p.part,step})))?
  Array.from(new Set([...p.done,p.part])):p.done
 const next=last?(parts[p.part+1]?{part:p.part+1,step:0}:{part:p.part,step:0}):{part:p.part,step:p.step+1}
 return {...next,seen,done}
}
export const remember=(p:Progress)=>save(key,p)
