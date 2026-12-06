import React,{useEffect,useRef,useState} from 'react';
import {
 FOCUS_LABELS,
 FOCUS_PRESETS,
 FocusLabel,
 FocusMode,
 FocusPreset,
 FocusSession,
 formatClock,
 makeFocusSession,
 workSecondsForPreset,
} from './focusSessions';

type Props={
 day:string;
 headline:string;
 emphasis:string;
 eyebrow:string;
 goalText:string;
 onSave:(session:FocusSession)=>Promise<void>|void;
};

type LiveState={
 mode:FocusMode;
 preset:FocusPreset;
 customMinutes:number;
 label:FocusLabel;
 running:boolean;
 startedAt:number|null;
 accumulatedMs:number;
 targetSeconds:number;
};

const LIVE_KEY='duayen-focus-live';

function loadLive():Partial<LiveState>|null{
 try{const raw=sessionStorage.getItem(LIVE_KEY);return raw?JSON.parse(raw):null}catch{return null}
}
function storeLive(state:LiveState){
 try{sessionStorage.setItem(LIVE_KEY,JSON.stringify({mode:state.mode,preset:state.preset,customMinutes:state.customMinutes,label:state.label,running:state.running,startedAt:state.startedAt,accumulatedMs:state.accumulatedMs,targetSeconds:state.targetSeconds}))}catch{}
}
function clearLive(){try{sessionStorage.removeItem(LIVE_KEY)}catch{}}

function elapsedMs(state:Pick<LiveState,'running'|'startedAt'|'accumulatedMs'>,now:number){
 return state.accumulatedMs+(state.running&&state.startedAt?Math.max(0,now-state.startedAt):0);
}

