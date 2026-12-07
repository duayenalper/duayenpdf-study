import React from 'react';
import {
 FOCUS_PRESETS,
 formatClock,
 workSecondsForPreset,
} from './focusSessions';
import type {FocusClock} from './focusClock';

type Props={
 day:string;
 headline:string;
 emphasis:string;
 support:string;
 studiedMs:number;
 clock:FocusClock;
};

function IconPlay(){
 return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14Z"/></svg>;
}
function IconPause(){
 return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M7 5h3.5a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm6.5 0H17a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-3.5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/></svg>;
}
function IconStop(){
 return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>;
}

export function FocusHero({day,headline,emphasis,support,studiedMs,clock}:Props){
 const {
  mode,setMode,preset,setPreset,customMinutes,setCustomMinutes,
  running,accumulatedMs,displaySeconds,notice,busy,showPreset,setShowPreset,
  syncTarget,setTargetSeconds,startPause,requestFinish,ms,
 }=clock;
 const locked=running||accumulatedMs>0;
 const studiedMin=Math.max(0,Math.round(studiedMs/60000));
 const playLabel=running?'Duraklat':'Başlat';

 return <section className={'today-hero focus-hero is-compact is-media'+(running?' is-running':'')} aria-label="Bugün odak kartı">
  <div className="focus-hero-top">
   <h1>{headline}<em>{emphasis}</em></h1>
   <div className="focus-hero-meta" aria-label="Bugünkü süre özeti">
    <span className="focus-hero-meta-badge tabular-nums">{studiedMin} dk · {day}</span>
   </div>
  </div>
  <p className="focus-hero-support">{support}</p>
  <div className="focus-capsule" aria-label="Odak kronometresi">
   <div className="focus-mode" role="tablist" aria-label="Sayaç modu">
    <button type="button" role="tab" aria-selected={mode==='free'} disabled={locked} onClick={()=>{setMode('free');if(!locked)setTargetSeconds(0);}}>Kronometre</button>
    <button type="button" role="tab" aria-selected={mode==='pomodoro'} disabled={locked} onClick={()=>{setMode('pomodoro');syncTarget(preset);}}>Pomodoro</button>
   </div>
   <div className="focus-stage">
    <div className="focus-display tabular-nums" aria-live="polite" aria-atomic="true">{formatClock(displaySeconds)}</div>
    <div className="focus-media-controls" role="group" aria-label="Odak kontrolleri">
     <button type="button" className="focus-media-btn" aria-label={playLabel} title={playLabel} onClick={startPause}>
      {running?<IconPause/>:<IconPlay/>}
     </button>
     <button type="button" className="focus-media-btn focus-media-stop" aria-label="Durdur ve kaydet" title="Durdur ve kaydet" disabled={busy||ms<1000} onClick={requestFinish}>
      <IconStop/>
     </button>
     {mode==='pomodoro'&&<button type="button" className="focus-media-btn focus-gear" aria-expanded={showPreset} aria-label="Pomodoro süresi" disabled={locked} onClick={()=>setShowPreset(v=>!v)}>⚙</button>}
    </div>
   </div>
   {mode==='pomodoro'&&showPreset&&<div className="focus-presets">
    {FOCUS_PRESETS.map(p=><button key={p.id} type="button" aria-pressed={preset===p.id} disabled={locked} onClick={()=>{setPreset(p.id);syncTarget(p.id);if(p.id!=='custom')setShowPreset(false);}}>{p.label}</button>)}
    {preset==='custom'&&<label className="focus-custom">dk<input type="number" min={1} max={180} value={customMinutes} disabled={locked} onChange={e=>{const v=Math.max(1,Math.min(180,+e.target.value||1));setCustomMinutes(v);syncTarget('custom',v)}}/></label>}
   </div>}
   {notice&&<p className="focus-notice" role="status">{notice}</p>}
   <span className="sr-only">{day} · {mode==='pomodoro'?formatClock(workSecondsForPreset(preset,customMinutes)):'serbest'}</span>
  </div>
 </section>;
}
