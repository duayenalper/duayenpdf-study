import React,{useEffect,useState} from 'react';
import {STUDY_TRACKS,type StudyTrackId,applyStudyTrack,readStudyTrack} from './studyTrack';

type Role='student'|'coach';

export function RoleOnboarding({
 open,
 onChoose,
 onDismiss,
 onTrackChosen,quick,
}:{
 open:boolean;quick?:(action:'sample'|'library'|'backup')=>void;
 onChoose:(role:Role)=>void;
 onDismiss:()=>void;
 onTrackChosen?:(id:StudyTrackId)=>void;
}){
 const [step,setStep]=useState<'role'|'track'>('role');
 useEffect(()=>{
  if(!open){setStep('role');return}
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')onDismiss()};
  window.addEventListener('keydown',onKey);
  return ()=>window.removeEventListener('keydown',onKey);
 },[open,onDismiss]);
 if(!open)return null;

 function pickStudent(){
  onChoose('student');
  if(readStudyTrack()){onDismiss();return}
  setStep('track');
 }
 function pickCoach(){
  onChoose('coach');
  onDismiss();
 }
 function pickTrack(id:StudyTrackId){
  applyStudyTrack(id);
  onTrackChosen?.(id);
  onDismiss();
 }

 return (
  <div className="role-modal-backdrop" role="presentation" onClick={onDismiss}>
   <section
    className="role-onboarding role-modal"
    role="dialog"
    aria-modal="true"
    aria-label={step==='role'?'Nasıl kullanacaksın?':'Neye hazırlanıyorsun?'}
    onClick={e=>e.stopPropagation()}
   >
    <button type="button" className="role-modal-close" aria-label="Kapat" onClick={onDismiss}>×</button>
    {step==='role'?<>
     <p className="eyebrow"><img width="36" height="36" src={import.meta.env.BASE_URL+"icon.svg"} alt=""/> Duayen Study</p>
     <h1 id="role-onboarding-title">Nasıl kullanacaksın?</h1>
     <p className="role-onboarding-support">Rolünü daha sonra üst menüden değiştirebilirsin.</p>
     <div className="role-onboarding-choices">
      <button type="button" className="role-onboarding-card" aria-label="Öğrenci" onClick={pickStudent}>
       <span className="role-onboarding-symbol" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-2a8 8 0 0 1 16 0v2"/></svg>
       </span>
       <strong aria-hidden="true">Öğrenciyim</strong>
       <small>PDF çöz, süre tut, gelişimini izle.</small>
      </button>
      <button type="button" className="role-onboarding-card" aria-label="Eğitim koçu" onClick={pickCoach}>
       <span className="role-onboarding-symbol" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v16H4zM8 3v5m8-5v5M4 10h16"/></svg>
       </span>
       <strong aria-hidden="true">Eğitim koçuyum</strong>
       <small>Program oluştur, paket hazırla, rapor oku.</small>
      </button>
     </div>
     {quick?<div className="begin"><button onClick={()=>quick('sample')}>Örnek testi dene</button><button onClick={()=>quick('library')}>Kitabımı ekle</button><button onClick={()=>quick('backup')}>Yedekten dön</button></div>:<button type="button" className="role-modal-continue" onClick={pickStudent}>Öğrenci olarak devam et</button>}
    </>:<>
     <p className="eyebrow">Hedef</p>
     <h1 id="role-onboarding-title">Neye hazırlanıyorsun?</h1>
     <p className="role-onboarding-support">Odak etiketleri buna göre şekillenir. İstediğin zaman Profil’den değiştirebilirsin.</p>
     <div className="track-chips" role="group" aria-label="Alan seçimi">
      {STUDY_TRACKS.map(t=><button key={t.id} type="button" className="track-chip" onClick={()=>pickTrack(t.id)}>{t.label}</button>)}
     </div>
     <button type="button" className="role-modal-continue" onClick={()=>pickTrack('')}>Atla</button>
    </>}
   </section>
  </div>
 );
}

export const ROLE_ONBOARD_KEY='duayen-role-onboarded';

export function readRoleOnboarded():boolean{
 try{return localStorage.getItem(ROLE_ONBOARD_KEY)==='1'}catch{return true}
}

export function writeRoleOnboarded(){
 try{localStorage.setItem(ROLE_ONBOARD_KEY,'1')}catch{}
}

export function inferRoleOnboarded(data:{attempts:unknown[];programs:{drafts:unknown[];received:unknown[];completions:unknown[]}}):boolean{
 if(readRoleOnboarded())return true;
 const had=data.attempts.length>0||data.programs.drafts.length>0||data.programs.received.length>0||data.programs.completions.length>0;
 if(had){writeRoleOnboarded();return true}
 return false;
}
