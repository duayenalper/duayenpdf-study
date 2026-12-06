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
 eyebrow:string;
 goalText:string;
 clock:FocusClock;
};

export function FocusHero({day,headline,emphasis,eyebrow,goalText,clock}:Props){
 const {
  mode,setMode,preset,setPreset,customMinutes,setCustomMinutes,
  running,accumulatedMs,displaySeconds,notice,busy,showPreset,setShowPreset,
  syncTarget,setTargetSeconds,startPause,requestFinish,ms,active,
 }=clock;
 const locked=running||accumulatedMs>0;

 return <section className={'today-hero focus-hero is-compact'+(running?' is-running':'')} aria-label="Bugün odak kartı">
  <div className="focus-hero-copy">
   <span className="eyebrow">{eyebrow}</span>
   <h1>{headline}<em>{emphasis}</em></h1>
   <p>{goalText}</p>
  </div>
  <div className="focus-capsule" aria-label="Odak kronometresi">
   <div className="focus-mode" role="tablist" aria-label="Sayaç modu">
    <button type="button" role="tab" aria-selected={mode==='pomodoro'} disabled={locked} onClick={()=>{setMode('pomodoro');syncTarget(preset);}}>Pomodoro</button>
    <button type="button" role="tab" aria-selected={mode==='free'} disabled={locked} onClick={()=>{setMode('free');if(!locked)setTargetSeconds(0);}}>Kronometre</button>
   </div>
   {!active&&<>
    <div className="focus-capsule-row focus-capsule-idle">
     <div className="focus-display tabular-nums" aria-live="polite" aria-atomic="true">{formatClock(displaySeconds)}</div>
     {mode==='pomodoro'&&<button type="button" className="focus-gear" aria-expanded={showPreset} aria-label="Pomodoro süresi" onClick={()=>setShowPreset(v=>!v)}>⚙</button>}
     <button type="button" className="primary focus-start" onClick={startPause}>Başlat</button>
    </div>
    {mode==='pomodoro'&&showPreset&&<div className="focus-presets">
     {FOCUS_PRESETS.map(p=><button key={p.id} type="button" aria-pressed={preset===p.id} onClick={()=>{setPreset(p.id);syncTarget(p.id);if(p.id!=='custom')setShowPreset(false);}}>{p.label}</button>)}
     {preset==='custom'&&<label className="focus-custom">dk<input type="number" min={1} max={180} value={customMinutes} onChange={e=>{const v=Math.max(1,Math.min(180,+e.target.value||1));setCustomMinutes(v);syncTarget('custom',v)}}/></label>}
    </div>}
   </>}
   {active&&<>
    <div className="focus-display tabular-nums focus-display-active" aria-live="polite" aria-atomic="true">{formatClock(displaySeconds)}</div>
    <div className="focus-run-actions" role="group" aria-label="Odak kontrolleri">
     <button type="button" className="focus-pause" onClick={startPause}>{running?'Duraklat':'Devam Et'}</button>
     <button type="button" className="focus-finish" disabled={busy||ms<1000} onClick={requestFinish}>Bitir</button>
    </div>
   </>}
   {notice&&<p className="focus-notice" role="status">{notice}</p>}
   <span className="sr-only">{day} · {mode==='pomodoro'?formatClock(workSecondsForPreset(preset,customMinutes)):'serbest'}</span>
  </div>
 </section>;
}
