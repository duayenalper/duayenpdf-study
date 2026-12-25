import {Check,ChevronRight,X} from 'lucide-react';
import {codeOf,displayGrade} from './learning';
import type {Attempt,Question} from './storage';

export type AnswerSheetRow={q:Question;i:number};

export function AnswerSheet({attempt,rows,open,note,disabled=false}:{
 attempt:Attempt;rows:AnswerSheetRow[];open:(index:number)=>void;note?:(question:Question)=>string;disabled?:boolean;
}){
 const finished=!!attempt.finished;
 return <div className="answer-sheet mini-optic" role="group" aria-label="Optiğim">
  {rows.map(({q,i})=>{
   const answer=attempt.answers[q.id];
   const flag=codeOf(attempt,q);
   const grade=finished?displayGrade(attempt,q):undefined;
   const key=finished?q.answer:undefined;
   const duration=attempt.times[q.id];
   const seconds=Math.floor(Math.max(0,duration??0)/1000);
   const time=duration==null?undefined:`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
   const annotation=finished?note?.(q):undefined;
   const label=[`${i+1}. soru`,answer?`Cevabım ${answer}`:'Boş',flag?.label,grade==='Boş'?undefined:grade,
    key?`Anahtar ${key}`:undefined,finished&&time?`Süre ${time}`:undefined,annotation].filter(Boolean).join(' · ');
   return <button className="mini-optic-row record" type="button" key={q.id} disabled={disabled}
    aria-label={label} data-grade={grade} data-confidence={flag?.id} onClick={()=>open(i)}>
    <span className="mini-optic-no" aria-hidden="true">{i+1}</span>
    <span className="mini-optic-marks" aria-hidden="true">
     {q.labels.map(letter=><span key={letter} className="mini-optic-bubble" data-marked={answer===letter}>{letter}</span>)}
     {!answer&&<span className="mini-optic-blank">Boş</span>}
    </span>
    <span className="mini-optic-mood" aria-hidden="true" title={flag?.label}>{flag?.emoji||'—'}</span>
    {finished?<span className="mini-optic-result" aria-hidden="true">
     <span className="mini-optic-key">{grade==='Doğru'?<Check/>:grade==='Yanlış'?<X/>:null}{key||'—'}</span>
     {time&&<small>{time}</small>}
    </span>:<ChevronRight className="mini-optic-arrow" aria-hidden="true"/>}
    {annotation&&<small className="mini-optic-note" aria-hidden="true">{annotation}</small>}
   </button>;
  })}
 </div>;
}
