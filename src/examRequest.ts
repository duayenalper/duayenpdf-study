import type {Row} from './learning'
import type {Attempt} from './storage'
import type {ProgramData} from './program'
import {localDay} from './learning'
import {topicIndex} from './insights'
import {validReview} from './spacedRepetition'

// Set only after the service address has been confirmed.
export const requestRecipient:string=''
export const requestTitle='Duayen Study – Özel Deneme Talebi'
export const groupNames=['Yanlışlarım','Boşlarım','Şüpheli doğrularım']
export type Item=Row & {subject:string;topic:string;source:string;sourceId:string}

// records() has already applied latest submitted attempt, reviewGroup and isOpen
// across the whole history. Never reconstruct this from a filtered subset.
export function requestPool(rows:Row[],attempts:Attempt[],programs?:ProgramData):Item[]{
 const completed=attempts.filter(a=>a.finished)
 const topics=topicIndex(completed,programs)
 return rows.filter(r=>r.current&&validReview(r)).map(r=>{
  const {subject,topic}=topics.get(r.q.id)!
  return {...r,subject,topic:topic==='Konu belirtilmemiş'?'':topic,
   source:r.origin?.trim()||'',sourceId:r.originId||''}
 })
}

export function filterPool(pool:Item[],subjects:string[],days:number,source:string,today:string){
 const from=new Date(today+'T12:00:00')
 from.setDate(from.getDate()-days+1)
 const first=localDay(from)
 return pool.filter(r=>(!days||(r.day>=first&&r.day<=today))&&
  (!source||r.sourceId===source)&&(!subjects.length||subjects.includes(r.subject)))
}

export function summary(items:Item[]){
 const counts=[0,0,0],courses=new Map<string,number>()
 for(const r of items){
  counts[r.group]++
  courses.set(r.subject,(courses.get(r.subject)??0)+1)
 }
 const subjects=[...courses].map(([name,n])=>name+' '+n)
 const groups=counts.map((n,i)=>n+' '+['yanlış','boş','şüpheli doğru'][i]).join(' · ')
 return {counts,subjects,groups}
}

export function requestText(items:Item[],length:string,difficulty:string,note:string){
 const {counts,subjects}=summary(items)
 return ['Merhaba,','','Duayen Study üzerinden seçtiğim sorular doğrultusunda bana özel bir deneme hazırlanmasını talep ediyorum.','',
  'Kaynak soru sayısı: '+items.length,'Dersler: '+subjects.join(', '),
  'Yanlış: '+counts[0],'Boş: '+counts[1],'Şüpheli doğru: '+counts[2],'',
  'İstenen soru sayısı: '+length,'İstenen zorluk: '+difficulty,
  ...(note.trim()?['','Ek açıklama:',note.trim().slice(0,500)]:[]),
  '','Kaynak soru dosyasını ekte iletiyorum.','','Teşekkürler.'].join('\n')
}
export function requestMail(body:string,recipient=requestRecipient){
 if(!/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(recipient))return ''
 return 'mailto:'+recipient+'?subject='+encodeURIComponent(requestTitle)+'&body='+encodeURIComponent(body)
}
