import {COURSE_PREFIX,courseRecords} from './course/progress';
import {CourseShelf} from "./course/CourseShelf";
import {CourseQuestion,CourseQuestionHelp,loadCourseAttempt,saveCourseAttempt,type CourseEdits,type CourseSolveRequest} from "./course/solve";
import {ExamRequest} from './ExamRequestPanel';
import {reflect,firstMark} from './learningChecks'
import {Books,usePersonalBook,type BookRequest} from './LibraryShelf';
import {formatClock} from './focusSessions';
import {Timer,ChevronRight,ShieldCheck} from 'lucide-react';
import {Growth,defaultGrowth} from './Growth';
import {WeeklyGoalControl} from './StudyCalendar';
import {TodayActions,StudyIntentControl,todayText} from './TodayActions';
import {selectToday,validStudyIntent,type StudyIntent,type StudyIntentPreference,type TodayChoice} from './todayRecommendation';
import {setWeeklyGoal as scheduleWeeklyGoal,studyCalendar,validWeeklyGoal,weeklyProgressText,type WeeklyGoal} from './studyCalendar';
import {equal} from './storageCodec';
import {ResultSheet,Privacy,explicitBlank,unanswered,Today,Reviews,Output,type Row,ReviewActions,records,printable} from './Study';
import {UserRound,CalendarDays,FileText,RotateCcw} from 'lucide-react';
import {readFileText} from './fileRead';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {read,save,mutate,mutateMany,mutateAttempt,readMany,uid,download,type Attempt,type Bank,type Question,type Region,type Stroke,type QuestionReflection} from './storage';
import {QuestionFeedback} from './QuestionFeedback';
import {feedbackMode,verifiedKey} from './sessionFeedback';
import {openPdf,cropBatch,type Page} from './pdf';
import {indexPdfQuestions,inPdfRange,pdfRange,type PdfSelection} from './pdfPreparation';
import PdfEngineComparison from './PdfEngineComparison';
import {cropRegions} from './pdfComparison';
import {groupPdfRegions} from './pdfLayout';
import * as ocr from './ocr';
import {exportBank,importBank} from './pack';
import {applyDocumentBrand,brandFor,loadVisualStyles,readVisualIdentity,writeVisualIdentity,type VisualIdentity} from './brand';
import {FileDrop} from './FileDrop';
import EnginePilot from './EnginePilot';
import {
 STUDY_TRACKS,
 applyStudyTrack,
 readStudyLabels,
 readStudyTrack,
 writeStudyLabels,
 type StudyTrackId,
} from './studyTrack';
import {extractKeys,matchKeys,manualKeys,isKeyPage,testCoverage,type KeyMatch} from './answerKey';
import {ANSWERED_SWIPES,BLANK_SWIPES,BLANK_HINT_MS,useReviewSwipe,useSwipe,type SwipeDir} from './swipeCode';
import {codes,codeOf,outcome,priority,dailyBreakdown,latestQuestions,smartFilters,matchesFilter,localDay,type Code} from './learning';
import {dailyReviewOptions} from './dailyReview';
import {openDailyReview} from './dailyReviewStorage';
import {dailyStats,trackQuestion} from './activity';
import {makeBackup,mergeBackup,parseBackup,normalizeAttempts,type PersonalBackup,type PersonalData,type Archive} from './backup';
import {emptyPrograms,type ProgramData,type Program,type Task} from './program';
import {ProgramPanel} from './ProgramPanel';
import {ReportPanel} from './ReportPanel';
import {WorkspaceNav, type WorkspaceTab, readWorkspaceTab} from './WorkspaceNav';
import {patchPrograms,patchCoachQuestions,patchArchive,ConcurrentEditError} from './dataMerge';
import {rememberAttempt,forgetAttempt,pendingAttempts,clearRecovered,recoverAttempts} from './attemptRecovery';
import {rememberCoachChange,forgetCoachChanges,pendingCoachChanges,recoverCoachChanges} from './coachRecovery';
import {CoachQuestionPanel} from './InsightsPanel';
import {VideoPanel} from './VideoPanel';
import {buildTopicStats,topicIndex,topicFor,markQuestion,editCoachQuestion,type CoachQuestion} from './insights';
import {dailySession,buildReviewSchedule,dueReviews,reviewSummary} from './spacedRepetition';
import {FocusHero} from './FocusHero';
import {FocusHistory} from './FocusHistory';
import {ThemeToggle} from './ThemeToggle';
import {useFocusClock,useFocusDocumentTitle} from './focusClock';
import {FocusSaveModal} from './FocusSaveModal';
import {FOCUS_STORAGE_KEY,focusMsForDay,validFocusSessions,type FocusSession} from './focusSessions';

const systemDark=matchMedia('(prefers-color-scheme: dark)');
function followSystem(){try{return localStorage.getItem('study-theme')==='system'}catch{return false}}
const initialVisual=followSystem()?(systemDark.matches?'night':'light'):readVisualIdentity();
if(followSystem())writeVisualIdentity(initialVisual);
applyDocumentBrand(brandFor(initialVisual));

const labels=(n:number)=>'ABCDE'.slice(0,n).split('');
const fmt=(s:number)=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};

