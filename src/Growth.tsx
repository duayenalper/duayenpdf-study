import React,{useMemo} from 'react'
import {ArrowRight,BookOpen,ChevronDown,ChevronRight,Clock3,RotateCcw,Search} from 'lucide-react'
import type {Attempt,Question} from './storage'
import type {ProgramData} from './program'
import {historyIndex} from './questionHistory'
import {checkGroups,learningChecks} from './learningChecks'
import {Sheet,type Row} from './Study'
import {topicIndex} from './insights'
import {codeOf,localDay,submitted,outcome} from './learning'
import {FocusHistory} from './FocusHistory'
import type {FocusSession} from './focusSessions'
import {StudyCalendar} from './StudyCalendarView'
import {TopicEvidence} from './TopicEvidenceView'
import {WeeklyReport} from './WeeklyReportView'
import {weekDays} from './studyCalendar'
import './growth.css'

export const defaultGrowth={tab:0,period:1,query:'',subject:'',topic:''}
type State=typeof defaultGrowth
type Props={
 calendar:Omit<React.ComponentProps<typeof StudyCalendar>,'day'|'renderDay'>
 attempts:Attempt[];rows:Row[];programs:ProgramData;day:string;sessions:FocusSession[]
 now:number;weeklyNext:React.ComponentProps<typeof WeeklyReport>['next']
 state:State;setState:React.Dispatch<React.SetStateAction<State>>
 retry:(qs:Question[])=>void;open:(a:Attempt)=>void;library:()=>void;report:React.ReactNode
}
type Entry={a:Attempt;q:Question}
const groups=['Doğru','Yanlış','Boş','Anahtarsız']
function counts(items:Entry[]){
 const n=[0,0,0,0]
 for(const {a,q} of items){
  const result=outcome(a,q)
  const index=result==='Anahtar yok'?3:groups.indexOf(result)
  if(index>=0)n[index]++
 }
 return n
}
function duration(ms:number){
 const s=Math.floor(ms/1000)
 return s>=3600?Math.floor(s/3600)+' sa '+Math.floor(s/60)%60+' dk':s>=60?Math.floor(s/60)+' dk':s+' sn'
}
function summary(pool:Attempt[],programs:ProgramData,rows:Row[],all:Attempt[]){
 const known=topicIndex(all,programs)
 const pending=new Set(rows.filter(r=>r.current).map(r=>r.id))
 const latest=new Map<string,Entry>(),days=new Map<string,Set<string>>()
 let ms=0
 for(const a of pool){
  const day=localDay(new Date(a.finished!))
  if(!days.has(day))days.set(day,new Set())
  for(const q of a.bank.questions){
   ms+=a.times[q.id]||0
   if(!submitted(a,q))continue
   days.get(day)!.add(q.id)
   if(!latest.has(q.id))latest.set(q.id,{a,q})
  }
 }
 const topics=new Map<string,{id:string;subject:string;name:string;items:Entry[];review:Question[]}>()
 for(const entry of latest.values()){
  const {a,q}=entry
  const meta=known.get(q.id)!
  const name=meta.topic==='Konu belirtilmemiş'?meta.subject:meta.topic
  const id=JSON.stringify([meta.subject,name])
  if(!topics.has(id))topics.set(id,{id,subject:meta.subject,name,items:[],review:[]})
  const topic=topics.get(id)!
  topic.items.push(entry)
  if(pending.has(a.id+'/'+q.id))topic.review.push(q)
 }
 return {days,ms,n:counts([...latest.values()]),total:latest.size,
  topics:[...topics.values()].sort((a,b)=>b.review.length-a.review.length||b.items.length-a.items.length||a.name.localeCompare(b.name,'tr'))}
}
function Breakdown({n}:{n:number[]}){
 return <div className="g-counts">{n.map((v,i)=>i===3&&!v?null:<div key={i} data-grade={groups[i]}><b>{v}</b>{groups[i]}</div>)}</div>
}
function Sessions({pool,open,showDate=true}:{pool:Attempt[];open:Props['open'];showDate?:boolean}){
 return <div className="g-panel g-sessions">{pool.map(a=>{
  const n=counts(a.bank.questions.map(q=>({a,q})))
  return <button key={a.id} className="solve-history-item" onClick={()=>open(a)}>
   <span><strong>{a.bank.title}</strong>{showDate&&<small>{new Date(a.finished!).toLocaleString('tr-TR',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})}</small>}</span>
   <span className="g-result">{n.map((v,i)=>i===3&&!v?null:<span key={i} data-grade={groups[i]} aria-label={v+' '+groups[i]}>{v}{['D','Y','B','?'][i]}</span>)}</span><ChevronRight/>
  </button>
 })}</div>
}
function CheckSummary({attempts}:{attempts:Attempt[]}){
 const groups=useMemo(()=>{
  const checks=learningChecks(historyIndex(attempts))
  return [...checkGroups(checks),{label:'Gecikmeli tekrarda doğru',items:checks.filter(item=>item.state==='Gecikmeli tekrarda doğru')}]
 },[attempts])
 const [selected,select]=React.useState<number>()
 if(!groups[0].items.length)return null
 const group=selected===undefined?undefined:groups[selected]
 return <section className="g-panel repeat-report">
  <div className="g-head"><h2>Tekrar başarım</h2><small>Tüm zamanlar</small></div>
  <small>Her soru son “Anladım” işaretinden sonraki son kontrolüyle bir kez sayılır.</small>
  {groups.map(({label,items},i)=>i>=5&&!items.length?null:
   <button key={label} className="repeat-count" disabled={!items.length} onClick={()=>select(i)}>
    <span>{label}</span><b>{items.length}</b><ChevronRight aria-hidden/>
   </button>)}
  <small>Yardımsız doğru için ilk cevabın doğru ve “Eminim” olmalı. Gecikmeli doğrular bu sayıya dahildir. Bu sonuç tek başına konu hâkimiyetini göstermez.</small>
  {group&&<Sheet title={group.label} close={()=>select(undefined)}>
   {group.items.map(({origin,check,state,source})=><details key={origin.q.id} className="check-detail">
    <summary>{source||origin.q.section} · Soru {origin.q.sourceNumber??origin.q.number}<small>{state}</small></summary>
    {origin.q.images.map((src,i)=><img key={i} loading="lazy" src={src} alt={'Soru bölümü '+(i+1)}/>)}
    <small>Anladım kaydı · {outcome(origin.a,origin.q)}</small>
    {check&&<small>Son kontrol · {new Date(check.a.finished!).toLocaleDateString('tr')} · {outcome(check.a,check.q)} · {codeOf(check.a,check.q)?.label||'—'}</small>}
   </details>)}
  </Sheet>}
 </section>
}

