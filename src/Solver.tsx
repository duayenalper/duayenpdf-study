import {useRef,useState,type PointerEvent,type ReactNode} from 'react';
import type {Attempt,Question,Stroke} from './storage';
import {QuestionFeedback} from './QuestionFeedback';
import {ReviewActions} from './Study';
import {codeOf,displayGrade,priority} from './learning';
import {reflect} from './learningChecks';
import {verifiedKey} from './sessionFeedback';
import type {useSolver} from './useSolver';

const INK_COLOR='#111111';
/** part < 0 = already drawn on the full continuous surface; part >= 0 = legacy per-paper coords. */
function mapStrokeToSurface(s:Stroke,parts:number):Stroke{
 if(parts<=1||s.part<0)return s;
 const band=1/parts;
 return {...s,points:s.points.map(([x,y])=>[x,s.part*band+y*band] as [number,number])};
}
/** One continuous drawable surface for question image(s) + scratch pad — no dead zone between them. */
function ContinuousInk({content,alt,images,strokes,change,mode,preview=false}:{content?:ReactNode,alt?:string,images:(string|undefined)[],strokes:Stroke[],change:(s:Stroke[])=>void,mode:string,preview?:boolean}){
 const draft=useRef<Stroke|null>(null);const [live,setLive]=useState<Stroke|null>(null);
 const point=(e:PointerEvent<SVGSVGElement>):[number,number]=>{const r=e.currentTarget.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
 const parts=Math.max(images.length,1,...strokes.filter(s=>s.part>=0).map(s=>s.part+1));
 const visible=[...strokes,...(live?[live]:[])].map(s=>mapStrokeToSurface(s,parts));
 return <div className="paper paper-continuous"><div className="paper-stage continuous-stage">{content}{images.map((img,i)=>img?<img key={i} src={img} alt={(i===0&&alt)||"Özgün soru bölgesi"} draggable={false}/>:<div key={i} className="work" aria-hidden="true"/>)}{!preview&&<svg aria-label="Çizim alanı" viewBox="0 0 1000 1000" preserveAspectRatio="none" onPointerDown={e=>{if(!e.isPrimary){draft.current=null;setLive(null);return}if(mode==='swipe')return;e.currentTarget.setPointerCapture(e.pointerId);const p=point(e);if(mode==='erase'){change(strokes.filter(s=>!mapStrokeToSurface(s,parts).points.some(x=>Math.hypot(x[0]-p[0],x[1]-p[1])<.045)));return}draft.current={part:-1,points:[p]};setLive(draft.current)}} onPointerMove={e=>{if(draft.current){draft.current={...draft.current,points:[...draft.current.points,point(e)]};setLive(draft.current)}}} onPointerUp={()=>{if(draft.current)change([...strokes,draft.current]);draft.current=null;setLive(null)}} onPointerCancel={()=>{draft.current=null;setLive(null)}}>{visible.map((s,i)=><polyline key={i} points={s.points.map(pt=>pt.map(x=>x*1000).join(',')).join(' ')} fill="none" stroke={INK_COLOR} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"/>)}</svg>}</div></div>
}

type Props={
 solver:ReturnType<typeof useSolver>;
 close:()=>void;
 setPromptPreference:(enabled:boolean)=>void;
 renderQuestion?:(index:number)=>ReactNode;
 questionTools?:ReactNode;
 example?:{accessibleQuestion:(index:number)=>string;addBook:()=>void};
 closing?:boolean;
 readOnly?:boolean;
 reviewActions?:{askCoach?:(attempt:Attempt,question:Question)=>Promise<boolean>;asked:boolean};
};

/** The single question surface for exams, review, practice and open-response exercises. */
export function Solver({solver,close,setPromptPreference,renderQuestion,questionTools,example,closing,readOnly,reviewActions}:Props){
 const {
  active,current,q,now,nextQuestion,openResponse,settings,setSettings,mode,setMode,zoom,setZoom,review,
  update,requestMove,go,questionSwipe,swipeBody,swipeOptic,swipeOffset,dragProgress,revealNext,slideOut,frontTransform,backTransform,
  feedbackOpen,transition,setTransition,checkAnswer,showCheck,continueFeedback,rememberReflection,hasAnswer,swipeReady,swipeOptions,
  checkedQuestion,applySwipe,markBlankAdvance,markAnswer,proceed,finish,
 }=solver;
 const pinch=useRef({distance:0,zoom:1});
 if(!active||!q)return null;
 const showFinish=!!example||!nextQuestion;
 const reserveConfidenceSpace=active.prompt!==false&&!showCheck;
 const blocked=!!slideOut||!!transition||!!closing;
 const answer=active.answers[q.id];
 const key=review?verifiedKey(q):undefined;
 const firstMark=active.firstMarks?.[q.id];
 const position=active.index+1;
 const total=active.bank.questions.length;
 const target=nextQuestion?position:-1;
 const seconds=Math.max(0,Math.floor((active.end?active.end-now:Object.values(active.times).reduce((sum,time)=>sum+time,0))/1000));
 const examClock=!active.finished&&<span className="exam-clock" aria-label={active.end?'Kalan sınav süresi':'Geçen çalışma süresi'}>
  {Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}
 </span>;

 const next=()=>{
  if(review||openResponse||active.finished||q.id in active.answers){
   if(!active.finished||nextQuestion)requestMove(target);
   return;
  }
  update({flags:{...active.flags,[q.id]:['skip']}});
  proceed(target);
 };

 return <>
  {settings&&!active.finished&&<div className="exam-preferences">
   <label><input type="checkbox" checked={active.prompt??true} onChange={e=>setPromptPreference(e.target.checked)}/> Cevap işaretlenince eminliğini sor</label>
   <button aria-label="Yakınlaştır" onClick={()=>setZoom(Math.min(2,+(zoom+.25).toFixed(2)))}>＋</button>
   <button aria-label="Uzaklaştır" onClick={()=>setZoom(Math.max(1,+(zoom-.25).toFixed(2)))}>−</button>
   <button onClick={()=>setSettings(false)}>Kapat</button>
  </div>}
  {example&&<div className="sample-bar">
   <div><strong>Örnek çalışma</strong> · {total} soru · TYT Matematik
    <small>Bu çalışma kişisel sonuçlarına eklenmez. Sayfayı yenilersen örnek sona erer.</small></div>
   <button onClick={example.addBook}>Kitabımı ekle</button>
  </div>}
  <div className="exam-chrome" role="toolbar" aria-label="Deneme araçları">
   <button aria-label={review?'Özete dön':example?'Örnekten çık':'Denemeden çık, ilerlemeyi kaydet'}
    onClick={review?()=>requestMove(-1):close}>‹</button>
   <button aria-pressed={(mode==='browse'||review&&mode==='swipe')&&zoom===1} onClick={()=>{setZoom(1);setMode('browse')}}>Kaydır</button>
   <button disabled={readOnly} aria-pressed={mode==='pen'} onClick={()=>setMode('pen')}>Kalem</button>
   <button disabled={readOnly} aria-pressed={mode==='erase'} onClick={()=>setMode('erase')}>Silgi</button>
   <button disabled={readOnly} onClick={()=>update({ink:{...active.ink,[q.id]:(active.ink[q.id]||[]).slice(0,-1)}})}>Geri al</button>
   <span className="question-counter" tabIndex={-1} aria-label={`Soru ${position} / ${total}`}>{position} / {total}</span>
   {!active.finished&&<button className="exam-settings" aria-label="Deneme ayarları" onClick={()=>setSettings(!settings)}>
    <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
     <circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M4.9 19.1 7 17m10-10 2.1-2.1"/><circle cx="12" cy="12" r="7"/>
    </svg>
   </button>}
  </div>
  <div className={`questionScroll${mode==='swipe'||mode==='browse'?' swipe-mode':''}`}
   {...(review||mode==='browse'?questionSwipe:swipeBody.handlers)}
   onTouchStartCapture={e=>{
    if(e.touches.length!==2)return;
    const [a,b]=Array.from(e.touches);
    pinch.current={zoom,distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
   }}
   onTouchMoveCapture={e=>{
    if(e.touches.length!==2||!pinch.current.distance)return;
    const [a,b]=Array.from(e.touches);
    setZoom(Math.min(2,Math.max(1,pinch.current.zoom*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/pinch.current.distance)));
   }}>
   {[q,...(!review&&!active.finished&&nextQuestion?[nextQuestion]:[])].map((card,index)=>{
    const front=index===0;
    const classes=[
     'question-sheet',front?'is-front':'is-under',swipeOffset&&'is-dragging',
     front&&slideOut&&'is-exiting',!front&&revealNext&&'is-revealed',
    ].filter(Boolean).join(' ');
    return <div key={card.id} data-card-id={card.id} data-card-role={front?'current':'next'} aria-hidden={front?undefined:true}
     className={classes} style={{transform:front?frontTransform:backTransform,opacity:front?1:slideOut?1:.91+.09*dragProgress}}>
     {example&&front&&<span className="sample-text">{example.accessibleQuestion(card.number-1)}</span>}
     <ContinuousInk content={renderQuestion?.(active.index+index)} alt={card.accessibleText}
      images={[...card.images,undefined]} strokes={active.ink[card.id]||[]}
      mode={front&&!readOnly&&mode!=='browse'?mode:'swipe'} preview={!front}
      change={strokes=>{
       const live=current.current;
       if(front&&live?.id===active.id&&live.bank.questions[live.index]?.id===card.id){
        update({ink:{...live.ink,[card.id]:strokes}});
       }
      }}/>
    </div>;
   })}
  </div>
  {feedbackOpen&&transition?<QuestionFeedback key={q.id} question={q} answer={answer}
   reflection={active.reflections?.[q.id]||{}} onReflection={rememberReflection}
   onContinue={()=>continueFeedback(transition.target)} clock={examClock}/>:<footer className="optical">
   {questionTools}
   {review&&active.finished&&!slideOut&&<div className="review-answer">
    {key?displayGrade(active,q)+' · Doğru cevap: '+key:answer?'Kontrol edilemiyor':'Boş · Kontrol edilemiyor'}
    {firstMark&&firstMark.answer!==answer&&<small>İlk işaretin {firstMark.answer} · Son cevabın {answer||'Boş'}</small>}
   </div>}
   {showCheck&&<button type="button" className="check-answer" disabled={blocked} onClick={checkAnswer}>{checkedQuestion?'Kontrolü aç':'Kontrol et'}</button>}
   {!active.finished&&!review&&!openResponse&&(swipeReady||showFinish||reserveConfidenceSpace)&&<div className="swipe-slot">
    {swipeReady?<div className="swipe-hint" role="group" aria-label={hasAnswer?'Cevabından ne kadar eminsin? Kaydırarak seç':'Bu soruyu neden boş bıraktın? Kaydırarak seç'}>
     <p className="swipe-hint-title">{hasAnswer?'Ne kadar eminsin?':'Neden boş?'} {active.index<2&&<span>{example?'Dokun veya kaydır':'Optiği tutup kaydır'}</span>}</p>
     <div className="swipe-options">{swipeOptions.map(o=><button type="button" key={o.dir} className={`swipe-option swipe-${o.dir}`}
      data-active={swipeOptic.live===o.dir||swipeBody.live===o.dir} aria-pressed={codeOf(active,q)?.id===o.code}
      aria-label={`${o.label}: ${o.dir==='left'?'sola':o.dir==='right'?'sağa':'yukarı'} kaydır`} onClick={()=>applySwipe(o.dir)}>
      <i aria-hidden="true">{o.arrow}</i><span aria-hidden="true">{o.emoji}</span><b>{o.label}</b>
     </button>)}</div>
    </div>:<span className="swipe-idle" aria-hidden="true">{active.index<2&&active.prompt!==false?'Cevabını seç, ardından kaydır.':''}</span>}
    {showFinish&&<button className="finish finish-inline" disabled={blocked} aria-label="Denemeyi bitir" title="Denemeyi bitir"
     onClick={()=>setTransition({target:-1,phase:'finish'})}>Bitir</button>}
   </div>}
   {!review&&<div className="optical-heading">
    {examClock}
    {!openResponse&&<>
     {!(q.id in active.answers)&&!active.finished?<button type="button" className="answer-status blank-answer" aria-label="Boş bırak"
      title="Boş bırak; ardından yön seç" onClick={markBlankAdvance}>Boş bırak</button>:
      <span className="answer-status" aria-live="polite">{answer?'İşaretlendi: '+answer:'Boş işaretlendi'}</span>}
     <button className="clear-answer" aria-label="Cevabı temizle" disabled={!!active.finished||checkedQuestion||!answer}
      onClick={()=>{
       const answers={...active.answers};
       delete answers[q.id];
       update({answers,flags:{...active.flags,[q.id]:[]}});
       setMode(m=>m==='swipe'?'pen':m);
      }}>Sil</button>
    </>}
   </div>}
   <div className={`optical-row${swipeReady?' swipe-ready':''}`} data-swipe={swipeOptic.live||undefined} {...swipeOptic.handlers}>
    <button className="arrow" aria-label="← Önceki" disabled={active.index===0||blocked} onClick={()=>requestMove(active.index-1)}>‹</button>
    {!openResponse&&<div role="radiogroup" aria-label="Optik cevap" className="bubbles">{q.labels.map(letter=><button role="radio"
     key={letter} data-answer={review?undefined:letter} aria-checked={answer===letter}
     disabled={!!active.finished||checkedQuestion||!!slideOut} onClick={()=>markAnswer(letter)}>{letter}</button>)}</div>}
    <button className="arrow" aria-label="Sonraki →" disabled={blocked} onClick={next}>›</button>
   </div>
   {review&&<ReviewActions key={q.id} solution={key&&q.solution?.trim()?q.solution:undefined}
    last={!nextQuestion} next={()=>nextQuestion?go(position):requestMove(-1)}
    coach={async()=>{
     const saved=await reviewActions?.askCoach?.(active,q);
     if(saved&&current.current?.id===active.id&&current.current.index===active.index&&nextQuestion)go(position);
    }}
    coachDisabled={!reviewActions?.askCoach} asked={reviewActions?.asked}
    done={active.reflections?.[q.id]?.understanding==='understood'}
    understood={readOnly?undefined:()=>go(nextQuestion?position:active.index,{
     reflections:{...active.reflections,[q.id]:reflect(active.reflections?.[q.id],{understanding:'understood'},Date.now())},
    })}/>}
  </footer>}
  {transition?.phase==='finish'&&!active.finished&&<div className="transition-overlay">
   <section className="transition-sheet" role="dialog" aria-modal="true" aria-label="Deneme kontrolü">
    <h2 tabIndex={-1}>Denemeyi bitirmeden önce</h2>
    <p>{active.bank.questions.filter(x=>active.answers[x.id]).length} yanıt · {active.bank.questions.filter(x=>!active.answers[x.id]).length} boş</p>
    <div className="return-list">{active.bank.questions.map((x,i)=>({x,i}))
     .filter(({x})=>!active.answers[x.id]||['unsure','guess'].includes(codeOf(active,x)?.id||''))
     .sort((a,b)=>priority(active,a.x)-priority(active,b.x))
     .map(({x,i})=><button key={x.id} onClick={()=>proceed(i)}>{codeOf(active,x)?.emoji||'○'} {x.number}. soru · {active.answers[x.id]?(codeOf(active,x)?.label||active.answers[x.id]):'Boş'}</button>)}
    </div>
    <button className="primary" disabled={closing} onClick={finish}>Sonuçları gör</button>
    <button disabled={closing} onClick={()=>setTransition(null)}>Soruda kal</button>
   </section>
  </div>}
 </>;
}
