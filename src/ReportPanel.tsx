import React,{useState} from 'react';
import {buildReport,parseReport,mergeReports,type StudentReport} from './report';
import type {ProgramData} from './program';
import {type Attempt,uid,download} from './storage';

function ReportView({r}:{r:StudentReport}){
 const done=r.tasks.filter(t=>t.done).length;
 return <div className="plan-task report"><h3>{r.title} — {r.student||'Öğrenci'}</h3><p>{r.coach} · {r.start} – {r.end} · Program v{r.programVersion}</p><small>Rapor: {new Date(r.createdAt).toLocaleString('tr-TR')}</small><p><strong>{done}/{r.tasks.length} görev tamamlandı</strong> · %{r.tasks.length?Math.round(done/r.tasks.length*100):0}</p><progress max={Math.max(1,r.tasks.length)} value={done}/><div className="report-metrics"><span>Farklı soru <b>{r.metrics.unique}</b></span><span>Cevaplama <b>{r.metrics.answered}</b></span><span>Doğru <b>{r.metrics.correct}</b></span><span>Yanlış <b>{r.metrics.wrong}</b></span><span>Boş <b>{r.metrics.blank}</b></span><span>Anahtar yok <b>{r.metrics.unknown}</b></span><span>Etkin çalışma <b>{Math.round(r.metrics.milliseconds/60000)} dk</b></span></div><h4>Günlük etkinlik</h4>{r.days.length===0?<p>Bu aralıkta tarihli soru etkinliği yok.</p>:r.days.map(d=><p key={d.day}>{d.day} · {d.unique} farklı soru · {d.correct} doğru / {d.wrong} yanlış · {Math.round(d.milliseconds/60000)} dk</p>)}<h4>Görevler</h4>{r.tasks.map(t=><div key={t.id} className="report-task"><small>{t.date} · {t.subject} / {t.topic}</small><p>{t.title} — {t.done?'Tamamlandı':t.answered?'Devam ediyor':'Başlanmadı'}{t.kind==='questions'?' · '+t.answered+'/'+t.target+' soru':t.completionAt?' · Öğrenci bildirimi':''}</p></div>)}<small>Yalnızca program tarih aralığındaki kayıtlar. Video tamamlanması öğrencinin beyanıdır; izleme süresi ölçülmez.</small></div>
}
export function ReportPanel({data,attempts,change,error}:{data:ProgramData;attempts:Attempt[];change:(d:ProgramData)=>Promise<void>;error:(s:string)=>void}){
 const [name,setName]=useState(''),[preview,setPreview]=useState<StudentReport|null>(null),[incoming,setIncoming]=useState<StudentReport|null>(null),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false);
 const active=data.received.find(p=>p.id===data.activeId);
 const reports=data.reports??[];
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);try{await fn()}catch(e){error(String(e))}finally{setBusy(false)}};
 const share=async(r:StudentReport)=>{
  const blob=new Blob([JSON.stringify(r)],{type:'application/json'});
  const file=new File([blob], 'duayen-'+r.start+'-rapor.duayenreport',{type:blob.type});
  if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:'Haftalık öğrenci raporu'});return}catch(e){if(e instanceof DOMException&&e.name==='AbortError')return}}
  download(blob,file.name);
 };
 if(data.role==='student')return active?<section className="card"><h2>Haftalık öğrenci raporu</h2><p>Programdaki çalışmalarını koçunla paylaş. Kişisel soru görselleri veya cevap şıkları gönderilmez.</p><label>Öğrenci adı veya rumuzu<input value={name} placeholder={active.student||'İsteğe bağlı'} onChange={e=>{setName(e.target.value);setPreview(null)}}/></label><button onClick={()=>setPreview(buildReport(active,attempts,data.completions,name.trim()||active.student,uid(),Date.now()))}>Rapor oluştur</button>{preview&&preview.programId===active.id&&<><ReportView r={preview}/><button className="primary" disabled={busy} onClick={()=>run(()=>share(preview))}>Raporu paylaş</button><button onClick={()=>setPreview(null)}>Kapat</button></>}</section>:null;
 const selectedReport=reports.find(r=>r.id===selected);
 return <section className="card"><h2>Öğrenci raporları</h2><label>Öğrenci raporunu yükle<input type="file" accept=".duayenreport" disabled={busy} onChange={e=>{const f=e.target.files?.[0];e.target.value='';setIncoming(null);if(f)run(async()=>setIncoming(await parseReport(f)))}}/></label>{incoming&&<><ReportView r={incoming}/><p>{data.drafts.some(p=>p.id===incoming.programId)?'Program kimliği cihazdaki bir taslakla eşleşiyor.':'Bu program cihazdaki taslaklarda bulunamadı.'}</p><button className="primary" disabled={busy} onClick={()=>run(async()=>{await change({...data,reports:mergeReports(reports,[incoming])});setSelected(incoming.id);setIncoming(null)})}>Raporu kaydet</button><button onClick={()=>setIncoming(null)}>İptal</button></>}<h3>Kayıtlı raporlar ({reports.length})</h3>{[...reports].sort((a,b)=>b.createdAt-a.createdAt).map(r=><button className="result" key={r.id} onClick={()=>setSelected(r.id)}>{r.student||'Öğrenci'} · {r.title} · {r.start}</button>)}{selectedReport&&<ReportView r={selectedReport}/>}</section>
}
