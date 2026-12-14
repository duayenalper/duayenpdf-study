import React,{useEffect,useRef,useState} from 'react';
import {
 FOCUS_PRESETS,
 FocusLabel,
 FocusMode,
 FocusPreset,
 FocusSession,
 formatClock,
 makeFocusSession,
 workSecondsForPreset,
} from './focusSessions';
import {readStudyLabels} from './studyTrack';

export type FocusLive={
 mode:FocusMode;
 preset:FocusPreset;
 customMinutes:number;
 label:FocusLabel;
 running:boolean;
 startedAt:number|null;
 accumulatedMs:number;
 targetSeconds:number;
 sessionStartedAt:number|null;
};

const LIVE_KEY='duayen-focus-live';

export function loadFocusLive():Partial<FocusLive>|null{
 try{const raw=sessionStorage.getItem(LIVE_KEY);return raw?JSON.parse(raw):null}catch{return null}
}
export function storeFocusLive(state:FocusLive){
 try{sessionStorage.setItem(LIVE_KEY,JSON.stringify(state))}catch{}
}
export function clearFocusLive(){try{sessionStorage.removeItem(LIVE_KEY)}catch{}}

export function elapsedMs(state:Pick<FocusLive,'running'|'startedAt'|'accumulatedMs'>,now:number){
 return state.accumulatedMs+(state.running&&state.startedAt?Math.max(0,now-state.startedAt):0);
}

export function displaySecondsFor(state:Pick<FocusLive,'mode'|'running'|'startedAt'|'accumulatedMs'|'targetSeconds'>,now:number){
 const ms=elapsedMs(state,now);
 return state.mode==='pomodoro'?Math.max(0,state.targetSeconds-Math.floor(ms/1000)):Math.floor(ms/1000);
}

export function focusClockActive(state:Pick<FocusLive,'running'|'accumulatedMs'>){
 return state.running||state.accumulatedMs>0;
}

export type FocusClock=ReturnType<typeof useFocusClock>;

