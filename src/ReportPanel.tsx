import React,{useState} from 'react';
import {buildReport,parseReport,mergeReports,reportAnalysis,type StudentReport,type ReportAnalysis} from './report';
import {download,shareFile} from './fileTransfer';
import type {ProgramData} from './program';
import {type Attempt,uid} from './storage';
import type {FocusSession} from './focusSessions';

function fmtMinutes(ms:number){
 const m=Math.round(ms/60000);
 if(m>=60)return Math.floor(m/60)+' sa '+ (m%60)+' dk';
 return m+' dk';
}
function AnalysisCard({r,analysis}:{r:StudentReport;analysis:ReportAnalysis}){
 const studyMs=analysis.focusMilliseconds||analysis.activityMilliseconds;
 const studyLabel=analysis.focusMilliseconds?'Toplam çalışma (Pomodoro)':'Etkin çalışma süresi';
 return <section className="report-analysis" aria-label="Haftalık özet analiz">
  <div className="report-analysis-head"><span className="eyebrow">Koç analiz özeti</span><h3>{r.student||'Öğrenci'} · {r.start} – {r.end}</h3><p>{r.title}</p></div>
  <div className="report-analysis-grid">
   <article><small>{studyLabel}</small><strong>{fmtMinutes(studyMs)}</strong>{!!analysis.focusMilliseconds&&analysis.activityMilliseconds>0&&<span>Soru etkinliği {fmtMinutes(analysis.activityMilliseconds)}</span>}</article>
   <article><small>Çözülen soru</small><strong>{analysis.questionsSolved}</strong><span>{r.metrics.answered} cevap · {r.metrics.correct} doğru</span></article>
   <article className="report-analysis-topics"><small>En çok zorlanılan konular</small>{!analysis.topTopics.length?<p>Konu verisi yok</p>:<ol>{analysis.topTopics.map(t=><li key={JSON.stringify([t.subject,t.topic])}><strong>{t.subject} · {t.topic}</strong><span>{t.eligible?('%'+Math.round(100*t.struggling/t.eligible)+' zorlanma'):'—'}</span></li>)}</ol>}</article>
   <article className="report-analysis-emoji"><small>Emoji dağılımı</small>{!analysis.emoji.length?<p>Emoji kaydı yok</p>:<ul>{analysis.emoji.map(e=><li key={e.id}><span aria-hidden="true">{e.emoji}</span> {e.label} <b>{e.count}</b></li>)}</ul>}</article>
  </div>
 </section>;
}
function ReportView({r}:{r:StudentReport}){
 const done=r.tasks.filter(t=>t.done).length;
 const current=r.schema===2?r.tasks.filter(t=>t.currentDone).length:null;
 const analysis=reportAnalysis(r);
 return <div className="plan-task report"><AnalysisCard r={r} analysis={analysis}/><h3>{r.title} — {r.student||'Öğrenci'}</h3><p>{r.coach} · {r.start} – {r.end} · Program v{r.programVersion}</p><small>Rapor: {new Date(r.createdAt).toLocaleString('tr-TR')}</small><p><strong>Dönem içinde: {done}/{r.tasks.length} görev tamamlandı</strong> · %{r.tasks.length?Math.round(done/r.tasks.length*100):0}</p><progress max={Math.max(1,r.tasks.length)} value={done}/>{current!==null?<p><strong>Rapor anındaki güncel durum: {current}/{r.tasks.length} tamamlanan görev</strong></p>:<p>Eski rapor: güncel görev durumu kayıtlı değil.</p>}<div className="report-metrics"><span>Farklı soru <b>{r.metrics.unique}</b></span><span>Cevaplama <b>{r.metrics.answered}</b></span><span>Doğru <b>{r.metrics.correct}</b></span><span>Yanlış <b>{r.metrics.wrong}</b></span><span>Boş <b>{r.metrics.blank}</b></span><span>Anahtar yok <b>{r.metrics.unknown}</b></span><span>Etkin çalışma <b>{Math.round(r.metrics.milliseconds/60000)} dk</b></span></div><h4>Günlük etkinlik</h4>{r.days.length===0?<p>Bu aralıkta tarihli soru etkinliği yok.</p>:r.days.map(d=><p key={d.day}>{d.day} · {d.unique} farklı soru · {d.correct} doğru / {d.wrong} yanlış · {Math.round(d.milliseconds/60000)} dk</p>)}<h4>Görevler — dönem ve güncel durum</h4>{r.tasks.map(t=><div key={t.id} className="report-task"><small>{t.date} · {t.subject} / {t.topic}</small><p>{t.title} — Dönem: {t.done?'Tamamlandı':t.answered?'Devam ediyor':'Başlanmadı'}{t.kind==='questions'?' · '+t.answered+'/'+t.target+' soru':t.completionAt!==undefined?' · Öğrenci bildirimi':''}</p>{r.schema===2&&<p>Güncel: {t.currentDone?'Tamamlandı':t.currentAnswered?'Devam ediyor':'Başlanmadı'}{t.kind==='questions'?' · '+t.currentAnswered+'/'+t.target+' soru':''}{!t.done&&t.currentDone?' · Dönem sayımına dahil değil':''}</p>}</div>)}<small>Etkinlik ve dönem ilerlemesi yalnızca program tarih aralığındaki kayıtlardır. Güncel durum, rapor oluşturulma anındaki tüm görev ilerlemesidir. Video tamamlanması öğrencinin beyanıdır; izleme süresi ölçülmez.</small></div>
}
export function ReportPanel({data,attempts,change,error,focusSessions=[]}:{data:ProgramData;attempts:Attempt[];change:(d:ProgramData)=>Promise<void>;error:(s:string)=>void;focusSessions?:FocusSession[]}){
 const [name,setName]=useState(''),[preview,setPreview]=useState<StudentReport|null>(null),[incoming,setIncoming]=useState<StudentReport|null>(null),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[dropOver,setDropOver]=useState(false);
 const active=data.received.find(p=>p.id===data.activeId);
 const reports=data.reports??[];
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);try{await fn()}catch(e){error(String(e))}finally{setBusy(false)}};
 const share=async(r:StudentReport)=>{
  const blob=new Blob([JSON.stringify(r)],{type:'application/json'});
  const file=new File([blob], 'duayen-'+r.start+'-rapor.duayenreport',{type:blob.type});
  await shareFile(file,'Haftalık öğrenci raporu');
 };
 const loadReport=(f:File)=>run(async()=>{try{setIncoming(await parseReport(f));setSelected('')}catch(e){setIncoming(null);throw e}});
 if(data.role==='student')return active?<section className="card"><h2>Haftalık öğrenci raporu</h2><p>Programdaki çalışmalarını koçunla paylaş. Kişisel soru görselleri veya cevap şıkları gönderilmez.</p><label>Öğrenci adı veya rumuzu<input value={name} placeholder={active.student||'İsteğe bağlı'} onChange={e=>{setName(e.target.value);setPreview(null)}}/></label><button onClick={()=>setPreview(buildReport(active,attempts,data.completions,name.trim()||active.student,uid(),Date.now(),focusSessions))}>Rapor oluştur</button>{preview&&preview.programId===active.id&&<><ReportView r={preview}/><button className="primary" disabled={busy} onClick={()=>run(()=>share(preview))}>Raporu paylaş</button><button onClick={()=>run(async()=>{await download(new Blob([JSON.stringify(preview)],{type:'application/json'}),'duayen-'+preview.start+'-rapor.duayenreport')})}>Raporu indir</button><button onClick={()=>setPreview(null)}>Kapat</button></>}</section>:null;
 const selectedReport=reports.find(r=>r.id===selected);
 return <section className="card coach-reports"><h2>Öğrenci raporları</h2><p>Rapor dosyasını bırakınca haftalık özet analiz otomatik açılır.</p>
 <label className={'report-drop'+(dropOver?' is-drop':'')} onDragEnter={e=>{e.preventDefault();setDropOver(true)}} onDragOver={e=>e.preventDefault()} onDragLeave={()=>setDropOver(false)} onDrop={e=>{e.preventDefault();setDropOver(false);const f=e.dataTransfer.files?.[0];if(f)loadReport(f)}}>
  Dosya seç veya buraya sürükle
  <input type="file" accept={import.meta.env.MODE==='ios'?'.duayenreport,application/json':undefined} disabled={busy} aria-label="Öğrenci raporunu yükle" onChange={e=>{const input=e.currentTarget,f=input.files?.[0];if(!f)return;void loadReport(f).finally(()=>{input.value=''})}}/>
 </label>
 {incoming&&<><ReportView r={incoming}/><p>{data.drafts.some(p=>p.id===incoming.programId)?'Program kimliği cihazdaki bir taslakla eşleşiyor.':'Bu program cihazdaki taslaklarda bulunamadı.'}</p><button className="primary" disabled={busy} onClick={()=>run(async()=>{await change({...data,reports:mergeReports(reports,[incoming])});setSelected(incoming.id);setIncoming(null)})}>Raporu kaydet</button><button onClick={()=>setIncoming(null)}>İptal</button></>}
 <h3>Kayıtlı raporlar ({reports.length})</h3>{[...reports].sort((a,b)=>b.createdAt-a.createdAt).map(r=><button className="result" key={r.id} onClick={()=>setSelected(r.id)}>{r.student||'Öğrenci'} · {r.title} · {r.start}</button>)}
 {selectedReport&&!incoming&&<ReportView r={selectedReport}/>}
 </section>
}
