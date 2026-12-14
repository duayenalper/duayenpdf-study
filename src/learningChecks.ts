import {codeOf,localDay,outcome,type Entry} from './learning'
import type {Attempt,QuestionReflection} from './storage'

export function reflect(old:QuestionReflection|undefined,patch:QuestionReflection,now:number){
 const next={...old,...patch}
 if(next.understanding!=='understood')delete next.understoodAt
 else if(old?.understanding!=='understood')next.understoodAt=now
 return next
}

export function firstMark(a:Attempt,id:string,answer:string,at:number){
 if(a.firstMarks?.[id]||a.checked?.[id]||id in a.answers||a.finished)return a.firstMarks
 return {...a.firstMarks,[id]:{answer,at}}
}

export function verification(origin:Entry,check?:Entry){
 const {a,q}=origin
 if(!q.answer)return 'Doğrulanamıyor'
 if(!check)return a.reflections?.[q.id]?.understanding==='understood'?'Kontrol edilmedi':'İnceleme bekliyor'
 const next=check.a,mark=next.firstMarks?.[q.id]
 if(next.id===a.id||!next.finished||!a.finished||next.start<a.finished||check.q.id!==q.id||
    check.q.answer!==q.answer||!next.answers[q.id])return 'Doğrulanamıyor'
 if(outcome(next,check.q)==='Yanlış')return 'Yeniden yanlış'
 if(!mark||mark.answer!==q.answer||mark.at<next.start||mark.at>next.finished||
    codeOf(next,check.q)?.id!=='sure')return 'Doğrulanamıyor'
 const declaration=a.reflections?.[q.id]
 const baseline=declaration?.understanding==='understood'?declaration.understoodAt:a.finished
 return baseline&&localDay(new Date(mark.at))>localDay(new Date(Math.max(baseline,a.finished)))?
  'Gecikmeli tekrarda doğru':'Tekrarda doğru'
}

// One cohort per question. An undated legacy declaration needs an explicit
// link to establish that a check happened after the declaration.
export function learningChecks(index:Map<string,Entry[]>){
 const result=[]
 for(const entries of index.values()){
  let origin:Entry|undefined
  for(const e of entries){
   const r=e.a.reflections?.[e.q.id]
   if(r?.understanding!=='understood')continue
   if(!origin||(r.understoodAt??0)>(origin.a.reflections?.[e.q.id]?.understoodAt??0))origin=e
  }
  if(!origin)continue
  const {a,q}=origin,at=a.reflections?.[q.id]?.understoodAt
  const check=entries.find(e=>e.a.id!==a.id&&e.a.start>=a.finished!&&
    (at!==undefined?e.a.start>=at:e.a.checkOf?.[q.id]===a.id))
  const state=verification(origin,check)
  const source=entries.find(e=>!e.a.dailyDay&&e.a.bank.title!=='Defterim')?.a.bank.title
  result.push({origin,check,state,source,success:state==='Tekrarda doğru'||state==='Gecikmeli tekrarda doğru'})
 }
 return result
}
export type LearningCheck=ReturnType<typeof learningChecks>[number]
export function checkGroups(items:LearningCheck[]){
 return [
  {label:'Anladım dediğin',items},
  {label:'Kontrol ettiğin',items:items.filter(x=>x.check)},
  {label:'Yardımsız doğru',items:items.filter(x=>x.success)},
  {label:'Yeniden yanlış',items:items.filter(x=>x.state==='Yeniden yanlış')},
  {label:'Kontrol bekleyen',items:items.filter(x=>x.state==='Kontrol edilmedi')},
  {label:'Doğrulanamıyor',items:items.filter(x=>x.state==='Doğrulanamıyor')}
 ]
}
