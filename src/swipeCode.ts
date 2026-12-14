import {useRef,useState} from 'react';
import type {PointerEvent,MouseEvent as ReactMouseEvent} from 'react';
import type {Code} from './learning';

export type SwipeDir='right'|'up'|'left';
export type SwipeOption={dir:SwipeDir;arrow:string;code:Code;emoji:string;label:string};

// Cevaplı soruda: sağ = emin, yukarı = kararsız, sol = tahmin. Boşta: sağ = zaman yetmedi, yukarı = kararsız, sol = bilmiyorum.
export const ANSWERED_SWIPES:SwipeOption[]=[
 {dir:'left',arrow:'←',code:'guess',emoji:'🎲',label:'Tahmin ettim'},
 {dir:'up',arrow:'↑',code:'unsure',emoji:'🤔',label:'Kararsızım'},
 {dir:'right',arrow:'→',code:'sure',emoji:'✅',label:'Eminim'}
];
export const BLANK_SWIPES:SwipeOption[]=[
 {dir:'left',arrow:'←',code:'unknown',emoji:'❓',label:'Bilmiyorum'},
 {dir:'up',arrow:'↑',code:'unsure',emoji:'🤔',label:'Kararsızım'},
 {dir:'right',arrow:'→',code:'time',emoji:'⏳',label:'Zaman yetmedi'}
];
export const BLANK_HINT_MS=60000;
const THRESHOLD=48;

/** Dominant-axis direction of a drag; downward drags are ignored. */
export function swipeDirection(dx:number,dy:number,threshold=THRESHOLD):SwipeDir|null{
 const ax=Math.abs(dx),ay=Math.abs(dy);
 if(Math.max(ax,ay)<threshold)return null;
 if(dy<0&&ay>=ax*Math.sqrt(3))return 'up';
 if(ax>=ay||dy<0)return dx>0?'right':'left';
 return null;
}

export type SwipeOffset={dx:number;dy:number};

/** Pointer-drag recogniser. Captures option drags and suppresses their synthetic click. */
export function useSwipe(enabled:boolean,onSwipe:(d:SwipeDir,offset:SwipeOffset)=>void,onGestureStart?:(answer?:string)=>void){
 const start=useRef<{id:number;x:number;y:number;answer?:string}|null>(null),moved=useRef(false),selectedOnPointerDown=useRef(false);
 const [live,setLive]=useState<SwipeDir|null>(null),[offset,setOffset]=useState<SwipeOffset|null>(null);
 const reset=()=>{start.current=null;setLive(null);setOffset(null)};
 return {live,handlers:{
  onPointerDown:(e:PointerEvent<HTMLElement>)=>{if(!enabled)return;moved.current=false;selectedOnPointerDown.current=false;const target=e.target instanceof Element?e.target.closest<HTMLElement>('[data-answer]'):null;const answer=target?.dataset.answer;start.current={id:e.pointerId,x:e.clientX,y:e.clientY,answer};if(answer){selectedOnPointerDown.current=true;onGestureStart?.(answer);try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}}},
  onPointerMove:(e:PointerEvent<HTMLElement>)=>{const s=start.current;if(!s||s.id!==e.pointerId)return;const dx=e.clientX-s.x,dy=e.clientY-s.y,d=swipeDirection(dx,dy,12);if(d&&!moved.current){moved.current=true;try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}if(!selectedOnPointerDown.current)onGestureStart?.(s.answer)}setOffset({dx,dy});setLive(swipeDirection(dx,dy));},
  onPointerUp:(e:PointerEvent<HTMLElement>)=>{const s=start.current;if(!s||s.id!==e.pointerId)return;const dx=e.clientX-s.x,dy=e.clientY-s.y,d=swipeDirection(dx,dy);reset();if(d){moved.current=true;onSwipe(d,{dx,dy})}},
  onPointerCancel:()=>{reset();moved.current=false;selectedOnPointerDown.current=false},
  onClickCapture:(e:ReactMouseEvent<HTMLElement>)=>{if(selectedOnPointerDown.current||moved.current){selectedOnPointerDown.current=false;moved.current=false;e.preventDefault();e.stopPropagation()}}
 },offset};
}

// Review gestures must never grade an answer or turn a pinch into a page change.
export function useReviewSwipe(enabled:boolean,move:(step:-1|1)=>void){
 const start=useRef<{id:number;x:number;y:number}|null>(null)
 const dragged=useRef(false)
 return {
  onPointerDown:(e:PointerEvent<HTMLElement>)=>{
   dragged.current=false
   start.current=enabled&&e.isPrimary&&e.button===0?{id:e.pointerId,x:e.clientX,y:e.clientY}:null
  },
  onPointerMove:(e:PointerEvent<HTMLElement>)=>{
   const p=start.current
   if(!p||p.id!==e.pointerId||dragged.current)return
   if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>12){
    dragged.current=true
    if(e.currentTarget.hasPointerCapture(e.pointerId)===false&&e.buttons)e.currentTarget.setPointerCapture(e.pointerId)
   }
  },
  onPointerUp:(e:PointerEvent<HTMLElement>)=>{
   const p=start.current
   start.current=null
   if(!enabled||!p||p.id!==e.pointerId)return
   const dx=e.clientX-p.x,dy=e.clientY-p.y
   if(Math.abs(dx)>=THRESHOLD&&Math.abs(dx)>Math.abs(dy)*1.4){
    dragged.current=true
    move(dx<0?1:-1)
   }
  },
  onPointerCancel:()=>{start.current=null},
  onClickCapture:(e:ReactMouseEvent<HTMLElement>)=>{
   if(dragged.current&&e.detail){e.preventDefault();e.stopPropagation()}
   dragged.current=false
  }
 }
}
