import React,{useState} from 'react';
import type {Program} from './program';
import {copyProgram,createTemplate,shiftDate,templates} from './templates';
import {uid} from './storage';

export function TemplatePanel({drafts,selected,day,add,error,busy}:{drafts:Program[];selected:string;day:string;add:(p:Program)=>Promise<void>;error:(s:string)=>void;busy:boolean}){
 const [mode,setMode]=useState<'copy'|'template'|null>(null),[source,setSource]=useState(''),[start,setStart]=useState(day),[templateId,setTemplateId]=useState(templates[0].key),[coach,setCoach]=useState(''),[student,setStudent]=useState(''),[saving,setSaving]=useState(false);
 const sourceProgram=drafts.find(p=>p.id===source);
 const template=templates.find(t=>t.key===templateId)!;
 const beginCopy=()=>{const p=drafts.find(p=>p.id===selected)??drafts[drafts.length-1];if(!p)return;setSource(p.id);setStart(shiftDate(p.start,7));setMode('copy')};
 const submit=async()=>{if(saving||busy)return;setSaving(true);try{
  const p=mode==='copy'&&sourceProgram?copyProgram(sourceProgram,start,uid,Date.now()):createTemplate(template,start,coach,student,uid,Date.now());
  await add(p);setMode(null);
 }catch(e){error(String(e))}finally{setSaving(false)}};
 return <section className="card template-panel"><h2>Programı hızlı hazırla</h2><div className="plan-nav"><button disabled={saving||busy||!drafts.length} onClick={beginCopy}>Önceki haftayı kopyala</button><button disabled={saving||busy} onClick={()=>{setStart(day);setMode('template')}}>Hazır programlar</button></div>
 {mode&&<div className="plan-task">
  {mode==='copy'?<><h3>Yeni haftaya kopyala</h3><label>Kaynak program<select value={source} onChange={e=>{const p=drafts.find(p=>p.id===e.target.value);setSource(e.target.value);if(p)setStart(shiftDate(p.start,7))}}>{drafts.map(p=><option key={p.id} value={p.id}>{p.title} · {p.start}</option>)}</select></label>{sourceProgram&&<p>{sourceProgram.tasks.length} görev · {sourceProgram.materials.length} materyal. Önceki program ve ilerleme değişmez; yeni hafta sıfırdan başlar.</p>}</>:<><h3>Hazır program seç</h3><label>Program şablonu<select value={templateId} onChange={e=>setTemplateId(e.target.value)}>{templates.map(t=><option key={t.key} value={t.key}>{t.title}</option>)}</select></label><p>{template.description}</p><p>{template.tasks.length} görev · 7 gün · {template.tasks.reduce((s,t)=>s+t.minutes,0)} dk planlanan çalışma</p><label>Şablon koç adı<input value={coach} onChange={e=>setCoach(e.target.value)}/></label><label>Şablon öğrenci adı<input value={student} onChange={e=>setStudent(e.target.value)}/></label><details><summary>Görevleri önizle</summary><ul>{template.tasks.map((t,i)=><li key={i}>{t.day+1}. gün · {t.subject} — {t.title} ({t.minutes} dk)</li>)}</ul></details><small>Hazır görevler genel çalışma türündedir. Taslakta düzenleyebilir, PDF materyali veya kendi video bağlantını ekleyebilirsin.</small></>}
  <label>Yeni program başlangıcı<input type="date" value={start} onChange={e=>setStart(e.target.value)}/></label><button className="primary" disabled={saving||busy||!start||(mode==='copy'&&!sourceProgram)} onClick={submit}>Yeni taslak oluştur</button><button disabled={saving||busy} onClick={()=>setMode(null)}>İptal</button>
 </div>}
 </section>
}
