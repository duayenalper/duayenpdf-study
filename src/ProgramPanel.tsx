import React,{useEffect,useState} from 'react';
import {TemplatePanel} from './TemplatePanel';
import {RevisionPanel} from './RevisionPanel';
import {previewRevision} from './revision';
import {type ProgramData,type Program,type Task,taskProgress,receive,validProgram,youtube} from './program';
import {decodeProgram,prepareProgramFile} from './programPack';
import {supportsFileShare,shareFile} from './fileTransfer';
import {download} from './storage';
import {type Attempt,uid} from './storage';
import {localDay} from './learning';
import {createTemplate,templates} from './templates';
type Props={data:ProgramData;change:(d:ProgramData,base?:ProgramData)=>Promise<void>;attempts:Attempt[];day:string;launch:(p:Program,t:Task)=>void;prepare:(id:string)=>void;error:(s:string)=>void;selected:string;select:(id:string)=>void};
const WEEK_LABELS=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
function weekDates(anchor:string){
 const base=new Date(anchor+'T12:00:00');
 const mondayOffset=(base.getDay()+6)%7;
 base.setDate(base.getDate()-mondayOffset);
 return Array.from({length:7},(_,i)=>{const d=new Date(base);d.setDate(base.getDate()+i);return localDay(d)});
}
export function ProgramPanel({data,change:commit,attempts,day,launch,prepare,error,selected,select:setSelected}:Props){
 const change=(next:ProgramData)=>commit(next,data);
 const [preview,setPreview]=useState(false),[incoming,setIncoming]=useState<Program|null>(null),[period,setPeriod]=useState('day');
 const [weekFocus,setWeekFocus]=useState(day),[weekScope,setWeekScope]=useState<'day'|'week'>('day');
 const [prepared,setPrepared]=useState<{id:string;version:number;file:File}|null>(null);
 const [busy,setBusy]=useState(false),[ranges,setRanges]=useState<Record<string,string>>({});
 const [planDrop,setPlanDrop]=useState(false),[selfPlan,setSelfPlan]=useState(false);
 const [templateId,setTemplateId]=useState(templates[0].key),[templateStart,setTemplateStart]=useState(day);
 useEffect(()=>{setWeekFocus(day);setTemplateStart(day)},[day]);
 const p=data.drafts.find(p=>p.id===selected);
 const revision=incoming?previewRevision(data.received.find(p=>p.id===incoming.id),incoming):null;
 const active=data.received.find(p=>p.id===data.activeId);
 const template=templates.find(t=>t.key===templateId)!;
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);try{await fn()}catch(e){error(String(e))}finally{setBusy(false)}};
 const patch=(p:Program)=>void change({...data,drafts:data.drafts.map(x=>x.id===p.id?{...p,version:p.version+1}:x)}).catch(e=>error(String(e)));
 const edit=(t:Task)=>p&&patch({...p,tasks:p.tasks.map(x=>x.id===t.id?(x.kind===t.kind?t:{...t,id:uid(),bankId:undefined,questionIds:undefined,target:0,teacher:undefined,url:undefined}):x)});
 const create=()=>{const end=new Date(day+'T12:00:00');end.setDate(end.getDate()+6);const finish=[end.getFullYear(),String(end.getMonth()+1).padStart(2,'0'),String(end.getDate()).padStart(2,'0')].join('-');const p:Program={id:uid(),version:1,title:'Yeni haftalık program',coach:'',student:'',start:day,end:finish,grade:'',exam:'',createdAt:Date.now(),tasks:[],materials:[]};run(async()=>{await change({...data,drafts:[...data.drafts,p]});setSelected(p.id)})};
 const loadProgramFile=(f:File)=>run(async()=>{setIncoming(await decodeProgram(f))});
 const createSelfPlan=()=>run(async()=>{
  const plan=createTemplate(template,templateStart||day,'Kendim','',uid,Date.now());
  await change(receive(data,plan));
  setSelfPlan(false);setWeekFocus(plan.start);setWeekScope('day');setPeriod('day');
 });
 const view=(p:Program,readOnly=false)=>{
  const progress=(t:Task)=>taskProgress(p,t,readOnly?[]:attempts,readOnly?[]:data.completions);
  const sorted=[...p.tasks].sort((a,b)=>a.date.localeCompare(b.date)||a.order-b.order);
  const week=weekDates(weekFocus);
  const visible=sorted.filter(t=>{
   if(period==='past')return t.date<day&&!progress(t).done;
   if(period==='future')return t.date>day;
   if(period==='all')return true;
   if(weekScope==='week')return week.includes(t.date);
   return t.date===weekFocus;
  });
  const focusTasks=sorted.filter(t=>t.date===weekFocus);
  const today=sorted.filter(t=>t.date===day),done=today.filter(t=>progress(t).done).length,total=sorted.filter(t=>progress(t).done).length;
  const dayDone=focusTasks.filter(t=>progress(t).done).length;
  const next=(focusTasks.find(t=>!progress(t).done))??today.find(t=>!progress(t).done);
  const complete=(t:Task)=>run(()=>change({...data,completions:[...data.completions,{programId:p.id,taskId:t.id,at:Date.now(),day:localDay(new Date()),source:'student'}]}));
  const act=(t:Task)=>t.kind==='questions'?launch(p,t):document.getElementById('task-'+t.id)?.scrollIntoView({behavior:'smooth'});
  return <section className="card plan-panel"><h2>{p.title}</h2><p>{p.coach} · {p.start} – {p.end} · v{p.version}</p>
  <div className="week-strip" role="tablist" aria-label="Haftalık görünüm">
   {week.map((d,i)=><button type="button" role="tab" key={d} aria-selected={weekFocus===d&&weekScope==='day'} className={d===day?'is-today':''} onClick={()=>{setWeekFocus(d);setWeekScope('day');setPeriod('day')}}><span>{WEEK_LABELS[i]}</span><strong>{d.slice(8)}</strong><small>{sorted.filter(t=>t.date===d).length} görev</small></button>)}
  </div>
  <div className="plan-nav week-scope-nav"><button type="button" aria-pressed={weekScope==='day'&&period==='day'} onClick={()=>{setWeekScope('day');setPeriod('day')}}>Seçili gün</button><button type="button" aria-pressed={weekScope==='week'&&period==='day'} onClick={()=>{setWeekScope('week');setPeriod('day')}}>Tüm hafta</button>{[['past','Yarım kalan'],['future','Gelecek'],['all','Tümü']].map(([v,l])=><button key={v} type="button" aria-pressed={period===v} onClick={()=>setPeriod(v)}>{l}</button>)}</div>
  <h3>{weekScope==='week'&&period==='day'?'Bu haftanın görevleri':period==='day'?`${weekFocus} görevleri`:'Program görevleri'}</h3>
  {period==='day'&&weekScope==='day'&&<><p>{dayDone}/{focusTasks.length} görev tamamlandı · %{focusTasks.length?Math.round(dayDone/focusTasks.length*100):0}</p><progress max={Math.max(1,focusTasks.length)} value={dayDone}/></>}
  <p>Güncel program ilerlemesi: %{sorted.length?Math.round(total/sorted.length*100):0} · Bugün {done}/{today.length}</p>
  {next&&!readOnly&&period==='day'&&<button className="primary" onClick={()=>{setWeekFocus(next.date);setWeekScope('day');setPeriod('day');if(next.kind==='questions')act(next);else setTimeout(()=>act(next),0)}}>Sıradaki göreve geç</button>}
  {!visible.length&&<p>Bu görünümde görev yok.</p>}
  {visible.map(t=>{const r=progress(t);return <article className="plan-task" id={'task-'+t.id} key={t.id}><small>{t.date} · {t.subject} — {t.topic}</small><h3>{t.title}</h3><p>{t.description}</p><p>{r.done?'Tamamlandı ✓':r.started?'Devam ediyor':'Başlanmadı'}{t.kind==='questions'?' · '+r.count+'/'+t.target+' soru':''} · {t.minutes} dk</p>{t.kind==='video'&&<p>{t.teacher} {t.url&&youtube(t.url)&&<a href={t.url} target="_blank" rel="noopener noreferrer">YouTube'da aç</a>}</p>}{!readOnly&&!r.done&&(t.kind==='questions'?<button className="primary" onClick={()=>launch(p,t)}>Soruları çöz</button>:<button disabled={busy} onClick={()=>complete(t)}>Tamamladım</button>)}</article>})}
  </section>
 };
 const summary=(p:Program)=><><h3>{p.title}</h3><p>{p.coach} · {p.start} – {p.end}</p><p>{new Set(p.tasks.map(t=>t.subject)).size} ders · {p.tasks.length} görev · {p.materials.length} hazır materyal · sürüm {p.version}</p></>;
 return <div className="plan-area">{data.role==='student'?<><section className="card student-program-card"><h2>Eğitim programım</h2>
 <label className={'plan-drop'+(planDrop?' is-drop':'')} onDragEnter={e=>{e.preventDefault();setPlanDrop(true)}} onDragOver={e=>e.preventDefault()} onDragLeave={()=>setPlanDrop(false)} onDrop={e=>{e.preventDefault();setPlanDrop(false);const f=e.dataTransfer.files?.[0];setIncoming(null);if(f)loadProgramFile(f)}}>Koçumun programını yükle · sürükle-bırak<input type="file" disabled={busy} aria-label="Koçumun programını yükle" onChange={e=>{const input=e.currentTarget,f=input.files?.[0];setIncoming(null);if(!f)return;void decodeProgram(f).then(setIncoming,err=>error(String(err))).finally(()=>{input.value=''})}}/></label>
 {incoming&&revision&&<div className="plan-task">{summary(incoming)}<RevisionPanel revision={revision} attempts={attempts} completions={data.completions}/><button className="primary" disabled={busy||revision.status==='conflict'} onClick={()=>run(async()=>{const next=receive(data,incoming);if(next!==data)await change(next);setIncoming(null)})}>Programı yükle</button><button onClick={()=>setIncoming(null)}>İptal</button></div>}
 {!!data.received.length&&<label>Aktif program<select value={data.activeId??''} disabled={busy} onChange={e=>run(()=>change({...data,activeId:e.target.value||null}))}><option value="">Program seç</option>{data.received.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label>}
 {!active&&!incoming&&<div className="self-plan-cta"><p>Koçun yoksa hızlı bir şablonla kendi haftalık planını oluşturabilirsin.</p><button type="button" className="primary" disabled={busy} onClick={()=>{setSelfPlan(true);setTemplateStart(day)}}>Kendi haftalık planını oluştur</button></div>}
 {selfPlan&&<div className="plan-task self-plan-form"><h3>Hazır şablon</h3><label>Program şablonu<select value={templateId} onChange={e=>setTemplateId(e.target.value)}>{templates.map(t=><option key={t.key} value={t.key}>{t.title}</option>)}</select></label><p>{template.description}</p><p>{template.tasks.length} görev · 7 gün · {template.tasks.reduce((s,t)=>s+t.minutes,0)} dk</p><label>Başlangıç<input type="date" value={templateStart} onChange={e=>setTemplateStart(e.target.value)}/></label><button type="button" className="primary" disabled={busy||!templateStart} onClick={createSelfPlan}>Planı oluştur</button><button type="button" disabled={busy} onClick={()=>setSelfPlan(false)}>İptal</button></div>}
 </section>{active&&view(active)}</>:<><section className="card"><h2>Hazırladığım programlar</h2><button className="primary" disabled={busy} onClick={create}>Yeni program oluştur</button>{data.drafts.map(x=><button key={x.id} onClick={()=>{setSelected(x.id);setPreview(false)}}>{x.title} · v{x.version} · Düzenle</button>)}</section><TemplatePanel drafts={data.drafts} selected={selected} day={day} busy={busy} error={error} add={async p=>{await change({...data,drafts:[...data.drafts,p]});setSelected(p.id);setPreview(false)}}/>{p&&<section className="card plan-panel"><div className="plan-nav"><button onClick={()=>setPreview(!preview)}>{preview?'Düzenlemeye dön':'Öğrenci görünümünde önizle'}</button><button disabled={busy||!validProgram(p)} onClick={()=>run(async()=>{const file=await prepareProgramFile(p);if(supportsFileShare(file))setPrepared({id:p.id,version:p.version,file});else download(file,file.name)})}>Programı paylaş</button>{prepared?.id===p.id&&prepared.version===p.version&&<><button className="primary" onClick={()=>run(()=>shareFile(prepared.file,p.title))}>Hazır programı paylaş</button><button onClick={()=>download(prepared.file,prepared.file.name)}>Hazır programı indir</button></>}</div>{preview?view(p,true):<fieldset disabled={busy}><div className="fields">{([['title','Program adı'],['coach','Koç adı'],['student','Öğrenci adı'],['grade','Sınıf düzeyi'],['exam','Sınav hedefi'],['start','Başlangıç'],['end','Bitiş']] as const).map(([k,l])=><label key={k}>{l}<input type={k==='start'||k==='end'?'date':'text'} value={p[k]} onChange={e=>{if((k==='start'||k==='end')&&!e.target.value)return;patch({...p,[k]:e.target.value})}}/></label>)}</div><h3>Materyaller</h3><button onClick={()=>prepare(p.id)}>PDF / ZIP soru materyali hazırla</button>{p.materials.map(b=><p key={b.id}>{b.title} · {b.questions.length} soru</p>)}<h3>Görevler</h3><button onClick={()=>patch({...p,tasks:[...p.tasks,{id:uid(),date:p.start,subject:'',topic:'',title:'',description:'',order:p.tasks.length,kind:'general',target:0,minutes:0}]})}>Görev ekle</button>{p.tasks.map((t,i)=><article className="plan-task" key={t.id}><div className="fields"><label>Görev türü<select value={t.kind} onChange={e=>edit({...t,kind:e.target.value as Task['kind']})}><option value="general">Genel çalışma</option><option value="questions">Soru çözme</option><option value="video">Video ders</option></select></label>{([['date','Tarih'],['subject','Ders'],['topic','Konu'],['title','Başlık'],['description','Açıklama']] as const).map(([k,l])=><label key={k}>{l}<input type={k==='date'?'date':'text'} value={t[k]} onChange={e=>{if(k==='date'&&!e.target.value)return;edit({...t,[k]:e.target.value})}}/></label>)}<label>Hedef süre (dk)<input type="number" min="0" value={t.minutes} onChange={e=>edit({...t,minutes:Math.max(0,+e.target.value)})}/></label>{t.kind==='video'&&<><label>Hoca veya kanal<input value={t.teacher??''} onChange={e=>edit({...t,teacher:e.target.value})}/></label><label>YouTube bağlantısı<input type="url" value={t.url??''} onChange={e=>edit({...t,url:e.target.value})}/></label></>}{t.kind==='questions'&&<><label>Materyal<select value={t.bankId??''} onChange={e=>{const b=p.materials.find(b=>b.id===e.target.value);edit({...t,bankId:b?.id,questionIds:b?.questions.map(q=>q.id)??[],target:b?.questions.length??0})}}><option value="">Seç</option>{p.materials.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}</select></label><label>Hedef soru sayısı<input type="number" min="1" max={t.questionIds?.length} value={t.target} onChange={e=>edit({...t,target:Math.max(0,+e.target.value)})}/></label></>}</div>{t.kind==='questions'&&<details><summary>Soruları seç ({t.questionIds?.length??0})</summary><label>Soru aralığı (ör. 1-5, 8, 10-12)<input value={ranges[t.id]??''} onChange={e=>setRanges({...ranges,[t.id]:e.target.value})}/></label><button onClick={()=>{const raw=ranges[t.id]??'';const spans=raw.split(',').map(s=>s.trim().match(/^(\d+)(?:-(\d+))?$/));if(!spans.length||spans.some(s=>!s||+s[1]<1||+(s[2]??s[1])<+s[1])){error('Geçerli bir soru aralığı yazın.');return}const ids=p.materials.find(b=>b.id===t.bankId)?.questions.filter(q=>spans.some(s=>s&&q.number>=+s[1]&&q.number<=+(s[2]??s[1]))).map(q=>q.id)??[];if(!ids.length){error('Aralıkta soru bulunamadı.');return}edit({...t,questionIds:ids,target:ids.length})}}>Aralığı uygula</button>{p.materials.find(b=>b.id===t.bankId)?.questions.map(q=><label key={q.id}><input type="checkbox" checked={t.questionIds?.includes(q.id)??false} onChange={e=>{const ids=e.target.checked?[...(t.questionIds??[]),q.id]:(t.questionIds??[]).filter(id=>id!==q.id);edit({...t,questionIds:ids,target:ids.length})}}/> {q.number}. soru</label>)}</details>}<button disabled={i===0} onClick={()=>{const tasks=[...p.tasks];[tasks[i-1],tasks[i]]=[tasks[i],tasks[i-1]];patch({...p,tasks:tasks.map((t,order)=>({...t,order}))})}}>↑ Yukarı</button><button disabled={i===p.tasks.length-1} onClick={()=>{const tasks=[...p.tasks];[tasks[i+1],tasks[i]]=[tasks[i],tasks[i+1]];patch({...p,tasks:tasks.map((t,order)=>({...t,order}))})}}>↓ Aşağı</button><button onClick={()=>patch({...p,tasks:p.tasks.filter(x=>x.id!==t.id)})}>Görevi sil</button></article>)}</fieldset>}{!validProgram(p)&&<p>Paylaşmak için koç adı, görev bilgileri ve materyalleri tamamla.</p>}</section>}</>}</div>
}
