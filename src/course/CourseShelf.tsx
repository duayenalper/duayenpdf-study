import React,{lazy,Suspense,useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import type {CourseSolveRequest} from './solve'
import {ArrowRight,ChevronDown,Calculator,BookOpen,Atom,FlaskConical,Leaf,Landmark,Globe2,Brain,BookMarked,Feather,LockKeyhole} from 'lucide-react'
import {offersCourse,subjects} from './model'
import type {StudyTrackId} from '../studyTrack'
import './course.css'
const Course=lazy(()=>import('./Course'))
const icons=[Calculator,BookOpen,Atom,FlaskConical,Leaf,Landmark,Globe2,Brain,BookMarked,Feather]
export function CourseShelf({track,anchor,paused,loading,error,solve}:{track:StudyTrackId;anchor:HTMLElement|null;paused:boolean;loading:boolean;error:string;solve:(request:CourseSolveRequest,signal:AbortSignal)=>Promise<void>}){
 const [math,expand]=useState(false)
 const [open,setOpen]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null)
 const pending=useRef<AbortController|null>(null)
 function close(){pending.current?.abort();pending.current=null;setOpen(false)}
 async function launch(request:CourseSolveRequest){
  if(pending.current)return
  const controller=new AbortController()
  pending.current=controller
  try{await solve(request,controller.signal)}
  finally{if(pending.current===controller)pending.current=null}
 }
 const available=offersCourse(track)
 useEffect(()=>{
  const el=dialog.current
  if(!open||!available||paused||!anchor||!el)return
  const old=document.body.style.overflow
  document.body.style.overflow='hidden'
  el.showModal()
  return ()=>{el.close();document.body.style.overflow=old}
 },[open,available,paused,anchor])
 if(!available)return null
 return <>{anchor&&createPortal(<section className="tk-shelf" aria-label="Dersler">
  <div className="tk-label"><strong>Dersler</strong><span>TYT / AYT</span></div>
  <div className="tk-grid">{subjects.map((name,i)=>{
   const Icon=icons[i]
   return <button key={name} disabled={!!i} aria-expanded={i?undefined:math} aria-controls={i?undefined:'tk-levels'} onClick={()=>expand(!math)}>
    <Icon size={17} aria-hidden/>{name}{!i&&<ChevronDown size={15} aria-hidden/>}
   </button>
  })}</div>
  {math&&<div id="tk-levels">
   <button onClick={()=>setOpen(true)} aria-label="TYT Matematik"><span>TYT <small>Fasiküller</small></span><ArrowRight size={18}/></button>
   <button disabled><span>AYT <small>Yakında</small></span><LockKeyhole size={15}/></button>
  </div>}
 </section>,anchor)}
  <dialog ref={dialog} className="tk" aria-label="TYT Matematik" onCancel={e=>{e.preventDefault();close()}}>
   {open&&<Suspense fallback={<button onClick={close}>Bugün’e dön</button>}><Course close={close} solve={request=>void launch(request)}/></Suspense>}
   {open&&loading&&<p className="course-launch-status" role="status">Fasikül soruları hazırlanıyor…</p>}
   {open&&!loading&&error&&<p className="course-launch-status" role="alert">{error}</p>}
  </dialog>
 </>
}