export function FocusHero({day,headline,emphasis,eyebrow,goalText,onSave}:Props){
 const restored=loadLive();
 const [mode,setMode]=useState<FocusMode>(restored?.mode==='free'?'free':'pomodoro');
 const [preset,setPreset]=useState<FocusPreset>(restored?.preset&&FOCUS_PRESETS.some(p=>p.id===restored.preset)?restored.preset:'25/5');
 const [customMinutes,setCustomMinutes]=useState(typeof restored?.customMinutes==='number'?restored.customMinutes:25);
 const [label,setLabel]=useState<FocusLabel>(FOCUS_LABELS.includes(restored?.label as FocusLabel)?restored!.label as FocusLabel:'Matematik');
 const [running,setRunning]=useState(!!restored?.running);
 const [startedAt,setStartedAt]=useState<number|null>(typeof restored?.startedAt==='number'?restored.startedAt:null);
 const [accumulatedMs,setAccumulatedMs]=useState(typeof restored?.accumulatedMs==='number'?restored.accumulatedMs:0);
 const [targetSeconds,setTargetSeconds]=useState(typeof restored?.targetSeconds==='number'?restored.targetSeconds:workSecondsForPreset('25/5',25));
 const [now,setNow]=useState(Date.now());
 const [notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false);
 const [showPreset,setShowPreset]=useState(false);
 const sessionStart=useRef<number|null>(typeof restored?.startedAt==='number'?restored.startedAt:null);

 useEffect(()=>{
  const id=window.setInterval(()=>setNow(Date.now()),250);
  return ()=>clearInterval(id);
 },[]);

 useEffect(()=>{
  storeLive({mode,preset,customMinutes,label,running,startedAt,accumulatedMs,targetSeconds});
 },[mode,preset,customMinutes,label,running,startedAt,accumulatedMs,targetSeconds]);

 const ms=elapsedMs({running,startedAt,accumulatedMs},now);
 const displaySeconds=mode==='pomodoro'?Math.max(0,targetSeconds-Math.floor(ms/1000)):Math.floor(ms/1000);
 const progress=mode==='pomodoro'&&targetSeconds>0?Math.min(1,ms/(targetSeconds*1000)):0;

 useEffect(()=>{
  if(mode!=='pomodoro'||!running)return;
  if(ms<targetSeconds*1000)return;
  setRunning(false);setStartedAt(null);setAccumulatedMs(targetSeconds*1000);
 },[mode,running,ms,targetSeconds]);

 function syncTarget(next:FocusPreset,mins=customMinutes){
  if(running||accumulatedMs>0)return;
  setTargetSeconds(workSecondsForPreset(next,mins));
 }

 function startPause(){
  if(running){
   const t=Date.now();
   setAccumulatedMs(elapsedMs({running,startedAt,accumulatedMs},t));
   setRunning(false);setStartedAt(null);
   return;
  }
  const t=Date.now();
  if(sessionStart.current===null)sessionStart.current=t;
  if(mode==='pomodoro'&&accumulatedMs===0)setTargetSeconds(workSecondsForPreset(preset,customMinutes));
  setStartedAt(t);setRunning(true);setNotice('');
 }

 function reset(){
  setRunning(false);setStartedAt(null);setAccumulatedMs(0);
  sessionStart.current=null;clearLive();
  setTargetSeconds(mode==='pomodoro'?workSecondsForPreset(preset,customMinutes):0);
  setNotice('');
 }

 async function finishSave(){
  const t=Date.now();
  const total=elapsedMs({running,startedAt,accumulatedMs},t);
  if(total<1000){setNotice('Kaydetmek için en az 1 saniye çalış.');return}
  const started=sessionStart.current??startedAt??t-total;
  setBusy(true);
  try{
   const session=makeFocusSession({
    label,mode,preset:mode==='pomodoro'?preset:undefined,
    workMinutes:mode==='pomodoro'?(preset==='custom'?customMinutes:preset==='50/10'?50:25):undefined,
    startedAt:started,endedAt:t,milliseconds:total,
   });
   await onSave(session);
   setNotice(`Harika! ${Math.max(1,Math.round(total/60000))} dk ${label} çalışması kaydedildi.`);
   setRunning(false);setStartedAt(null);setAccumulatedMs(0);sessionStart.current=null;clearLive();
   setTargetSeconds(mode==='pomodoro'?workSecondsForPreset(preset,customMinutes):0);
  }catch(e){setNotice(e instanceof Error?e.message:String(e))}
  finally{setBusy(false)}
 }

 return <section className={'today-hero focus-hero'+(running?' is-running':'')} aria-label="Bugün odak kartı">
  <div className="focus-hero-copy">
   <span className="eyebrow">{eyebrow}</span>
   <h1>{headline}<em>{emphasis}</em></h1>
   <p>{goalText}</p>
  </div>
  <div className="focus-console" aria-label="Odak kronometresi">
   <div className="focus-mode" role="tablist" aria-label="Sayaç modu">
    <button type="button" role="tab" aria-selected={mode==='pomodoro'} disabled={running||accumulatedMs>0} onClick={()=>{setMode('pomodoro');syncTarget(preset);}}>Pomodoro ({formatClock(workSecondsForPreset(preset,customMinutes))})</button>
    <button type="button" role="tab" aria-selected={mode==='free'} disabled={running||accumulatedMs>0} onClick={()=>{setMode('free');if(!running&&accumulatedMs===0)setTargetSeconds(0);}}>Serbest (0:00)</button>
   </div>
   {mode==='pomodoro'&&<div className="focus-presets">
    <button type="button" className="focus-gear" aria-expanded={showPreset} aria-label="Pomodoro süresi" disabled={running||accumulatedMs>0} onClick={()=>setShowPreset(v=>!v)}>⚙</button>
    {showPreset&&FOCUS_PRESETS.map(p=><button key={p.id} type="button" aria-pressed={preset===p.id} disabled={running||accumulatedMs>0} onClick={()=>{setPreset(p.id);syncTarget(p.id);if(p.id!=='custom')setShowPreset(false);}}>{p.label}</button>)}
    {showPreset&&preset==='custom'&&<label className="focus-custom">dk<input type="number" min={1} max={180} value={customMinutes} disabled={running||accumulatedMs>0} onChange={e=>{const v=Math.max(1,Math.min(180,+e.target.value||1));setCustomMinutes(v);syncTarget('custom',v)}}/></label>}
   </div>}
   <div className="focus-ring-wrap" data-progress={Math.round(progress*100)}>
    <svg className="focus-ring" viewBox="0 0 100 100" aria-hidden="true">
     <circle cx="50" cy="50" r="46" pathLength="1"/>
     <circle cx="50" cy="50" r="46" pathLength="1" style={{strokeDasharray:`${progress} ${1-progress}`,strokeDashoffset:0}}/>
    </svg>
    <div className="focus-display tabular-nums" aria-live="polite" aria-atomic="true">{formatClock(displaySeconds)}</div>
   </div>
   <div className="focus-labels" role="group" aria-label="Ders etiketi">
    {FOCUS_LABELS.map(l=><button key={l} type="button" aria-pressed={label===l} onClick={()=>setLabel(l)}>{l}</button>)}
   </div>
   <div className="focus-actions">
    <button type="button" className="primary" onClick={startPause}>{running?'Duraklat':'Başlat'}</button>
    <button type="button" disabled={busy||ms<1000} onClick={finishSave}>Bitir ve kaydet</button>
    <button type="button" disabled={busy||(!running&&accumulatedMs===0)} onClick={reset}>Sıfırla</button>
   </div>
   {notice&&<p className="focus-notice" role="status">{notice}</p>}
   <span className="sr-only">{day}</span>
  </div>
 </section>;
}
