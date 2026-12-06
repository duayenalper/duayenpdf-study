import React,{useEffect,useState} from 'react';
import {formatClock} from './focusSessions';

type Props={
 open:boolean;
 elapsedMs:number;
 labels:string[];
 busy?:boolean;
 onSave:(label:string)=>void|Promise<void>;
 onCancel:()=>void;
 onLabelsChange?:(labels:string[])=>void;
};

export function FocusSaveModal({open,elapsedMs,labels,busy,onSave,onCancel,onLabelsChange}:Props){
 const [picked,setPicked]=useState(labels[0]||'Konu Çalışması');
 const [draft,setDraft]=useState('');
 useEffect(()=>{
  if(!open)return;
  setPicked(labels[0]||'Konu Çalışması');
  setDraft('');
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape'&&!busy)onCancel()};
  window.addEventListener('keydown',onKey);
  return ()=>window.removeEventListener('keydown',onKey);
 },[open,labels,busy,onCancel]);
 if(!open)return null;
 const secs=Math.max(0,Math.floor(elapsedMs/1000));

 function addAndPick(){
  const next=draft.trim();
  if(!next)return;
  if(onLabelsChange&&!labels.includes(next))onLabelsChange([...labels,next]);
  setPicked(next);setDraft('');
 }

 return (
  <div className="focus-save-backdrop" role="presentation" onClick={()=>{if(!busy)onCancel()}}>
   <section
    className="focus-save-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="focus-save-title"
    onClick={e=>e.stopPropagation()}
   >
    <p className="eyebrow">Odak</p>
    <h2 id="focus-save-title">Çalışmayı Kaydet</h2>
    <p className="focus-save-lead">
     <strong className="tabular-nums">{formatClock(secs)}</strong> çalıştın. Bu çalışmayı ne olarak kaydedelim?
    </p>
    <div className="track-chips focus-save-chips" role="group" aria-label="Çalışma etiketi">
     {labels.map(l=>(
      <button key={l} type="button" className="track-chip" aria-pressed={picked===l} onClick={()=>setPicked(l)}>{l}</button>
     ))}
    </div>
    {onLabelsChange&&(
     <div className="focus-save-custom">
      <label htmlFor="focus-save-custom">Özel etiket</label>
      <input
       id="focus-save-custom"
       value={draft}
       maxLength={40}
       placeholder="Örn. Fizyoloji"
       aria-label="Özel çalışma etiketi"
       onChange={e=>setDraft(e.target.value)}
       onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addAndPick()}}}
      />
      <button type="button" disabled={!draft.trim()} onClick={addAndPick}>Ekle</button>
     </div>
    )}
    <div className="focus-save-actions">
     <button type="button" className="primary" disabled={busy||!picked.trim()} onClick={()=>void onSave(picked.trim())}>Kaydet</button>
     <button type="button" disabled={busy} onClick={onCancel}>Kaydetme</button>
    </div>
   </section>
  </div>
 );
}
