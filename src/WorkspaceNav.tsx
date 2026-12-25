import React,{useEffect,useRef} from 'react';
type Role='student'|'coach';
export type WorkspaceTab='library'|'today'|'program'|'solve'|'progress'|'profile'|'coach-programs'|'coach-reports';
const base: [WorkspaceTab,string,string][]=[['today','Bugün','M3 10 12 3l9 7v11H3zM9 21v-8h6v8'],['program','Program','M4 5h16v16H4zM8 3v5m8-5v5M4 10h16'],['solve','Çöz','M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h4'],['progress','Gelişim','M4 20V12m6 8V5m6 15v-9m5 9H3'],['profile','Profil','M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21v-2a8 8 0 0 1 16 0v2']];
const student:typeof base=[base[0],['library','Kitaplık','M4 4v16M8 4v16M12 6v14M16 4l4 15'],['solve','Defterim','M5 3h15v18H5zM3 7h4m-4 5h4m-4 5h4M11 8h5m-5 4h4'],['program','Plan',base[1][2]],base[3]];
const coach:typeof base=[['coach-programs','Programlar',base[1][2]],['coach-reports','Raporlar',base[3][2]],base[4]];

/** Oturumda seçili sekmeyi hatırlar; ilk açılışta Bugün / Programlar. */
export function readWorkspaceTab(role:Role):WorkspaceTab{
 const tabs=role==='student'?student:coach;
 try{
  const saved=sessionStorage.getItem('duayen-tab-'+role);
  return tabs.find(t=>t[0]===saved)?.[0]??tabs[0][0];
 }catch{return tabs[0][0]}
}

export function WorkspaceNav({role,tab,navigate}:{role:Role;tab:WorkspaceTab;navigate:(t:WorkspaceTab)=>void}){
 const browser=window as Window&{StudyNavigation?:{postMessage:(message:string)=>void};webkit?:{messageHandlers?:{StudyNavigation?:{postMessage:(message:string)=>void}}}};
 const host=useRef(import.meta.env.VITE_STUDY_MOBILE==='1'?(browser.StudyNavigation??browser.webkit?.messageHandlers?.StudyNavigation):undefined).current;
 const tabs=role==='student'?student:coach;
 const currentNavigate=useRef(navigate);
 currentNavigate.current=navigate;
 useEffect(()=>{
  if(!host)return;
  document.documentElement.dataset.studyHost='flutter';
  let last='';
  const notify=()=>{
   const visible=!document.querySelector('dialog[open],.role-modal,.study-library.expanded');
   const value=JSON.stringify({role,tab,visible});
   if(value!==last){last=value;host.postMessage(value)}
  };
  const select=(event:Event)=>{
   const next=(event as CustomEvent<WorkspaceTab>).detail;
   if(tabs.some(t=>t[0]===next)&&!document.querySelector('dialog[open],.role-modal,.study-library.expanded'))currentNavigate.current(next);
  };
  const observer=new MutationObserver(notify);
  observer.observe(document.getElementById('root')!,{childList:true,subtree:true,attributes:true,attributeFilter:['open','class']});
  document.addEventListener('study:navigate',select);
  notify();
  return ()=>{
   observer.disconnect();
   document.removeEventListener('study:navigate',select);
   host.postMessage(JSON.stringify({role,tab,visible:false}));
  };
 },[host,role,tab,tabs]);
 if(host)return null;
 return <nav className="workspace-nav" aria-label={role==='student'?'Öğrenci menüsü':'Koç menüsü'}>{tabs.map(([id,label,d])=><button key={id} className={tab===id?'is-current':undefined} aria-label={label+' sekmesi'} aria-current={tab===id?'page':undefined} onClick={()=>navigate(id)}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d}/></svg><span>{label}</span></button>)}</nav>
}
