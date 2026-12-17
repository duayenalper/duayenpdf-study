import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,Check,CheckCircle2,ChevronDown,ChevronLeft,BookOpen,LockKeyhole,Route,X,Eye,EyeOff} from 'lucide-react'
import data from './parts.json'
import figures from './figures.webp'
import {advance,id,initial,key,remember,restore,type Part,type Panel,type Progress} from './model'
import {Ink} from './Ink'
const parts:Part[]=data
const chapters=parts.filter((_,i)=>i%4===0)
function Content({panel}:{panel:Panel}){
 const fig=Number(panel.figure)-1
 const formula=panel.formula&&<div className="tk-rule">{panel.formula.split(/ {4,}/).map((s,i)=><span key={i}>{s}</span>)}</div>
 return <>
 <div className={'tk-block'+(panel.figure?' illustrated':'')}>
 <div>{panel.text.map((s,i)=><React.Fragment key={i}><p>{s}</p>{i===0&&panel.text.length>1&&formula}</React.Fragment>)}
 {panel.text.length<=1&&formula}
 {panel.table&&<table><tbody>{panel.table.map((r,i)=><tr key={i}>{r.map((val,j)=>i?<td key={j}>{val}</td>:<th scope="col" key={j}>{val}</th>)}</tr>)}</tbody></table>}
 </div>
 {panel.figure&&<figure><div style={{aspectRatio:'414 / '+panel.height,backgroundImage:'url('+figures+')',backgroundSize:'600% auto',backgroundPosition:(fig%6)*20+'% '+(Math.floor(fig/6)*540/(5940-panel.height!)*100)+'%'}}/><figcaption>Şekil 1.{panel.figure} · {panel.caption}</figcaption></figure>}
 </div>
 {panel.note&&<aside><strong>{panel.note[0]}</strong>{panel.note[1]}</aside>}
 </>
}
function MapView({p,go}:{p:Progress,go:(part:number,step:number)=>void}){
 const [expanded,set]=useState(Math.floor(p.part/4))
 const complete=p.done.length===parts.length
 const next=p.part
 return <div className="tk-map">
  <div className="tk-banner">
   <div className="tk-orbits" aria-hidden="true"><i/><i/><i/><i/></div>
   <div className="tk-over">TYT MATEMATİK</div>
   <h1>1.1 Temel Kavramlar</h1>
   <div>{p.done.length} / 60 parça tamamlandı</div>
   <progress value={p.done.length} max={60}/>
   <button onClick={()=>go(complete?0:next,complete?0:p.step)}>{complete?'Yeniden çalış':p.seen.length||p.step||p.part?'Kaldığın yerden devam et':'Çalışmaya başla'} <ArrowRight size={18}/></button>
  </div>
  <div className="tk-label"><strong>Konu yolu</strong><span>15 konu</span></div>
  <div className="tk-road">
  {chapters.map(({title},n)=>{
   const first=4*n, count=p.done.filter(i=>i>=first&&i<first+4).length
   const active=n===Math.floor(p.part/4),show=expanded===n
   return <section key={title} className={(active?'current ':'')+(count===4?'passed':'')}>
    <button className="tk-unit" aria-expanded={show} onClick={()=>set(show?-1:n)}>
     <span className="tk-node">{count===4?<Check/>:n+1}</span>
     <span><b>{title}</b><small>{count} / 4 parça{active&&!complete?' · Buradasın':''}</small></span>
     <ChevronDown size={18}/>
    </button>
    {show&&<div className="tk-links">{parts.slice(first,first+4).map((part,j)=>{
     const i=first+j,done=p.done.includes(i)
     return <button key={i} aria-current={i===p.part?'step':undefined} onClick={()=>go(i,i===p.part&&!done?p.step:0)}>
      {done?<CheckCircle2 size={17}/>:<BookOpen size={17}/>}
      <span>{part.title}<small>{part.steps.length} adım · s. {i+1}{done?' · Tamamlandı':''}</small></span><ArrowRight size={16}/>
     </button>
    })}</div>}
   </section>
  })}
  </div>
  <button className="tk-future" disabled><LockKeyhole size={16}/>1.2 Sayı Basamakları <small>Yakında</small></button>
 </div>
}
export default function Course({close}:{close:()=>void}){
 const [p,update]=useState<Progress>(initial),[ready,setReady]=useState(false)
 const [view,show]=useState<'map'|'study'|'end'>('map')
 const [answer,reveal]=useState(false),[error,warn]=useState(false)
 const [choice,choose]=useState(-1)
 const fail=()=>warn(true)
 const scroll=useRef<HTMLDivElement>(null),solution=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  let alive=true
  restore(parts).then(saved=>{if(alive)update(saved)}).catch(fail).finally(()=>{if(alive)setReady(true)})
  return ()=>{alive=false}
 },[])
 const part=parts[p.part],step=part.steps[p.step],last=p.step===part.steps.length-1
 const current=id(p),allDone=p.done.length===parts.length
 useLayoutEffect(()=>{
  if(!ready)return
  const s=scroll.current!
  s.scrollTop=0
  if(view==='map'&&p.part>=4&&!allDone){
   const target=s.querySelector<HTMLElement>('.current')
   if(target)s.scrollTop=target.getBoundingClientRect().top-s.getBoundingClientRect().top-14
  }
  s.focus({preventScroll:true})
 },[current,view,ready])
 function change(next:Progress,screen:typeof view){
  choose(-1);reveal(false);show(screen);update(next);void remember(next).catch(fail)
 }
 function go(i:number,j:number){change({...p,part:i,step:j},'study')}
 function previous(){
  if(p.step)go(p.part,p.step-1)
  else if(p.part)go(p.part-1,parts[p.part-1].steps.length-1)
  else show('map')
 }
 function forward(){
  const next=advance(parts,p)
  if(last&&!next.done.includes(p.part)){
   const missing=part.steps.findIndex((_,step)=>!next.seen.includes(id({part:p.part,step})))
   change({...next,part:p.part,step:missing},'study')
  }else change(next,last&&(p.part%4===3||next.done.length===60)?'end':'study')
 }
 function toggle(){
  reveal(!answer)
  requestAnimationFrame(()=>{
   const el=solution.current,s=scroll.current
   if(!s)return
   if(!el||answer)s.scrollTop=0
   else if(el.getBoundingClientRect().bottom>s.getBoundingClientRect().bottom){
    s.scrollTop+=Math.min(el.getBoundingClientRect().top-s.getBoundingClientRect().top-8,el.getBoundingClientRect().bottom-s.getBoundingClientRect().bottom+20)
   }
  })
 }
 return <div className="tk-screen">
  <div className="tk-top"><button onClick={view==='map'?close:()=>show('map')}><ChevronLeft size={18}/>{view==='map'?'Bugün':'Konu yolu'}</button>
   <strong>{view==='map'?'TYT Matematik':'1.1 Temel Kavramlar'}</strong>
   <button aria-label="Çalışmadan çık" onClick={close}><X size={19}/></button></div>
  {error&&<div role="alert">Bu cihazda kayıt yapılamadı. Son ilerleme ve çizimler kaybolabilir.</div>}
  <div className="tk-scroll" tabIndex={-1} ref={scroll}>
  {!ready?<p role="status">Ders açılıyor…</p>:view==='map'?<MapView p={p} go={go}/>:view==='end'?
   <div className="tk-finish"><CheckCircle2 size={52}/><h1>{allDone?'Temel Kavramlar tamamlandı':'Parçayı tamamladın'}</h1>
    <p>60 parçanın {p.done.length} tanesini bitirdin.</p>
    {!allDone&&<button className="tk-primary" onClick={()=>go(p.done.includes(p.part)?parts.findIndex((_,i)=>!p.done.includes(i)):p.part,0)}>Devam et <ArrowRight size={18}/></button>}
    <button onClick={()=>show('map')}><Route size={18}/>Konu yoluna dön</button></div>:
   <React.Fragment key={current}>
   <article className={step.answer?"tk-lesson tk-work":"tk-lesson"}>
    <div className="tk-meta" aria-live="polite"><span>Parça {p.part+1} / 60</span><span>Adım {p.step+1} / {part.steps.length}</span></div>
    <div className="tk-meter">{part.steps.map((_,i)=><i key={i} className={i===p.step?'here':p.seen.includes(id({part:p.part,step:i}))?'seen':''}/>)}</div>
    <h1>{part.title}</h1>
    {!step.answer?<div className="tk-reading"><Content panel={step}/></div>:
      <div className="tk-question">
       <Ink label={step.number?'ÖRNEK '+step.number:'ALIŞTIRMA'} storageKey={key+':ink:'+current} fail={fail}>
        <Content panel={step}/>
        {step.choices&&<div className={'tk-choices'+(step.choices.some(s=>s.length>7)?' long':'')}>{step.choices.map((s,i)=>
         <button key={i} aria-pressed={choice===i} onClick={()=>choose(i===choice?-1:i)}><b>{'ABCDE'[i]}</b>{s}</button>)}</div>}
       </Ink>
      </div>}
   </article>
   {step.answer&&answer&&<div className="tk-lesson tk-solution"><div className="tk-answer" ref={solution} role="region" aria-label="Çözüm"><h2>Çözüm</h2><Content panel={step.answer}/></div></div>}
   </React.Fragment>}
  </div>
  {ready&&view==='study'&&<div className="tk-bottom">
   <button onClick={previous} aria-label="Önceki adım"><ArrowLeft size={19}/></button>
   {step.answer&&<button className={answer?'':'tk-primary'} aria-expanded={answer} onClick={toggle}>{answer?<EyeOff size={17}/>:<Eye size={17}/>} {answer?'Gizle':'Cevabı gör'}</button>}
   {(!step.answer||answer)&&<button className="tk-primary" onClick={forward}>{last?(p.part===59?'Bitir':'Parçayı bitir'):'Devam et'} <ArrowRight size={17}/></button>}
  </div>}
 </div>
}
