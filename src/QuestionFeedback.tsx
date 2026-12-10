import React,{useState} from 'react';
import type {Question,QuestionReflection,ReflectionReason} from './storage';

const reasons: {id:ReflectionReason;label:string}[]=[
 {id:'concept',label:'Konu eksiği'}, {id:'attention',label:'Dikkat hatası'},
 {id:'calculation',label:'İşlem hatası'}, {id:'interpretation',label:'Yanlış yorumladım'},
 {id:'time',label:'Zaman yetmedi'}, {id:'other',label:'Diğer'}
];
export function QuestionFeedback({question,answer,reflection,onReflection,onContinue}:{question:Question;answer?:string;reflection:QuestionReflection;onReflection:(value:QuestionReflection)=>void;onContinue:()=>void}){
 const [collapsed,setCollapsed]=useState(false);
 const [details,setDetails]=useState(false);
 const status=!question.answer?'unknown':!answer?'blank':answer===question.answer?'correct':'wrong';
 const title=status==='correct'?'Doğru cevap!':status==='wrong'?'Yanlış cevap':status==='blank'?'Bu soru boş kaldı':'Cevap anahtarı yok';
 const needReflection=status==='wrong'||status==='blank';
 return <div className="question-feedback-layer"><section className={'question-feedback is-'+status+(collapsed?' is-collapsed':'')} role="dialog" aria-label="Cevap geri bildirimi">
  <div className="feedback-card-heading"><span className="feedback-symbol" aria-hidden="true">{status==='correct'?'✓':status==='wrong'?'↺':status==='blank'?'—':'?'}</span><div role="status"><span className="feedback-eyebrow">SORU DEĞERLENDİRME</span><h2>{title}</h2></div><button className="feedback-collapse" type="button" aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>{collapsed?'Değerlendirmeyi aç':'Soruyu incele'}</button></div>
  {!collapsed&&<div className="feedback-body">
   {question.answer?<div className="feedback-answers"><span>Senin cevabın: <b>{answer||'Boş'}</b></span><span className="feedback-correct-answer">Doğru cevap: {question.answer}</span></div>:<p>Bu soru için doğrulanmış cevap anahtarı yok.</p>}
   {needReflection&&<><div className="feedback-reflection"><span>Hatanı anladın mı?</span><div className="feedback-chips"><button type="button" aria-pressed={reflection.understanding==='understood'} onClick={()=>onReflection({...reflection,understanding:reflection.understanding==='understood'?undefined:'understood'})}>Anladım</button><button type="button" aria-pressed={reflection.understanding==='review'} onClick={()=>onReflection({...reflection,understanding:reflection.understanding==='review'?undefined:'review'})}>Tekrar çalışmalıyım</button></div></div>
    <button className="feedback-details-toggle" type="button" onClick={()=>setDetails(!details)} aria-expanded={details}>{details?'Hata nedenini gizle':'Hata nedenini belirt (isteğe bağlı)'}</button>{details&&<div className="feedback-chips">{reasons.map(r=><button type="button" key={r.id} aria-pressed={reflection.reason===r.id} onClick={()=>onReflection({...reflection,reason:reflection.reason===r.id?undefined:r.id})}>{r.label}</button>)}</div>}</>}
   <details className="feedback-solution"><summary>Çözümü incele</summary><p>{question.solution||'Bu soru için açıklamalı çözüm bulunmuyor.'}</p></details>
  </div>}
  <button type="button" className="primary feedback-continue" onClick={onContinue}>Devam et <span aria-hidden="true">→</span></button>
 </section></div>;
}
