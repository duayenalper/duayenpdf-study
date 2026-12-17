import {BookOpen,Circle,CheckCircle2,ChevronDown} from 'lucide-react';
import React,{useEffect,useRef,useState} from 'react';
import {TemplatePanel} from './TemplatePanel';
import {RevisionPanel} from './RevisionPanel';
import {previewRevision} from './revision';
import {type ProgramData,type Program,type Task,taskProgress,receive,validProgram} from './program';
import {decodeProgram,prepareProgramFile} from './programPack';
import {supportsFileShare,shareFile} from './fileTransfer';
import {download} from './storage';
import {type Attempt,uid} from './storage';
import {localDay} from './learning';
import {createTemplate,templates} from './templates';
import {YoutubeEmbed} from './YoutubeEmbed';
import {fetchYoutubeMeta,normalizeVideoUrl} from './videoRecommendations';
type Props={focusTaskId?:string;library?:()=>void;data:ProgramData;change:(d:ProgramData,base?:ProgramData,undo?:ProgramData["completions"][number])=>Promise<void>;attempts:Attempt[];day:string;launch:(p:Program,t:Task)=>void;prepare:(id:string)=>void;error:(s:string)=>void;selected:string;select:(id:string)=>void};
const WEEK_LABELS=['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'];
const COACH_NAME_KEY='duayen-coach-name';
const WIZARD_STEPS=[{id:1,label:'Öğrenci & tarih'},{id:2,label:'Görevler & materyaller'},{id:3,label:'Önizle & paylaş'}] as const;
function weekDates(anchor:string){
 const base=new Date(anchor+'T12:00:00');
 const mondayOffset=(base.getDay()+6)%7;
 base.setDate(base.getDate()-mondayOffset);
 return Array.from({length:7},(_,i)=>{const d=new Date(base);d.setDate(base.getDate()+i);return localDay(d)});
}
function loadCoachName(){try{return localStorage.getItem(COACH_NAME_KEY)||''}catch{return ''}}
function rememberCoachName(name:string){try{const v=name.trim();if(v)localStorage.setItem(COACH_NAME_KEY,v)}catch{}}
function whatsappShareText(p:Program){
 return `${p.title}\nKoç: ${p.coach||'—'}\nÖğrenci: ${p.student||'—'}\n${p.start} – ${p.end}\n${p.tasks.length} görev · ${p.materials.length} materyal\n\nEkteki .duayenplan dosyasını Duayenpdf → Program → Koçumun programını yükle ile aç.`;
}
function deviceShareAvailable(){
 return typeof navigator!=='undefined'&&typeof navigator.share==='function';
}
function VideoMetadataButton({url,save}:{url:string;save:(url:string,meta:{title:string;author:string})=>Promise<void>}){
 const request=useRef<AbortController|null>(null);
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>()=>request.current?.abort(),[]);
 async function getTitle(){
  if(request.current)return;
  const controller=new AbortController();
  request.current=controller;
  setBusy(true);
  setNotice('');
  try{
   const meta=await fetchYoutubeMeta(url,controller.signal);
   if(controller.signal.aborted)return;
   if(!meta){setNotice('Başlık alınamadı. Elle yazabilirsin.');return}
   await save(url,meta);
  }catch{
   if(!controller.signal.aborted)setNotice('Başlık kaydedilemedi. Yeniden dene.');
  }finally{
   request.current=null;
   if(!controller.signal.aborted)setBusy(false);
  }
 }
 return <div>
  <button type="button" disabled={busy} onClick={getTitle}>Başlığı getir</button>
  {notice&&<small role="status">{notice}</small>}
 </div>;
}
export function ProgramPanel({focusTaskId,library,data,change:commit,attempts,day,launch,prepare,error,selected,select:setSelected}:Props){
 const change=(next:ProgramData)=>commit(next,data);
 const latestData=useRef(data);
 latestData.current=data;
 const [incoming,setIncoming]=useState<Program|null>(null),[period,setPeriod]=useState('day');
 const [weekFocus,setWeekFocus]=useState(day),[weekScope,setWeekScope]=useState<'day'|'week'>('day');
 const [prepared,setPrepared]=useState<{id:string;version:number;file:File}|null>(null);
 const [shareNotice,setShareNotice]=useState('');
 const [busy,setBusy]=useState(false),[ranges,setRanges]=useState<Record<string,string>>({});
 const [planDrop,setPlanDrop]=useState(false),[selfPlan,setSelfPlan]=useState(false);
 const [templateId,setTemplateId]=useState(templates[0].key),[templateStart,setTemplateStart]=useState(day);
 const [wizardStep,setWizardStep]=useState(1),[dayDrop,setDayDrop]=useState<string|null>(null),[dragTask,setDragTask]=useState<string|null>(null);
 useEffect(()=>{setWeekFocus(day);setTemplateStart(day)},[day]);
 const p=data.drafts.find(p=>p.id===selected);
 useEffect(()=>{
  if(!selected)return;
  try{
   const saved=sessionStorage.getItem('duayen-wizard-step-'+selected);
   const n=saved?+saved:NaN;
   if(n>=1&&n<=3)setWizardStep(n);
  }catch{}
 },[selected]);
 useEffect(()=>{
  if(!selected)return;
  try{sessionStorage.setItem('duayen-wizard-step-'+selected,String(wizardStep))}catch{}
 },[selected,wizardStep]);
 const revision=incoming?previewRevision(data.received.find(p=>p.id===incoming.id),incoming):null;
 const active=data.received.find(p=>p.id===data.activeId);
 useEffect(()=>{
  if(!focusTaskId||data.role!=='student')return;
  const detail=document.getElementById('task-'+focusTaskId)?.querySelector('details');
  if(!detail)return;
  detail.open=true;
  detail.querySelector('summary')?.focus({preventScroll:true});
  detail.scrollIntoView({block:'nearest'});
 },[focusTaskId,data.role]);

 const template=templates.find(t=>t.key===templateId)!;
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);try{await fn()}catch(e){error(String(e))}finally{setBusy(false)}};
 const patch=(p:Program)=>void change({...data,drafts:data.drafts.map(x=>x.id===p.id?{...p,version:p.version+1}:x)}).catch(e=>error(String(e)));
 const edit=(t:Task)=>p&&patch({...p,tasks:p.tasks.map(x=>x.id===t.id?(x.kind===t.kind?t:{...t,id:uid(),bankId:undefined,questionIds:undefined,target:0,teacher:undefined,url:undefined}):x)});
 const create=()=>{const end=new Date(day+'T12:00:00');end.setDate(end.getDate()+6);const finish=[end.getFullYear(),String(end.getMonth()+1).padStart(2,'0'),String(end.getDate()).padStart(2,'0')].join('-'); const draft:Program={id:uid(),version:1,title:'Yeni haftalık program',coach:loadCoachName(),student:'',start:day,end:finish,grade:'',exam:'',createdAt:Date.now(),tasks:[],materials:[]};run(async()=>{try{sessionStorage.setItem('duayen-wizard-step-'+draft.id,'1')}catch{}await change({...data,drafts:[...data.drafts,draft]});setSelected(draft.id);setWizardStep(1);setPrepared(null)})};
 const openDraft=(id:string)=>{setSelected(id);setPrepared(null)};
 const loadProgramFile=(f:File)=>run(async()=>{setIncoming(await decodeProgram(f))});
 const createSelfPlan=()=>run(async()=>{
  const plan=createTemplate(template,templateStart||day,'Kendim','',uid,Date.now());
  await change(receive(data,plan));
  setSelfPlan(false);setWeekFocus(plan.start);setWeekScope('day');setPeriod('day');
 });
 const addTask=(date:string,kind:Task['kind']='general')=>p&&patch({...p,tasks:[...p.tasks,{id:uid(),date,subject:kind==='video'?'Video':'',topic:'',title:kind==='video'?'Video ders':kind==='questions'?'Soru seti':'Ödev',description:kind==='general'?'Şu kadar çalış / bu konuyu bitir.':'',order:p.tasks.length,kind,target:0,minutes:kind==='video'?20:30,teacher:kind==='video'?'':'',url:kind==='video'?'':undefined}]});
 const moveTask=(taskId:string,date:string)=>{if(!p)return;const t=p.tasks.find(x=>x.id===taskId);if(!t||t.date===date)return;edit({...t,date})};
 const applyVideoMeta=async(planId:string,taskId:string,url:string,meta:{title:string;author:string})=>{
  const base=latestData.current;
  const draft=base.drafts.find(item=>item.id===planId);
  const task=draft?.tasks.find(item=>item.id===taskId);
  if(base.role!=='coach'||!draft||task?.kind!=='video'||normalizeVideoUrl(task.url??'')!==url)return;
  const title=task.title.trim()&&task.title!=='Video ders'?task.title:meta.title;
  const teacher=task.teacher?.trim()?task.teacher:meta.author;
  if(title===task.title&&teacher===task.teacher)return;
  const next={...draft,version:draft.version+1,tasks:draft.tasks.map(item=>item.id===task.id?{...task,title,teacher}:item)};
  await commit({...base,drafts:base.drafts.map(item=>item.id===draft.id?next:item)},base);
 };
 const taskEditor=(t:Task,i:number)=>{
  if(!p)return null;
  const videoUrl=normalizeVideoUrl(t.url??'');
  return <article className="plan-task" key={t.id} draggable onDragStart={()=>setDragTask(t.id)} onDragEnd={()=>setDragTask(null)}>
  <div className="fields"><label>Görev türü<select value={t.kind} onChange={e=>edit({...t,kind:e.target.value as Task['kind']})}><option value="general">Ödev / genel çalışma</option><option value="questions">Soru çözme</option><option value="video">Video ders (YouTube)</option></select></label>
  {t.kind!=='video'&&([['date','Tarih'],['subject','Ders'],['topic','Konu'],['title','Başlık'],['description','Açıklama']] as const).map(([k,l])=><label key={k}>{l}<input type={k==='date'?'date':'text'} value={t[k]} onChange={e=>{if(k==='date'&&!e.target.value)return;edit({...t,[k]:e.target.value})}}/></label>)}
  {t.kind!=='video'&&<label>Hedef süre (dk)<input type="number" min="0" value={t.minutes} onChange={e=>edit({...t,minutes:Math.max(0,+e.target.value)})}/></label>}
  {t.kind==='general'&&<p className="plan-hint">Öğrenci bu ödevi Program ve Bugün’de görür; “Ödevi tamamladım” ile bildirir.</p>}
  {t.kind==='video'&&<>
   <label>Tarih<input type="date" value={t.date} onChange={e=>{if(!e.target.value)return;edit({...t,date:e.target.value})}}/></label>
   <label>YouTube bağlantısı<input type="url" value={t.url??''} onChange={e=>edit({...t,url:normalizeVideoUrl(e.target.value)??e.target.value})} placeholder="https://youtu.be/…" autoComplete="off"/></label>
   {videoUrl&&<>
    <VideoMetadataButton key={videoUrl} url={videoUrl} save={(url,meta)=>applyVideoMeta(p.id,t.id,url,meta)}/>
    <YoutubeEmbed url={videoUrl} title={t.title||'Video önizleme'} allowPlayback/>
   </>}
   <p className="plan-hint">YouTube bağlantısı yeterli. Başlık ve kanalı elle yazabilir veya Başlığı getir ile alabilirsin.</p>
   <details className="video-optional-fields">
    <summary>İsteğe bağlı alanlar</summary>
    <div className="fields">
     <label>Başlık<input value={t.title} onChange={e=>edit({...t,title:e.target.value})}/></label>
     <label>Hoca veya kanal<input value={t.teacher??''} onChange={e=>edit({...t,teacher:e.target.value})}/></label>
     <label>Ders<input value={t.subject} onChange={e=>edit({...t,subject:e.target.value})}/></label>
     <label>Konu<input value={t.topic} onChange={e=>edit({...t,topic:e.target.value})}/></label>
     <label>Süre (dk)<input type="number" min="0" value={t.minutes} onChange={e=>edit({...t,minutes:Math.max(0,+e.target.value)})}/></label>
    </div>
   </details>
  </>}
  {t.kind==='questions'&&<><label>Materyal<select value={t.bankId??''} onChange={e=>{const b=p.materials.find(b=>b.id===e.target.value);edit({...t,bankId:b?.id,questionIds:b?.questions.map(q=>q.id)??[],target:b?.questions.length??0})}}><option value="">Seç</option>{p.materials.map(b=><option key={b.id} value={b.id}>{b.title}</option>)}</select></label><label>Hedef soru sayısı<input type="number" min="1" max={t.questionIds?.length} value={t.target} onChange={e=>edit({...t,target:Math.max(0,+e.target.value)})}/></label></>}
  </div>
  {t.kind==='questions'&&<details><summary>Soruları seç ({t.questionIds?.length??0})</summary><label>Soru aralığı (ör. 1-5, 8, 10-12)<input value={ranges[t.id]??''} onChange={e=>setRanges({...ranges,[t.id]:e.target.value})}/></label><button onClick={()=>{const raw=ranges[t.id]??'';const spans=raw.split(',').map(s=>s.trim().match(/^(\d+)(?:-(\d+))?$/));if(!spans.length||spans.some(s=>!s||+s[1]<1||+(s[2]??s[1])<+s[1])){error('Geçerli bir soru aralığı yazın.');return}const ids=p.materials.find(b=>b.id===t.bankId)?.questions.filter(q=>spans.some(s=>s&&q.number>=+s[1]&&q.number<=+(s[2]??s[1]))).map(q=>q.id)??[];if(!ids.length){error('Aralıkta soru bulunamadı.');return}edit({...t,questionIds:ids,target:ids.length})}}>Aralığı uygula</button>{p.materials.find(b=>b.id===t.bankId)?.questions.map(q=><label key={q.id}><input type="checkbox" checked={t.questionIds?.includes(q.id)??false} onChange={e=>{const ids=e.target.checked?[...(t.questionIds??[]),q.id]:(t.questionIds??[]).filter(id=>id!==q.id);edit({...t,questionIds:ids,target:ids.length})}}/> {q.number}. soru</label>)}</details>}
  <button disabled={i===0} onClick={()=>{const tasks=[...p.tasks];[tasks[i-1],tasks[i]]=[tasks[i],tasks[i-1]];patch({...p,tasks:tasks.map((t,order)=>({...t,order}))})}}>↑ Yukarı</button>
  <button disabled={i===p.tasks.length-1} onClick={()=>{const tasks=[...p.tasks];[tasks[i+1],tasks[i]]=[tasks[i],tasks[i+1]];patch({...p,tasks:tasks.map((t,order)=>({...t,order}))})}}>↓ Aşağı</button>
  <button onClick={()=>patch({...p,tasks:p.tasks.filter(x=>x.id!==t.id)})}>Görevi sil</button>
 </article>;
 };
 const view=(plan:Program,readOnly=false)=>{
  const progress=(t:Task)=>taskProgress(plan,t,readOnly?[]:attempts,readOnly?[]:data.completions);
  const sorted=[...plan.tasks].sort((a,b)=>a.date.localeCompare(b.date)||a.order-b.order);
  const week=weekDates(weekFocus);
  const visible=sorted.filter(t=>{
   if(period==='past')return t.date<day&&!progress(t).done;
   if(period==='future')return t.date>day;
   if(period==='all')return true;
   if(weekScope==='week')return week.includes(t.date);
   return t.date===weekFocus;
  });
  const activeDay=period==='day'&&weekScope==='day'
  const label=(d:string)=>new Date(d+'T12:00:00').toLocaleDateString('tr',{weekday:'long',month:'short',day:'numeric'})
  const chooseDay=(d:string)=>{setWeekFocus(d);setWeekScope('day');setPeriod('day')}
  const done=visible.filter(t=>progress(t).done).length
  const duration=visible.reduce((sum,t)=>sum+(t.minutes||0),0)
  const toggle=(t:Task,finished:boolean)=>run(()=>commit({...data,completions:finished?
   data.completions.filter(c=>c.programId!==plan.id||c.taskId!==t.id):
   [...data.completions,{programId:plan.id,taskId:t.id,at:Date.now(),day:localDay(new Date()),source:'student'}]},data,finished?data.completions.find(c=>c.programId===plan.id&&c.taskId===t.id):undefined))
  const mode=period==='day'?weekScope:period
  return <section className="agenda-book">
   <header><h2 title={plan.coach+' · '+plan.start+' – '+plan.end}>{plan.title}</h2>
   <select aria-label="Görev görünümü" value={mode} onChange={e=>{
    const value=e.target.value
    if(value==='week'||value==='day'){setWeekScope(value);setPeriod('day')}else setPeriod(value)
   }}><option value="day">Günlük</option><option value="week">Tüm hafta</option><option value="past">Gecikenler</option><option value="future">Gelecek</option><option value="all">Tümü</option></select></header>
   <div className="seven-days" role="tablist" aria-label="Haftalık görünüm">
    {week.map((d,i)=><button type="button" role="tab" key={d} aria-selected={weekFocus===d&&activeDay} aria-current={d===day?'date':undefined} onClick={()=>chooseDay(d)}><span>{WEEK_LABELS[i]}</span><strong>{Number(d.slice(8))}</strong><i data-has={sorted.some(t=>t.date===d)}/></button>)}
   </div>
   <div className="agenda-total"><h3>{activeDay?label(weekFocus):mode==='week'?'Bu haftanın görevleri':mode==='past'?'Geciken görevler':mode==='all'?'Tüm görevler':'Gelecek görevler'}</h3>
   {!!visible.length&&<span>{done}/{visible.length} görev{duration?' · '+duration+' dk':''}</span>}</div>
   {!!visible.length&&<progress max={visible.length} value={done}/>}
   {!visible.length?<div className="plan-rest">Görev yok. <button onClick={()=>setPeriod('all')}>Tümünü gör</button></div>:
   <div className="task-book">{visible.map(t=>{
    const r=progress(t),questions=t.kind==='questions',video=t.kind==='video'
    const detail=t.topic&&t.topic!==t.title?t.topic:''
    const videoUrl=video?normalizeVideoUrl(t.url??''):null
    return <article id={'task-'+t.id} key={t.id} data-done={r.done}>
     {!readOnly&&!questions?<button className="tick" disabled={busy} aria-pressed={r.done} aria-label={t.title+(r.done?' · Geri al':' · Tamamla')} onClick={()=>toggle(t,r.done)}>{r.done?<CheckCircle2/>:<Circle/>}</button>:<span className="tick">{r.done?<CheckCircle2/>:<BookOpen/>}</span>}
     <details>
      <summary><span><small>{!activeDay?label(t.date)+' · ':''}{t.subject}{t.minutes?' · '+t.minutes+' dk':''}{questions?' · '+r.count+'/'+t.target+' soru':''}</small>
       <b>{t.title}</b></span><ChevronDown/></summary>
      <div className="task-info">{detail&&<b>{detail}</b>}{t.description&&<p>{t.description}</p>}
      {video&&<>{t.teacher&&<p>{t.teacher}</p>}{videoUrl?<YoutubeEmbed url={videoUrl} title={t.title||'Video ders'}/>:<small>Geçerli bir YouTube videosu atanmadı.</small>}</>}
      {!readOnly&&t.kind==='general'&&<button onClick={library}>Kitaplığı aç</button>}
      </div>
     </details>
     {!readOnly&&questions&&!r.done&&<button className="solve-task" onClick={()=>launch(plan,t)}>{r.started?'Devam':'Çöz'}</button>}
    </article>
   })}</div>}
  </section>
 };
 const summary=(plan:Program)=><><h3>{plan.title}</h3><p>{plan.coach} · {plan.start} – {plan.end}</p><p>{new Set(plan.tasks.map(t=>t.subject)).size} ders · {plan.tasks.length} görev · {plan.materials.length} hazır materyal · sürüm {plan.version}</p></>;
 const buildProgramFile=async()=>{
  if(!p)throw Error('Program seçili değil.');
  const file=await prepareProgramFile(p);
  setPrepared({id:p.id,version:p.version,file});
  return file;
 };
 /** Always regenerates and downloads — never blocked by stale version or Web Share detection. */
 const downloadProgram=()=>p&&run(async()=>{
  setShareNotice('');
  const file=await buildProgramFile();
  download(file,file.name);
  setShareNotice('Program indirildi: '+file.name+' — öğrencinin Program sekmesinden yüklemesini iste.');
 });
 const shareOnDevice=()=>p&&run(async()=>{
  setShareNotice('');
  const fresh=await buildProgramFile();
  if(supportsFileShare(fresh)){
   await shareFile(fresh,p.title);
   setShareNotice('Dosya sistem paylaşımına gönderildi.');
   return;
  }
  download(fresh,fresh.name);
  setShareNotice('Bu cihazda dosya paylaşımı yok; program indirildi. WhatsApp sohbetine dosya olarak ekle.');
 });
 const copyWhatsAppHint=()=>p&&run(async()=>{
  setShareNotice('');
  const file=await buildProgramFile();
  download(file,file.name);
  const text=whatsappShareText(p);
  try{
   await navigator.clipboard.writeText(text);
   setShareNotice('Dosya indirildi ve WhatsApp metni panoya kopyalandı. Sohbete dosyayı ekleyip metni yapıştır.');
  }catch{
   setShareNotice('Dosya indirildi. WhatsApp’ta sohbete .duayenplan dosyasını ekle; metin: '+text);
  }
 });
 const coachEditor=p&&(()=>{
  const days=weekDates(p.start);
  const sorted=[...p.tasks].sort((a,b)=>a.date.localeCompare(b.date)||a.order-b.order);
  return <section className="card plan-panel coach-wizard" aria-label="Program sihirbazı">
   <ol className="wizard-steps">{WIZARD_STEPS.map(s=><li key={s.id}><button type="button" aria-current={wizardStep===s.id?'step':undefined} className={wizardStep===s.id?'is-active':wizardStep>s.id?'is-done':''} onClick={()=>setWizardStep(s.id)}><span className="wizard-index">{s.id}</span>{s.label}</button></li>)}</ol>
   {wizardStep===1&&<fieldset disabled={busy} className="wizard-pane"><h3>1. Öğrenci & tarih bilgileri</h3><p>Koç adı bu cihazda hatırlanır; her programda yeniden yazmana gerek yok.</p><div className="fields">{([['title','Program adı'],['coach','Koç adı'],['student','Öğrenci adı'],['grade','Sınıf düzeyi'],['exam','Sınav hedefi'],['start','Başlangıç'],['end','Bitiş']] as const).map(([k,l])=><label key={k}>{l}<input type={k==='start'||k==='end'?'date':'text'} value={p[k]} onChange={e=>{if((k==='start'||k==='end')&&!e.target.value)return;if(k==='coach')rememberCoachName(e.target.value);patch({...p,[k]:e.target.value})}}/></label>)}</div></fieldset>}
   {wizardStep===2&&<fieldset disabled={busy} className="wizard-pane"><h3>2. Görevler & materyaller</h3><p>Gün kartlarına görev ekle; PDF/ZIP’i kartın üzerine bırakarak materyal hazırlamaya geç.</p>
    <div className="plan-nav">
     <button type="button" onClick={()=>prepare(p.id)}>PDF / ZIP soru materyali hazırla</button>
     <button type="button" onClick={()=>addTask(p.start,'general')}>Ödev ekle</button>
     <button type="button" onClick={()=>addTask(p.start,'video')}>Video ders ekle</button>
     <button type="button" onClick={()=>addTask(p.start,'questions')}>Soru görevi ekle</button>
    </div>
    {!!p.materials.length&&<div className="wizard-materials">{p.materials.map(b=><p key={b.id}>{b.title} · {b.questions.length} soru</p>)}</div>}
    <div className="wizard-day-grid">
     {days.map((d,i)=>{
      const dayTasks=sorted.filter(t=>t.date===d);
      return <div key={d} className={'wizard-day-card'+(dayDrop===d?' is-drop':'')} onDragOver={e=>{e.preventDefault();setDayDrop(d)}} onDragLeave={()=>setDayDrop(cur=>cur===d?null:cur)} onDrop={e=>{e.preventDefault();setDayDrop(null);const file=e.dataTransfer.files?.[0];if(file){prepare(p.id);return}if(dragTask)moveTask(dragTask,d)}}>
       <header><strong>{WEEK_LABELS[i]}</strong><span>{d.slice(8,10)+'.'+d.slice(5,7)+'.'+d.slice(0,4)}</span></header>
       <p>{dayTasks.length} görev · PDF/ZIP veya görev bırak</p>
       <div className="wizard-day-actions">
        <button type="button" onClick={()=>addTask(d,'general')}>Ödev</button>
        <button type="button" onClick={()=>addTask(d,'video')}>Video</button>
        <button type="button" onClick={()=>addTask(d,'questions')}>Soru</button>
       </div>
       {dayTasks.map(t=>taskEditor(t,sorted.findIndex(x=>x.id===t.id)))}
      </div>;
     })}
    </div>
    {!sorted.length&&<p>Henüz görev yok. Bir gün kartından ekle.</p>}
   </fieldset>}
   {wizardStep===3&&<div className="wizard-pane"><h3>3. Önizle & paylaş</h3>
    <p>Öğrenci `.duayenplan` dosyasını Program sekmesinden yükler. WhatsApp dosya eklemez; önce indir, sohbete dosya olarak ekle.</p>
    <div className="plan-nav wizard-share">
     <button type="button" className="primary" disabled={busy||!validProgram(p)} onClick={downloadProgram}>Programı indir</button>
     {deviceShareAvailable()&&<button type="button" disabled={busy||!validProgram(p)} onClick={shareOnDevice}>Cihazda paylaş</button>}
     <button type="button" disabled={busy||!validProgram(p)} onClick={copyWhatsAppHint}>WhatsApp için indir + metni kopyala</button>
    </div>
    {shareNotice&&<p className="plan-hint" role="status">{shareNotice}</p>}
    {prepared&&prepared.id===p.id&&<p className="plan-hint">Son hazır dosya: <strong>{prepared.file.name}</strong></p>}
    {!validProgram(p)&&<p>İndirmek için koç adı yeterli; video için YouTube linki, soru görevi için materyal gerekli. Ödevde ders ve başlık yaz.</p>}
    {view(p,true)}
   </div>}
   <div className="wizard-nav">
    <button type="button" disabled={wizardStep===1||busy} onClick={()=>setWizardStep(s=>Math.max(1,s-1))}>Geri</button>
    {wizardStep<3?<button type="button" className="primary" disabled={busy} onClick={()=>setWizardStep(s=>Math.min(3,s+1))}>Devam</button>:<button type="button" disabled={busy} onClick={()=>setWizardStep(2)}>Görevlere dön</button>}
   </div>
  </section>;
 })();
 return <div className={'plan-area'+(data.role==='student'?' student-agenda':'')}>{data.role==='student'?<><details className="extra" key={data.activeId??'new'}><summary>{active?"Programı değiştir":"Program ekle"}</summary><section className="card student-program-card">
 <label className={'plan-drop'+(planDrop?' is-drop':'')} onDragEnter={e=>{e.preventDefault();setPlanDrop(true)}} onDragOver={e=>e.preventDefault()} onDragLeave={()=>setPlanDrop(false)} onDrop={e=>{e.preventDefault();setPlanDrop(false);const f=e.dataTransfer.files?.[0];setIncoming(null);if(f)loadProgramFile(f)}}>Koç programı yükle · Dosya seç veya buraya sürükle<input type="file" disabled={busy} aria-label="Koçumun programını yükle" onChange={e=>{const input=e.currentTarget,f=input.files?.[0];setIncoming(null);if(!f)return;void decodeProgram(f).then(setIncoming,err=>error(String(err))).finally(()=>{input.value=''})}}/></label>
 {incoming&&revision&&<div className="plan-task">{summary(incoming)}<RevisionPanel revision={revision} attempts={attempts} completions={data.completions}/><button className="primary" disabled={busy||revision.status==='conflict'} onClick={()=>run(async()=>{const next=receive(data,incoming);if(next!==data)await change(next);setIncoming(null)})}>Programı yükle</button><button onClick={()=>setIncoming(null)}>İptal</button></div>}
 {!!data.received.length&&<label>Aktif program<select value={data.activeId??''} disabled={busy} onChange={e=>run(()=>change({...data,activeId:e.target.value||null}))}><option value="">Program seç</option>{data.received.map(plan=><option key={plan.id} value={plan.id}>{plan.title}</option>)}</select></label>}
 {!incoming&&<div className="self-plan-cta"><p>TYT, LGS veya tekrar haftası için bir şablon seç. Görevleri başlamadan önce inceleyebilirsin.</p><button type="button" className="primary" disabled={busy} onClick={()=>{setSelfPlan(true);setTemplateStart(day)}}>Kendi haftalık planını oluştur</button></div>}
 {selfPlan&&<div className="plan-task self-plan-form"><h3>Hazır şablon</h3><label>Program şablonu<select value={templateId} onChange={e=>setTemplateId(e.target.value)}>{templates.map(t=><option key={t.key} value={t.key}>{t.title}</option>)}</select></label><p>{template.description}</p><p>{template.tasks.length} görev · 7 gün · {template.tasks.reduce((s,t)=>s+t.minutes,0)} dk</p><label>Başlangıç<input type="date" value={templateStart} onChange={e=>setTemplateStart(e.target.value)}/></label><button type="button" className="primary" disabled={busy||!templateStart} onClick={createSelfPlan}>Planı oluştur</button><button type="button" disabled={busy} onClick={()=>setSelfPlan(false)}>İptal</button></div>}
 </section></details>{active?view(active):<div className="ds panel quiet"><h2>Haftanı planla</h2><p>Program ekle ile bir haftalık şablon seç veya koçunun gönderdiği dosyayı aç.</p></div>}</>:<><section className="card"><h2>Hazırladığım programlar</h2><button className="primary" disabled={busy} onClick={create}>Yeni program oluştur</button>{data.drafts.map(x=><button key={x.id} onClick={()=>openDraft(x.id)}>{x.title} · v{x.version} · Düzenle</button>)}</section><TemplatePanel drafts={data.drafts} selected={selected} day={day} busy={busy} error={error} add={async draft=>{await change({...data,drafts:[...data.drafts,draft]});openDraft(draft.id)}}/>{coachEditor}</>}</div>
}
