import React,{useEffect,useRef,useState} from 'react';

export type BookRequest = {
 file: File; mode:'instant'|'end'; from:number; to:number; subject:string; key:string; seconds?:number; confidence?:boolean; inspect?:boolean
};

function valid(r:BookRequest){
 return r?.file instanceof File && r.file.type==='application/pdf' &&
  (r.mode==='instant'||r.mode==='end') && typeof r.subject==='string' &&
  typeof r.key==='string' && Number.isSafeInteger(r.from) && Number.isSafeInteger(r.to) &&
  (r.seconds===undefined||Number.isInteger(r.seconds)&&r.seconds>=0&&r.seconds<=3600) &&
  (r.confidence===undefined||typeof r.confidence==="boolean") && r.from>=1 && r.to>=r.from;
}

// The existing Library schema stores metadata in books, PDF bytes in documents.
function hasPersonalBook():Promise<boolean>{
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('duayen-library');
  request.onupgradeneeded=()=>request.transaction?.abort();
  request.onerror=()=>request.error?.name==='AbortError'?resolve(false):reject(request.error);
  request.onsuccess=()=>{
   const db=request.result;
   if(!db.objectStoreNames.contains('books')){db.close();resolve(false);return}
   const tx=db.transaction('books','readonly');
   const cursor=tx.objectStore('books').openCursor();
   let found=false;
   tx.oncomplete=()=>{db.close();resolve(found)};
   tx.onabort=()=>{db.close();reject(tx.error)};
   cursor.onsuccess=()=>{
    const row=cursor.result;
    if(!row)return;
    if(!row.value.archived){found=true;return}
    row.continue();
   };
  };
 });
}

export function usePersonalBook(enabled:boolean){
 const [found,setFound]=useState<boolean>();
 useEffect(()=>{
  if(!enabled)return;
  let generation=0;
  const refresh=()=>{
   const token=++generation;
   void hasPersonalBook().then(value=>{if(token===generation)setFound(value)}).catch(()=>{
    if(token===generation)setFound(previous=>previous??false);
   });
  };
  refresh();
  window.addEventListener('focus',refresh);
  return ()=>{generation++;window.removeEventListener('focus',refresh)};
 },[enabled]);
 return found;
}

export function Books({adding,personal,begin,target,upload,duration,confidence}:{target:string;upload:(file:File)=>void;duration:number;confidence:boolean;adding:boolean;personal:boolean;begin:(r:BookRequest)=>void}){
 const frame=useRef<HTMLIFrameElement>(null);
 const [expanded,expand]=useState(false);
 const [state,setState]=useState<'loading'|'ready'|'error'>('loading');
 const [version,retry]=useState(0);
 const callback=useRef(begin);
 callback.current=begin;
 useEffect(()=>{
  const timer=window.setTimeout(()=>setState(s=>s==='loading'?'error':s),15000);
  function receive(event:MessageEvent){
   if(event.origin!==location.origin||event.source!==frame.current?.contentWindow)return;
   const data=event.data;
   if((data?.type==='library.zip'||data?.type==='library.single')&&data.file instanceof File)upload(data.file);
   if(data?.type==='library.ready')setState('ready');
   if(data?.type==='library.overlay')expand(data.expanded===true);
   if(data?.type==='library.start'&&valid(data.request)){
    expand(false);
    callback.current(data.request);
   }
  }
  window.addEventListener('message',receive);
  return ()=>{clearTimeout(timer);window.removeEventListener('message',receive)};
 },[version]);
 return <>
  {state==='error'&&<p role="alert">Kitaplık yüklenemedi. <button onClick={()=>{setState('loading');retry(version+1)}}>Yeniden dene</button></p>}
  <iframe key={version} ref={frame} className={'study-library'+(expanded?' expanded':'')} title="Duayen Kitaplık"
   src={import.meta.env.BASE_URL+'kitaplik/index.html?seconds='+duration+'&confidence='+Number(confidence)+(target?'#'+target:adding?'#add':personal?'':'#demo')}/>
 </>;
}
