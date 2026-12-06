import React,{useState} from 'react';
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
 labels:string[];
 onLabelsChange?:(labels:string[])=>void;
};

export function FocusHero({day,headline,emphasis,eyebrow,goalText,clock,labels,onLabelsChange}:Props){
 const {
  mode,setMode,preset,setPreset,customMinutes,setCustomMinutes,label,setLabel,
  running,accumulatedMs,displaySeconds,notice,busy,showPreset,setShowPreset,
  syncTarget,setTargetSeconds,startPause,reset,finishSave,ms,active,
 }=clock;
 const [draftLabel,setDraftLabel]=useState('');
 const [pickerOpen,setPickerOpen]=useState(false);
 const locked=running||accumulatedMs>0;

 function addLabel(){
  const next=draftLabel.trim();
  if(!next||!onLabelsChange)return;
  if(!labels.includes(next))onLabelsChange([...labels,next]);
  setLabel(next);setDraftLabel('');setPickerOpen(false);
 }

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
   <div className="focus-capsule-row">
    <div className="focus-display tabular-nums" aria-live="polite" aria-atomic="true">{formatClock(displaySeconds)}</div>
    <div className="focus-label-picker">
     <button type="button" className="focus-label-trigger" aria-expanded={pickerOpen} aria-haspopup="listbox" onClick={()=>setPickerOpen(v=>!v)}>
      {label||'Etiket'} <span aria-hidden="true">▾</span>
     </button>
     {pickerOpen&&<div className="focus-label-menu" role="listbox" aria-label="Çalışma etiketi">
      {labels.map(l=><button key={l} type="button" role="option" aria-selected={label===l} onClick={()=>{setLabel(l);setPickerOpen(false)}}>{l}</button>)}
      {onLabelsChange&&<div className="focus-label-add">
       <input value={draftLabel} maxLength={40} placeholder="Yeni etiket" aria-label="Yeni etiket" onChange={e=>setDraftLabel(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addLabel()}}}/>
       <button type="button" onClick={addLabel}>+ Ekle</button>
      </div>}
     </div>}
    </div>
    {mode==='pomodoro'&&<>
     <button type="button" className="focus-gear" aria-expanded={showPreset} aria-label="Pomodoro süresi" disabled={locked} onClick={()=>setShowPreset(v=>!v)}>⚙</button>
     {showPreset&&<div className="focus-presets">
      {FOCUS_PRESETS.map(p=><button key={p.id} type="button" aria-pressed={preset===p.id} disabled={locked} onClick={()=>{setPreset(p.id);syncTarget(p.id);if(p.id!=='custom')setShowPreset(false);}}>{p.label}</button>)}
      {preset==='custom'&&<label className="focus-custom">dk<input type="number" min={1} max={180} value={customMinutes} disabled={locked} onChange={e=>{const v=Math.max(1,Math.min(180,+e.target.value||1));setCustomMinutes(v);syncTarget('custom',v)}}/></label>}
     </div>}
    </>}
    <button type="button" className="primary focus-start" onClick={startPause}>{running?'Duraklat':'Başlat'}</button>
    {active&&<>
     <button type="button" className="focus-finish" disabled={busy||ms<1000} onClick={finishSave} title="Bitir ve kaydet">✓</button>
     <button type="button" className="focus-reset" disabled={busy||(!running&&accumulatedMs===0)} onClick={reset} title="Sıfırla">↺</button>
    </>}
   </div>
   {notice&&<p className="focus-notice" role="status">{notice}</p>}
   <span className="sr-only">{day} · {mode==='pomodoro'?formatClock(workSecondsForPreset(preset,customMinutes)):'serbest'}</span>
  </div>
 </section>;
}
