import {download,exportSummaryPDF} from './fileTransfer';
import React,{useState} from 'react';
import type {Attempt} from './storage';
import {struggleHeat,type CoachQuestion,type TopicStats} from './insights';

function meetingSummary(items:CoachQuestion[]){
 return ['Koçuma sor — görüşme özeti ('+items.length+' soru)',...items.map(x=>[x.subject+' / '+x.topic,x.bankTitle+' · '+x.number+'. soru',x.note?'Not: '+x.note:'', 'Soru kimliği: '+x.questionId].filter(Boolean).join('\n'))].join('\n\n');
}

export function CoachQuestionPanel({items,attempts,edit}:{items:CoachQuestion[];attempts:Attempt[];edit:(id:string,patch:Partial<Pick<CoachQuestion,'note'|'state'>>)=>void}){
 const [showResolved,setShowResolved]=useState(false);
 const [notice,setNotice]=useState('');
 const open=items.filter(x=>x.state==='open'),resolved=items.filter(x=>x.state==='resolved');
 const visible=showResolved?resolved:open;
 const exportList=()=>{void download(new Blob([meetingSummary(open)],{type:'text/plain;charset=utf-8'}),'kocuma-sor.txt').catch(e=>setNotice(String(e)))};
 const copySummary=async()=>{
  try{
   await navigator.clipboard.writeText(meetingSummary(open));
   setNotice('Görüşme özeti panoya kopyalandı.');
  }catch{setNotice('Kopyalama desteklenmiyor; PDF veya listeyi indir.');}
 };
 const pdfSummary=async()=>{
  const body=open.map(x=>`<article><h2>${escapeHtml(x.bankTitle+' · '+x.number+'. soru')}</h2><p>${escapeHtml(x.subject+' — '+x.topic)}</p>${x.note?`<p><strong>Not:</strong> ${escapeHtml(x.note)}</p>`:''}<p><small>${escapeHtml(x.questionId)}</small></p></article>`).join('');
  const html=`<!DOCTYPE html><html lang="tr"><head><meta charset="utf-8"><title>Görüşme özeti</title><style>body{font-family:system-ui,sans-serif;margin:28px;line-height:1.45;color:#111}h1{font-size:1.3rem}article{margin:18px 0;padding-bottom:12px;border-bottom:1px solid #ddd}h2{font-size:1rem;margin:0 0 6px}</style></head><body><h1>Koçuma sor — görüşme özeti</h1><p>${open.length} bekleyen soru</p>${body}<script>window.onload=function(){window.print()}<\/script></body></html>`;
  if(import.meta.env.MODE==='ios'){
   await exportSummaryPDF(html).catch(e=>setNotice(String(e)));
   return;
  }
  const w=window.open('','_blank');
  if(!w){setNotice('PDF penceresi engellendi; tarayıcı izinlerini kontrol et.');return}
  w.opener=null;
  w.document.write(html);w.document.close();
 };
 return <section className="card insights-card"><h2>Koçuma sor</h2><p>Takıldığın soruları biriktir, not ekle ve koçunla görüştüğünde çözüldü olarak işaretle.</p><div className="plan-nav"><button aria-pressed={!showResolved} onClick={()=>setShowResolved(false)}>Bekleyen ({open.length})</button><button aria-pressed={showResolved} onClick={()=>setShowResolved(true)}>Çözülen ({resolved.length})</button></div>
 {!visible.length&&<p>{showResolved?'Henüz çözülen soru yok.':'Soru çözümünden veya öğrenme geçmişinden soru ekleyebilirsin.'}</p>}
 {visible.map(x=>{const a=attempts.find(a=>a.id===x.attemptId),q=a?.bank.questions.find(q=>q.id===x.questionId);return <article className="plan-task coach-question" key={x.questionId}><strong>{x.bankTitle} · {x.number}. soru</strong><p>{x.subject} — {x.topic}</p>{q?.images[0]&&<details><summary>Soru görseli</summary>{q.images.map((img,i)=><img className="preview" key={i} src={img} alt={x.number+'. soru bölümü '+(i+1)}/>)}</details>}<label>Soru notu<textarea maxLength={2000} value={x.note} onChange={e=>edit(x.questionId,{note:e.target.value})} placeholder="Koçuna ne sormak istiyorsun?"/></label><button onClick={()=>edit(x.questionId,{state:x.state==='open'?'resolved':'open'})}>{x.state==='open'?'Çözüldü':'Tekrar aç'}</button></article>})}
 <div className="coach-footnote">
  <span className="info-badge" role="note">Notların cihazında saklanır; haftalık rapora otomatik eklenmez.</span>
  <div className="coach-summary-actions">
   <button type="button" disabled={!open.length} onClick={()=>void copySummary()}>Görüşme özetini kopyala</button>
   <button type="button" disabled={!open.length} onClick={pdfSummary}>PDF al</button>
   {!!open.length&&<button type="button" onClick={exportList}>Koçuma sor listesini indir</button>}
  </div>
 </div>
 {notice&&<p role="status">{notice}</p>}
 </section>
}
function escapeHtml(s:string){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!))}
export function TopicPanel({stats,restart}:{stats:TopicStats[];restart:(s:TopicStats)=>void}){
 const [expanded,setExpanded]=useState(false);
 return <section className="card insights-card"><h2>Konu bazında zorlanma</h2><p>Her sorunun son tamamlanmış çözümü değerlendirilir. Anahtarsız sorular puana katılmaz.</p>{!stats.length?<p>İlk denemeni tamamladığında konu analizi burada görünecek.</p>:<>{(expanded?stats:stats.slice(0,5)).map(s=>{
  const heat=struggleHeat(s),pct=s.eligible?Math.round(100*s.struggling/s.eligible):null;
  return <article className={'topic-stat topic-heat-'+heat} key={JSON.stringify([s.subject,s.topic])}>
   <div className="topic-stat-heading">
    <div className="topic-stat-title"><strong>{s.subject} · {s.topic}</strong>{pct!=null?<b>%{pct}</b>:<b>—</b>}</div>
    <button type="button" className="topic-restart" disabled={!s.total} onClick={()=>restart(s)}>Bu Konudan Tekrar Başlat</button>
   </div>
   {s.eligible>0?<div className="topic-heat-track" role="meter" aria-label={s.subject+' '+s.topic+' zorlanma oranı'} aria-valuemin={0} aria-valuemax={s.eligible} aria-valuenow={s.struggling}><span className="topic-heat-fill" style={{width:(100*s.struggling/s.eligible)+'%'}}/></div>:<small>Doğrulanabilir veri yok</small>}
   <p>{s.total} soru · {s.correct} doğru · {s.wrong} yanlış · {s.blank} boş · {s.missingKey} anahtarsız</p>
   <small>{s.uncertainCorrect} kararsız/tahmin doğru · {s.confidentWrong} emin olup yanlış</small>
  </article>})}{stats.length>5&&<button onClick={()=>setExpanded(!expanded)}>{expanded?'Daha az göster':'Tüm konuları göster'}</button>}</>}<details><summary>Zorlanma oranı nasıl hesaplanır?</summary><p>Yanlış, boş ve kararsız/tahminle doğru cevaplanan anahtarlı soru sayısı, tüm anahtarlı farklı sorulara bölünür. Aynı soru tekrarlandığında yalnız son tamamlanmış sonuç sayılır. Az sayıda soru kesin bir seviye ölçümü değildir.</p></details></section>
}
