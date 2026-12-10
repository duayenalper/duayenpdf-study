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
 const [solutionOpen,setSolutionOpen]=useState(false);
 const hasSolution=!!question.solution?.trim();
 const status=!question.answer?'unknown':!answer?'blank':answer===question.answer?'correct':'wrong';
 const title=status==='correct'?'Doğru cevap!':status==='wrong'?'Yanlış cevap':status==='blank'?'Bu soru boş kaldı':'Cevap anahtarı yok';
 const needReflection=status==='wrong'||status==='blank';
 return <div className="question-feedback-layer"><section className={'question-feedback is-'+status+(collapsed?' is-collapsed':'')} role="dialog" aria-label="Cevap geri bildirimi">
  <div className="feedback-card-heading"><span className="feedback-symbol" aria-hidden="true">{status==='correct'?'✓':status==='wrong'?'↺':status==='blank'?'—':'?'}</span><div role="status"><span className="feedback-eyebrow">SORU DEĞERLENDİRME</span><h2>{title}</h2></div><button className="feedback-collapse" type="button" aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>{collapsed?'Değerlendirmeyi aç':'Soruyu incele'}</button></div>
  {!collapsed&&<div className="feedback-body">
   {question.answer?<div className="feedback-answers"><span>Senin cevabın: <b>{answer||'Boş'}</b></span><span className="feedback-correct-answer">Doğru cevap: {question.answer}</span></div>:<p>Bu soru için doğrulanmış cevap anahtarı yok.</p>}
   {needReflection&&<><div className="feedback-reflection"><span>Hatanı anladın mı?</span><div className="feedback-chips"><button type="button" aria-pressed={reflection.understanding==='understood'} onClick={()=>onReflection({...reflection,understanding:reflection.understanding==='understood'?undefined:'understood'})}>Anladım</button><button type="button" aria-pressed={reflection.understanding==='review'} onClick={()=>onReflection({...reflection,understanding:reflection.understanding==='review'?undefined:'review'})}>Tekrar çalışmalıyım</button></div></div>
   </>}
   <div className="feedback-disclosures">
    {needReflection&&<button className="feedback-disclosure" type="button" onClick={()=>setDetails(!details)} aria-expanded={details} aria-label={details?'Hata nedenini gizle':'Hata nedenini belirt (isteğe bağlı)'}><span>Hata nedenini belirt</span><span className="feedback-chevron" aria-hidden="true">{details?'⌃':'›'}</span></button>}
    <button className="feedback-disclosure feedback-solution-toggle" type="button" disabled={!hasSolution} aria-expanded={hasSolution?solutionOpen:undefined} aria-label={hasSolution?'Çözümü incele — çözüm mevcut':'Çözümü incele — çözüm yok'} onClick={()=>setSolutionOpen(!solutionOpen)}><span>Çözümü incele</span><span className={'feedback-solution-status'+(hasSolution?' is-available':'')}><i aria-hidden="true"/>{hasSolution?'Var':'Yok'}</span>{hasSolution&&<span className="feedback-chevron" aria-hidden="true">{solutionOpen?'⌃':'›'}</span>}</button>
   </div>
   {needReflection&&details&&<div className="feedback-chips feedback-reasons">{reasons.map(r=><button type="button" key={r.id} aria-pressed={reflection.reason===r.id} onClick={()=>onReflection({...reflection,reason:reflection.reason===r.id?undefined:r.id})}>{r.label}</button>)}</div>}
   {hasSolution&&solutionOpen&&<div className="feedback-solution-content"><p>{question.solution}</p></div>}
  </div>}
  <button type="button" className="primary feedback-continue" onClick={onContinue}>Devam et <span aria-hidden="true">→</span></button>
 </section></div>;
}
