import React from 'react';
import {type RevisionPreview,type TaskChange} from './revision';
import {taskProgress,type Completion,type Task} from './program';
import type {Attempt} from './storage';

export function RevisionPanel({revision:r,attempts,completions}:{revision:RevisionPreview;attempts:Attempt[];completions:Completion[]}){
 if(r.status==='new')return <p>Yeni program · {r.incoming.tasks.length} görev</p>;
 if(r.status==='conflict')return <p role="alert">Sürüm çakışması: {r.reason} Mevcut program ve çalışmalar korunur.</p>;
 if(r.status==='older')return <p>Eski sürüm: v{r.incoming.version}. Cihazındaki v{r.previous?.version} korunacak.</p>;
 if(r.status==='duplicate')return <p>Bu sürüm zaten yüklü. Görev ve ilerleme değişmeyecek.</p>;
 const detail=(t:Task)=>[t.subject,t.topic,t.kind==='questions'?(t.target+' soru · '+(t.questionIds?.length??0)+' seçili'):t.kind==='video'?(t.teacher||'Video ders'):'Genel çalışma',t.minutes+' dk'].filter(Boolean).join(' · ');
 const describe=(x:TaskChange)=>{
  const before=x.before,after=x.after;
  const old=before&&r.previous?taskProgress(r.previous,before,attempts,completions):null;
  const next=after?taskProgress(r.incoming,after,attempts,completions):null;
  return <li key={after?.id??before?.id}><strong>{before?.title??after?.title}{before&&after&&before.title!==after.title?' → '+after.title:''}</strong>
   <div>{before?.date??after?.date} {before&&after&&before.date!==after.date?' → '+after.date:''} · {after?.subject??before?.subject}</div>
   {x.fields.length>0&&<><small>Değişen: {x.fields.join(', ')}</small>{before&&after&&<><div><small>Önce: {detail(before)}</small></div><div><small>Sonra: {detail(after)}</small></div></>}</>}
   {old&&next&&<div>{before?.kind==='questions'?old.count+'/'+before.target+' → '+next.count+'/'+after?.target+' soru':old.done?'Tamamlanma bildirimi korunur':'Henüz tamamlanmadı'}{before?.kind==='questions'&&old.count>next.count?' · Mevcut görevde artık seçilmeyen sorular geçmişte kalır.':''}</div>}
   {old&&!next&&<small>Önceki çalışmalar silinmez{old.done?' · tamamlanmıştı':''}.</small>}
  </li>
 };
 return <div className="revision-preview"><h3>Program güncellemesi</h3><p>v{r.previous?.version} → v{r.incoming.version}</p><div className="revision-counts"><span>+{r.added.length} yeni</span><span>−{r.removed.length} kaldırılan</span><span>{r.changed.length} değişen</span><span>{r.unchanged} aynı</span></div>
 {r.metadata.length>0&&<p>Program bilgileri: {r.metadata.join(', ')}</p>}
 {([{label:'Eklenen görevler',items:r.added},{label:'Kaldırılan görevler',items:r.removed},{label:'Değişen görevler',items:r.changed}]).map(group=>group.items.length>0&&<section key={group.label}><h4>{group.label}</h4><ul>{group.items.map(describe)}</ul></section>)}
 <p>Yalnızca yeni program uygulanır. Deneme geçmişin, öğrenci bildirimlerin ve raporların silinmez; aynı görevde kalan soruların ilerlemesi korunur.</p></div>
}
