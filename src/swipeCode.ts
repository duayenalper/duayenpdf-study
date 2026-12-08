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
 if(ax>=ay)return dx>0?'right':'left';
 return dy<0?'up':null;
}

/** Pointer-drag recogniser. Suppresses the click that ends a drag so option buttons are not triggered. */
export function useSwipe(enabled:boolean,onSwipe:(d:SwipeDir)=>void){
 const start=useRef<{id:number;x:number;y:number}|null>(null),moved=useRef(false);
 const [live,setLive]=useState<SwipeDir|null>(null);
 const reset=()=>{start.current=null;setLive(null)};
 return {live,handlers:{
  onPointerDown:(e:PointerEvent<HTMLElement>)=>{if(!enabled)return;moved.current=false;start.current={id:e.pointerId,x:e.clientX,y:e.clientY}},
  onPointerMove:(e:PointerEvent<HTMLElement>)=>{const s=start.current;if(!s||s.id!==e.pointerId)return;const d=swipeDirection(e.clientX-s.x,e.clientY-s.y,12);if(d&&!moved.current){moved.current=true;try{e.currentTarget.setPointerCapture(e.pointerId)}catch{}}setLive(swipeDirection(e.clientX-s.x,e.clientY-s.y));},
  onPointerUp:(e:PointerEvent<HTMLElement>)=>{const s=start.current;if(!s||s.id!==e.pointerId)return;const d=swipeDirection(e.clientX-s.x,e.clientY-s.y);reset();if(d){moved.current=true;onSwipe(d)}},
  onPointerCancel:reset,
  onClickCapture:(e:ReactMouseEvent<HTMLElement>)=>{if(moved.current){moved.current=false;e.preventDefault();e.stopPropagation()}}
 }};
}
