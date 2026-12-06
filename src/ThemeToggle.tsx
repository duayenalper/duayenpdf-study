import React from 'react';

function SunIcon({className}:{className?:string}){
 return (
  <svg className={className} viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
   <circle cx="12" cy="12" r="4"/>
   <path d="M12 2v2.2M12 19.8V22M2 12h2.2M19.8 12H22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"/>
  </svg>
 );
}

function MoonIcon({className}:{className?:string}){
 return (
  <svg className={className} viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="currentColor">
   <path d="M20.2 14.2A7.6 7.6 0 0 1 9.8 3.8 8.2 8.2 0 1 0 20.2 14.2Z"/>
  </svg>
 );
}

type Props={
 night:boolean;
 onToggle:()=>void;
};

/** Sliding sun/moon theme switch for the top app bar. */
export function ThemeToggle({night,onToggle}:Props){
 return (
  <button
   type="button"
   className={'theme-toggle'+(night?' is-night':'')}
   aria-label={night?'Açık temaya geç':'Gece temasına geç'}
   title={night?'Açık tema':'Gece tema'}
   aria-pressed={night}
   onClick={onToggle}
  >
   <span className="theme-toggle-track" aria-hidden="true">
    <span className="theme-toggle-ghost theme-toggle-ghost-sun"><SunIcon/></span>
    <span className="theme-toggle-ghost theme-toggle-ghost-moon"><MoonIcon/></span>
    <span className="theme-toggle-thumb">
     {night?<MoonIcon className="theme-toggle-thumb-ico"/>:<SunIcon className="theme-toggle-thumb-ico"/>}
    </span>
   </span>
  </button>
 );
}
