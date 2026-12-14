import React,{useState} from 'react';
import type {Attempt} from './storage';
import {Check,RotateCcw} from 'lucide-react';
import {struggleHeat,type CoachQuestion,type TopicStats} from './insights';

export function CoachQuestionPanel({items,attempts,edit,resolve}:{items:CoachQuestion[];attempts:Attempt[];edit:(id:string,patch:Partial<Pick<CoachQuestion,'note'|'state'>>)=>void;resolve:(item:CoachQuestion)=>Promise<void>}){
 const [showResolved,setShowResolved]=useState(false)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 async function finish(item:CoachQuestion){
  setSaving(true);setError('')
  try{await resolve(item)}catch{setError('Kaydedilemedi. Lütfen tekrar dene.')}finally{setSaving(false)}
 }
 const open=items.filter(x=>x.state==='open'),resolved=items.filter(x=>x.state==='resolved');
 const visible=showResolved?resolved:open;
 return <section className="coach-queue"><div className="note-tabs"><button aria-pressed={!showResolved} onClick={()=>setShowResolved(false)}>Bekleyen ({open.length})</button><button aria-pressed={showResolved} onClick={()=>setShowResolved(true)}>Anladıklarım ({resolved.length})</button></div>
 {!visible.length&&<p>{showResolved?'Henüz anladım dediğin soru yok.':'Soru çözümünden veya öğrenme geçmişinden soru ekleyebilirsin.'}</p>}
 {visible.map(x=>{const a=attempts.find(a=>a.id===x.attemptId),q=a?.bank.questions.find(q=>q.id===x.questionId);return <article className="plan-task coach-question" key={x.questionId}><strong>{x.bankTitle} · {x.number}. soru</strong><p>{x.subject} — {x.topic}</p>{q?.images[0]&&<details><summary>Soru görseli</summary>{q.images.map((img,i)=><img className="preview" key={i} src={img} alt={x.number+'. soru bölümü '+(i+1)}/>)}</details>}<label>Soru notu<textarea disabled={saving} maxLength={2000} value={x.note} onChange={e=>edit(x.questionId,{note:e.target.value})} placeholder="Koçuna ne sormak istiyorsun?"/></label>
 <button className="coach-done" disabled={saving} onClick={()=>x.state==='open'?finish(x):edit(x.questionId,{state:'open'})}>
 {x.state==='open'?<><Check/>Anladım</>:<><RotateCcw/>Tekrar aç</>}</button></article>})}
 {error&&<p role="alert">{error}</p>}
 </section>
}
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
