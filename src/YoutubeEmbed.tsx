import React,{useState} from 'react';
import {youtubeId,youtubeThumbnail} from './videoRecommendations';

type Props={
 url:string;
 title:string;
};

/** Click-to-play YouTube embed (nocookie). Stays inside the app chrome. */
export function YoutubeEmbed({url,title}:Props){
 const id=youtubeId(url);
 const [play,setPlay]=useState(false);
 if(!id)return null;
 const thumb=youtubeThumbnail(url);
 const embed=`https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`;
 if(!play){
  return (
   <button type="button" className="youtube-embed-poster" onClick={()=>setPlay(true)} aria-label={`${title} videosunu sitede oynat`}>
    {thumb?<img src={thumb} alt="" width={480} height={270}/>:<span className="youtube-embed-fallback"/>}
    <span className="youtube-embed-play" aria-hidden="true">▶</span>
   </button>
  );
 }
 return (
  <div className="youtube-embed">
   <iframe
    title={title}
    src={embed}
    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
    allowFullScreen
    loading="lazy"
    referrerPolicy="strict-origin-when-cross-origin"
   />
  </div>
 );
}
