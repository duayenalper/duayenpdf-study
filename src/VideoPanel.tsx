import React,{useEffect,useRef,useState} from 'react';
import type {ProgramData} from './program';
import type {TopicStats} from './insights';
import {uid} from './storage';
import {normalizeVideoUrl,youtubeThumbnail,fetchYoutubeMeta,suggestions,saveResource,createVideoTask,type VideoResource,type VideoSuggestion} from './videoRecommendations';
import {TrDateInput,isoToTr} from './TrDateInput';
const unspecified='Konu belirtilmemiş';

export function VideoPanel({data,stats,day,change,error}:{data:ProgramData;stats:TopicStats[];day:string;change:(d:ProgramData)=>Promise<void>;error:(s:string)=>void}){
 const library=data.videoLibrary??[],tasks=data.personalVideoTasks??[];
 const topics=stats.filter(s=>s.topic!==unspecified);
 const [choice,setChoice]=useState('auto'),[form,setForm]=useState<VideoResource|null>(null),[taskDates,setTaskDates]=useState<Record<string,string>>({}),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[autoTitle,setAutoTitle]=useState(false),[lookingUp,setLookingUp]=useState(false);
 const lookupGen=useRef(0),autoTitleRef=useRef(autoTitle);
 autoTitleRef.current=autoTitle;
 const formUrl=form?.url??'';
 const thumb=form?youtubeThumbnail(formUrl):null;
 useEffect(()=>{
  const url=normalizeVideoUrl(formUrl);
  if(!url){setLookingUp(false);return}
  const gen=++lookupGen.current;
  setLookingUp(true);
  const ac=new AbortController();
  fetchYoutubeMeta(url,ac.signal).then(meta=>{
   if(gen!==lookupGen.current||!meta)return;
   setForm(current=>{
    if(!current||normalizeVideoUrl(current.url)!==url)return current;
    const fillTitle=!current.title.trim()||autoTitleRef.current;
    if(fillTitle)queueMicrotask(()=>setAutoTitle(true));
    return {...current,title:fillTitle?meta.title:current.title,teacher:!current.teacher.trim()?meta.author:current.teacher};
   });
  }).finally(()=>{if(gen===lookupGen.current)setLookingUp(false)});
  return()=>ac.abort();
 },[formUrl]);
 const selected=choice==='auto'?topics[0]:topics.find(t=>JSON.stringify([t.subject,t.topic])===choice);
 const visible=suggestions(data,selected);
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setNotice('');try{await fn()}catch(e){error(String(e))}finally{setBusy(false)}};
 const openForm=(v?:VideoSuggestion)=>{setAutoTitle(false);setForm(v?{id:v.source==='local'?v.id:uid(),title:v.title,teacher:v.teacher,subject:v.subject,topic:v.topic,url:v.url,minutes:v.minutes}:{id:uid(),title:'',teacher:'',subject:selected?.subject??'',topic:selected?.topic??'',url:'',minutes:20})};
 const save=()=>{if(!form)return;const url=normalizeVideoUrl(form.url);if(!url){error('Geçerli, HTTPS YouTube video bağlantısı girin.');return}run(async()=>{const next=saveResource(library,{...form,url,title:form.title.trim(),teacher:form.teacher.trim(),subject:form.subject.trim(),topic:form.topic.trim()});await change({...data,videoLibrary:next});setForm(null);setNotice('Video kaydedildi.')})};
 const dateFor=(key:string)=>taskDates[key]||day;
 const addTask=(v:VideoSuggestion)=>run(async()=>{
  const resource:VideoResource={id:v.id,title:v.title,teacher:v.teacher,subject:v.subject,topic:v.topic,url:v.url,minutes:v.minutes};
  const next=createVideoTask(tasks,resource,dateFor(v.id+v.source),uid());
  if(next===tasks){setNotice('Bu video seçilen tarihte zaten programında.');return}
  await change({...data,personalVideoTasks:next});setNotice('Kişisel video görevi eklendi.');
 });
 return <section className="card video-panel"><h2>Konuya göre hoca ve video</h2><p>Koçunun gönderdiği videoları ve kendi kaydettiğin kaynakları konu analizine göre eşleştir.</p>
 <label>Öneri konusu<select value={choice} onChange={e=>setChoice(e.target.value)}><option value="auto">Öncelikli konu</option><option value="all">Tüm kayıtlı videolar</option>{topics.map(t=><option key={JSON.stringify([t.subject,t.topic])} value={JSON.stringify([t.subject,t.topic])}>{t.subject} — {t.topic}</option>)}</select></label>
 {selected&&<p><strong>{selected.subject} — {selected.topic}</strong> {selected.eligible?'· %'+Math.round(selected.struggling/selected.eligible*100)+' zorlanma':''}</p>}
 {!visible.length&&<p>Bu konu için kayıtlı video bulunamadı. Koçunun videosunu içe aktar veya kendi bağlantını ekle.</p>}
 {selected&&<p><a href={'https://www.youtube.com/results?search_query='+encodeURIComponent(selected.subject+' '+selected.topic+' konu anlatımı')} target="_blank" rel="noopener noreferrer">YouTube’da konu anlatımı ara</a> <small>(İnternet gerekir; arama sonucu otomatik doğrulanmaz.)</small></p>}
 <div className="plan-nav"><button disabled={busy} onClick={()=>openForm()}>Video bağlantısı ekle</button></div>
 {form&&<div className="plan-task video-edit-card"><h3>Video kaynağını düzenle</h3>
  {thumb&&<div className="video-preview-card" aria-live="polite"><img src={thumb} alt="" width={240} height={135}/><div><strong>{form.title.trim()||(lookingUp?'Başlık alınıyor…':'YouTube önizlemesi')}</strong><p>{form.teacher.trim()||'Kanal bilgisi bağlantıdan doldurulabilir'}</p></div></div>}
  <div className="fields">{([['subject','Video dersi'],['topic','Video konusu'],['title','Video başlığı'],['teacher','Hoca veya kanal'],['url','YouTube video bağlantısı']] as const).map(([key,label])=><label key={key}>{label}<input type={key==='url'?'url':'text'} value={form[key]} onChange={e=>{if(key==='title')setAutoTitle(false);setForm({...form,[key]:e.target.value})}}/></label>)}<label>Video süresi (dk)<input type="number" min="0" max="1440" value={form.minutes} onChange={e=>setForm({...form,minutes:+e.target.value})}/></label></div><button className="primary" disabled={busy} onClick={save}>Video kaydet</button><button disabled={busy} onClick={()=>setForm(null)}>İptal</button></div>}
 {visible.map(v=>{
  const key=v.id+v.source,preview=youtubeThumbnail(v.url);
  return <article className="plan-task video-result-card" key={key}>
   {preview&&<img className="video-thumb" src={preview} alt="" width={160} height={90}/>}
   <div className="video-result-body">
    <h3>{v.title}</h3><p>{v.teacher||'Hoca belirtilmemiş'} · {v.subject} — {v.topic||'Konu belirtilmemiş'} · {v.minutes} dk</p><small>{v.source==='coach'?'Koç programından':'Yerel video kütüphanesi'}</small><p><a href={v.url} target="_blank" rel="noopener noreferrer">YouTube’da aç</a></p>
    <TrDateInput label="Video görevi tarihi" value={dateFor(key)} onChange={iso=>setTaskDates(d=>({...d,[key]:iso}))}/>
    <button className="primary" disabled={busy} onClick={()=>addTask(v)}>Kişisel video görevi ekle</button><button disabled={busy} onClick={()=>openForm(v)}>{v.source==='local'?'Videoyu düzenle':'Kütüphaneye kopyala'}</button>{v.source==='local'&&<button disabled={busy} onClick={()=>run(()=>change({...data,videoLibrary:library.map(x=>x.id===v.id?{...x,archived:true}:x)}))}>Videoyu arşivle</button>}
   </div>
  </article>})}
 {library.some(v=>v.archived)&&<details><summary>Arşivlenen videolar</summary>{library.filter(v=>v.archived).map(v=><p key={v.id}>{v.title} <button disabled={busy} onClick={()=>run(()=>change({...data,videoLibrary:library.map(x=>x.id===v.id?{...x,archived:false}:x)}))}>Videoyu geri al</button></p>)}</details>}
 <h3>Kişisel video görevlerim</h3><p>Bu görevler kişisel çalışma alanına aittir; koçunun gönderdiği programı veya raporunu değiştirmez.</p>
 {!tasks.length&&<p>Henüz kişisel video görevin yok.</p>}
 {[...tasks].sort((a,b)=>Number(a.completedAt!==undefined)-Number(b.completedAt!==undefined)||a.date.localeCompare(b.date)).map(t=><article className="plan-task" key={t.id}><strong>{t.title}</strong><p>{isoToTr(t.date)} · {t.subject} — {t.topic} · {t.minutes} dk</p><p>{t.completedAt!==undefined?'Tamamlandı ✓':t.date<day?'Gecikmiş':t.date===day?'Bugün':'Planlandı'} · <a href={t.url} target="_blank" rel="noopener noreferrer">YouTube’da aç</a></p><button disabled={busy} onClick={()=>run(()=>change({...data,personalVideoTasks:tasks.map(x=>x.id===t.id?{...x,completedAt:x.completedAt!==undefined?undefined:Date.now()}:x)}))}>{t.completedAt!==undefined?'Video görevini yeniden aç':'Video görevini tamamladım'}</button></article>)}
 {notice&&<p role="status">{notice}</p>}<small>Video listesi ve görevler çevrimdışı saklanır. İzleme için internet gerekir; tamamlanma öğrenci beyanıdır.</small></section>
}
