import React,{useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,CheckCircle2,ChevronLeft,BookOpen,X} from 'lucide-react'
import {mutate,read} from '../storage'
import type {CourseSolveRequest} from './solve'
import {courseProgressKey,initialCourseProgress as initial,type CourseProgress as Progress} from './progress'
import {books,type Book,type Formula,type Question,type Test} from './books'
import {MathText,Visual} from './MathContent'
type Step={id:string;title:string;label:string;page?:number;body?:React.ReactNode;question?:{stem:string;visual?:string|null;answer:string;solution?:string;hint?:string}}
const key=(b:Book)=>courseProgressKey(b.id)
function FormulaCard({f}:{f:Formula}){return <div className="du-formula"><strong>{f.purpose}</strong><div className="du-rule"><MathText text={f.expression}/></div><p><MathText text={f.condition}/></p><p><b>Örnek: </b><MathText text={f.example}/></p>{f.warning&&<p className="du-note"><MathText text={f.warning}/></p>}</div>}
function FormulaList({formulas}:{formulas:Formula[]}){
 return <>{Array.from(new Set(formulas.map(f=>f.group))).map(g=><section key={g} className="du-formula-group"><h2>{g}</h2>{formulas.filter(f=>f.group===g).map(f=><FormulaCard key={f.id} f={f}/>)}</section>)}</>
}
function makeSteps(b:Book):Step[]{
 const result:Step[]=[{id:'formulas',title:'0. Formüller ve yöntemler',label:'Başvuru',body:<><p className="du-intro">Derse başlamadan ihtiyacın olabilecek bütün formüller burada. Ezberlemen değil, hatırlaman için. Merak etme; ilgili kısımdan önce hangisini nerede kullanacağını tekrar hatırlatacağız.</p><FormulaList formulas={b.formulas}/></>}]
 b.intro.forEach(([stem,answer],i)=>result.push({id:'intro-'+i,title:'Başlamadan önce',label:'Hazırlık',question:{stem,answer}}))
 b.chapters.forEach((c,i)=>{
  const s=c.summary
  result.push({id:c.id+'-summary',title:c.title,label:'Konu özeti',page:c.page,body:<><p className="du-lede"><MathText text={s.opening}/></p><Visual code={s.visual}/><p><MathText text={s.explanation}/></p><aside><strong>Karıştırma</strong><MathText text={s.counter}/></aside><h2>Hatırlatma</h2><p><MathText text={s.reminder}/></p>{b.formulas.filter(f=>f.chapter===c.id).map(f=><FormulaCard f={f} key={f.id}/>)}</>})
  result.push({id:c.id+'-KD',title:c.title,label:'Kendini dene',page:c.page,question:{stem:s.self,answer:s.answer}})
  c.lessons.forEach((l,j)=>{
   result.push({id:l.id,title:l.title,label:'Ders',page:l.page,body:<><h2>Hatırlatma</h2><p><MathText text={l.teach}/></p><h2>Örnek {i*2+j+1}</h2><div className="du-example"><p className="du-lede"><MathText text={l.example}/></p><p><MathText text={l.example_solution}/></p></div></>})
   result.push({id:l.support_id,title:l.title,label:'Sıra sende',page:l.page,question:{stem:l.support,answer:l.support_answer}})
   l.qs.forEach(q=>result.push({id:q.id,title:l.title,label:'Alıştırma '+q.num,page:l.page,question:q}))
  })
 })
 return result
}
function TestReview({test,p}:{test:Test;p:Progress}){
 const correct=test.qs.filter(q=>p.marks[q.id]===q.letter).length,blank=test.qs.filter(q=>!p.marks[q.id]).length
 return <div className="du-review"><h1>Test sonucu</h1><p>{correct} doğru · {test.qs.length-correct-blank} yanlış · {blank} boş</p>{test.qs.map((q,i)=><details key={q.id}><summary>{i+1}. soru · {p.marks[q.id]===q.letter?'Doğru':p.marks[q.id]?'Yanlış':'Boş'} · Cevap {q.letter}</summary><p><MathText text={q.stem}/></p><Visual code={q.visual}/><p>İşaretin: {p.marks[q.id]||'Boş'}</p><p><b>Doğru cevap: {q.letter} · </b><MathText text={q.answer}/></p><p><MathText text={q.solution}/></p></details>)}</div>
}
export default function Course({close,solve}:{close:()=>void;solve:(request:CourseSolveRequest)=>void}){
 const [book,setBook]=useState<Book|null>(null)
 return book?<BookCourse key={book.id} book={book} close={close} solve={solve} back={()=>setBook(null)}/>:<div className="tk-screen du-course"><div className="tk-top"><button onClick={close}><ChevronLeft size={18}/>Bugün</button><strong>TYT Matematik</strong><button aria-label="Çalışmadan çık" onClick={close}><X size={19}/></button></div><div className="tk-scroll"><div className="tk-map"><h1>Matematik fasikülleri</h1><div className="du-books">{books.map(b=><button key={b.id} onClick={()=>setBook(b)}><span className="du-book-code">{b.id}</span><span><b>{b.title}</b><small>{b.expected.lessons} ders · {b.expected.practice+b.expected.test_items} soru</small></span><ArrowRight size={19}/></button>)}</div></div></div></div>
}
function BookCourse({book:b,close,back,solve}:{book:Book;close:()=>void;back:()=>void;solve:(request:CourseSolveRequest)=>void}){
 const steps=React.useMemo(()=>makeSteps(b),[b])
 const [p,setP]=useState<Progress>(initial),[ready,setReady]=useState(false),[error,setError]=useState(false)
 const [view,setView]=useState<'map'|'study'|'formulas'|'review'>('map'),[testId,setTestId]=useState('')
 const scroll=useRef<HTMLDivElement>(null)
 const fail=()=>setError(true)
 const test=b.tests.find(t=>t.id===testId)
 const index=Math.max(0,steps.findIndex(s=>s.id===p.step)),step=steps[index]
 useEffect(()=>{let alive=true;read<Progress>(key(b)).then(s=>{if(alive&&s&&Array.isArray(s.seen)&&s.marks&&Array.isArray(s.submitted)&&steps.some(x=>x.id===s.step))setP(s)}).catch(fail).finally(()=>{if(alive)setReady(true)});return()=>{alive=false}},[b,steps])
 useLayoutEffect(()=>{if(scroll.current){scroll.current.scrollTop=0;scroll.current.focus({preventScroll:true})}},[view,p.step])
 function update(next:Progress){
  setP(next)
  void mutate<Progress>(key(b),stored=>{
   const current=stored??initial
   return {...current,step:next.step,seen:[...new Set([...current.seen,...next.seen])]}
  }).catch(fail)
 }
 function go(id:string,next=p){
  const at=steps.findIndex(s=>s.id===id)
  if(at<0)return
  if(steps[at].question){
   const end=steps.findIndex((s,i)=>i>at&&!s.question)
   const items=steps.slice(at,end<0?undefined:end).map(s=>({...s.question!,id:s.id}))
   solve({key:key(b),title:steps[at].title,items,
    complete:(progress,finished)=>{
     setP(progress)
     if(finished&&end>=0)setView('study')
     else setView('map')
    },
    before:next.seen,after:end>=0?steps[end].id:undefined})
   return
  }
  update({...next,step:id});setView('study')
 }
 function forward(){
  const next=steps[index+1],seen=[...new Set([...p.seen,step.id])]
  if(next)go(next.id,{...p,seen})
  else{update({...p,seen});setView('map')}
 }
 function startTest(t:Test){
  setTestId(t.id)
  if(p.submitted.includes(t.id)){setView('review');return}
  solve({key:key(b),title:b.title+' · Test '+(b.tests.indexOf(t)+1),items:t.qs,testId:t.id,complete:(progress,finished)=>{
   setP(progress);setView(finished?'review':'map')
  }})
 }
 const done=p.seen.filter(s=>steps.some(x=>x.id===s)).length
 return <div className="tk-screen du-course">
 <div className="tk-top"><button onClick={view==='map'?back:()=>setView('map')}><ChevronLeft size={18}/>{view==='map'?'Fasiküller':'Konu yolu'}</button><strong>{b.id} · TYT Matematik</strong><button aria-label="Çalışmadan çık" onClick={close}><X size={19}/></button></div>
 {error&&<div role="alert">Bu cihazda kayıt yapılamadı. Son ilerleme ve çizimler kaybolabilir.</div>}
 <div className="tk-scroll" ref={scroll} tabIndex={-1}>
 {!ready?<p role="status">Fasikül açılıyor…</p>:view==='map'?<div className="tk-map">
 <div className="tk-banner"><div className="tk-over">DUAYEN · {b.id}</div><h1>{b.title}</h1><p>{done} / {steps.length} adım · {p.submitted.length} / {b.tests.length} test</p><progress value={done} max={steps.length}/><button onClick={()=>go(p.step)}>{done?'Kaldığın yerden devam et':'Çalışmaya başla'} <ArrowRight size={18}/></button></div>
 {b.pdfs&&<nav className="du-pdf-links" aria-label="Fasikül PDF dosyaları">{Object.entries(b.pdfs).map(([name,file])=><a key={name} href={import.meta.env.BASE_URL+file} target="_blank" rel="noopener noreferrer">{name}</a>)}</nav>}
 <div className="du-map-list"><button onClick={()=>go('formulas')}><b>0. Formüller ve yöntemler</b><small>{b.formulas.length} kayıt · Her zaman geri dönebilirsin</small></button><button onClick={()=>go('intro-0')}><b>Başlamadan önce</b><small>{b.intro.length} kısa hazırlık sorusu</small></button>
 {b.chapters.map((c,i)=><details key={c.id}><summary><b>{i+1}. {c.title}</b><small>{c.lessons.length} ders · s. {c.page}</small></summary><button onClick={()=>go(c.id+'-summary')}><BookOpen size={16}/>Konu özeti ve kendini dene</button>{c.lessons.map(l=><button key={l.id} onClick={()=>go(l.id)}><BookOpen size={16}/>{l.title}<small>s. {l.page}</small></button>)}</details>)}
 <h2>Karma testler</h2>{b.tests.map((t,i)=><button key={t.id} onClick={()=>startTest(t)}><b>Test {i+1} · {t.level}</b><small>{t.qs.length} soru{p.submitted.includes(t.id)?' · Sonucu gör':''}</small></button>)}</div>
 </div>:view==='formulas'?<div className="tk-lesson du-reading"><h1>0. Formüller ve yöntemler</h1><FormulaList formulas={b.formulas}/><button onClick={()=>setView('study')}>Derse dön</button></div>:view==='review'&&test?<div className="tk-lesson"><TestReview test={test} p={p}/><button onClick={()=>setView('map')}>Konu yoluna dön</button></div>:<>
 <article className="tk-lesson du-reading">
 <div className="tk-meta"><span>{step.label}{step.page?' · s. '+step.page:''}</span><span>{index+1} / {steps.length}</span></div>
 <h1>{step.title}</h1>
 {step.id!=='formulas'&&<button className="du-ref" onClick={()=>setView('formulas')}>Formüllere dön</button>}
 <div className="tk-reading">{step.body}</div>
 </article>
 </>}
 </div>
 {ready&&view==='study'&&<div className="tk-bottom"><button aria-label="Önceki adım" onClick={()=>index?go(steps[index-1].id):setView('map')}><ArrowLeft size={18}/></button><button className="tk-primary" onClick={forward}>{index===steps.length-1?'Konu yoluna dön':'Devam et'} <ArrowRight size={18}/></button></div>}
 </div>
}
