import {learningChecks,verification} from './learningChecks'
import {useReviewSwipe} from './swipeCode'
import {download} from './storage'
import React,{useEffect,useRef,useState} from 'react'
import {History,RotateCcw,MessageCircle,CheckCircle2,ChevronLeft,Maximize2,SlidersHorizontal,CheckSquare,Square,ArrowRight,BookOpen,CalendarDays,ChevronRight,Check,Clock3,FileText,Layers,LibraryBig,NotebookPen,Plus,Search,X} from 'lucide-react'
import type {Attempt,Question} from './storage'
import {historyIndex,describeAttempt,historySummary} from "./questionHistory"
import {type Entry,localDay,codeOf,outcome,explicitBlank,submitted,reviewGroup,isOpen} from './learning'

export function Sheet({title,close,children}:{title:string;close:()=>void;children:React.ReactNode}){
 const ref=useRef<HTMLDialogElement>(null)
 useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[])
 return <dialog className="ds sheet" ref={ref} aria-label={title} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}>
 <div className="stack"><div className="between"><h2>{title}</h2><button aria-label="Kapat" onClick={close}><X/></button></div>{children}</div></dialog>
}
const demo:[string,string[],number][]=[
 ['3x + 4 = 19 ise x kaçtır?',['3','4','5','6','7'],2],
 ['80’in %25’i kaçtır?',['15','20','25','30','35'],1],
 ['2, 5, 8, … dizisi üçer artıyor. Sıradaki sayı kaçtır?',['7','8','9','10','11'],4],
 ['Bir karenin çevresi 24 cm ise alanı kaç cm² olur?',['12','24','30','36','48'],3],
 ['İki sayının ortalaması 12. Biri 7 ise diğeri kaçtır?',['17','18','19','20','21'],0]
]
export function Mini({close}:{close:()=>void}){
 const [answers,set]=useState<number[]>([])
 const [paper,preview]=useState(false)
 const mistakes=demo.map(([q,opts,k],j)=>({q,opts,k,j})).filter(({k,j})=>answers[j]!==k)
 const i=answers.length
 return <Sheet title="Matematik · Örnek test" close={close}><p>Bu alıştırma kişisel geçmişine eklenmez.</p><progress max={5} value={i}/>
 {i<5?<><small>Soru {i+1} / 5</small><h3>{demo[i][0]}</h3><div className="row">{demo[i][1].map((x,j)=><button key={j} onClick={()=>set([...answers,j])}>{'ABCDE'[j]} · {x}</button>)}</div></>:<><h3>{answers.filter((a,j)=>a===demo[j][2]).length} / 5 doğru</h3>{demo.map(([q,opts,k],j)=><div key={j}><b>{q}</b><p>Senin yanıtın {opts[answers[j]]} · Doğru yanıt {opts[k]}</p></div>)}{mistakes.length>0&&<><button className="solid" onClick={()=>preview(true)}>Yanlışlarım · PDF önizle</button>{paper&&<Sheet title="Örnek çıktı" close={()=>preview(false)}><small>Geçici örnek · A4 inceleme</small>{mistakes.map(({q,j,opts})=><article key={j}>{j+1}. {q}<p>{opts.join('　')}</p><small>Yanıtın {opts[answers[j]]}</small></article>)}<h3>Cevap anahtarı</h3>{mistakes.map(({j,opts,k})=><p key={j}>{j+1}. {opts[k]}</p>)}</Sheet>}</>}<button onClick={()=>set([])}>Yeniden çöz</button></>}</Sheet>
}
export function Today({title,info,action,go,library,reviews,plan,count}:{title:string;info:string;action:string;go:()=>void;library:()=>void;reviews:()=>void;plan:()=>void;count:number}){
 return <div className="ds stack"><div className="hero"><div><small><NotebookPen/> {info}</small><h2>{title}</h2><button className="solid" aria-label={action==='Devam et'?title+' · '+info+' · Devam et':undefined} onClick={go}>{action}<ArrowRight/></button></div>
 <svg viewBox="0 0 260 220" className="drawing" aria-hidden="true">
 <defs><pattern id="grid" width="13" height="13" patternUnits="userSpaceOnUse"><path d="M0 13V0H13" fill="none" stroke="#c9dcf7"/></pattern></defs>
 <circle cx="132" cy="114" r="98" fill="#c8ddff"/>
 <g transform="rotate(12 132 110)"><rect x="73" y="29" width="134" height="176" rx="9" fill="#19449f"/><rect x="65" y="23" width="134" height="176" rx="9" fill="#fff"/><path fill="url(#grid)" d="M78 30h116v164H78z"/>
 {Array.from({length:9},(_,i)=><path key={i} d={'M59 '+(42+i*17)+'h14'} stroke="#22478b" strokeWidth="5" strokeLinecap="round"/>)}
 <g stroke="#3163cc" fill="none" strokeWidth="3" strokeLinecap="round"><path d="M96 100l28-49 33 49Z" fill="#dfedff"/><path d="M124 52v48m-7-1v-7h7" strokeDasharray="4 4"/><path d="M97 122h64m-64 12h43m-43 12h53"/></g><path d="M108 167l8 7 18-20" stroke="#09a48e" strokeWidth="5" fill="none" strokeLinecap="round"/></g>
 <g transform="rotate(32 196 102)"><rect x="185" y="26" width="20" height="128" rx="5" fill="#ffb339"/><path d="M198 42h7v112h-7" fill="#e88120"/><path d="M185 154h20l-10 24Z" fill="#ffe2ab"/><path d="M191 168h8l-4 10Z" fill="#172942"/><path d="M185 42h20" stroke="#172942" strokeWidth="5"/></g>
 <path d="M30 49v24M18 61h24m180 94v18m-9-9h18" stroke="#4672d9" strokeWidth="4" strokeLinecap="round"/></svg></div>
 {action==='Kitabını ekle'&&<button className="example-link" onClick={reviews}>Örnek soruları dene <ArrowRight/></button>}</div>
}
export const categories=['Yanlışlarım','Boşlarım','Emin olmadığım doğrular']
export type Row={a:Attempt;q:Question;id:string;group:number;origin?:string;older?:boolean;day:string;current:boolean}
export {explicitBlank}
export const unanswered=outcome
export function records(attempts:Attempt[],archive:Record<string,string>){
 const rows:Row[]=[]
 const origins=new Map<string,string>()
 const ordered=attempts.filter(a=>a.finished).sort((a,b)=>b.finished!-a.finished!||b.id.localeCompare(a.id))
 for(const a of ordered)for(const q of a.bank.questions)if(!a.dailyDay&&a.bank.title!=='Defterim')origins.set(q.id,a.bank.title)
 const seen=new Set<string>()
 for(const a of ordered)for(const q of a.bank.questions){
  if(!submitted(a,q))continue
  const fresh=!seen.has(q.id)
  seen.add(q.id)
  const group=reviewGroup(a,q)
  if(group<0||archive[q.id]==='hidden')continue
  rows.push({a,q,id:a.id+'/'+q.id,day:localDay(new Date(a.finished!)),group,origin:origins.get(q.id),older:!fresh,current:fresh&&isOpen(a,q,archive)})
 }
 return rows.sort((x,y)=>y.a.finished!-x.a.finished!)
}
export const printable=(r:Row)=>r.a.reflections?.[r.q.id]?.understanding!=='understood'
const reasons={concept:'Bilgi',attention:'Dikkat',calculation:'İşlem',interpretation:'Yorum',time:'Süre',other:'Diğer'}
function meta({a,q}:Row){
 const s=Math.round((a.times[q.id]||0)/1000)
 const reason=a.reflections?.[q.id]?.reason
 return ['Cevabım: '+(a.answers[q.id]||'Boş'),codeOf(a,q)?.label||'Eminlik belirtilmedi',a.times[q.id]==null?'Süre yok':Math.floor(s/60)+' dk '+s%60+' sn','Hata nedeni: '+(reason?reasons[reason]:'Belirtilmedi')].join(' · ')
}
export function Dates({from,to,set}:{from:string;to:string;set:(v:[string,string])=>void}){
 const d=new Date(),day=(i:number)=>localDay(new Date(d.getFullYear(),d.getMonth(),d.getDate()+i)),m=-(d.getDay()+6)%7
 return <><div className="row">{[['Tüm tarihler','',''],['Bugün',day(0),day(0)],['Dün',day(-1),day(-1)],['Bu hafta',day(m),day(0)],['Geçen hafta',day(m-7),day(m-1)]].map(([s,a,b])=><button key={s} aria-pressed={a===from&&b===to} onClick={()=>set([a,b])}>{s}</button>)}</div>
 <div className="tiles"><label>Başlangıç<input type="date" value={from} onChange={e=>set([e.target.value,to])}/></label><label>Bitiş<input type="date" value={to} onChange={e=>set([from,e.target.value])}/></label></div>{from&&to&&from>to&&<p role="alert">Bitiş tarihi başlangıçtan önce olamaz.</p>}</>
}
export type Pack={rows:Row[];scope:string;exact?:boolean;temporary?:boolean}
type Edit=(rows:Row[],value:Partial<NonNullable<Attempt['reflections']>[string]>)=>Promise<void>
export function Output({pack,close,edit}:{pack:Pack;close:()=>void;edit:Edit}){
 const [[from,to],set]=useState<[string,string]>(['',''])
 const prefs=pdfPrefs()
 const [groups,change]=useState(pack.exact||!pack.rows.some(r=>prefs.groups.includes(r.group))?[0,1,2]:prefs.groups),[retry,toggle]=useState(prefs.retry)
 const [busy,wait]=useState(false),[error,fail]=useState(''),[sent,done]=useState(false)
 const list=pack.rows.filter(r=>groups.includes(r.group)&&r.day>=from&&(!to||r.day<=to))
 const current=pack.temporary?[]:list.filter(r=>r.current)
 async function generate(){
  wait(true);fail('')
  try{
   const {notebookPdf}=await import('./notebookPdf')
   download(await notebookPdf(list,retry,meta),'Duayen-Defterim-'+localDay(new Date())+'.pdf')
   done(true)
  }catch{fail('PDF hazırlanamadı. Görselleri kontrol et veya daha kısa bir tarih aralığı seç.')}
  finally{wait(false)}
 }
 return <Sheet title="PDF oluştur" close={close}><small>{pack.scope} · A4</small>
 {!sent?<><Dates {...{from,to,set}}/>
 {categories.map((x,i)=>pack.rows.some(r=>r.group===i)&&<label key={i}><input type="checkbox" checked={groups.includes(i)} onChange={()=>change(groups.includes(i)?groups.filter(v=>v!==i):[...groups,i])}/> {x}</label>)}
 <label><input type="checkbox" checked={retry} onChange={()=>toggle(!retry)}/> Yanıtlarımı en sonda göster</label>
 <details><summary>Seçilen sorular · {list.length}</summary>{list.map(r=><article key={r.id}>{r.a.bank.title} · {r.day}<Images q={r.q}/></article>)}</details>
 <small>{retry?'Hata nedenleri cevap anahtarında gösterilir.':'Hata nedenleri soruların yanında gösterilir.'}</small>
 <button className="solid" disabled={busy||!list.length} onClick={generate}>{busy?'Hazırlanıyor…':'PDF indir · '+list.length+' soru'}</button></>:<>
 <p>İndirme başlatıldı. Dosyanı kontrol et.</p>
 {!!current.length&&<button disabled={busy} className="solid" onClick={async()=>{wait(true);try{await edit(current,{pdfArchived:true});close()}catch{fail('Kayıtlar güncellenemedi. Defterini yeniden aç.')}finally{wait(false)}}}>PDF’yi kaydettim · {current.length} kaydı geçmişe taşı</button>}
 <button onClick={close}>Değişiklik yapmadan kapat</button></>}
 {error&&<p role="alert">{error}</p>}</Sheet>
}
function Images({q}: {q:Question}){return <>{q.images.map((src,i)=><img key={i} src={src} loading="lazy" alt={'Soru bölümü '+(i+1)}/>)}</>}
export type Scope={from:string;to:string;source:string;subject:string}
const timeLabel=(ms:number)=>{
 const n=Math.max(0,Math.floor(ms/1000))
 return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
}
function grade(a:Attempt,q:Question){
 const result=outcome(a,q)
 return result==='Anahtar yok'?'Anahtarsız':result
}
function TableHead(){
 return <div className="exam-line labels"><span>No</span><span>Cevabım</span><span>Anahtar</span><span>Eminlik</span><span>Süre</span><span/></div>
}
function QuestionLine({a,q,num,open,selected,concealed}:{concealed?:boolean;a:Attempt;q:Question;num:number;open:()=>void;selected?:boolean}){
 const status=grade(a,q),answer=a.answers[q.id],flag=codeOf(a,q)
 const mood=flag?.id==='time'?'Süre yetmedi':flag?.id==='guess'?'Tahmin':flag?.id==='unsure'?'Kararsız':flag?.label
 const alert=status==='Yanlış'&&flag?.id==='sure'
 const reflection=a.reflections?.[q.id]
 const tag=reflection?.understanding==='understood'?'Anladım':reflection?.pdfArchived?'PDF’ye alındı':''
 const clock=a.times[q.id]==null?'—':timeLabel(a.times[q.id])
 return <button type="button" className="exam-line record" aria-pressed={selected} onClick={open} data-grade={status}>
 <span>{num}</span><span className="marked">{status==='Doğru'?<Check/>:status==='Yanlış'?<X/>:null}{concealed?'—':answer|| (status==='Boş'?'Boş':status==='Atlandı'?'Atla':'—')}</span>
 <span>{concealed?'—':q.answer||'—'}</span><span className={alert?'warn':''}>{mood||'—'}</span><span>{clock}</span>
 {tag&&<small className="record-state">{status} · {tag}{reflection?.reason?' · '+reasons[reflection.reason]:''}</small>}
 {selected===undefined?<ChevronRight/>:selected?<CheckSquare/>:<Square/>}
 <span className="spoken">{status} {alert?'Emin olup yanıldın':flag?.label}</span></button>
}
export function ResultSheet({a,open,retry,actions}:{a:Attempt;open:(i:number)=>void;retry:(qs:Question[])=>void;actions:React.ReactNode}){
 const [filter,set]=useState('')
 const entries=a.bank.questions.map((q,i)=>({q,i,status:grade(a,q)}))
 const options=['Doğru','Yanlış','Boş','Yanıtsız','Anahtarsız']
 const group=(status:string)=>options.includes(status)?status:'Yanıtsız'
 const list=entries.filter(x=>!filter||group(x.status)===filter)
 const practice=entries.filter(({q})=>reviewGroup(a,q)>=0).map(x=>x.q)
 const duration=entries.reduce((sum,{q})=>sum+(a.times[q.id]||0),0)
 return <section className="paper-report">
 <div className="report-head"><h1>{a.dailyDay?'Bugünün tekrar özeti':'Deneme özeti'}</h1><span><Clock3/> {timeLabel(duration)} aktif</span></div>
 <div className="scores">{options.map((name,i)=>{
  const n=entries.filter(x=>group(x.status)===name).length
  return i>2&&!n?null:<button key={name} disabled={!n} data-grade={name} aria-pressed={filter===name} onClick={()=>set(filter===name?'':name)}><b>{n}</b>{name}</button>
 })}</div>
 {a.dailyDay&&<p>{entries.filter(x=>a.answers[x.q.id]).length} soru cevaplandı · {practice.length} soru tekrar gerektiriyor.</p>}
 {a.dailyDay&&<p>{entries.filter(x=>a.previousWrong?.includes(x.q.id)&&x.status==='Doğru').length} önceki yanlışını bu kez doğru cevapladın.</p>}
 {!!practice.length&&<button className="solid retry-set" onClick={()=>retry(practice)}>Tekrar çöz · {practice.length} soru</button>}
 <div className="report-actions">{filter?<button onClick={()=>set('')}>Tümünü göster</button>:<span>Cevaplar</span>}{actions}</div>
 <div className="answer-sheet"><TableHead/>{list.map(({q,i})=><QuestionLine key={q.id} a={a} q={q} num={i+1} open={()=>open(i)}/>)}</div>
 </section>
}

