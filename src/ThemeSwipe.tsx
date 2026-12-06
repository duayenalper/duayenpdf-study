import React,{useRef} from 'react';
import {VISUAL_ORDER,type VisualIdentity} from './brand';

export function nextVisual(current:VisualIdentity,dir:'next'|'prev'):VisualIdentity{
 const order=VISUAL_ORDER;
 const i=Math.max(0,order.indexOf(current));
 const n=dir==='next'?(i+1)%order.length:(i-1+order.length)%order.length;
 return order[n];
}

/** Horizontal swipe recognizer (Apple-like hysteresis, ignore vertical scrolls). */
export function useThemeSwipe(onSwipe:(dir:'next'|'prev')=>void){
 const start=useRef<{x:number;y:number;id:number}|null>(null);
 return {
  onPointerDown:(e:React.PointerEvent)=>{
   if(e.pointerType==='mouse'&&e.button!==0)return;
   start.current={x:e.clientX,y:e.clientY,id:e.pointerId};
  },
  onPointerUp:(e:React.PointerEvent)=>{
   const s=start.current;start.current=null;
   if(!s||s.id!==e.pointerId)return;
   const dx=e.clientX-s.x,dy=e.clientY-s.y;
   if(Math.abs(dx)<48||Math.abs(dx)<Math.abs(dy)*1.6)return;
   onSwipe(dx<0?'next':'prev');
  },
  onPointerCancel:()=>{start.current=null},
 };
}

export function ThemePager({
 visual,atelierHint,nightHint,legacyHint,onChoose,title,body,
}:{
 visual:VisualIdentity;
 atelierHint:string;
 nightHint:string;
 legacyHint:string;
 onChoose:(id:VisualIdentity)=>void;
 title:string;
 body:string;
}){
 const swipe=useThemeSwipe(dir=>onChoose(nextVisual(visual,dir)));
 const pages: {id:VisualIdentity;label:string;hint:string}[]=[
  {id:'atelier',label:'Açık Tema (Modern)',hint:atelierHint},
  {id:'night',label:'Koyu Tema (Gece Odak)',hint:nightHint},
  {id:'legacy',label:'Klasik Mor',hint:legacyHint},
 ];
 return (
  <section className="card theme-pager-card">
   <h2>{title}</h2>
   <p>{body}</p>
   <p className="theme-pager-hint">Kartı sağa-sola kaydır veya seç.</p>
   <div className="theme-pager" role="group" aria-label={title} {...swipe}>
    <div className="theme-pager-track theme-pager-track-3" data-active={visual}>
     {pages.map(p=>(
      <button key={p.id} type="button" className="theme-page" aria-pressed={visual===p.id} onClick={()=>onChoose(p.id)}>
       <strong>{p.label}</strong>
       <small>{p.hint}</small>
      </button>
     ))}
    </div>
    <div className="theme-pager-dots" aria-hidden="true">
     {pages.map(p=><i key={p.id} data-active={visual===p.id||undefined}/>)}
    </div>
   </div>
  </section>
 );
}
