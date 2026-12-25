import {useEffect,useRef,useState} from 'react';
import type {Attempt,QuestionReflection} from './storage';
import {trackQuestion} from './activity';
import {reflect,firstMark} from './learningChecks';
import {feedbackMode,verifiedKey} from './sessionFeedback';
import {completeAttempt} from './attemptLifecycle';
import type {Code} from './learning';
import {ANSWERED_SWIPES,BLANK_SWIPES,BLANK_HINT_MS,useReviewSwipe,useSwipe,type SwipeDir} from './swipeCode';

type SourceControls={openResponse:boolean;closing:boolean;complete:()=>void};
type Options={
 persist:(attempt:Attempt)=>void;
 waitWrites:()=>Promise<void>;
 sourceFor:(attempt:Attempt)=>SourceControls|undefined;
};

/** Owns the active question and its navigation, independent of where questions were prepared. */
export function useSolver({persist,waitWrites,sourceFor}:Options){
 const [active,setActive]=useState<Attempt|null>(null);
 const current=useRef<Attempt|null>(null);
 const tick=useRef(Date.now());
 const [now,setNow]=useState(Date.now());
 const [mode,setMode]=useState<'pen'|'erase'|'swipe'|'browse'>('pen');
 const [zoom,setZoom]=useState(1);
 const [settings,setSettings]=useState(false);
 const [review,setReview]=useState(false);
 const [transition,setTransition]=useState<{target:number;phase:'feedback'|'finish'}|null>(null);
 function setAttempt(attempt:Attempt|null){current.current=attempt;setActive(attempt)}
 const [slideOut,setSlideOut]=useState<{dir:SwipeDir;dx:number;dy:number}|null>(null);
 const slideTimer=useRef<number|null>(null);
 const pendingSwipe=useRef<(()=>void)|null>(null);
 function flushSwipe(){
  if(slideTimer.current!==null){window.clearTimeout(slideTimer.current);slideTimer.current=null}
  const commit=pendingSwipe.current;pendingSwipe.current=null;commit?.();
 }
 // The swipe animation is only presentation. A pagehide/reload must commit
 // the user's accepted confidence and question position before the timer
 // disappears; persist() journals the state synchronously for recovery.
 useEffect(()=>{
  const onHide=()=>flushSwipe();
  window.addEventListener('pagehide',onHide);
  return()=>{window.removeEventListener('pagehide',onHide);if(slideTimer.current!==null)window.clearTimeout(slideTimer.current)};
 },[]);
 function accrue(){
  const a=current.current,t=Date.now(),from=tick.current;
  tick.current=t;
  const end=Math.min(t,a?.end??t);
  // Discard gaps caused by suspension instead of attributing sleep to study.
  if(a&&!a.finished&&document.visibilityState==='visible'&&end>from&&t-from<=5000){
   const id=a.bank.questions[a.index].id;
   persist(trackQuestion({...a,times:{...a.times,[id]:(a.times[id]??0)+end-from}},id,end,[from,end]));
  }
 }
 useEffect(()=>{
  function finishExpired(at:number){
   const attempt=current.current;
   if(attempt&&!attempt.finished&&attempt.end&&at>=attempt.end){
    persist(completeAttempt(attempt,attempt.end));
   }
  }
  const timer=setInterval(()=>{
   const time=Date.now();
   setNow(time);
   accrue();
   finishExpired(time);
  },1000);
  const visibility=()=>{
   tick.current=Date.now();
   finishExpired(tick.current);
  };
  document.addEventListener('visibilitychange',visibility);
  return ()=>{
   clearInterval(timer);
   document.removeEventListener('visibilitychange',visibility);
  };
 },[]);
 function resetAttemptView(){
  setMode('pen');
  setZoom(1);
  setSettings(false);
  setTransition(null);
  setSlideOut(null);
  tick.current=Date.now();
  setReview(false);
 }
 function openAttempt(attempt:Attempt,{alreadyStored=false}={}){
  resetAttemptView();
  if(attempt.finished){setAttempt(attempt);return}
  if(attempt.end&&attempt.end<=tick.current){
   persist(completeAttempt(attempt,attempt.end));
   return;
  }
  const question=attempt.bank.questions[attempt.index];
  if(question.id in attempt.answers)setMode('swipe');
  if(alreadyStored)setAttempt(attempt);
  else persist(trackQuestion(attempt,question.id,tick.current));
 }
 const q=active?.bank.questions[active.index];
 const source=active?sourceFor(active):undefined;
 const openResponse=source?.openResponse??false;
 const practice=!!active&&feedbackMode(active)==='instant';
 const checkedQuestion=!!(practice&&active&&q&&active.checked?.[q.id]);
 const feedbackOpen=!!(practice&&active&&!active.finished&&transition?.phase==='feedback');
 const nextQuestion=active?.bank.questions[active.index+1];
 const solving=!!(active&&q&&(!active.finished||review));
 function update(patch:Partial<Attempt>){
  const a=current.current;
  if(!a||sourceFor(a)?.closing)return;
  let next={...a,...patch};
  if(!a.finished&&(patch.answers||patch.flags||patch.index!==undefined||patch.finished)){
   if(patch.index!==undefined&&patch.index!==a.index)next=trackQuestion(next,a.bank.questions[patch.index].id,Date.now());
   next=trackQuestion(next,a.bank.questions[a.index].id,Date.now(),undefined,patch.answers?'answer':patch.flags?'confidence':'visit');
  }
  persist(!a.finished&&next.finished?completeAttempt(next,next.finished):next);
 };
 function go(i:number,patch?:Partial<Attempt>,keepSwipe=false){
  const a=current.current;
  if(a?.finished&&!patch)setAttempt({...a,index:i});
  else{
   accrue();
   update({...patch,index:i});
  }
  setZoom(1);
  setSlideOut(null);
  setMode(m=>review?'swipe':keepSwipe?'browse':m==='swipe'||m==='browse'?'pen':m);
  document.querySelector('.questionScroll')?.scrollTo(0,0);
  window.scrollTo(0,0);
 }
 function back(){flushSwipe();setTransition(null);setSlideOut(null);accrue();setAttempt(null);setReview(false)}
 function finish(){
  const a=current.current;
  if(!a||a.finished)return;
  const complete=sourceFor(a)?.complete;
  if(complete){complete();return}
  accrue();
  update({finished:Date.now()});
  setTransition(null);
  setReview(false);
 }
 function proceed(target:number){if(target<0){if(openResponse){finish();return}if(current.current?.finished){setTransition(null);setReview(false);return}setTransition({target,phase:'finish'});return}setTransition(null);go(target)}
 async function checkAnswer(){
  const a=current.current,item=a?.bank.questions[a.index];
  if(!a||!item||a.finished||feedbackMode(a)!=='instant'||!(item.id in a.answers)||transition||slideOut)return;
  if(verifiedKey(item)){
   if(!a.checked?.[item.id])update({checked:{...a.checked,[item.id]:true}});
   await waitWrites();
   const saved=current.current;
   if(!saved||saved.id!==a.id||saved.index!==a.index||saved.finished||!saved.checked?.[item.id])return;
  }
  setMode('pen');setTransition({target:a.index===a.bank.questions.length-1?-1:a.index+1,phase:'feedback'});
 }
 function continueFeedback(target:number){
  proceed(target);
  requestAnimationFrame(()=>document.querySelector<HTMLElement>(target<0?'.transition-sheet h2':'.exam-chrome .question-counter')?.focus());
 }
 function rememberReflection(value:QuestionReflection){const a=current.current;if(!a)return;const id=a.bank.questions[a.index].id;update({reflections:{...a.reflections,[id]:reflect(a.reflections?.[id],value,Date.now())}})}
 function afterCode(target:number,code?:Code){
  const a=current.current;
  if(!a||a.finished){setTransition(null);return}
  const item=a.bank.questions[a.index];
  if(code&&!(feedbackMode(a)==='instant'&&a.checked?.[item.id]))update({flags:{...a.flags,[item.id]:[code]}});
  proceed(target);
 }
 function requestMove(target:number){
  if(!active||!q||transition||slideOut)return;
  if(active.finished||review){if(target<0)setReview(false);else go(target);return}
  if(target>=0&&target<active.index){go(target);return}
  // Confidence is asked on A–E / Boş mark only — not on bare next/finish.
  afterCode(target);
 }
 function markAnswer(letter:string){
  if(!active||!q||active.finished||transition||slideOut||checkedQuestion)return;
  update({firstMarks:firstMark(active,q.id,letter,Date.now()),answers:{...active.answers,[q.id]:letter},flags:{...active.flags,[q.id]:[]}});
  setMode('swipe');
 }
 function markBlankAdvance(){
  if(!active||!q||active.finished||transition||slideOut)return;
  const target=active.index>=active.bank.questions.length-1?-1:active.index+1;
  update({answers:{...active.answers,[q.id]:''},flags:{...active.flags,[q.id]:[]}});
  if(active.prompt!==false||practice)setMode('swipe');
  else afterCode(target);
 }
 const marked=!!(active&&q&&q.id in active.answers),hasAnswer=!!(active&&q&&active.answers[q.id]);
 const swipeOptions=hasAnswer?ANSWERED_SWIPES:BLANK_SWIPES;
 const showCheck=practice&&marked&&!active?.finished&&!review;
 const swipeReady=!!(!openResponse&&active&&active.prompt!==false&&q&&!active.finished&&!review&&!transition&&!checkedQuestion&&(marked||(active.times[q.id]||0)>=BLANK_HINT_MS));
 function applySwipe(dir:SwipeDir,offset:{dx:number;dy:number}={dx:0,dy:0}){
  const attempt=current.current;
  if(!attempt||!q)return;
  if(attempt.finished||review){if(dir==='left'&&attempt.index<attempt.bank.questions.length-1)go(attempt.index+1);else if(dir==='right'&&attempt.index>0)go(attempt.index-1);return}
  if(slideOut||transition)return;
  const item=attempt.bank.questions[attempt.index],isMarked=item.id in attempt.answers;
  const classify=attempt.prompt!==false&&!(feedbackMode(attempt)==='instant'&&attempt.checked?.[item.id]);
  if(!isMarked&&(!classify||(attempt.times[item.id]||0)<BLANK_HINT_MS))return;
  if(!classify&&dir==='up')return;
  const options=attempt.answers[item.id]?ANSWERED_SWIPES:BLANK_SWIPES;
  const code=classify?options.find(o=>o.dir===dir)?.code:undefined;
  const target=attempt.index>=attempt.bank.questions.length-1?-1:attempt.index+1;
  if(!isMarked)update({answers:{...attempt.answers,[item.id]:''}});
  if(target<0||window.matchMedia('(prefers-reduced-motion: reduce)').matches){afterCode(target,code);return}
  setSlideOut({dir,...offset});
  if(slideTimer.current!==null)window.clearTimeout(slideTimer.current);
  pendingSwipe.current=()=>{
   const live=current.current;
   if(!live||live.id!==attempt.id||live.index!==attempt.index||live.finished){setSlideOut(null);return}
   setSlideOut(null);
   afterCode(target,code);
  };
  slideTimer.current=window.setTimeout(flushSwipe,260);
 }
 const questionSwipe=useReviewSwipe((review&&mode==='swipe'||mode==='browse')&&zoom===1&&!transition,step=>{
  if(!active)return
  const target=active.index+step
  if(target>=0&&target<active.bank.questions.length)go(target,undefined,true)
 })
 const swipeBody=useSwipe(mode==='swipe'&&(marked||swipeReady||!!(active&&(active.finished||review))),applySwipe,answer=>{if(answer)markAnswer(answer)});
 const swipeOptic=useSwipe(!openResponse&&!!active&&!active.finished&&!review&&!transition||!!(active&&(active.finished||review)),applySwipe,answer=>{if(answer)markAnswer(answer)});
 const swipeOffset=swipeOptic.offset||swipeBody.offset;
 const dragProgress=swipeOffset?Math.min(1,Math.hypot(swipeOffset.dx,swipeOffset.dy)/160):0;
 const revealNext=!!(slideOut||swipeOffset);
 const frontTransform=slideOut
  ?`translate3d(${slideOut.dir==='left'?-window.innerWidth*1.05:slideOut.dir==='right'?window.innerWidth*1.05:slideOut.dx*.15}px,${slideOut.dir==='up'?-window.innerHeight*1.05:slideOut.dy*.15}px,0) scale(${zoom*.78})`
  :swipeOffset?`translate3d(${swipeOffset.dx}px,${swipeOffset.dy}px,0) scale(${zoom*(1-.10*dragProgress)})`:`scale(${zoom})`;
 const backTransform=`scale(${slideOut?1:.96+.04*dragProgress})`;

 function openReview(index:number){go(index);setMode('swipe');setReview(true)}
 function replaceAttempt(attempt:Attempt|null,{restartClock=false}={}){
  if(restartClock)tick.current=Date.now();
  setAttempt(attempt);
 }
 function reset(){
  setAttempt(null);
  resetAttemptView();
 }
 return {
  active,current,now,setNow,settings,setSettings,mode,setMode,zoom,setZoom,review,solving,q,nextQuestion,
  openAttempt,replaceAttempt,reset,openReview,back,update,go,accrue,flushSwipe,
  transition,setTransition,slideOut,feedbackOpen,checkedQuestion,showCheck,swipeReady,swipeOptions,hasAnswer,openResponse,
  checkAnswer,continueFeedback,rememberReflection,applySwipe,requestMove,markAnswer,markBlankAdvance,proceed,finish,
  questionSwipe,swipeBody,swipeOptic,swipeOffset,dragProgress,revealNext,frontTransform,backTransform,
 };
}