export function ReviewActions({next,last,coach,understood,saving,asked,coachDisabled,done,label='Anladım'}:{
 next:()=>void;last:boolean;coach:()=>void;understood:()=>void;saving?:boolean;asked?:boolean;coachDisabled?:boolean;done?:boolean;label?:string
}){
 return <div className="inspect-actions" role="group" aria-label="Soru işlemleri">
  <button disabled={saving||asked||coachDisabled} title={coachDisabled?'Örnek çalışma koç listesine eklenmez':undefined} onClick={coach}>{asked?<Check aria-hidden/>:<MessageCircle aria-hidden/>}{asked?'Eklendi':'Koçuma sor'}</button>
  <button disabled={saving||done} onClick={understood}>{label==='Geri al'?<RotateCcw aria-hidden/>:<CheckCircle2 aria-hidden/>}{label}</button>
  <button disabled={saving} onClick={next}>{last?<Check aria-hidden/>:<ArrowRight aria-hidden/>}{last?'Bitir':'Sonraki soru'}</button>
 </div>
}

const shortDate=new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short'})
const fullDate=new Intl.DateTimeFormat('tr-TR',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
function HistoryPanel({entries,close}:{entries:Entry[];close:()=>void}){
 const history=React.useMemo(()=>entries.map(describeAttempt),[entries])
 const source=[...history].reverse().find(h=>h.source)?.source
 const summary=historySummary(history)
 if(!entries.length)return <Sheet title="Soru geçmişi" close={close}>Kayıt yok</Sheet>
 const learning=learningChecks(new Map([[entries[0].q.id,entries]]))[0]
 const prior=entries.slice(1).find(e=>outcome(e.a,e.q)==='Yanlış')
 const progress=prior?verification(prior,entries[0]):verification(entries[0])
 return <Sheet title="Soru geçmişi" close={close}>
  <div className="question-history">
   {learning?<small>Anladığını belirtti · {learning.state}</small>:<small>{progress}</small>}
   {history.length>1&&<div className="history-stats">
    <strong>{summary.count} cevap · {summary.wrong} yanlış</strong>
    <span>Son cevap · {summary.last||'—'}</span>
    {summary.timed>1&&<small>İlk ve son aktif süre · {timeLabel(summary.firstTime!)} → {timeLabel(summary.lastTime!)}</small>}
   </div>}
   {history.map((h,i)=>{
    const date=h.stamp??h.finished
    const details=[
     [h.stamp?'Günün ilk işareti':'Oturum bitişi',fullDate.format(date)],
     ['Kaynak',h.source||source],['Soru',h.number],['Cevabım',h.answer||'Boş'],['Anahtar',h.key],
     [h.answer?'Eminlik':'Boş nedeni',h.confidence||h.blankReason],
     ['Hata nedeni',h.reason&&reasons[h.reason]],
     ...(h.understanding==='understood'?[['Anladım tarihi',h.understoodAt?fullDate.format(h.understoodAt):'—']]:[]),
     ['Durum',h.understanding==='understood'?'Anladım':h.understanding==='review'?'Tekrar gerekli':undefined]
    ]
    return <details key={h.id} data-grade={h.result} onToggle={event=>{
     const row=event.currentTarget
     if(row.open)row.scrollIntoView({block:'nearest'})
    }}>
     <summary>
      <span>{shortDate.format(date)}</span><b>{h.answer||'—'}</b>
      <strong>{h.result}</strong><span>{h.confidence||h.blankReason||'—'}</span>
      <span>{h.duration===undefined?'—':timeLabel(h.duration)}</span><ChevronRight aria-hidden/>
     </summary>
     <div><strong>{i===history.length-1?'İlk girişim':(history.length-i-1)+'. tekrar'}</strong>
      <dl>{details.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value||'—'}</dd></div>)}</dl>
     </div>
    </details>
   })}
  </div>
 </Sheet>
}

