import React from 'react';

type Role='student'|'coach';

export function RoleOnboarding({onChoose}:{onChoose:(role:Role)=>void}){
 return (
  <section className="role-onboarding" aria-labelledby="role-onboarding-title">
   <p className="eyebrow">Başla</p>
   <h1 id="role-onboarding-title">Nasıl kullanacaksın?</h1>
   <p className="role-onboarding-support">Tek seçim yeterli. İstediğin zaman Profil’den değiştirebilirsin.</p>
   <div className="role-onboarding-choices">
    <button type="button" className="role-onboarding-card" aria-label="Öğrenci" onClick={()=>onChoose('student')}>
     <span className="role-onboarding-symbol" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-2a8 8 0 0 1 16 0v2"/></svg>
     </span>
     <strong aria-hidden="true">Öğrenci</strong>
     <small>PDF çöz, programını takip et, gelişimini gör.</small>
    </button>
    <button type="button" className="role-onboarding-card" aria-label="Eğitim koçu" onClick={()=>onChoose('coach')}>
     <span className="role-onboarding-symbol" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16v16H4zM8 3v5m8-5v5M4 10h16"/></svg>
     </span>
     <strong aria-hidden="true">Eğitim koçu</strong>
     <small>Program hazırla, materyal ekle, raporları aç.</small>
    </button>
   </div>
  </section>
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