function BrandIcon({name}:{name:'settings'|'pdf'|'zip'|'arrow'}){
 const paths={settings:<><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1M4.9 19.1 7 17m10-10 2.1-2.1"/><circle cx="12" cy="12" r="7"/></>,pdf:<><path d="M6 3h9l4 4v14H6zM15 3v5h4M9 12h7m-7 4h7"/></>,zip:<><path d="M4 5h6l2 2h8v13H4zM13 8v3m0 2v3m0 2v1"/></>,arrow:<><path d="M5 12h14m-6-6 6 6-6 6"/></>};
 return <svg className="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>
}
const INK_COLOR='#111111';
const CONFIDENCE_CODES=codes.filter(c=>c.answered);
/** part < 0 = already drawn on the full continuous surface; part >= 0 = legacy per-paper coords. */
function mapStrokeToSurface(s:Stroke,parts:number):Stroke{
 if(parts<=1||s.part<0)return s;
 const band=1/parts;
 return {...s,points:s.points.map(([x,y])=>[x,s.part*band+y*band] as [number,number])};
}
/** One continuous drawable surface for question image(s) + scratch pad — no dead zone between them. */
function ContinuousInk({content,alt,images,strokes,change,mode,preview=false}:{content?:React.ReactNode,alt?:string,images:(string|undefined)[],strokes:Stroke[],change:(s:Stroke[])=>void,mode:string,preview?:boolean}){
 const draft=useRef<Stroke|null>(null);const [live,setLive]=useState<Stroke|null>(null);
 const point=(e:React.PointerEvent<SVGSVGElement>):[number,number]=>{const r=e.currentTarget.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
 const parts=Math.max(images.length,1,...strokes.filter(s=>s.part>=0).map(s=>s.part+1));
 const visible=[...strokes,...(live?[live]:[])].map(s=>mapStrokeToSurface(s,parts));
 return <div className="paper paper-continuous"><div className="paper-stage continuous-stage">{content}{images.map((img,i)=>img?<img key={i} src={img} alt={(i===0&&alt)||"Özgün soru bölgesi"} draggable={false}/>:<div key={i} className="work" aria-hidden="true"/>)}{!preview&&<svg aria-label="Çizim alanı" viewBox="0 0 1000 1000" preserveAspectRatio="none" onPointerDown={e=>{if(!e.isPrimary){draft.current=null;setLive(null);return}if(mode==='swipe')return;e.currentTarget.setPointerCapture(e.pointerId);const p=point(e);if(mode==='erase'){change(strokes.filter(s=>!mapStrokeToSurface(s,parts).points.some(x=>Math.hypot(x[0]-p[0],x[1]-p[1])<.045)));return}draft.current={part:-1,points:[p]};setLive(draft.current)}} onPointerMove={e=>{if(draft.current){draft.current={...draft.current,points:[...draft.current.points,point(e)]};setLive(draft.current)}}} onPointerUp={()=>{if(draft.current)change([...strokes,draft.current]);draft.current=null;setLive(null)}} onPointerCancel={()=>{draft.current=null;setLive(null)}}>{visible.map((s,i)=><polyline key={i} points={s.points.map(pt=>pt.map(x=>x*1000).join(',')).join(' ')} fill="none" stroke={INK_COLOR} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"/>)}</svg>}</div></div>
}
function App(){
 const [visual]=useState<VisualIdentity>(initialVisual);
 useEffect(()=>{
  function changed(){if(followSystem()&&!current.current&&!document.querySelector('.study-library'))location.reload()}
  systemDark.addEventListener('change',changed);return ()=>systemDark.removeEventListener('change',changed)
 },[]);
 const brand=brandFor(visual);
 function chooseVisual(id:VisualIdentity|'system'){
  try{localStorage.setItem('study-theme',id)}catch{}
  writeVisualIdentity(id==='system'?(systemDark.matches?'night':'light'):id);location.reload()
 }
 const pendingLaunch=useRef(false),pinch=useRef({distance:0,zoom:1})
 const [target,setTarget]=useState('')
 const [duration,prefer]=useState(()=>{try{return Number(localStorage.getItem('study-seconds')??70)}catch{return 70}})

 const [studyLabels,setStudyLabels]=useState<string[]>(()=>readStudyLabels());
 const [studyTrack,setStudyTrack]=useState<StudyTrackId>(()=>readStudyTrack());
 const [labelDraft,setLabelDraft]=useState('');
 const [attempts,setAttempts]=useState<Attempt[]>([]),[active,setActive]=useState<Attempt|null>(null),[loaded,setLoaded]=useState(false);
 const [pages,setPages]=useState<Page[]>([]),[regions,setRegions]=useState<Region[][]>([]),[page,setPage]=useState(0),[selected,setSelected]=useState(0),[draft,setDraft]=useState<Region|null>(null);
 const [title,setTitle]=useState('Matematik denemesi'),[section,setSection]=useState('Matematik'),[secondsPerQuestion,setSecondsPerQuestion]=useState(70),[count,setCount]=useState(5),[key,setKey]=useState(''),[range,setRange]=useState(''),[busy,setBusy]=useState(''),[error,setError]=useState(''),[bank,setBank]=useState<Bank|null>(null);
 const [feedback,setFeedback]=useState<'instant'|'end'>('end'),[prompt,setPrompt]=useState(true),[transition,setTransition]=useState<{target:number,phase:'feedback'|'finish'}|null>(null),[archive,setArchive]=useState<Record<string,'archived'|'hidden'>>({}),[historyTab,setHistoryTab]=useState('Öğrenme listesi'),[filter,setFilter]=useState('Tümü');
 const [keyMatches,setKeyMatches]=useState<Record<string,KeyMatch>>({}),[keyReviewed,setKeyReviewed]=useState(false);
 const [teacher,setTeacher]=useState(false);
 const [ocrReady,setOcrReady]=useState(false),[offline,setOffline]=useState(false),[size,setSize]=useState(0),[progress,setProgress]=useState(''),[progressPct,setProgressPct]=useState<number|null>(null),[settings,setSettings]=useState(false),[mode,setMode]=useState<'pen'|'erase'|'swipe'|'browse'>('pen'),[zoom,setZoom]=useState(1),[now,setNow]=useState(Date.now()),[review,setReview]=useState(false);
 const [lastBackupAt,setLastBackupAt]=useState<number|null>(()=>{try{const v=localStorage.getItem('duayen-last-backup-at');return v&&Number.isFinite(+v)?+v:null}catch{return null}});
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
 const [programs,setPrograms]=useState<ProgramData>(emptyPrograms),[materialPlan,setMaterialPlan]=useState<string|null>(null),[selectedPlan,setSelectedPlan]=useState('');
 const [coachQuestions,setCoachQuestions]=useState<CoachQuestion[]>([]);
 const coachRef=useRef<CoachQuestion[]>([]),archiveRef=useRef<Archive>({});
 const programRef=useRef(programs),versions=useRef({attempts:0,programs:0,coachQuestions:0,archive:0});
 const pending=useRef<Set<Promise<unknown>>>(new Set());
 function trackWrite<T>(p:Promise<T>):Promise<T>{pending.current.add(p);void p.then(()=>pending.current.delete(p),()=>pending.current.delete(p));return p}
 async function waitWrites(){while(pending.current.size)await Promise.allSettled([...pending.current])}
 function errorText(e:unknown){return e instanceof Error?e.message:String(e)}
 function updatePrograms(next:ProgramData){programRef.current=next;setPrograms(next)}
 function updateCoach(next:CoachQuestion[]){coachRef.current=next;setCoachQuestions(next)}
 function updateArchive(next:Archive){archiveRef.current=next;setArchive(next)}
 function changeCoachQuestions(next:CoachQuestion[]){
  const base=coachRef.current,token=++versions.current.coachQuestions;
  const recoveryToken=rememberCoachChange(base,next);updateCoach(next);
  return trackWrite(mutate<CoachQuestion[]>('coachQuestions',stored=>patchCoachQuestions(base,next,stored??[]))).then(saved=>{if(recoveryToken)forgetCoachChanges([recoveryToken]);if(token===versions.current.coachQuestions)updateCoach(saved);return true},async e=>{if(recoveryToken&&e instanceof ConcurrentEditError)forgetCoachChanges([recoveryToken]);setError(errorText(e));if(token===versions.current.coachQuestions){try{const saved=await read<CoachQuestion[]>('coachQuestions');if(token===versions.current.coachQuestions)updateCoach(saved??[])}catch{}}return false});
 }
 function changeArchive(next:Archive){
  const base=archiveRef.current,token=++versions.current.archive;updateArchive(next);
  void trackWrite(mutate<Archive>('archive',stored=>patchArchive(base,next,stored??{}))).then(saved=>{if(token===versions.current.archive)updateArchive(saved)},async e=>{setError(errorText(e));if(token===versions.current.archive){try{const saved=await read<Archive>('archive');if(token===versions.current.archive)updateArchive(saved??{})}catch{}}});
 }
 function askCoach(a:Attempt,q:Question){if(a.id===sampleAttempt.current)return Promise.resolve(false);const topic=topicIndex(all.current,programRef.current).get(q.id)??topicFor(a,q,programRef.current);return changeCoachQuestions(markQuestion(coachRef.current,a,q,topic,Date.now()))}
 async function changePrograms(next:ProgramData,base=programRef.current,undo?:ProgramData["completions"][number]){
  const token=++versions.current.programs;updatePrograms(next);
  try{const saved=await trackWrite(mutate<ProgramData>('programs',stored=>patchPrograms(base,next,stored??emptyPrograms(),undo)));if(token===versions.current.programs)updatePrograms(saved)}
  catch(e){setError(errorText(e));if(token===versions.current.programs){try{const saved=await read<ProgramData>('programs');if(token===versions.current.programs)updatePrograms(saved??emptyPrograms())}catch{}}throw e}
 }
 const [dailyGoal,setDailyGoal]=useState<number|null>(null),[goalDraft,setGoalDraft]=useState(''),[backup,setBackup]=useState<PersonalBackup|null>(null),[restoreBusy,setRestoreBusy]=useState(false),[dataNotice,setDataNotice]=useState('');
 const [studyIntent,setStudyIntent]=useState<StudyIntentPreference>(),[intentBusy,setIntentBusy]=useState(false);
 const [weeklyGoal,setWeeklyGoal]=useState<WeeklyGoal>(),[weeklyGoalBusy,setWeeklyGoalBusy]=useState(false);
 const [goalCustom,setGoalCustom]=useState(false),[dropOver,setDropOver]=useState<'pdf'|'zip'|null>(null);
 const [growthState,setGrowthState]=useState(defaultGrowth);
 const [focusSessions,setFocusSessions]=useState<FocusSession[]>([]);
 const goalChips=[20,40,60,100] as const;
 const abort=useRef<AbortController|null>(null), current=useRef<Attempt|null>(null), all=useRef<Attempt[]>([]), tick=useRef(Date.now());
 const personalKeys=['attempts','archive','emojiPrompt','dailyGoal','weeklyGoal','studyIntent','programs','coachQuestions',FOCUS_STORAGE_KEY];
 function fromSnapshot(values:Record<string,unknown>):PersonalData{return {attempts:(values.attempts as Attempt[]|undefined)??[],archive:(values.archive as Archive|undefined)??{},emojiPrompt:(values.emojiPrompt as boolean|undefined)??true,dailyGoal:(values.dailyGoal as number|null|undefined)??null,weeklyGoal:validWeeklyGoal(values.weeklyGoal)?values.weeklyGoal:undefined,studyIntent:validStudyIntent(values.studyIntent)?values.studyIntent:undefined,programs:(values.programs as ProgramData|undefined)??emptyPrograms(),coachQuestions:(values.coachQuestions as CoachQuestion[]|undefined)??[],focusSessions:validFocusSessions(values[FOCUS_STORAGE_KEY])?values[FOCUS_STORAGE_KEY]:undefined}}
 function fromBackupSnapshot(values:Record<string,unknown>):PersonalData{
  if(values[FOCUS_STORAGE_KEY]!==undefined&&!validFocusSessions(values[FOCUS_STORAGE_KEY]))throw Error('Yerel odak kayıtları okunamadı.');
  return {...fromSnapshot(values),course:courseRecords(values)};
 }
 function applySnapshot(data:PersonalData){all.current=data.attempts;setAttempts(data.attempts);updateArchive(data.archive);updateCoach(data.coachQuestions??[]);updatePrograms(data.programs??emptyPrograms());setPrompt(data.emojiPrompt);setDailyGoal(data.dailyGoal);setWeeklyGoal(data.weeklyGoal);setStudyIntent(data.studyIntent);setFocusSessions(data.focusSessions??[]);setGoalDraft(data.dailyGoal?String(data.dailyGoal):'');setGoalCustom(data.dailyGoal!==null&&!(goalChips as readonly number[]).includes(data.dailyGoal))}
 useEffect(()=>{
  const recovery=pendingAttempts(),coachRecovery=pendingCoachChanges();
  mutateMany(personalKeys,values=>{const data=fromSnapshot(values);const recovered=recoverAttempts(data.attempts,recovery);const attempts=normalizeAttempts(recovered.attempts).map(x=>!x.finished&&x.end&&x.end<=Date.now()?{...x,finished:x.end,reviewedDay:localDay(new Date(x.end))}:x);const coach=recoverCoachChanges(data.coachQuestions??[],coachRecovery,row=>attempts.some(a=>a.id===row.attemptId&&a.bank.questions.some(q=>q.id===row.questionId)));const coachQuestions=coachRecovery.length?coach.items:data.coachQuestions;return {values:{attempts,...(coachRecovery.length?{coachQuestions}:{})},result:{data:{...data,attempts,coachQuestions},conflicts:recovered.conflicts+coach.conflicts}}}).then(({data,conflicts})=>{clearRecovered(recovery);if(coachRecovery.length)forgetCoachChanges(coachRecovery.map(e=>e.token));applySnapshot(data);setLoaded(true);if(conflicts)setError('Başka sekmede değişen veya artık bulunmayan kayıt korundu; bekleyen düzenleme uygulanmadı.')}).catch(e=>setError('Yerel veriler açılamadı: '+errorText(e)));
  ocr.ready().then(setOcrReady);ocr.size().then(setSize).catch(()=>{});navigator.serviceWorker?.ready.then(()=>setOffline(true))
 },[]);
 async function saveFocusSession(session:FocusSession){
  const next=await trackWrite(mutate<FocusSession[]>(FOCUS_STORAGE_KEY,stored=>{
   const base=validFocusSessions(stored)?stored:[];
   return [session,...base.filter(row=>row.id!==session.id)];
  }));
  setFocusSessions(next);
 }
 const focusClock=useFocusClock(saveFocusSession);
 useFocusDocumentTitle(focusClock,brand.documentTitle);
 function chooseTrack(id:StudyTrackId){
  const labels=applyStudyTrack(id);setStudyTrack(id);setStudyLabels(labels);
  if(labels[0])focusClock.setLabel(labels[0]);
 }
 function updateStudyLabels(next:string[]){
  const saved=writeStudyLabels(next);setStudyLabels(saved);
  if(!saved.includes(focusClock.label)&&saved[0])focusClock.setLabel(saved[0]);
 }
 const [courseAnchor,setCourseAnchor]=useState<HTMLDivElement|null>(null);
 const courseSession=useRef<{request:CourseSolveRequest;original:Attempt;furthest:number;closing:boolean;edits:CourseEdits}|undefined>(undefined);
 const courseBanks=useRef(new WeakSet<Bank>());
 const [courseLaunchError,setCourseLaunchError]=useState('');
 const [courseHelp,setCourseHelp]=useState<{id:string;level:number}>();
 function persist(a:Attempt){
  if(courseBanks.current.has(a.bank)){
   const session=courseSession.current,previous=current.current;
   if(!session||session.original.id!==a.id||(previous&&previous.id!==a.id))return;
   current.current=a;setActive(a);
   if(!previous)return;
   session.furthest=Math.max(session.furthest,a.index);
   if(previous.index!==a.index||previous.answers!==a.answers||previous.ink!==a.ink){
    for(const {id} of session.request.items){
     if(previous.answers[id]!==a.answers[id])session.edits.marks.add(id);
     if(previous.ink[id]!==a.ink[id])session.edits.ink.add(id);
    }
    const position=!session.request.testId&&previous.index!==a.index?{
     step:session.request.items[a.index].id,seen:session.request.items.slice(0,session.furthest).map(item=>item.id)
    }:undefined;
    void trackWrite(saveCourseAttempt(session.request,previous,a,position)).catch(()=>setError('Fasikül ilerlemesi kaydedilemedi. Çıkarken yeniden denenecek.'));
   }
   return;
  }
  if(a.id===sampleAttempt.current){current.current=a;setActive(a);return}
  // A delayed callback from a discarded example must never reach recovery or storage.
  if(exampleBanks.current.has(a.bank))return
  if(a.finished&&!a.reviewedDay)a={...a,reviewedDay:localDay(new Date(a.finished))};
  const base=all.current.find(x=>x.id===a.id),token=++versions.current.attempts;
  const recoveryToken=rememberAttempt(base,a);
  if(base){current.current=a;setActive(a);all.current=[a,...all.current.filter(x=>x.id!==a.id)];setAttempts(all.current)}else{current.current=null;setActive(null);setBusy('Deneme kaydediliyor…')}
  void trackWrite(mutateAttempt(base,a)).then(saved=>{
   forgetAttempt(recoveryToken);
   if(token!==versions.current.attempts)return;
   all.current=saved;setAttempts(saved);
   if(!base){setBusy('');const latest=saved.find(x=>x.id===a.id);if(latest){tick.current=Date.now();current.current=latest;setActive(latest)}}
   else if(current.current?.id===a.id){const latest=saved.find(x=>x.id===a.id);if(latest){current.current=latest;setActive(latest)}}
  },async e=>{
   if(e instanceof ConcurrentEditError)forgetAttempt(recoveryToken);
   setError(errorText(e));
   if(token!==versions.current.attempts)return;
   if(!base){setBusy('');setBank(a.bank)}current.current=null;setActive(null);setTransition(null);setReview(false);
   try{const saved=await read<Attempt[]>('attempts');if(token===versions.current.attempts){all.current=saved??[];setAttempts(all.current)}}catch{}
  });
 }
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
 useEffect(()=>{const timer=setInterval(()=>{const t=Date.now();setNow(t);accrue();const a=current.current;if(a&&!a.finished&&a.end&&t>=a.end)persist({...a,finished:a.end})},1000);const visibility=()=>{tick.current=Date.now();const a=current.current;if(a&&!a.finished&&a.end&&Date.now()>=a.end)persist({...a,finished:a.end})};document.addEventListener('visibilitychange',visibility);return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visibility)}},[]);
 function resetAttemptView(){setMode('pen');setZoom(1);setSettings(false);setTransition(null);setSlideOut(null);tick.current=Date.now();setReview(false)}
 function resume(a:Attempt){resetAttemptView();if(a.end&&a.end<=Date.now()&&!a.finished)persist({...a,finished:a.end})
 else if(a.finished){current.current=a;setActive(a)}
 else{
  const question=a.bank.questions[a.index];
  if(question.id in a.answers)setMode('swipe');
  persist(trackQuestion(a,question.id,tick.current));
 }}
 function start(b:Bank,extra:Partial<Attempt>={}){setPages([]);setBank(null);setError('');
 const id=uid();
 if(book?.key.startsWith('sample-')&&pages.length||active&&sampleAttempt.current===active.id)sampleAttempt.current=id;
 setBook(undefined);
 const startTime=Date.now();
 const attempt:Attempt={id,bank:{...b,questions:b.questions.map(q=>q.answer===''?{...q,answer:undefined}:q)},index:0,answers:{},ink:{},flags:{},times:{},feedback,prompt:book?.confidence??prompt,checked:{},start:startTime,end:secondsPerQuestion>0?startTime+b.questions.length*secondsPerQuestion*1000:null,...extra};
 resume({...attempt,feedback:feedbackMode(attempt)})}
 const [book,setBook]=useState<Omit<BookRequest,'file'>>();
 const sampleAttempt=useRef<string|undefined>(undefined);
 const exampleBanks=useRef(new WeakSet<Bank>());
 function beginBook(request:BookRequest){
  if(busy||active)return;
  setPersonal(!request.key.startsWith('sample-'));
  setFeedback('end');
  setSection(request.subject);
  pendingLaunch.current=!request.inspect
  setSecondsPerQuestion(request.seconds??(request.mode==='instant'?0:duration));

  void open(request.file,request);
 }
 const [comparisonFile,setComparisonFile]=useState<File>();
 const [comparing,setComparing]=useState(false);
 async function open(file:File,request?:BookRequest){if(!request){setFeedback('end');setSecondsPerQuestion(duration)}setError('');setBusy('PDF hazırlanıyor…');try{const p=await openPdf(file,(done,total)=>setBusy('PDF hazırlanıyor… '+done+'/'+total+' sayfa'),request&&{from:request.from,to:request.to,readOtherText:true});setComparisonFile(request?undefined:file);setComparing(false);setBook(request&&{confidence:request.confidence,key:request.key,subject:request.subject,from:request.from,to:request.to,mode:request.mode});setPages(p);setAdding(false);setTeacher(false);setKey('');setKeyMatches({});setKeyReviewed(false);setRegions(groupPdfRegions(p));setPage(0);setSelected(0);setTitle(file.name.replace(/\.pdf$/i,''));setRange(request?request.from+'-'+request.to:'1-'+p.length);if(p.some(x=>!x.text.trim()&&!x.skipped)&&await ocr.ready())await runOCR(p)}catch(e){setError(String(e))}finally{setBusy('')}}
 async function prepare(autoStart=false,selection?:PdfSelection){
 setBusy('Soru görselleri hazırlanıyor…');try{
 const bounds=range.split('-').map(Number);
 if(book&&pages.some(p=>p.skipped)&&(bounds[0]<book.from||(bounds[1]??bounds[0])>book.to))throw Error('Daha geniş bir aralık için Kitaplık’tan sayfaları yeniden seç.');
 if(!bounds[0]||bounds[0]<1||bounds[0]>(bounds[1]??bounds[0])||(bounds[1]??bounds[0])>pages.length)throw Error('Geçerli bir sayfa aralığı girin.');
 let workingRegions=regions;
 let indexed=selection?.questions??indexPdfQuestions(pages,workingRegions);
 let chosen=inPdfRange(indexed,{from:bounds[0],to:bounds[1]??bounds[0]});
 if(!chosen.length)throw Error('Belirtilen aralıkta soru bulunamadı.');
 let extracted=selection?[]:extractKeys(pages);
 let coverage=selection?[]:testCoverage(indexed,extracted);
 let retryError='';
 const gaps=coverage.filter(t=>t.missingNumbers.length&&t.startPage!==undefined&&t.endPage!==undefined);
 if(gaps.length&&await ocr.ready()){
  const retryPages=[...new Set(gaps.flatMap(t=>Array.from({length:t.endPage!-t.startPage!+1},(_,i)=>t.startPage!-1+i)).filter(p=>p>=bounds[0]-1&&p<=(bounds[1]??bounds[0])-1))].sort((a,b)=>a-b);
  if(retryPages.length){
   setBusy('Eksik soru numaraları için '+retryPages.length+' sayfa yeniden taranıyor…');
   const recovered=new Map<number,Region[]>();
   try{
    await ocr.recognize(retryPages.map(i=>pages[i].image),(text,offset,boxes)=>{
     const pageIndex=retryPages[offset];
     const localGaps=gaps.filter(t=>pageIndex+1>=t.startPage!&&pageIndex+1<=t.endPage!);
     for(const box of boxes){
      const candidates=localGaps.filter(t=>t.missingNumbers.includes(box.number??-1));
      const test=candidates.find(t=>box.test===t.testId)||(candidates.length===1?candidates[0]:undefined);
      if(!test||box.number===undefined)continue;
      const existing=indexed.some(q=>q.number===box.number&&q.test===test.testId&&q.page===pageIndex);
      if(existing)continue;
      const list=recovered.get(pageIndex)??[];
      if(!list.some(r=>r.number===box.number))list.push({...box,page:pageIndex,test:test.testId});
      recovered.set(pageIndex,list);
     }
    },'retry');
   }catch(e){retryError='Eksik sorular için yeniden tarama tamamlanamadı: '+errorText(e)}
   if(recovered.size){
    workingRegions=workingRegions.map(rs=>[...rs]);
    for(const [pageIndex,boxes] of recovered)workingRegions.push(...boxes.map(r=>[r]));
    workingRegions.sort((a,b)=>(a[0]?.page??0)-(b[0]?.page??0)||(Number((a[0]?.x??0)>.4)-Number((b[0]?.x??0)>.4))||(a[0]?.y??0)-(b[0]?.y??0));
    setRegions(workingRegions);
    indexed=indexPdfQuestions(pages,workingRegions);
    chosen=inPdfRange(indexed,{from:bounds[0],to:bounds[1]??bounds[0]});
    extracted=extractKeys(pages);
    coverage=testCoverage(indexed,extracted);
   }
  }
 }
 const report=coverage.filter(t=>t.missingNumbers.length).map(t=>{
  const name=t.testId.replace('test-','Test ').replace('subject-','');
  const pages=t.startPage===undefined?'':` PDF sayfa aralığı: ${t.startPage}${t.endPage!==t.startPage?'-'+t.endPage:''}.`;
  return `${name}: ${t.extractedCount}/${t.expectedCount} soru eşleştirildi. Tespit edilemeyen/pas geçilen sorular: ${t.missingNumbers.join(', ')}.${pages}`;
 }).join(' ');
 if(report||retryError)setError([retryError,report].filter(Boolean).join(' '));
 const auto=selection?.matches??matchKeys(indexed,extracted);
 const manual=matchKeys(chosen.map(r=>({...r,page:r.page})),manualKeys(key));
 const matches:Record<string,KeyMatch>={};
 const ordered=chosen.map(r=>cropRegions(pages,r));
 const images=await cropBatch(pages,ordered,(done,total)=>setBusy('Soru görselleri hazırlanıyor… '+done+'/'+total+' sayfa'));
 if(selection&&images.some((parts,i)=>!parts.length||ordered[i].some((_,j)=>!parts[j])))throw Error('Bazı soru bölgeleri kırpılamadı.');
 const questions=chosen.map((r,i):Question=>{
 const id=uid();const explicit=!selection&&key.trim()&&manual[r.id]?.status!=='missing';const m=explicit?manual[r.id]:auto[r.id];
 const questionLabels=labels(r.rs[0]?.choiceCount??count);
 if(book&&!book.key.startsWith('sample-'))try{localStorage.setItem('study-book-'+id,JSON.stringify({documentId:book.key.split(':').slice(0,-3).join(':'),page:(r.rs[0]?.page??0)+1}))}catch{}
 const valid=m?.letter&&questionLabels.includes(m.letter);
 matches[id]=valid?m:m?.status==='ambiguous'?m:{status:'missing'};
 const sourceTest=r.test;
 return {id,section:sourceTest?sourceTest.replace('test-','Test ').replace('subject-',''):section,number:i+1,sourceNumber:r.number,sourceTest,labels:questionLabels,images:images[i],regions:ordered[i],answer:valid&&m?m.letter:undefined};
 });
 const unkeyed=questions.filter(q=>!q.answer).length;
 if(unkeyed)setError([retryError,report,unkeyed+" sorunun cevap anahtarı eksik veya belirsiz; bu sorular puanlanmayacak."].filter(Boolean).join(" "));
 const nextBank={id:uid(),title,questions};setKeyMatches(matches);setKeyReviewed(true);setPages([]);setComparisonFile(undefined);setComparing(false);
 if(autoStart){setBank(null);start(nextBank);return}
 setBank(nextBank);
 }catch(e){setError(String(e))}finally{setBusy('')}}
 async function runOCR(source=pages){setBusy('OCR çalışıyor…');try{await ocr.recognize(source.filter(p=>!p.text.trim()&&!p.skipped).map(p=>p.image),(text,i,boxes)=>{const n=source.map((p,j)=>!p.text.trim()&&!p.skipped?j:-1).filter(j=>j>=0)[i];setPages(old=>old.map((p,j)=>j===n?{...p,text,isAnswerKey:isKeyPage(text)}:p));setRegions(old=>old.some(rs=>rs.some(r=>r.page===n))||isKeyPage(text)?old:[...old,...boxes.map(r=>[{...r,page:n}])].sort((a,b)=>a[0].page-b[0].page));setBusy('OCR sayfa '+(i+1))})}catch(e){setError(String(e))}finally{setBusy('')}}
 async function install(){abort.current=new AbortController();setError('');setProgress('İndiriliyor…');setProgressPct(0);try{await ocr.install(abort.current.signal,(d,t)=>{const pct=t?Math.round(d/t*100):0;setProgressPct(pct);setProgress(pct+'% · '+(d/1048576).toFixed(1)+' MB')});setOcrReady(true);ocr.size().then(setSize).catch(()=>{});if(pages.some(p=>!p.text.trim()&&!p.skipped))await runOCR(pages)}catch(e){setError(String(e));setOcrReady(false)}finally{setProgress('');setProgressPct(null);abort.current=null}}
 async function exportPersonal(){
  try{
   await waitWrites();
   const values=await readMany(personalKeys,COURSE_PREFIX);
   const data=fromBackupSnapshot(values);
   const text=JSON.stringify(makeBackup(data));
   parseBackup(text); // Never offer a backup that its own importer cannot read.
   download(new Blob([text],{type:'application/json'}),'kisisel-yedek.json');
   const at=Date.now();
   try{localStorage.setItem('duayen-last-backup-at',String(at))}catch{}
   setLastBackupAt(at);
  }catch(e){setError('Kişisel yedek oluşturulamadı: '+errorText(e))}
 }
 function backupAgeLabel(at:number|null){
  if(!at)return 'Henüz bu cihazda yedek indirmedin.';
  const days=Math.max(0,Math.floor((Date.now()-at)/86400000));
  if(days===0)return 'Son yedek: bugün';
  if(days===1)return 'Son yedek: 1 gün önce';
  return 'Son yedek: '+days+' gün önce';
 }
 async function restorePersonal(){
  if(!backup||restoreBusy)return;
  setRestoreBusy(true);
  try{
   await waitWrites();
   const merged=await mutateMany(personalKeys,values=>{
    const local=fromBackupSnapshot(values),merged=mergeBackup(local,backup);
    const {course,...personal}=merged.data;
    const courseChanges=Object.fromEntries(Object.entries(course??{}).filter(([key,value])=>!equal(value,values[key])));
    const focusAdded=(personal.focusSessions?.length??0)-(local.focusSessions?.length??0);
    return {values:{...personal,...courseChanges},result:{...merged,focusAdded,courseChanged:Object.keys(courseChanges).length}};
   },COURSE_PREFIX);
   applySnapshot(merged.data);

   const extras=backup.focusSessions||backup.course?' '+merged.focusAdded+' odak oturumu eklendi. '+merged.courseChanged+' fasikül kaydı aktarıldı.':'';
   setDataNotice(merged.added+' deneme eklendi, '+merged.skipped+' mevcut deneme korundu.'+extras);setBackup(null);
  }catch(e){setError(errorText(e))}finally{setRestoreBusy(false)}
 }
 async function applyGoal(value:number|null=goalDraft.trim()===''?null:Number(goalDraft)){
  if(value!==null&&(!Number.isInteger(value)||value<1||value>10000)){setError('1 ile 10000 arasında bir tam sayı gir.');return}
  try{await trackWrite(save('dailyGoal',value));setDailyGoal(value);setGoalDraft(value?String(value):'');setGoalCustom(value!==null&&!(goalChips as readonly number[]).includes(value))}catch(e){setError(String(e))}
 }
 async function changeWeeklyGoal(days:number|null){
  if(weeklyGoalBusy||restoreBusy)return;
  const today=localDay(new Date());
  setWeeklyGoalBusy(true);
  try{
   const {next,conflict}=await trackWrite(mutateMany(['weeklyGoal'],values=>{
    const stored=validWeeklyGoal(values.weeklyGoal)?values.weeklyGoal:undefined;
    const conflict=!equal(stored,weeklyGoal);
    const next=conflict?stored:scheduleWeeklyGoal(stored,today,days);
    return {values:next&&next!==stored?{weeklyGoal:next}:{},result:{next,conflict}};
   }));
   setWeeklyGoal(next);
   if(conflict)setError(new ConcurrentEditError().message);
  }catch(e){setError('Haftalık hedef kaydedilemedi: '+errorText(e))}
  finally{setWeeklyGoalBusy(false)}
 }
 async function changeStudyIntent(value:StudyIntent|null){
  if(intentBusy||restoreBusy)return;
  setIntentBusy(true);
  try{
   const {next,conflict}=await trackWrite(mutateMany(['studyIntent'],values=>{
    const stored=validStudyIntent(values.studyIntent)?values.studyIntent:undefined;
    const conflict=!equal(stored,studyIntent);
    const next:StudyIntentPreference|undefined=conflict?stored:{version:1,value};
    return {values:next&&!conflict?{studyIntent:next}:{},result:{next,conflict}};
   }));
   setStudyIntent(next);
   if(conflict)setError(new ConcurrentEditError().message);
  }catch(e){setError('Çalışma niyeti kaydedilemedi: '+errorText(e))}
  finally{setIntentBusy(false)}
 }
 function acceptDrop(kind:'pdf'|'zip',files:FileList|null|undefined){
  const file=files?.[0];if(!file)return;
  const name=file.name.toLowerCase();
  if(kind==='pdf'&&(file.type==='application/pdf'||name.endsWith('.pdf'))){void open(file);return}
  if(kind==='zip'&&(file.type==='application/zip'||file.type==='application/x-zip-compressed'||name.endsWith('.zip'))){
   void (async()=>{try{setKeyMatches({});setKeyReviewed(true);setBank(await importBank(file))}catch(e){setError(String(e))}})();
  }
 }
 const roleSettings=<><section className="card"><h2>Kullanım biçimi</h2><p>Öğrenci ve koç menüleri ayrıdır. Seçimin bu cihazda hatırlanır.</p><div className="role-switch" aria-label="Kullanım biçimi"><button aria-pressed={programs.role==='student'} onClick={()=>switchRole('student')}>Öğrenci</button><button aria-pressed={programs.role==='coach'} onClick={()=>switchRole('coach')}>Eğitim koçu</button></div></section></>;
 const preferences=<> <section className="card"><h2>Soru çözümü</h2><label><input type="checkbox" checked={prompt} onChange={e=>setPromptPreference(e.target.checked)}/> Cevap işaretlenince eminliğini sor</label>
 <label>Denemede soru başına saniye (0 = süresiz)<input type="number" min="0" max="3600" value={duration} onChange={e=>{const v=Math.min(3600,Math.max(0,Math.round(+e.target.value)));prefer(v);localStorage.setItem('study-seconds',String(v))}}/></label></section></>
 const ocrSettings=<><p>{offline?'Çevrimdışı kullanıma hazır':'Çevrimdışı kullanım hazırlanıyor'}</p> <section className={'card ocr-setup-card'+(ocrReady?' is-ready':'')} aria-label="Türkçe OCR paketi">
  <span className="eyebrow">Türkçe OCR</span>
  <h2>{ocrReady?'OCR paketi hazır':'Taranmış PDF’ler için OCR'}</h2>
  <p>{ocrReady?('Cihazında '+(size/1048576).toFixed(1)+' MB Türkçe OCR paketi var. İstediğin zaman kaldırabilirsin.'):'PDF’lerdeki metinleri ve konuları otomatik tanımak için bir kez indir (46.7 MB).'}</p>
  {progressPct!==null&&<><progress className="ocr-progress" max={100} value={progressPct} aria-label="OCR indirme yüzdesi"/><p role="status">{progress||(progressPct+'%')}</p></>}
  {progressPct!==null?<button type="button" onClick={()=>abort.current?.abort()}>İptal</button>:ocrReady?<button type="button" onClick={()=>ocr.remove().then(()=>{setOcrReady(false);setSize(0)})}>OCR paketini kaldır</button>:<button type="button" className="primary" onClick={install}>Türkçe OCR paketini indir</button>}
 </section></>
 const trackSettings=<> <section className="card"><h2>Alan / hedef</h2><p>Odak etiketleri buna göre şekillenir.</p>
 <div className="track-chips" role="group" aria-label="Alan seçimi">
  {STUDY_TRACKS.map(t=><button key={t.id} type="button" className="track-chip" aria-pressed={studyTrack===t.id} onClick={()=>chooseTrack(t.id)}>{t.label}</button>)}
 </div>
 <div className="study-labels" role="group" aria-label="Odak etiketleri">
  {studyLabels.map(l=><span key={l} className="study-label-chip">{l}<button type="button" aria-label={l+' etiketini sil'} onClick={()=>updateStudyLabels(studyLabels.filter(x=>x!==l))}>×</button></span>)}
 </div>
 <div className="study-label-add">
  <input value={labelDraft} maxLength={40} placeholder="Örn. Fizyoloji" aria-label="Yeni etiket" onChange={e=>setLabelDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();const v=labelDraft.trim();if(!v)return;updateStudyLabels([...studyLabels,v]);setLabelDraft('')}}}/>
  <button type="button" onClick={()=>{const v=labelDraft.trim();if(!v)return;updateStudyLabels([...studyLabels,v]);setLabelDraft('')}}>+ Etiket ekle</button>
 </div>
 </section></>
 const dataSettings=<> <section className="card data-card"><h2>Verilerim</h2><p>Yedeğini başka cihazda açabilir veya mevcut kayıtlarına ekleyebilirsin.</p>
 <p className="backup-reminder" role="status">{backupAgeLabel(lastBackupAt)}</p>
 <button type="button" className="primary" onClick={exportPersonal}>Tek tıkla yedekle</button>
 <FileDrop accept=".json,application/json" label="Yedek dosyası" hint="Dosya seç veya buraya sürükle" disabled={restoreBusy||!loaded||!!active||!!pages.length||!!bank} aria-label="Yedek dosyası seç" onFile={async file=>{setBackup(null);setDataNotice('');try{setBackup(parseBackup(await readFileText(file)))}catch{setError('Geçersiz veya desteklenmeyen kişisel yedek.')}}}/>
 {backup&&<div className="backup-preview"><h3>Yedek önizleme</h3><p>{backup.attempts.length} deneme · {new Set(backup.attempts.flatMap(a=>a.bank.questions.map(q=>q.id))).size} farklı soru · {backup.attempts.reduce((n,a)=>n+Object.keys(a.activity||{}).length,0)} çalışma kaydı</p>{(backup.focusSessions||backup.course)&&<p>{backup.focusSessions?.length??0} odak oturumu · {Object.keys(backup.course??{}).filter(key=>!key.includes(':ink:')).length} fasikül ilerlemesi · {Object.keys(backup.course??{}).filter(key=>key.includes(':ink:')).length} çizim kaydı</p>}<p>Mevcut kayıtlar korunur; aynı kimlikli kayıtlar çoğalmaz.</p><button className="primary" disabled={restoreBusy} onClick={restorePersonal}>Geri yükle</button><button disabled={restoreBusy} onClick={()=>setBackup(null)}>İptal</button></div>}
 {dataNotice&&<p role="status">{dataNotice}</p>}</section></>;
 const settingsPanel=<>{preferences}{ocrSettings}</>
  async function beginCourse(request:CourseSolveRequest,signal:AbortSignal){
  if(!request.items.length||current.current||busy)return;
  setError('');setCourseLaunchError('');setBusy('Fasikül soruları hazırlanıyor…');
  try{
   await waitWrites();
   const attempt=await loadCourseAttempt(request,uid(),prompt);
   if(signal.aborted)return;
   if(!request.testId)await trackWrite(saveCourseAttempt(request,attempt,attempt,{step:request.items[0].id,seen:request.before}));
   if(signal.aborted)return;
   courseBanks.current.add(attempt.bank);
   courseSession.current={request,original:attempt,furthest:0,closing:false,edits:{marks:new Set(),ink:new Set()}};
   setCourseHelp(undefined);
   focus(false);resume(attempt);window.scrollTo(0,0);
  }catch(e){if(!signal.aborted)setCourseLaunchError(errorText(e))}
  finally{setBusy('')}
 }
 async function endCourse(finished:boolean){
  const session=courseSession.current,a=current.current;
  if(!session||!a||session.closing)return;
  flushSwipe();accrue();
  session.closing=true;
  try{
   await waitWrites();
   const latest=current.current;
   if(!latest||latest.id!==a.id)return;
   const request=session.request;
   const position=latest.index;
   const seen=request.testId?undefined:request.items.slice(0,finished?request.items.length:session.furthest).map(item=>item.id);
   const step=request.testId?undefined:finished&&request.after?request.after:request.items[position].id;
   const result=await trackWrite(saveCourseAttempt(request,session.original,latest,{seen,step,submit:finished,edits:session.edits}));
   if(!result)return;
   if(result.attempts){all.current=result.attempts;setAttempts(result.attempts)}
   back();courseSession.current=undefined;setCourseHelp(undefined);setError('');
   request.complete(result.progress,finished);
  }catch(e){setError('Fasikül ilerlemesi kaydedilemedi. '+errorText(e))}
  finally{session.closing=false}
 }
 const q=active?.bank.questions[active.index];
 const course=active&&courseBanks.current.has(active.bank)?courseSession.current?.request:undefined;
 const courseItem=course&&active?course.items[active.index]:undefined;
 const examClock=active&&!active.finished&&<span className="exam-clock" aria-label={active.end?'Kalan sınav süresi':'Geçen çalışma süresi'}>
  {fmt(active.end?(active.end-now)/1000:Object.values(active.times).reduce((sum,time)=>sum+time,0)/1000)}
 </span>;
 const openCourse=!!course&&!course.testId;
 const practice=!!active&&feedbackMode(active)==='instant';
 const checkedQuestion=!!(practice&&active&&q&&active.checked?.[q.id]);
 const feedbackOpen=!!(practice&&active&&!active.finished&&transition?.phase==='feedback');
 const nextQuestion=active?.bank.questions[active.index+1];const solving=!!(active&&q&&(!active.finished||review));const update=(patch:Partial<Attempt>)=>{
  const a=current.current;if(!a||courseSession.current?.closing)return;
  let next={...a,...patch};
  if(!a.finished&&(patch.answers||patch.flags||patch.index!==undefined||patch.finished)){
   if(patch.index!==undefined&&patch.index!==a.index)next=trackQuestion(next,a.bank.questions[patch.index].id,Date.now());
   next=trackQuestion(next,a.bank.questions[a.index].id,Date.now(),undefined,patch.answers?'answer':patch.flags?'confidence':'visit');
  }
  persist(next);
 };
 function go(i:number,patch?:Partial<Attempt>,keepSwipe=false){
  const a=current.current;
  if(a?.finished&&!patch){current.current={...a,index:i};setActive(current.current)}
  else{accrue();update({...patch,index:i})}setZoom(1);setSlideOut(null);setMode(m=>review?'swipe':keepSwipe?'browse':m==='swipe'||m==='browse'?'pen':m);document.querySelector('.questionScroll')?.scrollTo(0,0);window.scrollTo(0,0)}
 function back(){flushSwipe();setTransition(null);setSlideOut(null);accrue();current.current=null;setActive(null);setReview(false)}
 function setPromptPreference(v:boolean){if(current.current&&(current.current.id===sampleAttempt.current||courseBanks.current.has(current.current.bank))){update({prompt:v});return}setPrompt(v);void trackWrite(save('emojiPrompt',v)).catch(e=>setError(errorText(e)));if(current.current&&!current.current.finished)update({prompt:v})}
 function markArchive(id:string,state:'archived'|'hidden'|null){const next={...archiveRef.current};if(state)next[id]=state;else delete next[id];changeArchive(next)}
 function finish(){if(course){void endCourse(true);return}accrue();if(current.current&&!current.current.finished)update({finished:Date.now()});setTransition(null);setReview(false)}
 function proceed(target:number){if(target<0){if(openCourse){void endCourse(true);return}if(current.current?.finished){setTransition(null);setReview(false);return}setTransition({target,phase:'finish'});return}setTransition(null);go(target)}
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
 const swipeReady=!!(!openCourse&&active&&active.prompt!==false&&q&&!active.finished&&!review&&!transition&&!checkedQuestion&&(marked||(active.times[q.id]||0)>=BLANK_HINT_MS));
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
 const swipeOptic=useSwipe(!openCourse&&!!active&&!active.finished&&!review&&!transition||!!(active&&(active.finished||review)),applySwipe,answer=>{if(answer)markAnswer(answer)});
 const swipeOffset=swipeOptic.offset||swipeBody.offset;
 const dragProgress=swipeOffset?Math.min(1,Math.hypot(swipeOffset.dx,swipeOffset.dy)/160):0;
 const revealNext=!!(slideOut||swipeOffset);
 const frontTransform=slideOut
  ?`translate3d(${slideOut.dir==='left'?-window.innerWidth*1.05:slideOut.dir==='right'?window.innerWidth*1.05:slideOut.dx*.15}px,${slideOut.dir==='up'?-window.innerHeight*1.05:slideOut.dy*.15}px,0) scale(${zoom*.78})`
  :swipeOffset?`translate3d(${swipeOffset.dx}px,${swipeOffset.dy}px,0) scale(${zoom*(1-.10*dragProgress)})`:`scale(${zoom})`;
 const backTransform=`scale(${slideOut?1:.96+.04*dragProgress})`;
 const isStudent=programs.role==='student';
 const examDurationLabel=(n:number)=>{
  if(secondsPerQuestion<=0)return 'Süresiz';
  const total=n*secondsPerQuestion;
  const m=Math.floor(total/60),s=total%60;
  return m?(s?`${m} dk ${s} sn`:`${m} dk`):`${s} sn`;
 };
 const feedbackOptions=<section className="card feedback-options" aria-labelledby="feedback-title"><div className="prep-feedback-heading"><h2 id="feedback-title">Cevapları ne zaman gör?</h2><span>Geri bildirim</span></div><div className="feedback-choices"><label className="feedback-choice"><input type="radio" name="feedback" aria-label="Deneme bitince" checked={feedback==='end'} onChange={()=>setFeedback('end')}/><span>Deneme sonunda</span></label><label className="feedback-choice"><input type="radio" name="feedback" aria-label="Serbest pratik" checked={feedback==='instant'} onChange={()=>{setFeedback('instant');setSecondsPerQuestion(0)}}/><span>Serbest pratik · Kontrol et</span></label></div><label className="confidence-choice"><input type="checkbox" checked={prompt} onChange={e=>setPromptPreference(e.target.checked)}/><span>Cevap işaretleyince eminliğimi sor</span></label></section>;
 const entries=useMemo(()=>latestQuestions(attempts),[attempts]);
 const rows=useMemo(()=>records(attempts,archive),[attempts,archive]);
 const topicStats=useMemo(()=>buildTopicStats(attempts,programs),[attempts,programs]);
 const day=localDay(new Date(now));
 const stats=dailyStats(attempts,day,'completed');
 const daily=dailySession(attempts,day);
 const schedule=useMemo(()=>buildReviewSchedule(attempts),[attempts]);
 const scheduleSnapshot=JSON.stringify([...schedule.values()]);
 useEffect(()=>{if(loaded)save('reviewSchedule',JSON.parse(scheduleSnapshot)).catch(e=>setError(String(e)))},[loaded,scheduleSnapshot]);
 const summary=reviewSummary(entries,archive,schedule,day);
 const questionCalendar=useMemo(()=>studyCalendar(attempts),[attempts]);
 const reviewOptions=useMemo(()=>dailyReviewOptions(day,questionCalendar.lastStudyDay,entries,archive,schedule),
  [day,questionCalendar.lastStudyDay,entries,archive,schedule]);
 const candidates=reviewOptions.normal;
 const dailyLaunching=useRef(false);
 function launchTask(p:Program,t:Task){
  const material=p.materials.find(b=>b.id===t.bankId);if(!material)return;
  const questions=material.questions.filter(q=>t.questionIds?.includes(q.id)).map(q=>({...q,section:t.subject||q.section,objective:q.objective||t.topic||undefined}));
  if(!questions.length)return;
  const existing=all.current.find(a=>a.programId===p.id&&a.taskId===t.id&&!a.finished&&a.bank.questions.length===questions.length&&questions.every(q=>a.bank.questions.some(x=>x.id===q.id&&x.answer===q.answer&&JSON.stringify(x.labels)===JSON.stringify(q.labels)&&JSON.stringify(x.images)===JSON.stringify(q.images))));
  if(existing)resume(existing);else start({...material,title:t.title,questions},{programId:p.id,taskId:t.id,end:null,feedback:'end'});
 }
 async function addMaterial(b:Bank){
  const d=programRef.current,p=d.drafts.find(p=>p.id===materialPlan);if(!p)return;
  try{await changePrograms({...d,drafts:d.drafts.map(x=>x.id===p.id?{...p,version:p.version+1,materials:[...p.materials.filter(m=>m.id!==b.id),{...b,questions:b.questions.map(q=>({...q,answer:q.answer||undefined}))}]}:x)});setBank(null);setMaterialPlan(null)}catch(e){setError(String(e))}
 }
 async function launchDaily(size:'normal'|'short'='normal'){
  if(dailyLaunching.current||(!daily&&!reviewOptions[size].length))return;
  dailyLaunching.current=true;
  setError('');
  setBusy('Tekrar açılıyor…');
  try{
   const saved=await trackWrite(openDailyReview({day,size,shown:reviewOptions[size],title:brand.dailyTitle,prompt}));
   all.current=saved.attempts;setAttempts(saved.attempts);updateArchive(saved.archive);setNow(Date.now());
   if(!saved.attempt){setError('Tekrar listesi güncellendi. Bugün’den yeniden seçebilirsin.');return}
   resetAttemptView();current.current=saved.attempt;setActive(saved.attempt);
  }catch(e){setError('Tekrar açılamadı: '+errorText(e))}
  finally{dailyLaunching.current=false;setBusy('')}
 }
 const secondsField=<label>Soru başı süre (saniye)<input type="number" min="0" aria-label="Soru başı süre (saniye)" value={secondsPerQuestion} onChange={e=>{const seconds=Math.max(0,+e.target.value);setSecondsPerQuestion(seconds);if(seconds>0)setFeedback('end')}}/><small>{secondsPerQuestion>0?'Toplam süre, soru sayısı × '+secondsPerQuestion+' sn olarak hesaplanır.':'0 = süresiz deneme.'}</small></label>;
 const engineRange=pdfRange(range,pages.length);
 const engineComparison=comparisonFile&&<PdfEngineComparison key={range} file={comparisonFile} pages={pages}
  regions={regions} range={engineRange} manualKey={key} choiceCount={count} disabled={!!busy||!!progress}
  action={isStudent?'Seçilen sonuçla başlat':'Seçilen soruları hazırla'}
  onOpenChange={setComparing} prepare={selection=>prepare(isStudent,selection)}/>;
 const [low,high]=range.split('-').map(Number);
 const selectedCount=useMemo(()=>regions.filter(rs=>rs.some(r=>!r.shared&&r.page+1>=low&&r.page+1<=(high??low))).length,[regions,low,high]);
 useEffect(()=>{
  if(!book||!pages.length||busy||!pendingLaunch.current)return
  pendingLaunch.current=false
  if(selectedCount)void prepare(true)
 },[book,pages,busy,selectedCount])
  const pdfStudentPrep=<section className="pdf-prepare">
  <button type="button" className="prepare-back" onClick={()=>{setPages([]);setComparisonFile(undefined);setComparing(false);setBook(undefined)}}>← {book?'Kitaplık':'Ana ekran'}</button>
  {book&&<p>{title} · {book.subject}{book.key.startsWith('sample-')?' · Örnek çalışma geçmişe eklenmez.':''}</p>}
  <div className="prepare-title"><h1>{book?(feedback==='instant'?'Testini hazırla':'Denemeni hazırla'):brand.prepareTitle}</h1><p>{brand.prepareSupport}</p></div>
  {feedbackOptions}
  <div className="prepare-fields">
   <label className="prepare-field">Sayfa aralığı<input aria-label="Sayfa aralığı" value={range} onChange={e=>{setRange(e.target.value);setComparing(false)}} placeholder="örn. 1-10"/></label>
   <label className="prepare-field">Soru başı süre (saniye)<input type="number" min="0" aria-label="Soru başı süre (saniye)" value={secondsPerQuestion} onChange={e=>{const seconds=Math.max(0,+e.target.value);setSecondsPerQuestion(seconds);if(seconds>0)setFeedback('end')}}/><small>{secondsPerQuestion>0?'0 = süresiz':'Süre sınırı yok'}</small></label>
  </div>
  <section className="card auto-summary prep-summary" aria-label="Deneme özeti">
   <div><span className="eyebrow">{brand.autoDetectEyebrow}</span><h2>{selectedCount} soru bulundu</h2><p>{selectedCount?'Tahmini süre '+examDurationLabel(selectedCount):'Sorular bulunamadı; PDF’yi OCR ile okumayı deneyin.'}</p></div>
   {!comparing&&<button type="button" className="primary" aria-label="Deneme başlat" disabled={!selectedCount||!!busy||!!progress} onClick={()=>prepare(true)}>Başlat</button>}
   {pages.some(p=>!p.text.trim()&&!p.skipped)&&<div className="prep-ocr"><span>Taranmış sorular mı?</span><button type="button" disabled={!ocrReady||!!busy} onClick={()=>runOCR()}>OCR ile oku</button></div>}
  </section>
  {engineComparison}
  <details className="prepare-key"><summary>İsteğe bağlı cevap anahtarı</summary><label>Doğrulanmış cevap anahtarı (ör. 1-A 2-C)<textarea value={key} onChange={e=>setKey(e.target.value)}/></label></details>
 </section>;
 const form=<div className="fields"><label>Test adı<input value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Bölüm<input value={section} onChange={e=>setSection(e.target.value)}/></label>{secondsField}<label>Şık sayısı<select value={count} onChange={e=>setCount(+e.target.value)}><option>4</option><option>5</option></select></label></div>;
 const point=(e:React.PointerEvent<SVGSVGElement>)=>{const b=e.currentTarget.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y:Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))}};
 function editRegion(patch:Partial<Region>){setRegions(old=>old.map((rs,i)=>i===selected?rs.map((r,j)=>j===0?{...r,...patch}:r):rs))}
 const homeScreen=!active&&!pages.length&&!bank;
 const [demo,setDemo]=useState(location.hash==='#demo');
 const [focusOpen,focus]=useState(false);

 const [studentTab,setStudentTab]=useState<WorkspaceTab>(()=>demo?'library':readWorkspaceTab('student'));
 useEffect(()=>{function route(){setDemo(location.hash==='#demo');if(location.hash==='#demo'){setStudentTab('library')}}
 window.addEventListener('hashchange',route);return ()=>window.removeEventListener('hashchange',route)},[]);
 function toggleDemo(on:boolean){setDemo(on);history.replaceState(null,'',location.pathname+location.search+(on?'#demo':''))}

 const [coachTab,setCoachTab]=useState<WorkspaceTab>(()=>readWorkspaceTab('coach'));
 const [adding,setAdding]=useState(false);
 const [personal,setPersonal]=useState(false);
 type Sample={bank:Bank;previous:Attempt[];ui:typeof import('./SampleResult')}
 const [sample,setSample]=useState<Sample>();
 const showFinish=!!(active&&(sample||active.index===active.bank.questions.length-1));
 const [pack,output]=useState<React.ComponentProps<typeof Output>['pack']>();
 const reviewCount=rows.filter(r=>r.current).length;
 // Successful daily reviews can be inspected on their due date without
 // putting a resolved question back in the active notebook.
 const dueSessions=reviewCount?[]:[...new Set(dueReviews(entries,archive,schedule,day)
  .filter(({a,q})=>a.dailyDay&&a.id!==daily?.id&&schedule.get(q.id)?.due===day&&schedule.get(q.id)?.status==='review')
  .map(e=>e.a))];
 const tab=programs.role==='coach'?coachTab:studentTab;
 const hasBook=usePersonalBook(isStudent&&tab!=='library');
 const [focusTaskId,setFocusTaskId]=useState<string>();
 const previousTab=useRef<{student:WorkspaceTab,coach:WorkspaceTab}>({student:'today',coach:'coach-programs'});
 function navigate(next:WorkspaceTab){if(demo&&next!=='library')toggleDemo(false);focus(false);setTarget("");setFocusTaskId(undefined);setAdding(false);setPersonal(false);if(tab!=='profile')previousTab.current[programs.role]=tab;setMaterialPlan(null);setSettings(false);(programs.role==='coach'?setCoachTab:setStudentTab)(next);try{sessionStorage.setItem('duayen-tab-'+programs.role,next)}catch{}window.scrollTo(0,0)}
 async function switchRole(role:ProgramData['role']){if(role===programs.role)return;try{await changePrograms({...programs,role},programs);(role==="coach"?setCoachTab:setStudentTab)(role==="coach"?"coach-programs":"today");setMaterialPlan(null);setSettings(false);window.scrollTo(0,0)}catch(e){setError(String(e))}}
 const todayProgram=programs.received.find(p=>p.id===programs.activeId);
 const decision=selectToday({attempts,programs,day,now,hasBook,reviewDue:candidates.length>0&&!daily,reviewFinished:!!daily?.finished});
 const reviewDetails='Tekrar zamanı geldi · '+dailyBreakdown(candidates);
 const reviewSchedule='İnceleme takvimi · '+summary.due+' zamanı gelen · '+summary.future+' planlanan'+(summary.next?' · Sonraki: '+summary.next:'');
 const intentControl=<StudyIntentControl value={studyIntent} busy={intentBusy||restoreBusy} save={changeStudyIntent}/>;
 const focusTodayMs=focusMsForDay(focusSessions,day);
 const studiedMs=stats.milliseconds+focusTodayMs;
 const weeklyControl=<WeeklyGoalControl goal={weeklyGoal} day={day} busy={weeklyGoalBusy||restoreBusy} save={changeWeeklyGoal}/>;
 const goalPanel=<><section className="card goal-card"><div className="goal-head"><h2>{brand.goalTitle}</h2><div className="goal-value"><strong>{stats.unique}</strong>{dailyGoal!==null?' / '+dailyGoal+' soru':' farklı soru'}</div></div>{dailyGoal!==null&&<><progress max={dailyGoal} value={Math.min(stats.unique,dailyGoal)} aria-label="Günlük hedef ilerlemesi"/><p>%{Math.round(stats.unique/dailyGoal*100)} tamamlandı</p></>}<div className="goal-chips" role="group" aria-label="Hedef seçimi">{goalChips.map(n=><button key={n} type="button" aria-pressed={dailyGoal===n} aria-label={n+' soru'} onClick={()=>applyGoal(n)}>{n}</button>)}<button type="button" aria-pressed={goalCustom||(dailyGoal!==null&&!goalChips.includes(dailyGoal as 20|40|60|100))} onClick={()=>{setGoalCustom(true);setGoalDraft(dailyGoal&&!goalChips.includes(dailyGoal as 20|40|60|100)?String(dailyGoal):'')}}>Özel</button><button type="button" aria-pressed={dailyGoal===null&&!goalCustom} onClick={()=>applyGoal(null)}>Yok</button></div>{goalCustom&&<div className="goal-custom"><label>Özel hedef<input aria-label="Günlük soru hedefi" type="number" min="1" max="10000" value={goalDraft} placeholder="örn. 35" onChange={e=>setGoalDraft(e.target.value)}/></label><button type="button" onClick={()=>applyGoal()}>Kaydet</button></div>}</section></>;
 const pdfCards=<><div className="cards drop-cards"><label className={'card pick pick-pdf'+(dropOver==='pdf'?' is-drop':'')} onDragEnter={e=>{e.preventDefault();setDropOver('pdf')}} onDragOver={e=>e.preventDefault()} onDragLeave={()=>setDropOver(null)} onDrop={e=>{e.preventDefault();setDropOver(null);acceptDrop('pdf',e.dataTransfer.files)}}><div className="pick-top"><span className="pick-symbol"><BrandIcon name="pdf"/></span><span className="pick-tag">PDF</span></div><h2>{brand.pdfTitle}</h2><p>{brand.pdfBody}</p><span className="pick-cta">{brand.pdfCta} · sürükle-bırak <BrandIcon name="arrow"/></span><input type="file" accept="application/pdf" onChange={e=>e.target.files?.[0]&&open(e.target.files[0])}/></label><label className={'card pick pick-zip'+(dropOver==='zip'?' is-drop':'')} onDragEnter={e=>{e.preventDefault();setDropOver('zip')}} onDragOver={e=>e.preventDefault()} onDragLeave={()=>setDropOver(null)} onDrop={e=>{e.preventDefault();setDropOver(null);acceptDrop('zip',e.dataTransfer.files)}}><div className="pick-top"><span className="pick-symbol"><BrandIcon name="zip"/></span><span className="pick-tag">ZIP</span></div><h2>{brand.zipTitle}</h2><p>{brand.zipBody}</p><span className="pick-cta">{brand.zipCta} · sürükle-bırak <BrandIcon name="arrow"/></span><input type="file" accept=".zip,application/zip" onChange={async e=>{try{if(e.target.files?.[0]){setKeyMatches({});setKeyReviewed(true);setBank(await importBank(e.target.files[0]))}}catch(e){setError(String(e))}}}/></label></div><EnginePilot prepare={next=>{setKeyMatches({});setKeyReviewed(true);setBank(next);window.scrollTo(0,0);}}/></>;
 const coachPanel=<CoachQuestionPanel items={coachQuestions} attempts={attempts} edit={(id,patch)=>changeCoachQuestions(editCoachQuestion(coachRef.current,id,patch,Date.now()))} resolve={async item=>{
  await editRows([{id:item.attemptId+'/'+item.questionId}],{understanding:'understood'},item)
 }}/>;
 const videoPanel=<><VideoPanel data={programs} stats={topicStats} day={day} change={next=>changePrograms(next,programs)} error={setError}/></>;
 const finishedAttempts=attempts.filter(a=>a.finished);
 const showReviews=()=>navigate('solve');
 function beginExample(b:Bank){
  const id=uid()
  exampleBanks.current.add(b)
  sampleAttempt.current=id
  resume({id,bank:b,index:0,answers:{},flags:{},times:{},ink:{},checked:{},start:Date.now(),end:null,prompt:true,feedback:'end'})
  window.scrollTo(0,0)
 }
 async function mini(){
  if(busy||current.current)return
  setBusy('Örnek çalışma hazırlanıyor…')
  try{
   await waitWrites()
   const ui=await import('./SampleResult')
   if(current.current)return
   const bank=ui.sampleBank()
   focus(false);setSample({bank,previous:[],ui});beginExample(bank)
  }catch{setError('Örnek çalışma açılamadı. Yeniden dene.')}
  finally{setBusy('')}
 }
 function exitExample(){
  back();sampleAttempt.current=undefined;setSample(undefined);setSettings(false);setZoom(1)
  window.scrollTo(0,0)
 }
 function exampleBook(){exitExample();addBook()}
 const library=()=>navigate('library'),addBook=()=>{library();setAdding(true)},plan=()=>navigate('program');
 const {resumable}=decision;
 function openToday(choice:TodayChoice){
  if(dailyLaunching.current)return;
  switch(choice.kind){
   case 'resume': resume(choice.attempt);break;
   case 'task':
    if(choice.task.kind==='questions')launchTask(choice.program,choice.task);
    else{plan();setFocusTaskId(choice.task.id)}
    break;
   case 'review':
   case 'review-result': launchDaily();break;
   case 'library': library();break;
   case 'add': addBook();break;
  }
 }
 const nextToday=todayText(decision.main,brand.dailyTitle,reviewDetails);
 const shortCount=decision.main.kind==='review'?reviewOptions.short.length:0;
 const shortAction=shortCount?{
  label:shortCount+' soruyla geri dön',info:'Tekrar zamanı geldi · '+dailyBreakdown(reviewOptions.short),
  alternate:candidates.length>shortCount?{label:'Normal tekrarı başlat · '+candidates.length+' soru',go:()=>void launchDaily()}:undefined
 }:undefined;
 if(studyIntent?.value==='routine'&&(decision.main.kind==='add'||decision.main.kind==='library'))nextToday.info='Düzen kurmak için kendi kitabından bir çalışma seç';
 const profile=<div className="stack profile-list"><h1>Profil</h1>
 <details className="extra"><summary>Hedefim</summary>{trackSettings}{goalPanel}{isStudent&&weeklyControl}</details>
 <details className="extra"><summary>Çalışma tercihlerim</summary>{preferences}{isStudent&&intentControl}</details>
 <details className="extra"><summary>Görünüm</summary><div className="ds row">{(['light','night','system'] as const).map((v,i)=><button key={v} aria-pressed={v===(followSystem()?'system':visual)} onClick={()=>chooseVisual(v)}>{['Açık','Koyu','Sistem'][i]}</button>)}</div></details>
 <details className="extra"><summary>Verilerim</summary><Privacy/>{dataSettings}{isStudent&&<button onClick={()=>{library();setTarget('transfer')}}>Kitaplığı taşı</button>}</details>
 <details className="extra"><summary>Çevrimdışı kullanım</summary>{ocrSettings}</details>
 <details className="extra"><summary>Koç modu</summary>{roleSettings}</details>
 <details className="extra"><summary>Yardım</summary>{isStudent&&<button onClick={mini}>Örnek soruları dene</button>}<p>Kitaplık’ta PDF ekle, sayfaları seç ve test ya da deneme başlat. Testte sonucu hemen, denemede en sonda görürsün.</p><p>Eminliğini düğmelerle veya cevap satırını kaydırarak belirt. Defterim’de bekleyen sorularını incele ve çıktı al. Cihaz değiştirirken çalışma kayıtlarını ve kitaplarını ayrı ayrı yedekle.</p></details>
 </div>
 async function editRows(items:(Pick<Row,'id'>&Partial<Pick<Row,'q'>>)[],patch:QuestionReflection,coach?:CoachQuestion){
  const keys=new Set(items.map(r=>r.id))
  const baseline=new Map(all.current.map(a=>[a.id,a]))
  const version=versions.current.coachQuestions
  const saved=await mutateMany(coach?['attempts','coachQuestions']:['attempts'],data=>{
   const attempts=(data.attempts as Attempt[]).map(a=>{
    const matched=a.bank.questions.filter(q=>keys.has(a.id+'/'+q.id))
    if(!matched.length)return a
    const reflections={...a.reflections}
    for(const q of matched){
     const old=baseline.get(a.id)?.reflections?.[q.id],current=reflections[q.id]
     for(const key of Object.keys(patch) as (keyof QuestionReflection)[]){
      if(old?.[key]!==current?.[key]&&patch[key]!==current?.[key])throw new ConcurrentEditError()
     }
     reflections[q.id]=reflect(current,patch,Date.now())
    }
    return {...a,reflections}
   })
   let questions:CoachQuestion[]|undefined
   if(coach){
    const list=(data.coachQuestions??[]) as CoachQuestion[]
    if(!list.some(c=>c.questionId===coach.questionId&&c.attemptId===coach.attemptId))throw new ConcurrentEditError()
    questions=editCoachQuestion(list,coach.questionId,{state:'resolved'},Date.now())
   }
   return {values:questions?{attempts,coachQuestions:questions}:{attempts},result:{attempts,questions}}
  })
  if(saved.questions&&version===versions.current.coachQuestions)updateCoach(saved.questions)
  all.current=saved.attempts;setAttempts(saved.attempts)
  const updated=saved.attempts.find(a=>a.id===current.current?.id)
  if(updated?.finished){current.current=updated;setActive(updated)}
  if(patch.understanding==='review')for(const r of items)if(r.q&&archiveRef.current[r.q.id])markArchive(r.q.id,null)
 }
 const retry=(questions:Question[])=>start({id:uid(),title:'Defterim',questions},{end:null,feedback:'end'})
 const resultRows=!sample&&active?.finished?records([active],archive).filter(printable):[]
 const checkLearning=(items:Row[])=>start({id:uid(),title:'Defterim',questions:items.map(r=>r.q)},{
  end:null,feedback:'end',prompt:true,checkOf:Object.fromEntries(items.map(r=>[r.q.id,r.a.id]))
 })
 const solveDesk=<><h1>Defterim</h1><Reviews request={<ExamRequest {...{attempts,rows,programs,day}}/>} checkLearning={checkLearning} attempts={attempts} rows={rows} output={output} repeat={retry} edit={editRows}
 coach={r=>askCoach(r.a,r.q)} asked={q=>coachQuestions.some(x=>x.questionId===q.id&&x.state==='open')}
 tools={<details id="coach-list" className="extra"><summary>Koçuma sor</summary>{coachPanel}</details>}/></>
 const weeklyReview=daily?!daily.finished:candidates.length>0;
 const weeklyPlan=todayProgram&&todayProgram.start<=day&&todayProgram.end>=day&&todayProgram.tasks.some(task=>task.date>=day&&task.kind!=='video');
 const weeklyNext=weeklyReview?{label:'Bugün’de tekrara git',go:()=>navigate('today')}:
  weeklyPlan?{label:'Planı aç',go:plan}:{label:'Kitaplığı aç',go:library};
 const growth=<Growth calendar={{data:questionCalendar,goal:weeklyGoal,controls:weeklyControl}} attempts={attempts} programs={programs} rows={rows} day={day} now={now} weeklyNext={weeklyNext} sessions={focusSessions}
  state={growthState} setState={setGrowthState} retry={retry} open={resume} library={library}
  report={todayProgram?<ReportPanel key="student" data={programs} attempts={attempts} change={next=>changePrograms(next,programs)} error={setError} focusSessions={focusSessions}/>:null}/>


 // Hide over exam optical controls — the pill sat on answer bubbles after auto-start.

 return <><CourseShelf track={studyTrack} anchor={courseAnchor} paused={!!course} loading={busy==='Fasikül soruları hazırlanıyor…'} error={courseLaunchError} solve={beginCourse}/>{pack&&<Output edit={editRows} pack={pack} close={()=>output(undefined)}/>}{!solving&&!sample&&<header className="top-app-bar"><div className="brand-lockup"><img src={import.meta.env.BASE_URL+'icon.svg'} alt="" className="brand-icon"/><div><span className="brand">{brand.markPrimary}<span>{brand.markAccent}</span></span></div></div><div className="header-actions"><button type="button" className="header-settings" aria-current={tab==="profile"?"page":undefined} aria-label="Ayarlar" title="Ayarlar ve profil" onClick={()=>homeScreen?navigate(tab==='profile'?previousTab.current[programs.role]:'profile'):setSettings(!settings)}><UserRound size={21}/></button></div></header>}{focusOpen&&homeScreen&&programs.role==='student'&&<aside className="focus-pop dashboard" aria-label="Odak araçları"><button className="fold" onClick={()=>focus(false)}>Küçült</button><FocusHero day={day} headline="Odak" emphasis="" support="" studiedMs={studiedMs} clock={focusClock}/><FocusHistory sessions={focusSessions} day={day}/></aside>}<main className={solving?'exam-main':!active&&!pages.length&&!bank?'home-main':'content-main'}>{error&&<div role="alert" className="notice">{error}<button onClick={()=>setError('')}>Kapat</button></div>}{busy&&<p role="status" className="notice">{busy}</p>}{settings&&!solving&&!homeScreen&&settingsPanel}
{!loaded?<p>Yükleniyor…</p>:active&&q?<>{active.finished&&!review?sample?<sample.ui.SampleResult key={active.id} active={active} previous={sample.previous} day={day}
 open={i=>{go(i);setMode('swipe');setReview(true)}}
 restart={()=>{setSample({...sample,previous:[]});beginExample(sample.bank)}}
 retry={questions=>{setSample({...sample,previous:[active,...sample.previous]});beginExample({...sample.bank,title:'Defterim',questions})}}
 edit={async(items,patch)=>{
  const apply=(a:Attempt)=>{
   const reflections={...a.reflections}
   for(const {a:source,q} of items)if(source.id===a.id)reflections[q.id]=reflect(reflections[q.id],patch,Date.now())
   return {...a,reflections}
  }
  persist(apply(active));setSample({...sample,previous:sample.previous.map(apply)})
 }}
 home={()=>{exitExample();if(tab!=='today')navigate('today')}}
 book={resumable?()=>{exitExample();navigate('today');resume(resumable)}:hasBook?()=>{exitExample();library()}:exampleBook}
 bookLabel={resumable?'Çalışmama dön':hasBook?'Kitaplığıma dön':'Kitabımı ekle'}/>:<><div className="topline"><button aria-label="Denemeden çık, ilerlemeyi kaydet" onClick={back}>‹</button><strong>{active.bank.title}</strong><span className="question-counter">{active.bank.questions.length} soru</span></div><ResultSheet key={active.id} a={active} history={attempts} archive={archive} example={active.id===sampleAttempt.current}
 open={i=>{go(i);setMode('swipe');setReview(true)}} retry={questions=>start({...active.bank,questions},{end:null,feedback:'end'})}
 actions={!!resultRows.length&&<button onClick={()=>output({scope:'Bu oturum',rows:resultRows,temporary:sampleAttempt.current===active.id})}><FileText/>PDF oluştur</button>}
 next={!dailyGoal&&finishedAttempts.length===1&&<button onClick={()=>{back();navigate('profile');requestAnimationFrame(()=>{const el=document.querySelector<HTMLDetailsElement>('.profile-list details');if(el)el.open=true})}}>Hedef belirle</button>}/></>:<>{settings&&!active.finished&&<div className="exam-preferences"><label><input type="checkbox" checked={active.prompt??true} onChange={e=>setPromptPreference(e.target.checked)}/> Cevap işaretlenince eminliğini sor</label><button aria-label="Yakınlaştır" onClick={()=>setZoom(Math.min(2,+(zoom+.25).toFixed(2)))}>＋</button><button aria-label="Uzaklaştır" onClick={()=>setZoom(Math.max(1,+(zoom-.25).toFixed(2)))}>−</button><button onClick={()=>setSettings(false)}>Kapat</button></div>}{sample&&<div className="sample-bar"><div><strong>Örnek çalışma</strong> · {active.bank.questions.length} soru · TYT Matematik<small>Bu çalışma kişisel sonuçlarına eklenmez. Sayfayı yenilersen örnek sona erer.</small></div><button onClick={exampleBook}>Kitabımı ekle</button></div>}<div className="exam-chrome" role="toolbar" aria-label="Deneme araçları"><button aria-label={review?"Özete dön":sample?"Örnekten çık":"Denemeden çık, ilerlemeyi kaydet"} onClick={review?()=>requestMove(-1):sample?exitExample:course?()=>void endCourse(false):back}>‹</button><button aria-pressed={(mode==='browse'||review&&mode==='swipe')&&zoom===1} onClick={()=>{setZoom(1);setMode('browse')}}>Kaydır</button>{(['pen','erase'] as const).map((x,i)=><button key={x} aria-pressed={mode===x} onClick={()=>setMode(x)}>{['Kalem','Silgi'][i]}</button>)}<button onClick={()=>update({ink:{...active.ink,[q.id]:(active.ink[q.id]||[]).slice(0,-1)}})}>Geri al</button><span className="question-counter" tabIndex={-1} aria-label={`Soru ${active.index+1} / ${active.bank.questions.length}`}>{active.index+1} / {active.bank.questions.length}</span>{!active.finished&&<button className="exam-settings" aria-label="Deneme ayarları" onClick={()=>setSettings(!settings)}><BrandIcon name="settings"/></button>}</div><div className={`questionScroll${mode==='swipe'||mode==='browse'?' swipe-mode':''}`}  {...(review||mode==='browse'?questionSwipe:swipeBody.handlers)} onTouchStartCapture={e=>{if(e.touches.length===2){const [a,b]=Array.from(e.touches);pinch.current={zoom,distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}}}} onTouchMoveCapture={e=>{if(e.touches.length===2&&pinch.current.distance){const [a,b]=Array.from(e.touches);setZoom(Math.min(2,Math.max(1,pinch.current.zoom*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/pinch.current.distance)))}}}>
{[q,...(!review&&!active.finished&&nextQuestion?[nextQuestion]:[])].map((card,index)=>{
 const front=index===0;
 return <div key={card.id} data-card-id={card.id} data-card-role={front?"current":"next"} aria-hidden={front?undefined:true}
 className={`question-sheet${front?" is-front":" is-under"}${swipeOffset?" is-dragging":""}${front&&slideOut?" is-exiting":""}${!front&&revealNext?" is-revealed":""}`}
 style={{transform:front?frontTransform:backTransform,opacity:front?1:slideOut?1:.91+.09*dragProgress}}>
 {sample&&front&&<span className="sample-text">{sample.ui.accessibleQuestion(card.number-1)}</span>}
 <ContinuousInk content={openCourse&&course&&<CourseQuestion item={course.items[active.index+index]}/>} alt={card.accessibleText} images={[...card.images,undefined]} strokes={active.ink[card.id]||[]} mode={front&&mode!=='browse'?mode:"swipe"} preview={!front} change={s=>{if(front&&current.current?.bank.questions[current.current.index]?.id===card.id)update({ink:{...current.current.ink,[card.id]:s}})}}/>
 </div>;
})}</div>{feedbackOpen?<QuestionFeedback key={q.id} question={q} answer={active.answers[q.id]} reflection={active.reflections?.[q.id]||{}} onReflection={rememberReflection} onContinue={()=>continueFeedback(transition!.target)} clock={examClock}/>:<footer className="optical">
{openCourse&&courseItem&&<CourseQuestionHelp item={courseItem} reveal={courseHelp?.id===q.id?courseHelp.level:0} show={()=>setCourseHelp({
 id:q.id,level:courseItem.hint&&courseHelp?.id!==q.id?1:2
})}/>}
{review&&active.finished&&!slideOut&&<div className="review-answer">{verifiedKey(q)?(active.answers[q.id]?outcome(active,q):unanswered(active,q))+" · Doğru cevap: "+verifiedKey(q):"Kontrol edilemiyor"}{active.firstMarks?.[q.id]&&active.firstMarks[q.id].answer!==active.answers[q.id]&&<small>İlk işaretin {active.firstMarks[q.id].answer} · Son cevabın {active.answers[q.id]||"—"}</small>}</div>}{showCheck&&<button type="button" className="check-answer" disabled={!!slideOut||!!transition} onClick={checkAnswer}>{checkedQuestion?"Kontrolü aç":"Kontrol et"}</button>}{!active.finished&&!review&&!openCourse&&(swipeReady||showFinish||!showCheck)&&<div className="swipe-slot">{swipeReady?<div className="swipe-hint" role="group" aria-label={hasAnswer?'Cevabından ne kadar eminsin? Kaydırarak seç':'Bu soruyu neden boş bıraktın? Kaydırarak seç'}><p className="swipe-hint-title">{hasAnswer?'Ne kadar eminsin?':'Neden boş?'} {active.index<2&&<span>{sample?'Dokun veya kaydır':'Optiği tutup kaydır'}</span>}</p><div className="swipe-options">{swipeOptions.map(o=><button type="button" key={o.dir} className={`swipe-option swipe-${o.dir}`} data-active={swipeOptic.live===o.dir||swipeBody.live===o.dir} aria-pressed={codeOf(active,q)?.id===o.code} aria-label={`${o.label}: ${o.dir==='left'?'sola':o.dir==='right'?'sağa':'yukarı'} kaydır`} onClick={()=>applySwipe(o.dir)}><i aria-hidden="true">{o.arrow}</i><span aria-hidden="true">{o.emoji}</span><b>{o.label}</b></button>)}</div></div>:<span className="swipe-idle" aria-hidden="true">{active.index<2&&active.prompt!==false?'Cevabını seç, ardından kaydır.':''}</span>}{showFinish&&<button className="finish finish-inline" disabled={!!slideOut||!!transition} aria-label="Denemeyi bitir" title="Denemeyi bitir" onClick={()=>{setTransition({target:-1,phase:'finish'})}}>Bitir</button>}</div>}{!review&&<div className="optical-heading">{examClock}{!openCourse&&(!(q.id in active.answers)&&!active.finished&&!review?<button type="button" className="answer-status blank-answer" aria-label="Boş bırak" title="Boş bırak; ardından yön seç" onClick={markBlankAdvance}>Boş bırak</button>:<span className="answer-status" aria-live="polite">{active.answers[q.id]?'İşaretlendi: '+active.answers[q.id]:active.finished?unanswered(active,q):'Boş işaretlendi'}</span>)}{!openCourse&&<button className="clear-answer" aria-label="Cevabı temizle" disabled={!!active.finished||!!checkedQuestion||!active.answers[q.id]} onClick={()=>{const answers={...active.answers};delete answers[q.id];update({answers,flags:{...active.flags,[q.id]:[]}});setMode(m=>m==='swipe'?'pen':m)}}>Sil</button>}</div>}
<div className={`optical-row${swipeReady?' swipe-ready':''}`} data-swipe={swipeOptic.live||undefined} {...swipeOptic.handlers}><button className="arrow" aria-label="← Önceki" disabled={active.index===0||!!slideOut||!!transition} onClick={()=>requestMove(active.index-1)}>‹</button>{!openCourse&&<div role="radiogroup" aria-label="Optik cevap" className="bubbles">{q.labels.map(l=><button role="radio" data-answer={review?undefined:l} aria-checked={active.answers[q.id]===l} key={l} disabled={!!active.finished||checkedQuestion||!!slideOut} onClick={()=>!active.finished&&(review?update({answers:{...active.answers,[q.id]:l}}):markAnswer(l))}>{l}</button>)}</div>}<button className="arrow" aria-label="Sonraki →" disabled={!!slideOut||!!transition||!!courseSession.current?.closing} onClick={()=>{if(review||active.finished){if(active.index<active.bank.questions.length-1)requestMove(active.index+1);return}if(openCourse){requestMove(active.index>=active.bank.questions.length-1?-1:active.index+1);return}if(!(q.id in active.answers)){update({flags:{...active.flags,[q.id]:['skip']}});proceed(active.index>=active.bank.questions.length-1?-1:active.index+1);return}requestMove(active.index>=active.bank.questions.length-1?-1:active.index+1)}}>›</button></div>
{review&&<ReviewActions key={q.id} solution={verifiedKey(q)&&q.solution?.trim()?q.solution:undefined} last={!nextQuestion} next={()=>nextQuestion?go(active.index+1):requestMove(-1)}
 coach={async()=>{
  const saved=await askCoach(active,q)
  if(saved&&current.current?.id===active.id&&current.current.index===active.index&&nextQuestion)go(active.index+1)
 }} coachDisabled={active.id===sampleAttempt.current} asked={!sample&&coachQuestions.some(x=>x.questionId===q.id&&x.state==='open')}
 done={active.reflections?.[q.id]?.understanding==='understood'}
 understood={()=>go(active.index+(nextQuestion?1:0),{reflections:{...active.reflections,[q.id]:reflect(active.reflections?.[q.id],{understanding:'understood'},Date.now())}})}/>}</footer>}
{transition?.phase==='finish'&&!active.finished&&<div className="transition-overlay"><section className="transition-sheet" role="dialog" aria-modal="true" aria-label="Deneme kontrolü"><><h2 tabIndex={-1}>Denemeyi bitirmeden önce</h2><p>{Object.values(active.answers).filter(Boolean).length} yanıt · {active.bank.questions.filter(x=>explicitBlank(active,x)).length} boş · {active.bank.questions.filter(x=>!active.answers[x.id]&&!explicitBlank(active,x)).length} yanıtsız</p><div className="return-list">{active.bank.questions.map((x,i)=>({x,i})).filter(({x})=>!active.answers[x.id]||['unsure','guess'].includes(codeOf(active,x)?.id||'')).sort((a,b)=>priority(active,a.x)-priority(active,b.x)).map(({x,i})=><button key={x.id} onClick={()=>proceed(i)}>{codeOf(active,x)?.emoji||'○'} {x.number}. soru · {codeOf(active,x)?.label||unanswered(active,x)}</button>)}</div><button className="primary" onClick={finish}>Sonuçları gör</button><button onClick={()=>setTransition(null)}>Soruda kal</button></></section></div>}</>}</>:pages.length?(book&&(busy||pendingLaunch.current)?null:isStudent?pdfStudentPrep:<>{form}<label>Sayfa aralığı<input value={range} onChange={e=>{setRange(e.target.value);setComparing(false)}}/></label>{pages.some(p=>!p.text.trim()&&!p.skipped)&&<>{settingsPanel}<button disabled={!ocrReady||!!busy} onClick={()=>runOCR()}>Taranmış sayfaları OCR ile oku</button></>}<section className="card auto-summary"><span className="eyebrow">{brand.autoDetectEyebrow}</span><h2>{regions.length} soru bulundu</h2><p>{regions.length?'Soruları önizleyip denemeye geçebilirsin.':'Henüz soru bulunamadı. Taranmış PDF için OCR paketini indir veya yeniden dene.'}</p>{!!regions.length&&<div className="question-chips">{regions.map((rs,i)=><span key={i}>{i+1}. soru</span>)}</div>}{!comparing&&<button className="primary" disabled={!regions.length||!!busy||!!progress} onClick={()=>prepare()}>Soruları hazırla</button>}<button aria-expanded={teacher} onClick={()=>setTeacher(!teacher)}>{teacher?'Öğretmen düzenlemesini kapat':'Öğretmen modu · İsteğe bağlı düzeltme'}</button></section>{engineComparison}{teacher&&<><div className="editor"><div><div className="nav"><button disabled={!page} onClick={()=>setPage(page-1)}>←</button><b>Sayfa {page+1}/{pages.length}</b><button disabled={page===pages.length-1} onClick={()=>setPage(page+1)}>→</button></div><p>Soru bölgesi çizmek için sayfada sürükle.</p><div className="paper"><img src={pages[page].image} alt="PDF sayfası"/><svg viewBox="0 0 1 1" preserveAspectRatio="none" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const p=point(e);setDraft({page,...p,w:0,h:0})}} onPointerMove={e=>{if(draft){const p=point(e);setDraft({...draft,w:p.x-draft.x,h:p.y-draft.y})}}} onPointerUp={()=>{if(draft&&Math.abs(draft.w)>.01&&Math.abs(draft.h)>.01){const r={...draft,x:Math.min(draft.x,draft.x+draft.w),y:Math.min(draft.y,draft.y+draft.h),w:Math.abs(draft.w),h:Math.abs(draft.h)};setSelected(regions.length);setRegions([...regions,[r]])}setDraft(null)}}>{regions.flatMap((rs,i)=>rs.filter(r=>r.page===page).map((r,j)=><g key={i+'-'+j}><rect x={r.x} y={r.y} width={r.w} height={r.h} fill="#219b7730" stroke={i===selected?'#d36a16':'#16816b'} strokeWidth=".003"/><text x={r.x+.01} y={r.y+.02} fontSize=".025">{i+1}</text></g>))}{draft&&<rect x={Math.min(draft.x,draft.x+draft.w)} y={Math.min(draft.y,draft.y+draft.h)} width={Math.abs(draft.w)} height={Math.abs(draft.h)} fill="#efb34d55"/>}</svg></div></div><aside className="card"><h2>{regions.length} soru</h2><button onClick={()=>{setRegions([]);setSelected(0)}}>Tüm bölgeleri temizle</button>{regions.map((rs,i)=><button key={i} aria-pressed={selected===i} onClick={()=>{setSelected(i);setPage(rs[0].page)}}>{i+1}. soru · {rs.length} bölge</button>)}{regions[selected]&&<><div className="fields">{(['x','y','w','h'] as const).map(k=><label key={k}>{({x:'Yatay',y:'Dikey',w:'Genişlik',h:'Yükseklik'})[k]}<input type="number" step=".01" min="0" max="1" value={regions[selected][0][k].toFixed(3)} onChange={e=>editRegion({[k]:+e.target.value})}/></label>)}</div><button onClick={()=>{setRegions(regions.filter((_,i)=>i!==selected));setSelected(0)}}>Sil</button><button disabled={selected===0} onClick={()=>{const r=[...regions];[r[selected-1],r[selected]]=[r[selected],r[selected-1]];setRegions(r);setSelected(selected-1)}}>Yukarı taşı</button><button disabled={selected>=regions.length-1} onClick={()=>setRegions(regions.flatMap((r,i)=>i===selected?[[...r,...regions[i+1]]]:i===selected+1?[]:[r]))}>Sonrakiyle birleştir</button><button onClick={()=>{const r=regions[selected][0];setRegions(regions.flatMap((rs,i)=>i===selected?[[{...r,h:r.h/2}],[{...r,y:r.y+r.h/2,h:r.h/2}]]:[rs]))}}>Böl</button><button disabled={selected>=regions.length-1} onClick={()=>setRegions(regions.map((r,i)=>i===selected+1?[regions[selected][0],...r]:r))}>Sonraki soruya ortak bölge ekle</button></>}</aside></div></>}<details><summary>İsteğe bağlı cevap anahtarı</summary><label>Doğrulanmış cevap anahtarı (ör. 1-A 2-C)<textarea value={key} onChange={e=>setKey(e.target.value)}/></label><p>{extractKeys(pages).length?extractKeys(pages).length+' cevap anahtarı kaydı otomatik bulundu. Soruları hazırlayınca eşleşmeler uygulanır.':'Otomatik anahtar henüz bulunamadı. İstersen elle girebilirsin.'}</p></details><details><summary>Metin / OCR çıktısı</summary><pre>{pages.map(p=>p.text).join('\n')}</pre></details></>):bank?<><button onClick={()=>setBank(null)}>← Ana ekran</button><h1>{bank.title}</h1>{isStudent?<>{feedbackOptions}{Object.keys(keyMatches).length===0?secondsField:<p role="status">Doğrulanan cevaplar denemede kullanılacak.</p>}<section className="card auto-summary"><h2>{bank.questions.length} soru</h2><p>Toplam süre: {examDurationLabel(bank.questions.length)}{secondsPerQuestion>0?` · soru başı ${secondsPerQuestion} sn`:''}.</p></section><button className="primary start-button" onClick={()=>start(bank)}>Deneme başlat</button></>:<>{feedbackOptions}<p>{bank.questions.length} soru · {bank.questions.filter(q=>q.answer).length} doğrulanmış cevap · {examDurationLabel(bank.questions.length)}</p>{Object.keys(keyMatches).length>0&&<section className="card key-review"><h2>Cevap anahtarı eşleştirmesi</h2><p>{bank.questions.filter(q=>keyMatches[q.id]?.status==='found').length} uygulandı · {bank.questions.filter(q=>keyMatches[q.id]?.status==='ambiguous').length} belirsiz · {bank.questions.filter(q=>keyMatches[q.id]?.status==='missing').length} eksik</p><p>Algılanan cevaplar işaretlendi. Gerekirse aşağıdan düzeltebilirsin.</p><div className="key-grid">{bank.questions.map(q=>{const m=keyMatches[q.id];return <div key={q.id} className="key-row"><span><b>{q.sourceTest?q.sourceTest.replace('test-','Test ').replace('subject-','')+' · ':''}Soru {q.sourceNumber??q.number}</b><small>{m?.source|| (m?.status==='ambiguous'?'Belirsiz: '+(m.choices||[]).join(' / '):'Anahtar bulunamadı')}</small></span><span className="key-suggestion">{m?.letter?'Öneri: '+m.letter:'—'}</span><select aria-label={'Doğrulanmış cevap '+q.number} value={q.answer||''} onChange={e=>setBank({...bank,questions:bank.questions.map(x=>x.id===q.id?{...x,answer:e.target.value||undefined}:x)})}><option value="">Boş</option>{q.labels.map(l=><option key={l}>{l}</option>)}</select></div>})}</div><p role="status">Doğrulanan cevaplar denemede kullanılacak.</p></section>}<button className="primary start-button" onClick={()=>materialPlan?addMaterial(bank):start(bank)}>{materialPlan?"Programa materyal olarak kaydet":"Deneme başlat"}</button><h2>Soru önizlemeleri</h2>{bank.questions.map((q,i)=><details key={q.id} data-source-page={((q.regions?.find(r=>!r.shared)?.page??-1)+1)||undefined}><summary>{i+1}. soru</summary>{q.images.map((img,j)=><img className="preview" key={j} src={img}/>)}{['answer','objective','solution'].map(k=><label key={k}>{({answer:'Doğrulanmış cevap',objective:'Kazanım',solution:'Çözüm'})[k]}<input maxLength={k==='answer'?1:undefined} value={q[k as 'answer'|'objective'|'solution']||''} onChange={e=>setBank({...bank,questions:bank.questions.map(x=>x.id===q.id?{...x,[k]:k==='answer'?(x.labels.includes(e.target.value.toUpperCase())?e.target.value.toUpperCase():undefined):e.target.value}:x)})}/></label>)}</details>)}<button onClick={async()=>download(await exportBank(bank),bank.title+'.zip')}>Öğretmen paketini indir</button><button onClick={()=>window.print()}>Testi yazdır</button></>}</>:<>{!loaded?<p role="status">Kayıtların yükleniyor…</p>:<>
{materialPlan&&programs.role==='coach'?<><section className="card"><h2>Programa materyal ekle</h2><p>Aşağıdan PDF veya ZIP seç; hazırlama ekranında programa kaydet.</p><button onClick={()=>setMaterialPlan(null)}>İptal</button></section>{pdfCards}</>:tab==='profile'?profile:programs.role==='coach'?tab==='coach-reports'?<><h1>{brand.reportsTitle}</h1><ReportPanel key="coach" data={programs} attempts={attempts} change={next=>changePrograms(next,programs)} error={setError} focusSessions={focusSessions}/></>:<><h1>{brand.coachTitle}</h1><ProgramPanel library={library} data={programs} change={changePrograms} attempts={attempts} day={day} launch={launchTask} prepare={id=>{setMaterialPlan(id);window.scrollTo(0,0)}} selected={selectedPlan} select={setSelectedPlan} error={setError}/></>:tab==='library'?(busy?null:<Books adding={adding} personal={!demo||personal} begin={beginBook} target={target} confidence={prompt} duration={duration} upload={async f=>{try{setAdding(false);if(f.type==="application/pdf"||/\.pdf$/i.test(f.name)){setFeedback("end");setSecondsPerQuestion(duration);await open(f);return}setFeedback('end');setSecondsPerQuestion(duration);setKeyMatches({});setKeyReviewed(true);setBank(await importBank(f))}catch(err){setError(String(err))}}}/>):tab==='program'?<><h1>Plan</h1><ProgramPanel focusTaskId={focusTaskId} library={library} data={programs} change={changePrograms} attempts={attempts} day={day} launch={launchTask} prepare={id=>{setMaterialPlan(id);window.scrollTo(0,0)}} selected={selectedPlan} select={setSelectedPlan} error={setError}/>{todayProgram?.tasks.some(t=>t.kind==='video')&&<details className="extra"><summary>Video görevleri</summary>{videoPanel}</details>}</>:tab==='solve'?solveDesk:tab==='progress'?growth:<>
 <div className="study-day">
 <div className="ds between date"><h1>Bugün</h1><small><CalendarDays/>{new Date().toLocaleDateString('tr',{weekday:'long',day:'numeric',month:'long'})}</small>{homeScreen&&programs.role==='student'&&<button className={'focus-trigger'+(focusClock.active?' timing':'')} aria-label="Odak" title="Odak" aria-expanded={focusOpen} onClick={()=>focus(!focusOpen)}><Timer size={18}/><span>{focusClock.active?formatClock(focusClock.displaySeconds):'Odak'}</span></button>}</div>
 <Today {...nextToday} action={shortAction?.label??nextToday.action} info={shortAction?.info??nextToday.info}
  go={()=>shortAction?void launchDaily('short'):openToday(decision.main)} alternate={shortAction?.alternate}
  example={decision.firstVisit?mini:undefined}/>
 <EnginePilot prepare={next=>{setKeyMatches({});setKeyReviewed(true);setBank(next);window.scrollTo(0,0);}}/>
 <p className="weekly-progress">{weeklyProgressText(questionCalendar.studied,weeklyGoal,day)}</p>
 <TodayActions {...{decision,reviewDetails,reviewSchedule}} dailyTitle={brand.dailyTitle}
  intent={studyIntent?.value} act={openToday} showPlan={plan}
  intro={<details className="extra today-preferences"><summary>Hedefin ve çalışma niyetin</summary>{weeklyControl}{intentControl}</details>}/>
 <div ref={setCourseAnchor}/>
 {!!dueSessions.length&&<div className="ds"><button className="item" onClick={()=>{
  if(dueSessions.length===1)resume(dueSessions[0])
  else{setGrowthState({...defaultGrowth,tab:2,period:3});navigate('progress')}
 }}><RotateCcw/><span>{dueSessions.length} kayıt incelemeye açık<small>Tamamlanan günlük tekrarlar</small></span><ChevronRight/></button></div>}
 {!!reviewCount&&<div className="ds"><button className="item" onClick={showReviews}><RotateCcw/><span>{reviewCount?reviewCount+(studyIntent?.value==='review'?' kaydı Defterim’de tekrar et':' kayıt incelemeye açık'):'Bekleyen tekrar yok'}<small>Yanlışlar, boşlar ve tereddütlü doğrular</small></span><ChevronRight/></button></div>}
 {!!(stats.total||studiedMs)&&<><div className="ds panel stack today-summary"><div className="between"><h2>Bugünkü çalışman</h2><button onClick={()=>navigate('progress')}>Gelişim <ChevronRight/></button></div>
<div className="metrics"><div className="goal-value"><b>{stats.unique}{dailyGoal!==null?' / '+dailyGoal:''}</b><small> farklı soru</small><small className="answer-count">{stats.total} cevaplama</small></div><div><b>{Math.floor(studiedMs/60000)} dk</b><small>Çalışma süresi</small></div></div>
{dailyGoal!==null&&<progress max={dailyGoal} value={Math.min(stats.unique,dailyGoal)}/>}</div></>}
 </div></>}
 <WorkspaceNav role={programs.role} tab={tab} navigate={navigate}/>
</>}</>}
 </main>
 <FocusSaveModal
  open={focusClock.saveOpen}
  elapsedMs={focusClock.ms}
  labels={studyLabels}
  busy={focusClock.busy}
  onLabelsChange={updateStudyLabels}
  onCancel={focusClock.cancelFinish}
  onSave={focusClock.confirmSave}
 />
 </>
}
void Promise.all([
 import('@fontsource/plus-jakarta-sans/400.css'),
 import('@fontsource/plus-jakarta-sans/500.css'),
 import('@fontsource/plus-jakarta-sans/600.css'),
 import('@fontsource/plus-jakarta-sans/700.css'),
 import('@fontsource/jetbrains-mono/500.css'),
 loadVisualStyles(initialVisual),
]).then(()=>{
 createRoot(document.getElementById('root')!).render(<App/>);
});
if(import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').catch(console.error);