export function useFocusClock(onSave:(session:FocusSession)=>Promise<void>|void,opts?:{autoStart?:boolean}){
 const restored=loadFocusLive();
 // Default to free chronometer; only keep pomodoro when a live session restored it.
 const [mode,setMode]=useState<FocusMode>(restored?.mode==='pomodoro'?'pomodoro':'free');
 const [preset,setPreset]=useState<FocusPreset>(restored?.preset&&FOCUS_PRESETS.some(p=>p.id===restored.preset)?restored.preset:'25/5');
 const [customMinutes,setCustomMinutes]=useState(typeof restored?.customMinutes==='number'?restored.customMinutes:25);
 const initialLabels=readStudyLabels();
 const [label,setLabel]=useState<FocusLabel>(
  typeof restored?.label==='string'&&restored.label.trim()?restored.label:
  (initialLabels[0]||'Konu Çalışması')
 );
 const [running,setRunning]=useState(!!restored?.running);
 const [startedAt,setStartedAt]=useState<number|null>(typeof restored?.startedAt==='number'?restored.startedAt:null);
 const [accumulatedMs,setAccumulatedMs]=useState(typeof restored?.accumulatedMs==='number'?restored.accumulatedMs:0);
 const [targetSeconds,setTargetSeconds]=useState(
  typeof restored?.targetSeconds==='number'?restored.targetSeconds:
  (restored?.mode==='pomodoro'?workSecondsForPreset(restored.preset&&FOCUS_PRESETS.some(p=>p.id===restored.preset)?restored.preset:'25/5',typeof restored.customMinutes==='number'?restored.customMinutes:25):0)
 );
 const [now,setNow]=useState(Date.now());
 const [notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false);
 const [showPreset,setShowPreset]=useState(false);
 const sessionStart=useRef<number|null>(typeof restored?.sessionStartedAt==='number'?restored.sessionStartedAt:typeof restored?.startedAt==='number'?restored.startedAt:null);
 const autoStarted=useRef(false);

 useEffect(()=>{
  const id=window.setInterval(()=>setNow(Date.now()),250);
  return ()=>clearInterval(id);
 },[]);

 // Student entry: start free chronometer once if nothing is already in progress.
 useEffect(()=>{
  if(!opts?.autoStart||autoStarted.current)return;
  if(running||accumulatedMs>0){autoStarted.current=true;return}
  autoStarted.current=true;
  const t=Date.now();
  sessionStart.current=t;
  setMode('free');
  setTargetSeconds(0);
  setStartedAt(t);
  setRunning(true);
 },[opts?.autoStart,running,accumulatedMs]);

 useEffect(()=>{
  storeFocusLive({mode,preset,customMinutes,label,running,startedAt,accumulatedMs,targetSeconds,sessionStartedAt:sessionStart.current});
 },[mode,preset,customMinutes,label,running,startedAt,accumulatedMs,targetSeconds]);

 const ms=elapsedMs({running,startedAt,accumulatedMs},now);
 const displaySeconds=displaySecondsFor({mode,running,startedAt,accumulatedMs,targetSeconds},now);
 const progress=mode==='pomodoro'&&targetSeconds>0?Math.min(1,ms/(targetSeconds*1000)):0;
 const active=focusClockActive({running,accumulatedMs});

 useEffect(()=>{
  if(mode!=='pomodoro'||!running)return;
  if(ms<targetSeconds*1000)return;
  setRunning(false);setStartedAt(null);setAccumulatedMs(targetSeconds*1000);
 },[mode,running,ms,targetSeconds]);

 useEffect(()=>{
  if(!notice)return;
  const id=window.setTimeout(()=>setNotice(''),3400);
  return ()=>clearTimeout(id);
 },[notice]);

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
  sessionStart.current=null;clearFocusLive();
  setTargetSeconds(mode==='pomodoro'?workSecondsForPreset(preset,customMinutes):0);
  setNotice('');
 }

 const [saveOpen,setSaveOpen]=useState(false);

 function requestFinish(){
  const t=Date.now();
  const total=elapsedMs({running,startedAt,accumulatedMs},t);
  if(running){
   setAccumulatedMs(total);
   setRunning(false);setStartedAt(null);
  }
  if(total<1000){setNotice('Kaydetmek için en az 1 saniye çalış.');return}
  setNotice('');
  setSaveOpen(true);
 }

 function cancelFinish(){setSaveOpen(false)}

 async function confirmSave(chosenLabel:string){
  const t=Date.now();
  const total=elapsedMs({running,startedAt,accumulatedMs},t);
  if(total<1000){setNotice('Kaydetmek için en az 1 saniye çalış.');setSaveOpen(false);return}
  const started=sessionStart.current??startedAt??t-total;
  const useLabel=(chosenLabel.trim()||label||'Konu Çalışması');
  setLabel(useLabel);
  setBusy(true);
  try{
   const session=makeFocusSession({
    label:useLabel,mode,preset:mode==='pomodoro'?preset:undefined,
    workMinutes:mode==='pomodoro'?(preset==='custom'?customMinutes:preset==='50/10'?50:25):undefined,
    startedAt:started,endedAt:t,milliseconds:total,
   });
   await onSave(session);
   setNotice(`Harika! ${Math.max(1,Math.round(total/60000))} dk ${useLabel} çalışması kaydedildi.`);
   setRunning(false);setStartedAt(null);setAccumulatedMs(0);sessionStart.current=null;clearFocusLive();
   setTargetSeconds(mode==='pomodoro'?workSecondsForPreset(preset,customMinutes):0);
   setSaveOpen(false);
  }catch(e){setNotice(e instanceof Error?e.message:String(e))}
  finally{setBusy(false)}
 }

 /** @deprecated use requestFinish + confirmSave */
 async function finishSave(){requestFinish()}

 return {
  mode,setMode,preset,setPreset,customMinutes,setCustomMinutes,label,setLabel,
  running,accumulatedMs,targetSeconds,setTargetSeconds,now,ms,displaySeconds,progress,active,
  notice,busy,showPreset,setShowPreset,syncTarget,startPause,reset,finishSave,
  saveOpen,requestFinish,confirmSave,cancelFinish,
 };
}

function FloatIconPlay(){
 return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14Z"/></svg>;
}
function FloatIconPause(){
 return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm6.5 0H17a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-3.5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/></svg>;
}
function FloatIconStop(){
 return <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>;
}

export function FloatingFocusPill({clock}:{clock:FocusClock}){
 if(!clock.active||clock.saveOpen)return null;
 const playLabel=clock.running?'Duraklat':'Başlat';
 return <div className={'focus-float'+(clock.running?' is-running':'')} role="status" aria-live="polite" aria-label={`Odak sayacı ${formatClock(clock.displaySeconds)}`}>
  <span className="focus-float-time tabular-nums" aria-hidden="true">{formatClock(clock.displaySeconds)}</span>
  <div className="focus-float-actions" role="group" aria-label="Odak kontrolleri">
   <button type="button" className="focus-media-btn" aria-label={playLabel} title={playLabel} onClick={clock.startPause}>{clock.running?<FloatIconPause/>:<FloatIconPlay/>}</button>
   <button type="button" className="focus-media-btn focus-media-stop" aria-label="Durdur ve kaydet" title="Durdur ve kaydet" disabled={clock.busy||clock.ms<1000} onClick={clock.requestFinish}><FloatIconStop/></button>
  </div>
 </div>;
}

export function useFocusDocumentTitle(clock:FocusClock,baseTitle:string){
 useEffect(()=>{
  if(!clock.active){document.title=baseTitle;return}
  document.title=`(${formatClock(clock.displaySeconds)}) Duayen Study`;
  return ()=>{document.title=baseTitle};
 },[clock.active,clock.displaySeconds,baseTitle]);
}
