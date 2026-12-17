import React,{lazy,Suspense,useEffect,useRef,useState} from 'react'
import {ArrowRight,ChevronDown,Calculator,BookOpen,Atom,FlaskConical,Leaf,Landmark,Globe2,Brain,BookMarked,Feather,LockKeyhole} from 'lucide-react'
import {offersCourse,subjects} from './model'
import type {StudyTrackId} from '../studyTrack'
import './course.css'
const Course=lazy(()=>import('./Course'))
const icons=[Calculator,BookOpen,Atom,FlaskConical,Leaf,Landmark,Globe2,Brain,BookMarked,Feather]
export function CourseShelf({track}:{track:StudyTrackId}){
 const [math,expand]=useState(false)
 const [open,setOpen]=useState(false)
 const dialog=useRef<HTMLDialogElement>(null)
 const available=offersCourse(track)
 useEffect(()=>{
  const el=dialog.current
  if(!open||!available||!el)return
  const old=document.body.style.overflow
  document.body.style.overflow='hidden'
  el.showModal()
  return ()=>{el.close();document.body.style.overflow=old}
 },[open,available])
 if(!available)return null
 return <section className="tk-shelf" aria-label="Dersler">
  <div className="tk-label"><strong>Dersler</strong><span>TYT / AYT</span></div>
  <div className="tk-grid">{subjects.map((name,i)=>{
   const Icon=icons[i]
   return <button key={name} disabled={!!i} aria-expanded={i?undefined:math} aria-controls={i?undefined:'tk-levels'} onClick={()=>expand(!math)}>
    <Icon size={17} aria-hidden/>{name}{!i&&<ChevronDown size={15} aria-hidden/>}
   </button>
  })}</div>
  {math&&<div id="tk-levels">
   <button onClick={()=>setOpen(true)} aria-label="TYT Matematik"><span>TYT <small>Temel Kavramlar</small></span><ArrowRight size={18}/></button>
   <button disabled><span>AYT <small>Yakında</small></span><LockKeyhole size={15}/></button>
  </div>}
  <dialog ref={dialog} className="tk" aria-label="TYT Matematik" onCancel={e=>{e.preventDefault();setOpen(false)}}>
   {open&&<Suspense fallback={<button onClick={()=>setOpen(false)}>Bugün’e dön</button>}><Course close={()=>setOpen(false)}/></Suspense>}
  </dialog>
 </section>
}
