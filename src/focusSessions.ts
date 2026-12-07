import {localDay} from './learning';

export type FocusMode='pomodoro'|'free';
export type FocusPreset='25/5'|'50/10'|'custom';
export type FocusLabel=string;

export type FocusSession={
 id:string;
 label:FocusLabel;
 mode:FocusMode;
 preset?:FocusPreset;
 workMinutes?:number;
 startedAt:number;
 endedAt:number;
 milliseconds:number;
 day:string;
};

/** @deprecated Dinamik etiketler studyTrack üzerinden gelir; geriye dönük import için. */
export const FOCUS_LABELS:FocusLabel[]=['Konu Çalışması','Soru Çözümü','Deneme','Tekrar'];
export const FOCUS_PRESETS: {id:FocusPreset;work:number;break:number;label:string}[]=[
 {id:'25/5',work:25,break:5,label:'25/5'},
 {id:'50/10',work:50,break:10,label:'50/10'},
 {id:'custom',work:25,break:5,label:'Özel'},
];

export const FOCUS_STORAGE_KEY='focusSessions';

export function workSecondsForPreset(preset:FocusPreset,customMinutes:number):number{
 if(preset==='25/5')return 25*60;
 if(preset==='50/10')return 50*60;
 return Math.max(1,Math.round(customMinutes*60));
}

export function formatClock(totalSeconds:number):string{
 const s=Math.max(0,Math.floor(totalSeconds));
 const h=Math.floor(s/3600),m=Math.floor((s%3600)/60),sec=s%60;
 if(h>0)return h+':'+String(m).padStart(2,'0')+':'+String(sec).padStart(2,'0');
 return m+':'+String(sec).padStart(2,'0');
}

export function focusMsForDay(sessions:FocusSession[],day:string):number{
 return sessions.filter(s=>s.day===day).reduce((n,s)=>n+s.milliseconds,0);
}

export type FocusDayGroup={day:string;totalMs:number;items:FocusSession[]};

/** Newest day first; within a day, newest session first. */
export function groupFocusByDay(sessions:FocusSession[]):FocusDayGroup[]{
 const byDay=new Map<string,FocusSession[]>();
 for(const s of [...sessions].sort((a,b)=>b.endedAt-a.endedAt||b.startedAt-a.startedAt)){
  const list=byDay.get(s.day);
  if(list)list.push(s);
  else byDay.set(s.day,[s]);
 }
 return [...byDay.entries()]
  .sort((a,b)=>b[0].localeCompare(a[0]))
  .map(([day,items])=>({day,items,totalMs:items.reduce((n,s)=>n+s.milliseconds,0)}));
}

export function focusMinutes(ms:number):number{
 return Math.max(ms>0?1:0,Math.round(ms/60000));
}

export function makeFocusSession(input:{
 label:FocusLabel;
 mode:FocusMode;
 preset?:FocusPreset;
 workMinutes?:number;
 startedAt:number;
 endedAt:number;
 milliseconds:number;
}):FocusSession{
 return {
  id:crypto.randomUUID(),
  label:input.label,
  mode:input.mode,
  ...(input.preset?{preset:input.preset}:{}),
  ...(input.workMinutes!==undefined?{workMinutes:input.workMinutes}:{}),
  startedAt:input.startedAt,
  endedAt:input.endedAt,
  milliseconds:Math.max(0,Math.floor(input.milliseconds)),
  day:localDay(new Date(input.endedAt)),
 };
}

export function validFocusSessions(v:unknown):v is FocusSession[]{
 if(!Array.isArray(v))return false;
 return v.every(s=>!!s&&typeof s==='object'&&typeof s.id==='string'&&typeof s.label==='string'&&(s.mode==='pomodoro'||s.mode==='free')&&typeof s.startedAt==='number'&&typeof s.endedAt==='number'&&typeof s.milliseconds==='number'&&typeof s.day==='string');
}
