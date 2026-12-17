import React from 'react';
import {ChevronRight} from 'lucide-react';
import {studyIntents,type StudyIntent,type StudyIntentPreference,type TodayChoice} from './todayRecommendation';

export function StudyIntentControl({value,busy,save}:{value:StudyIntentPreference|undefined;busy:boolean;save:(intent:StudyIntent|null)=>void}){
 return <label>Çalışma niyetin <select value={value?.value??''} disabled={busy}
  onChange={event=>save((event.target.value||null) as StudyIntent|null)}>
  <option value="">Belirtmek istemiyorum</option>
  {(Object.keys(studyIntents) as StudyIntent[]).map(intent=><option key={intent} value={intent}>{studyIntents[intent]}</option>)}
 </select></label>;
}

type Props={
 decision:ReturnType<typeof import('./todayRecommendation').selectToday>;
 dailyTitle:string;reviewDetails:string;reviewSchedule:string;intro:React.ReactNode;
 intent:StudyIntent|null|undefined;
 act:(choice:TodayChoice)=>void;showPlan:()=>void;
};

export function todayText(choice:TodayChoice,dailyTitle:string,reviewDetails:string){
 switch(choice.kind){
  case 'resume': {
   const a=choice.attempt;
   return {title:a.dailyDay?dailyTitle:a.bank.title,info:'Kaldığın yerden · '+(a.index+1)+' / '+a.bank.questions.length,action:a.dailyDay?'Tekrara devam et':'Devam et'};
  }
  case 'task': return {title:choice.task.title,info:'Bugünkü görev · '+choice.task.subject,action:'Görevi aç'};
  case 'review': return {title:dailyTitle,info:reviewDetails,action:'Tekrarı başlat'};
  case 'review-result': return {title:dailyTitle,info:'Bugünkü tekrar tamamlandı.',action:'Sonuçları gör'};
  case 'library': return {title:'Kitabından devam et',info:'Kitaplığındaki kaynaklardan çalışabilirsin',action:'Kitaplığı aç'};
  case 'add': return {title:'PDF’inden test çöz',info:'Kendi kaynağınla çalış',action:'Kitabını ekle'};
 }
}

export function TodayActions({decision,dailyTitle,reviewDetails,reviewSchedule,intro,intent,act,showPlan}:Props){
 const {secondary,plan,firstVisit}=decision;
 return <>
  {(plan||secondary.length>0)&&<section className="ds panel stack agenda today-plan" aria-label="Bugünkü çalışmalar">
   <div className="between"><h2>{plan?'Günün planı':'Bugünkü çalışmalar'}</h2>
    <button type="button" aria-label="Programı aç" onClick={showPlan}>{intent==='plan'?'Planını takip et':'Planı aç'} <ChevronRight aria-hidden/></button>
   </div>
   {plan&&<small>{plan.title} · {plan.done}/{plan.total} tamamlandı</small>}
   {secondary.map(choice=>{
    const text=todayText(choice,dailyTitle,reviewDetails);
    const review=choice.kind==='review'||choice.kind==='review-result';
    const key=choice.kind==='task'?choice.task.id:choice.kind==='resume'?choice.attempt.id:choice.kind;
    return <div key={choice.kind+key} className={review?'daily-card':undefined}>
     <button type="button" className="item" aria-label={review?text.action:undefined} onClick={()=>act(choice)}>
      <span>{text.title}<small>{text.info}</small>{review&&<small>{reviewSchedule}</small>}</span>
      <span className="today-action-label">{text.action}</span><ChevronRight aria-hidden/>
     </button>
    </div>;
   })}
  </section>}
  {!plan&&!secondary.length&&<button type="button" className="today-plan-link" aria-label="Programı aç" onClick={showPlan}>{intent==='plan'?'Planını takip et':'Planı aç'}</button>}
  {firstVisit&&intro}
 </>;
}
