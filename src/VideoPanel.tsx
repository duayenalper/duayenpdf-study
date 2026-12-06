import React,{useMemo,useState} from 'react';
import type {ProgramData} from './program';
import type {TopicStats} from './insights';
import {normalizeVideoUrl,suggestions,type VideoSuggestion} from './videoRecommendations';
import {YoutubeEmbed} from './YoutubeEmbed';
import {isoToTr} from './TrDateInput';
const unspecified='Konu belirtilmemiş';

/** Student watch surface: coach-program videos only (no student-added library). */
export function VideoPanel({data,stats,day,change,error}:{data:ProgramData;stats:TopicStats[];day:string;change:(d:ProgramData)=>Promise<void>;error:(s:string)=>void}){
 const library=data.videoLibrary??[];
 const tasks=data.personalVideoTasks??[];
 const topics=stats.filter(s=>s.topic!==unspecified);
 const [choice,setChoice]=useState('auto'),[busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 const selected=choice==='auto'?topics[0]:topics.find(t=>JSON.stringify([t.subject,t.topic])===choice);
 // Prefer coach-sourced program videos; local library kept only for legacy backups (read-only).
 const visible=useMemo(()=>{
  const all=suggestions(data,choice==='all'?undefined:selected);
  const coach=all.filter(v=>v.source==='coach');
  return coach.length?coach:all.filter(v=>v.source==='local');
 },[data,choice,selected]);
 const coachVideos=useMemo(()=>{
  const out:VideoSuggestion[]=[];
  const seen=new Set<string>();
  for(const p of data.received)for(const t of p.tasks){
   if(t.kind!=='video'||!t.url)continue;
   const url=normalizeVideoUrl(t.url);
   if(!url||seen.has(url+'|'+t.date))continue;
   seen.add(url+'|'+t.date);
   out.push({id:JSON.stringify([p.id,t.id]),title:t.title,teacher:t.teacher??'',subject:t.subject,topic:t.topic.trim()||'Konu belirtilmemiş',url,minutes:t.minutes,source:'coach'});
  }
  return out.sort((a,b)=>a.title.localeCompare(b.title,'tr'));
 },[data.received]);
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setNotice('');try{await fn()}catch(e){error(String(e))}finally{setBusy(false)}};
 return <section className="card video-panel"><h2>Koçunun video dersleri</h2>
  <p>Videolar koç programından gelir. Siteden ayrılmadan izleyebilirsin; öğrenci olarak yeni video ekleyemezsin.</p>
  {!data.received.length&&<p>Henüz koç programı yüklenmemiş. Program sekmesinden `.duayenplan` dosyasını aç.</p>}
  {!!data.received.length&&!coachVideos.length&&<p>Aktif programlarda video dersi yok. Koçun görev türünü “Video ders” seçip YouTube bağlantısı eklemeli.</p>}
  {!!topics.length&&<label>Konuya göre süz<select value={choice} onChange={e=>setChoice(e.target.value)}><option value="auto">Öncelikli konu</option><option value="all">Tüm koç videoları</option>{topics.map(t=><option key={JSON.stringify([t.subject,t.topic])} value={JSON.stringify([t.subject,t.topic])}>{t.subject} — {t.topic}</option>)}</select></label>}
  {selected&&choice!=='all'&&<p><strong>{selected.subject} — {selected.topic}</strong> {selected.eligible?'· %'+Math.round(selected.struggling/selected.eligible*100)+' zorlanma':''}</p>}
  {(choice==='all'?coachVideos:visible).map(v=><article className="plan-task video-result-card" key={v.id+v.source}>
   <div className="video-result-body">
    <h3>{v.title}</h3>
    <p>{v.teacher||'Hoca belirtilmemiş'} · {v.subject} — {v.topic} · {v.minutes} dk</p>
    <small>{v.source==='coach'?'Koç programından':'Eski kişisel kayıt (salt okunur)'}</small>
    <YoutubeEmbed url={v.url} title={v.title}/>
   </div>
  </article>)}
  {!!tasks.length&&<>
   <h3>Eski kişisel video görevleri</h3>
   <p>Yeni kişisel video eklenemez. Önceki kayıtlardan kalan görevleri tamamlayabilirsin.</p>
   {[...tasks].sort((a,b)=>Number(a.completedAt!==undefined)-Number(b.completedAt!==undefined)||a.date.localeCompare(b.date)).map(t=><article className="plan-task" key={t.id}>
    <strong>{t.title}</strong>
    <p>{isoToTr(t.date)} · {t.subject} — {t.topic} · {t.minutes} dk</p>
    <p>{t.completedAt!==undefined?'Tamamlandı ✓':t.date<day?'Gecikmiş':t.date===day?'Bugün':'Planlandı'}</p>
    <YoutubeEmbed url={t.url} title={t.title}/>
    <button disabled={busy} onClick={()=>run(()=>change({...data,personalVideoTasks:tasks.map(x=>x.id===t.id?{...x,completedAt:x.completedAt!==undefined?undefined:Date.now()}:x)}))}>{t.completedAt!==undefined?'Video görevini yeniden aç':'Video görevini tamamladım'}</button>
   </article>)}
  </>}
  {!!library.length&&!coachVideos.length&&!visible.length&&<p role="status">Yerel kütüphanede eski kayıtlar var; yeni ekleme kapalı. Koç programı yükleyince videolar burada görünür.</p>}
  {notice&&<p role="status">{notice}</p>}
  <small>İzleme için internet gerekir. Tamamlanma öğrenci beyanıdır; otomatik izleme doğrulanmaz.</small>
 </section>;
}
