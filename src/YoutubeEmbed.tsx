import React,{useState,useSyncExternalStore} from 'react';
import {Video} from 'lucide-react';
import {youtubeEmbedUrl} from './videoRecommendations';
import './video.css';

function subscribe(callback:()=>void){
 window.addEventListener('online',callback);
 window.addEventListener('offline',callback);
 return ()=>{
  window.removeEventListener('online',callback);
  window.removeEventListener('offline',callback);
 };
}
const isOnline=()=>navigator.onLine;

function Player({embed,title}:{embed:string;title:string}){
 const [play,setPlay]=useState(false);
 return <>
  <button type="button" aria-expanded={play} onClick={()=>setPlay(!play)}
   aria-label={play?undefined:`İnternetle oynat: ${title}`}>{play?'Oynatıcıyı kapat':'İnternetle oynat'}</button>
  {play&&<div className="youtube-embed">
   <iframe title={title} src={embed} allow="encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>
  </div>}
 </>;
}

export function YoutubeEmbed({url,title,allowPlayback=false}:{url:string;title:string;allowPlayback?:boolean}){
 const embed=youtubeEmbedUrl(url);
 const online=useSyncExternalStore(subscribe,isOnline);
 if(!embed)return null;
 return <div className="assigned-video">
  {allowPlayback&&online?<Player key={embed} embed={embed} title={title}/>:<>
   <div className="video-local-cover" aria-hidden="true"><Video/></div>
   <small>{allowPlayback?'Video için internet gerekiyor.':'YouTube’da başka içeriklere geçiş engellenemediği için öğrenci oynatması kapalı.'}</small>
  </>}
 </div>;
}