export function Growth({calendar,attempts,rows,programs,day,now,weeklyNext,sessions,state,setState,retry,open,library,report}:Props){
 const {tab,period,query,subject,topic}=state
 const [weeklyOpen,setWeeklyOpen]=React.useState(false)
 const update=(patch:Partial<State>)=>setState(v=>({...v,...patch}))
 const week=weekDays(day)
 const from=[day,week[0],day.slice(0,8)+'01',''][period]
 const completed=useMemo(()=>attempts.filter(a=>a.finished).sort((a,b)=>b.finished!-a.finished!||b.id.localeCompare(a.id)),[attempts])
 const pool=useMemo(()=>completed.filter(a=>localDay(new Date(a.finished!))>=from),[completed,from])
 const {topics,n,total,days,ms}=useMemo(()=>summary(pool,programs,rows,completed),[pool,programs,rows,completed])
 const focus=sessions.filter(x=>x.day>=from)
 const best=topics[0]
 const max=Math.max(1,...week.map(d=>days.get(d)?.size||0))
 const subjects=[...new Set(pool.flatMap(a=>a.bank.questions.map(q=>q.section)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'tr'))
 const matches=pool.filter(a=>(!subject||a.bank.questions.some(q=>q.section===subject))&&
  [a.bank.title,...a.bank.questions.map(q=>q.section)].some(x=>x.toLocaleLowerCase('tr').includes(query.trim().toLocaleLowerCase('tr'))))
 const empty=<section className="g-panel g-empty"><BookOpen/><h2>{completed.length?'Bu dönemde kayıt yok':'İlk çalışmanı tamamla'}</h2>
 <p>{completed.length?'Diğer tarihlerdeki sonuçlarına bakabilirsin.':'Testini bitirdiğinde sonuçların ve tekrar önerilerin burada görünecek.'}</p>
 {completed.length||tab!==0||!weeklyOpen||weeklyNext.label!=='Kitaplığı aç'?<button onClick={()=>completed.length?update({period:3,subject:'',query:''}):library()}>{completed.length?'Tüm zamanı göster':'Kitaplığı aç'}<ArrowRight/></button>:null}</section>
 return <div className="growth">
 <div className="g-title"><h1>Gelişim</h1>
 <select aria-label="Dönem" value={period} onChange={e=>update({period:+e.target.value,subject:'',query:'',topic:''})}>
 {['Bugün','Bu hafta','Bu ay','Tüm zamanlar'].map((x,i)=><option key={x} value={i}>{x}</option>)}</select></div>
 <div className="note-tabs" role="group" aria-label="Gelişim bölümleri">{['Genel bakış','Konular','Geçmiş'].map((x,i)=><button key={x} aria-pressed={i===tab} onClick={()=>update({tab:i})}>{x}</button>)}</div>
 {tab===0&&<WeeklyReport calendar={calendar.data} goal={calendar.goal} day={day} now={now} next={weeklyNext} open={weeklyOpen} setOpen={setWeeklyOpen}/>}
 {!pool.length?<>{empty}{tab===0&&<CheckSummary attempts={completed}/>}</>:tab===0?<>
 <section className="g-panel g-overview">
 <div className="g-head"><h2>{total} farklı soru</h2><small><Clock3/>{duration(ms)} soru süresi</small></div>
 {total>0?<><div className="g-bar" aria-hidden="true">{n.map((v,i)=>v?<i key={i} data-grade={groups[i]} style={{flex:v}}/>:null)}</div>
 <Breakdown n={n}/><small>Her sorunun son yanıtı sayılır.</small></>:<p>Bu dönemde işaretlenmiş soru yok.</p>}
 </section>
 <CheckSummary attempts={completed}/>
 {!!best?.review.length&&<section className="insight g-panel">
 <div><small>Önce bunu tekrarla</small><h2>{best.name}</h2><span>{best.subject!==best.name?best.subject+' · ':''}{best.review.length} soru bekliyor</span></div>
 <button onClick={()=>retry(best.review.slice(0,5))}>{Math.min(5,best.review.length)} soru çöz <ArrowRight/></button>
 </section>}
 {period===1&&!!total&&<section className="g-panel g-week"><div className="g-head"><h2>Günlük soru sayısı</h2><small>{week.filter(d=>days.get(d)?.size).length} kayıtlı gün</small></div>
 <div className="g-chart">{week.map((d,i)=>{
  const value=days.get(d)?.size||0
  return <div key={d} aria-current={d===day?'date':undefined}><b>{d>day?'–':value}</b><div><i style={{height:value/max*100+'%'}}/></div>{['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'][i]}</div>
 })}</div></section>}
 <div className="g-head"><h2>Son çalışmalar</h2><button onClick={()=>update({tab:2,subject:'',query:''})}>Tümünü gör <ChevronRight/></button></div>
 <Sessions pool={pool.slice(0,2)} open={open}/>
 </>:tab===1?<div className="g-topics">
 <p>Tekrar bekleyen soruların en çok olduğu konular üstte.</p>
 {topics.map(t=>{
  const scores=counts(t.items)
  const expanded=topic===t.id
  const unsure=t.items.filter(({a,q})=>outcome(a,q)==='Doğru'&&['guess','unsure'].includes(codeOf(a,q)?.id||'')).length
  const traps=t.items.filter(({a,q})=>outcome(a,q)==='Yanlış'&&codeOf(a,q)?.id==='sure').length
  return <section className="g-panel g-topic" key={t.id}>
   <button aria-expanded={expanded} onClick={()=>update({topic:expanded?'':t.id})}>
    <span><strong>{t.name}</strong><small>{t.subject===t.name?'':t.subject+' · '}{t.items.length} soru</small></span>
    <span>{t.review.length?t.review.length+' tekrar':'Tekrar yok'}</span><ChevronDown/>
   </button>
   {expanded&&<div className="g-topic-body"><Breakdown n={scores}/>
   {!!(unsure||traps)&&<small>{[traps?traps+' emin olduğun yanlış':'',unsure?unsure+' emin olmadığın doğru':''].filter(Boolean).join(' · ')}</small>}
   <TopicEvidence/>
   <div>{!!t.review.length&&<button onClick={()=>retry(t.review)}>Bekleyenleri çöz</button>}<button onClick={()=>retry(t.items.map(x=>x.q))}>Tümünü çöz</button></div></div>}
  </section>
 })}
 {!total&&<p>Konu analizi için henüz yanıt yok.</p>}
 </div>:<section className="solve-archive g-archive">
 <div className="g-search"><label><Search/><input type="search" aria-label="Deneme ara" placeholder="Çalışma ara" value={query} onChange={e=>update({query:e.target.value})}/></label>
 {subjects.length>1&&<select aria-label="Ders" value={subject} onChange={e=>update({subject:e.target.value})}><option value="">Tüm dersler</option>{subjects.map(s=><option key={s}>{s}</option>)}</select>}</div>
 <small>D doğru · Y yanlış · B boş{matches.some(a=>a.bank.questions.some(q=>!q.answer&&a.answers[q.id]))?' · ? anahtarsız':''}</small>
 {matches.length?<Sessions pool={matches} open={open}/>:<button onClick={()=>update({subject:'',query:''})}>Sonuç yok · Filtreleri temizle</button>}
 </section>}
 {tab===0&&<StudyCalendar {...calendar} day={day} renderDay={selected=>{
  const entries=calendar.data.dates.get(selected);
  return entries?.length?<Sessions pool={[...entries].sort((a,b)=>b.finished!-a.finished!||b.id.localeCompare(a.id))} open={open} showDate={false}/>:<p>Bu gün bitmiş çalışma yok.</p>;
 }}/>}
 {tab===0&&!!focus.length&&<details className="extra"><summary>Odak süreleri · {duration(focus.reduce((sum,x)=>sum+x.milliseconds,0))}</summary><FocusHistory sessions={focus} day={day}/></details>}
 {tab===0&&report&&<details className="extra"><summary>Koç programı raporu</summary>{report}</details>}
 </div>
}
