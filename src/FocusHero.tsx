import React from 'react';
import {
 FOCUS_LABELS,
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
  mode,setMode,preset,setPreset,customMinutes,setCustomMinutes,label,setLabel,
  running,accumulatedMs,displaySeconds,progress,notice,busy,showPreset,setShowPreset,
  syncTarget,setTargetSeconds,startPause,reset,finishSave,ms,
 }=clock;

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