function Inspection({entries,entry,close,change,saving,err,coach,asked,adjacent,move}:{
 entries:Entry[];entry:Row;close:()=>void;change:(v:Parameters<Edit>[1])=>Promise<void>;saving:boolean;err:string
 coach:()=>void;asked:boolean;adjacent:(Row|undefined)[];move:(r:Row)=>void
}){
 const [showHistory,toggleHistory]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null)
 const [mode,setMode]=useState<'question'|'zoom'>('question')
 const {q,a}=entry,choice=a.answers[q.id],flag=codeOf(a,q)
 const status=grade(a,q),reason=a.reflections?.[q.id]?.reason
 const understood=a.reflections?.[q.id]?.understanding==='understood'
 const restore=!entry.current&&!entry.older
 const swipe=useReviewSwipe(!saving&&mode==='question',step=>{
  const row=adjacent[step===1?1:0]
  if(row)move(row)
 })
 const title=entry.origin||a.bank.title
 const back=()=>mode==='question'?close():setMode('question')
 useEffect(()=>{
  const el=dialog.current!
  el.showModal()
  el.focus({preventScroll:true})
  return ()=>el.close()
 },[])
 return <><dialog ref={dialog} className="inspect" aria-label="Soruyu incele"
  onCancel={e=>{e.preventDefault();back()}} onClick={e=>{if(e.target===dialog.current)back()}}>
 <div className="inspect-grid">
  <div className="inspect-top">
   <div><strong>Soru {q.sourceNumber||q.number}</strong><span data-grade={status}>{status}</span>
   <small title={title}>{title} · {new Date(entry.day+'T12:00:00').toLocaleDateString('tr',{day:'numeric',month:'short'})}</small></div>
   <button className="history-trigger" aria-haspopup="dialog" aria-label={'Soru geçmişi · '+entries.length+' girişim'} onClick={()=>toggleHistory(true)}><History aria-hidden/></button>
   {adjacent.map((r,i)=><button key={i} disabled={!r||saving} aria-label={i?'Sonraki soru':'Önceki soru'} onClick={()=>r&&move(r)}>{i?<ChevronRight/>:<ChevronLeft/>}</button>)}
   <button aria-label="Kapat" onClick={close}><X/></button>
  </div>
  <div {...swipe} className="inspect-stage" data-mode={mode} key={mode}>
   <button className="inspect-image" aria-label={mode==='zoom'?'Soruyu sığdır':'Soruyu büyüt'} onClick={()=>setMode(mode==='zoom'?'question':'zoom')}>
    <Images q={q}/>
   </button>
   {mode==='question'&&<Maximize2 aria-hidden="true"/>}
  </div>
  <section className="inspect-controls">
   <div className="inspect-stats" data-grade={status}>
    <div>Cevabım<b>{choice||'Boş'}</b></div><div>Anahtar<b>{q.answer||'—'}</b></div>
    <div>{choice?'Eminlik':'Boş nedeni'}<b>{flag?.id==='time'?'Süre yetmedi':flag?.label||'—'}</b></div>
    <div>Süre<b>{a.times[q.id]==null?'—':timeLabel(a.times[q.id])}</b></div>
   </div>
   <div className="inspect-reasons" role="group" aria-label="Nerede takıldın?">
    <strong>Nerede takıldın?{restore&&!understood&&<button disabled={saving} onClick={()=>change({understanding:'review'})}>Geri al</button>}</strong>
    {(['concept','calculation','attention','interpretation','time','other'] as const).map((id,i)=>
      <button disabled={saving} aria-pressed={reason===id} key={id} onClick={()=>change({reason:id})}>{['Bilgi','İşlem','Dikkat','Yorum','Süre','Diğer'][i]}</button>)}
   </div>
   {err&&<div role="alert">{err}</div>}
   <ReviewActions saving={saving} last={!adjacent[1]} next={()=>adjacent[1]?move(adjacent[1]):close()} coach={coach} asked={asked}
    done={!restore&&understood} label={restore&&understood?'Geri al':'Anladım'}
    understood={()=>change({understanding:restore&&understood?'review':'understood'})}/>
  </section>
 </div></dialog>
 {showHistory&&<HistoryPanel entries={entries} close={()=>toggleHistory(false)}/>}</>
}

