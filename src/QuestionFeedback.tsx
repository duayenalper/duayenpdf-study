import React,{useEffect,useRef,useState} from 'react';
import type {Question,QuestionReflection,ReflectionReason} from './storage';
import {verifiedKey} from './sessionFeedback';

const reasons: {id:ReflectionReason;label:string}[]=[
 {id:'concept',label:'Konu eksiği'}, {id:'attention',label:'Dikkat hatası'},
 {id:'calculation',label:'İşlem hatası'}, {id:'interpretation',label:'Yanlış yorumladım'},
 {id:'time',label:'Zaman yetmedi'}, {id:'other',label:'Diğer'}
];
export function QuestionFeedback({question,answer,reflection,onReflection,onContinue,clock}:{question:Question;answer?:string;reflection:QuestionReflection;onReflection:(value:QuestionReflection)=>void;onContinue:()=>void;clock?:React.ReactNode}){
 const [collapsed,setCollapsed]=useState(false);
 const [details,setDetails]=useState(false);
 const [solutionOpen,setSolutionOpen]=useState(false);
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{heading.current?.focus()},[]);
 const key=verifiedKey(question);
 const hasSolution=!!key&&!!question.solution?.trim();
 const status=!key?'unknown':!answer?'blank':answer===key?'correct':'wrong';
 const title=status==='correct'?'Doğru cevap':status==='wrong'?'Yanlış cevap':status==='blank'?'Bu soru boş kaldı':'Kontrol edilemiyor';
 const needReflection=status==='wrong'||status==='blank';
 return <section className={'question-feedback is-'+status+(collapsed?' is-collapsed':'')} aria-label="Cevap geri bildirimi">
  <div className="feedback-card-heading"><span className="feedback-symbol" aria-hidden="true">{status==='correct'?'✓':status==='wrong'?'↺':status==='blank'?'—':'?'}</span><div><h2 ref={heading} tabIndex={-1}>{title}</h2>{clock}</div><button className="feedback-collapse" type="button" aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>{collapsed?'Değerlendirmeyi aç':'Soruyu incele'}</button></div>
  {!collapsed&&<div className="feedback-body">
   {key?<div className="feedback-answers"><span>Senin cevabın: <b>{answer||'Boş'}</b></span><span className="feedback-correct-answer">Doğru cevap: {key}</span></div>:<p>Bu soru için doğrulanmış cevap anahtarı yok.</p>}
   {needReflection&&<><div className="feedback-reflection"><span>Hatanı anladın mı?</span><div className="feedback-chips"><button type="button" aria-pressed={reflection.understanding==='understood'} onClick={()=>onReflection({...reflection,understanding:reflection.understanding==='understood'?undefined:'understood'})}>Anladım</button><button type="button" aria-pressed={reflection.understanding==='review'} onClick={()=>onReflection({...reflection,understanding:reflection.understanding==='review'?undefined:'review'})}>Tekrar çalışmalıyım</button></div></div>
   </>}
   {key&&<div className="feedback-disclosures">
    {needReflection&&<button className="feedback-disclosure" type="button" onClick={()=>setDetails(!details)} aria-expanded={details} aria-label={details?'Hata nedenini gizle':'Hata nedenini belirt (isteğe bağlı)'}><span>Hata nedenini belirt</span><span className="feedback-chevron" aria-hidden="true">{details?'⌃':'›'}</span></button>}
    <button className="feedback-disclosure feedback-solution-toggle" type="button" disabled={!hasSolution} aria-expanded={hasSolution?solutionOpen:undefined} aria-label={hasSolution?'Çözümü incele — çözüm mevcut':'Çözümü incele — çözüm yok'} onClick={()=>setSolutionOpen(!solutionOpen)}><span>Çözümü incele</span><span className={'feedback-solution-status'+(hasSolution?' is-available':'')}><i aria-hidden="true"/>{hasSolution?'Var':'Yok'}</span>{hasSolution&&<span className="feedback-chevron" aria-hidden="true">{solutionOpen?'⌃':'›'}</span>}</button>
   </div>}
   {needReflection&&details&&<div className="feedback-chips feedback-reasons">{reasons.map(r=><button type="button" key={r.id} aria-pressed={reflection.reason===r.id} onClick={()=>onReflection({...reflection,reason:reflection.reason===r.id?undefined:r.id})}>{r.label}</button>)}</div>}
   {hasSolution&&solutionOpen&&<div className="feedback-solution-content"><p>{question.solution}</p></div>}
  </div>}
  <button type="button" className="primary feedback-continue" onClick={onContinue}>Devam et <span aria-hidden="true">→</span></button>
 </section>;
}
