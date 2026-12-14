import type {Attempt} from './storage'
import {type Entry,codeOf,outcome,submitted} from './learning'

// Keep references only. The notebook itself omits confident correct answers.
export function historyIndex(attempts:Attempt[]){
 const index=new Map<string,Entry[]>()
 const finished=attempts.filter(a=>a.finished).sort((a,b)=>b.finished!-a.finished!||b.id.localeCompare(a.id))
 for(const a of finished)for(const q of a.bank.questions){
  if(!submitted(a,q))continue
  let list=index.get(q.id)
  if(!list){list=[];index.set(q.id,list)}
  list.push({a,q})
 }
 return index
}

export function describeAttempt({a,q}:Entry){
 const answer=a.answers[q.id],flag=codeOf(a,q),reflection=a.reflections?.[q.id]
 const days=a.activity?.[q.id]?.days??{}
 // The stored timestamp is the first mark of that day, not a final edit time.
 const stamp=Object.values(days).reduce((latest,d)=>
  (d.answer||'')===answer&&d.timestamp>=a.start&&d.timestamp<=a.finished!?
   Math.max(latest,d.timestamp):latest,0)
 const duration=a.times[q.id]
 return {
  id:a.id,finished:a.finished!,stamp:stamp||undefined,
  source:a.dailyDay||a.bank.title==='Defterim'?undefined:a.bank.title,
  number:q.sourceNumber??q.number,answer,key:q.answer,result:outcome(a,q),
  confidence:answer&&flag?.answered?flag.label:undefined,
  blankReason:!answer&&flag&&['time','unknown','unsure'].includes(flag.id)?
   flag.id==='time'?'Süre yetmedi':flag.label:undefined,
  duration:Number.isFinite(duration)&&duration>=0?duration:undefined,
  understoodAt:reflection?.understoodAt,reason:reflection?.reason,understanding:reflection?.understanding
 }
}

export function historySummary(history:ReturnType<typeof describeAttempt>[]){
 const answered=history.filter(h=>h.answer)
 const timed=answered.filter(h=>h.duration!==undefined)
 return {count:answered.length,wrong:answered.filter(h=>h.result==='Yanlış').length,
  last:answered[0]?.result,firstTime:timed.at(-1)?.duration,lastTime:timed[0]?.duration,timed:timed.length}
}
