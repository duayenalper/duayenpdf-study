import React,{useEffect} from 'react';

type Role='student'|'coach';

export function RoleOnboarding({
 open,
 onChoose,
 onDismiss,
}:{
 open:boolean;
 onChoose:(role:Role)=>void;
 onDismiss:()=>void;
}){
 useEffect(()=>{
  if(!open)return;
  const onKey=(e:KeyboardEvent)=>{if(e.key==='Escape')onDismiss()};
  window.addEventListener('keydown',onKey);
  return ()=>window.removeEventListener('keydown',onKey);
 },[open,onDismiss]);
 if(!open)return null;
 return (
  <div className="role-modal-backdrop" role="presentation" onClick={onDismiss}>
   <section
    className="role-onboarding role-modal"
    role="dialog"
    aria-modal="true"
    aria-labelledby="role-onboarding-title"
    onClick={e=>e.stopPropagation()}
   >
    <button type="button" className="role-modal-close" aria-label="Kapat" onClick={onDismiss}>×</button>
    <p className="eyebrow">Başla</p>
    <h1 id="role-onboarding-title">Nasıl kullanacaksın?</h1>
    <p className="role-onboarding-support">İstediğin zaman üst çubuktaki rol rozetinden değiştirebilirsin. Şimdilik arka planda öğrenci ekranı hazır.</p>
    <div className="role-onboarding-choices">
     <button type="button" className="role-onboarding-card" aria-label="Öğrenci" onClick={()=>onChoose('student')}>
      <span className="role-onboarding-symbol" aria-hidden="true">
       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-2a8 8 0 0 1 16 0v2"/></svg>
      </span>
      <strong aria-hidden="true">Öğrenciyim</strong>
      <small>PDF çöz, süre tut, gelişimini izle.</small>
     </button>
     <button type="button" className="role-onboarding-card" aria-label="Eğitim koçu" onClick={()=>onChoose('coach')}>
      <span className="role-onboarding-symbol" aria-hidden="true">
       <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v16H4zM8 3v5m8-5v5M4 10h16"/></svg>
      </span>
      <strong aria-hidden="true">Eğitim koçuyum</strong>
      <small>Program oluştur, paket hazırla, rapor oku.</small>
     </button>
    </div>
    <button type="button" className="role-modal-continue" onClick={onDismiss}>Öğrenci olarak devam et</button>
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
