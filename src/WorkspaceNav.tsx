import React from 'react';
import {useThemeSwipe} from './ThemeSwipe';
type Role='student'|'coach';
export type WorkspaceTab='today'|'program'|'solve'|'progress'|'profile'|'coach-programs'|'coach-reports';
const student: [WorkspaceTab,string,string][]=[['today','Bugün','M3 10 12 3l9 7v11H3zM9 21v-8h6v8'],['program','Program','M4 5h16v16H4zM8 3v5m8-5v5M4 10h16'],['solve','Çöz','M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h4'],['progress','Gelişim','M4 20V12m6 8V5m6 15v-9m5 9H3'],['profile','Profil','M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-2a8 8 0 0 1 16 0v2']];
const coach:typeof student=[['coach-programs','Programlar',student[1][2]],['coach-reports','Raporlar',student[3][2]],student[4]];
export function readWorkspaceTab(role:Role):WorkspaceTab{const tabs=role==='student'?student:coach;try{const saved=sessionStorage.getItem('duayen-tab-'+role);return tabs.find(t=>t[0]===saved)?.[0]??tabs[0][0]}catch{return tabs[0][0]}}
export function WorkspaceNav({role,tab,navigate,onThemeSwipe}:{role:Role;tab:WorkspaceTab;navigate:(t:WorkspaceTab)=>void;onThemeSwipe?:(dir:'next'|'prev')=>void}){
 const swipe=useThemeSwipe(dir=>onThemeSwipe?.(dir));
 return <nav className="workspace-nav" aria-label={role==='student'?'Öğrenci menüsü':'Koç menüsü'} {...(onThemeSwipe?swipe:{})}>{(role==='student'?student:coach).map(([id,label,d])=><button key={id} className={tab===id?'is-current':undefined} aria-label={label+' sekmesi'} aria-current={tab===id?'page':undefined} onClick={()=>navigate(id)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg><span>{label}</span></button>)}</nav>
}