export function Reviews({checkLearning,attempts,rows,output,repeat,scope,initial,edit,coach,asked,tools}:{checkLearning:(items:Row[])=>void;attempts:Attempt[];rows:Row[];output:(p:Pack)=>void;repeat:(q:Question[])=>void;scope?:Scope;initial?:string;edit:Edit;coach:(r:Row)=>Promise<boolean>;asked:(q:Question)=>boolean;tools:React.ReactNode}){
 const [history,h]=useState(initial==='history'),[group,g]=useState(-1),[session,begin]=useState<Row[]>([]),[entryId,view]=useState<string>(),[source,s]=useState(scope?.source||''),[subject,t]=useState(scope?.subject||'')
 const [[from,to],set]=useState<[string,string]>([scope?.from||'',scope?.to||''])
 const [ids,select]=useState<string[]>([]),[choosing,choose]=useState(false),[err,fail]=useState(''),[saving,wait]=useState(false)
 const [filters,refine]=useState(false)
 const base=rows.filter(r=>r.current!==history&&r.day>=from&&(!to||r.day<=to)&&(!source||(r.origin||r.a.bank.title)===source)&&(!subject||r.q.section===subject))
 const trap=(r:Row)=>r.group===0&&codeOf(r.a,r.q)?.id==='sure'
 const list=base.filter(r=>group===-1||r.group===group)
 if(!history)list.sort((a,b)=>Number(trap(b))-Number(trap(a)))
 const chosen=choosing?list.filter(r=>ids.includes(r.id)):list
 const pdfRows=chosen.filter(printable)
 const unique=[...new Map(chosen.map(r=>[r.q.id,r.q])).values()]
 const reset=()=>{select([]);choose(false)}
 const clear=()=>{reset();set(['','']);s('');t('');g(-1)}
 const filtered=from||to||source||subject
 // Keep the opening order even when an understood row leaves the current list.
 const live=new Map(rows.map(r=>[r.id,r]))
 const index=session.findIndex(r=>r.id===entryId)
 const at=(i:number)=>{
  const row=session[i]
  return row&&{...row,a:live.get(row.id)?.a??row.a}
 }
 const entry=at(index)
 const histories=React.useMemo(()=>historyIndex(attempts),[attempts])
 const checks=React.useMemo(()=>new Map(learningChecks(histories).map(item=>[item.origin.q.id,item])),[histories])
 const controls=history?chosen.filter(r=>r.q.answer&&checks.get(r.q.id)?.origin.a.id===r.a.id):[]
 const close=()=>{view(undefined);begin([]);fail('')}
 const apply=async(v?:Parameters<Edit>[1])=>{
  if(!entry||saving)return
  wait(true);fail('')
  try{
   if(v)await edit([entry],v.understanding==='review'?{...v,pdfArchived:false}:v)
   else if(!await coach(entry))throw new Error()
   if(v?.understanding==='review')close()
   else if(!v||v.understanding==='understood'){
    const next=session[index+1]
    if(next)view(id=>id===entry.id?next.id:id)
   }
  }catch{fail('Değişiklik kaydedilemedi. Yeniden dene.')}finally{wait(false)}
 }
 const bySource=new Map<string,Row[]>()
 for(const r of list){
  const key=history?r.a.id:(r.origin||r.a.bank.title)
  if(!bySource.has(key))bySource.set(key,[])
  bySource.get(key)!.push(r)
 }
 return <div className="notebook compact-notes">
 <div className="note-tabs">{['Güncel','Geçmiş'].map((name,i)=><button key={name} aria-pressed={history===!!i} onClick={()=>{h(!!i);clear()}}>{name}</button>)}</div>
 {(!rows.some(r=>r.current!==history)&&!filtered)?<section className="ds panel quiet"><BookOpen/><h2>{history?'Henüz geçmiş kaydın yok':'İncelenecek soru yok'}</h2><p>Yanlışların, boşların ve emin olmadan doğru yanıtladığın sorular burada toplanır.</p></section>:<>
 <div className="groups">{['Yanlış','Boş','Şüpheli doğru'].map((x,i)=><button key={x} data-grade={x} title={categories[i]} aria-pressed={group===i} onClick={()=>{g(group===i?-1:i);reset()}}>{x} <b>{base.filter(r=>r.group===i).length}</b></button>)}</div>
 <div className="note-tools">
 <button onClick={()=>refine(true)}><SlidersHorizontal/>{filtered?'Filtreler •':'Filtrele'}</button>
 <button onClick={()=>choosing?reset():choose(true)}>{choosing?'Vazgeç':'Seç'}</button>
 <button disabled={!pdfRows.length} onClick={()=>output({rows:pdfRows,scope:history?'Geçmiş':'Güncel',exact:choosing||group!==-1})}><FileText/>PDF oluştur</button>
 {controls.length&&controls.length===unique.length?<button className="go-again" onClick={()=>checkLearning(controls)}>Öğrendim mi?</button>:<button disabled={!unique.length} className="go-again" onClick={()=>repeat(unique)}>Tekrar · {unique.length}</button>}
 </div>
 {!!controls.length&&controls.length!==unique.length&&<button className="learning-check" onClick={()=>checkLearning(controls)}><RotateCcw aria-hidden/>Öğrendim mi? · {controls.length} soru<ChevronRight aria-hidden/></button>}
 {history&&chosen.length>pdfRows.length&&<small className="pdf-exclusion">Anladım olarak işaretlenen {chosen.length-pdfRows.length} soru PDF’ye eklenmez.</small>}
 {filters&&<Sheet title="Filtrele"  close={()=>refine(false)}><Dates {...{from,to}} set={v=>{set(v);reset()}}/>
 <select aria-label="Ders" value={subject} onChange={e=>{t(e.target.value);reset()}}><option value="">Tüm dersler</option>{[...new Set(rows.map(r=>r.q.section))].map(x=><option key={x}>{x}</option>)}</select>
 <select aria-label="Kaynak" value={source} onChange={e=>{s(e.target.value);reset()}}><option value="">Tüm kaynaklar</option>{[...new Set(rows.map(r=>r.origin||r.a.bank.title))].map(x=><option key={x}>{x}</option>)}</select>
 <button className="solid" onClick={()=>refine(false)}>Göster · {list.length}</button><button onClick={clear}>Temizle</button></Sheet>}
 {!list.length&&<button onClick={clear}>Eşleşme yok · Tümünü göster</button>}
 {[...bySource].map(([key,items])=>{
 const first=items[0],a=first.a
 const title=history?a.bank.title:first.origin||a.bank.title
 return <section className="note-source" key={key}>
 <header><h2>{title}</h2><small>{history?new Date(a.finished!).toLocaleString('tr',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):items.length+' soru'}</small></header>
 <div className="answer-sheet"><TableHead/>{items.map(r=><QuestionLine key={r.id} concealed={history&&checks.has(r.q.id)} a={r.a} q={r.q} num={r.q.sourceNumber||r.q.number} selected={choosing?ids.includes(r.id):undefined}
 open={()=>{fail('');if(choosing)select(ids.includes(r.id)?ids.filter(x=>x!==r.id):[...ids,r.id]);else{begin([...bySource.values()].flat());view(r.id)}}}/>)}</div></section>
 })}</>}
 {tools}
 {entry&&<Inspection entries={histories.get(entry.q.id)??[]} key={entry.id} {...{entry,saving,err,close}} change={apply} coach={()=>apply()} asked={asked(entry.q)}
  adjacent={[at(index-1),at(index+1)]} move={row=>{fail('');view(row.id)}}/>}</div>
}
function pdfPrefs(){
 try{
  const saved=JSON.parse(localStorage.getItem('study-pdf-pref')||'null')
  if(Array.isArray(saved?.groups)&&saved.groups.includes(0))return {groups:saved.groups as number[],retry:!!saved.retry}
 }catch{}
 return {groups:[0],retry:false}
}
export function Privacy(){
 const [usage,set]=useState('Hesaplanıyor…'),[prefs,save]=useState(pdfPrefs),[error,fail]=useState(false)
 useEffect(()=>{(async()=>{
  try{
   const {usage}=await navigator.storage.estimate()
   const kept=await navigator.storage.persisted()
   set((usage==null?'Boyut bilinmiyor':(usage/1048576).toFixed(1)+' MB')+' · '+(kept?'Kalıcı depolama açık':'Tarayıcı verileri silebilir'))
  }catch{set('Bu tarayıcı depolama ayrıntısı sunmuyor.')}
 })()},[])
 function change(p:ReturnType<typeof pdfPrefs>){try{localStorage.setItem('study-pdf-pref',JSON.stringify(p));save(p);fail(false)}catch{fail(true)}}
 return <div className="ds panel stack"><h2>Bu cihaz</h2><small>{usage}</small><details><summary>PDF tercihleri</summary><p>Yanlışlara ek olarak göster</p>
 {categories.slice(1).map((x,i)=><label key={x}><input type="checkbox" checked={prefs.groups.includes(i+1)} onChange={e=>change({...prefs,groups:e.target.checked?[...prefs.groups,i+1]:prefs.groups.filter(n=>n!==i+1)})}/>{x}</label>)}
 <label><input type="checkbox" checked={prefs.retry} onChange={e=>change({...prefs,retry:e.target.checked})}/>İlk yanıtları en sonda göster</label>{error&&<p>Tercih kaydedilemedi.</p>}</details></div>
}
