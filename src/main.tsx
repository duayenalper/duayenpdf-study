import {readFileText} from './fileRead';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {read,save,mutate,mutateMany,mutateAttempt,readMany,uid,download,type Attempt,type Bank,type Question,type Region,type Stroke,type QuestionReflection} from './storage';
import {QuestionFeedback} from './QuestionFeedback';
import {openPdf,cropBatch,cropForRegionalOCR,type Page} from './pdf';
import {orderCompleteScopes} from './pdfSequence';
import {suggestMissingRegions,insertReviewedRegion,validateReviewOCRBox,canAutoRetryReview,type ReviewProposal} from './pdfReview';
import {groupPdfRegions} from './pdfLayout';
import * as ocr from './ocr';
import {exportBank,importBank} from './pack';
import {applyDocumentBrand,brandFor,loadVisualStyles,readVisualIdentity,toggleVisualIdentity,writeVisualIdentity,type VisualIdentity} from './brand';
import {RoleOnboarding,inferRoleOnboarded,readRoleOnboarded,writeRoleOnboarded} from './RoleOnboarding';
import {FileDrop} from './FileDrop';
import {
 STUDY_TRACKS,
 applyStudyTrack,
 readStudyLabels,
 readStudyTrack,
 writeStudyLabels,
 type StudyTrackId,
} from './studyTrack';
import {extractKeys,matchKeys,manualKeys,isKeyPage,pageTest,testCoverage,taramaKeyInventory,type KeyMatch} from './answerKey';
import {ANSWERED_SWIPES,BLANK_SWIPES,BLANK_HINT_MS,useSwipe,type SwipeDir} from './swipeCode';
import {codes,codeOf,outcome,priority,latestQuestions,smartFilters,matchesFilter,localDay,type Code} from './learning';
import {dailyStats,trackQuestion} from './activity';
import {makeBackup,mergeBackup,parseBackup,normalizeAttempts,type PersonalBackup,type PersonalData,type Archive} from './backup';
import {emptyPrograms,type ProgramData,type Program,type Task} from './program';
import {ProgramPanel} from './ProgramPanel';
import {ReportPanel} from './ReportPanel';
import {WorkspaceNav, type WorkspaceTab, readWorkspaceTab} from './WorkspaceNav';
import {taskProgress} from './taskProgress';
import {patchPrograms,patchCoachQuestions,patchArchive,ConcurrentEditError} from './dataMerge';
import {rememberAttempt,forgetAttempt,pendingAttempts,clearRecovered,recoverAttempts} from './attemptRecovery';
import {rememberCoachChange,forgetCoachChanges,pendingCoachChanges,recoverCoachChanges} from './coachRecovery';
import {CoachQuestionPanel,TopicPanel} from './InsightsPanel';
import {VideoPanel} from './VideoPanel';
import {buildTopicStats,entriesForTopic,topicIndex,topicFor,markQuestion,editCoachQuestion,type CoachQuestion} from './insights';
import {buildReviewSchedule,dueReviews,reviewSummary} from './spacedRepetition';
import {FocusHero} from './FocusHero';
import {FocusHistory} from './FocusHistory';
import {ThemeToggle} from './ThemeToggle';
import {FloatingFocusPill,useFocusClock,useFocusDocumentTitle} from './focusClock';
import {FocusSaveModal} from './FocusSaveModal';
import {FOCUS_STORAGE_KEY,focusMsForDay,validFocusSessions,type FocusSession} from './focusSessions';

const initialVisual=readVisualIdentity();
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
function ContinuousInk({images,strokes,change,mode,preview=false}:{images:(string|undefined)[],strokes:Stroke[],change:(s:Stroke[])=>void,mode:string,preview?:boolean}){
 const draft=useRef<Stroke|null>(null);const [live,setLive]=useState<Stroke|null>(null);
 const point=(e:React.PointerEvent<SVGSVGElement>):[number,number]=>{const r=e.currentTarget.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]};
 const parts=Math.max(images.length,1,...strokes.filter(s=>s.part>=0).map(s=>s.part+1));
 const visible=[...strokes,...(live?[live]:[])].map(s=>mapStrokeToSurface(s,parts));
 return <div className="paper paper-continuous"><div className="paper-stage continuous-stage">{images.map((img,i)=>img?<img key={i} src={img} alt="Özgün soru bölgesi" draggable={false}/>:<div key={i} className="work" aria-hidden="true"/>)}{!preview&&<svg aria-label="Çizim alanı" viewBox="0 0 1000 1000" preserveAspectRatio="none" onPointerDown={e=>{if(mode==='swipe')return;e.currentTarget.setPointerCapture(e.pointerId);const p=point(e);if(mode==='erase'){change(strokes.filter(s=>!mapStrokeToSurface(s,parts).points.some(x=>Math.hypot(x[0]-p[0],x[1]-p[1])<.045)));return}draft.current={part:-1,points:[p]};setLive(draft.current)}} onPointerMove={e=>{if(draft.current){draft.current={...draft.current,points:[...draft.current.points,point(e)]};setLive(draft.current)}}} onPointerUp={()=>{if(draft.current)change([...strokes,draft.current]);draft.current=null;setLive(null)}} onPointerCancel={()=>{draft.current=null;setLive(null)}}>{visible.map((s,i)=><polyline key={i} points={s.points.map(pt=>pt.map(x=>x*1000).join(',')).join(' ')} fill="none" stroke={INK_COLOR} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round"/>)}</svg>}</div></div>
}
function App(){
 const [visual]=useState<VisualIdentity>(initialVisual);
 const brand=brandFor(visual);
 function chooseVisual(id:VisualIdentity){if(id===visual)return;writeVisualIdentity(id);location.reload()}
 function toggleTheme(){chooseVisual(toggleVisualIdentity(visual))}
 const [roleReady,setRoleReady]=useState(false);
 const [roleModalOpen,setRoleModalOpen]=useState(false);
 const [studyLabels,setStudyLabels]=useState<string[]>(()=>readStudyLabels());
 const [studyTrack,setStudyTrack]=useState<StudyTrackId>(()=>readStudyTrack());
 const [labelDraft,setLabelDraft]=useState('');
 const [attempts,setAttempts]=useState<Attempt[]>([]),[active,setActive]=useState<Attempt|null>(null),[loaded,setLoaded]=useState(false);
 const [duplicatePage,setDuplicatePage]=useState<number|null>(null);
 const [conflictPage,setConflictPage]=useState<number|null>(null);
 const [practicePage,setPracticePage]=useState<number|null>(null);
 const [reviewSelection,setReviewSelection]=useState<{proposal:ReviewProposal;box:Pick<Region,'x'|'y'|'w'|'h'>;choiceCount:4|5}|null>(null);
 const [reviewHint,setReviewHint]=useState('');
 const [reviewDismissed,setReviewDismissed]=useState<string[]>([]);
 const reviewDrag=useRef<{x:number;y:number}|null>(null);
 const [pages,setPages]=useState<Page[]>([]),[regions,setRegions]=useState<Region[][]>([]),[page,setPage]=useState(0),[selected,setSelected]=useState(0),[draft,setDraft]=useState<Region|null>(null);
 const [pdfNotice,setPdfNotice]=useState<{summary:string;detail:string}|null>(null);
 const [title,setTitle]=useState('Matematik denemesi'),[section,setSection]=useState('Matematik'),[secondsPerQuestion,setSecondsPerQuestion]=useState(70),[count,setCount]=useState(5),[key,setKey]=useState(''),[range,setRange]=useState(''),[busy,setBusy]=useState(''),[error,setError]=useState(''),[bank,setBank]=useState<Bank|null>(null);
 const [feedback,setFeedback]=useState<'instant'|'end'>('end'),[prompt,setPrompt]=useState(true),[transition,setTransition]=useState<{target:number,phase:'feedback'|'finish'}|null>(null),[archive,setArchive]=useState<Record<string,'archived'|'hidden'>>({}),[historyTab,setHistoryTab]=useState('Öğrenme listesi'),[filter,setFilter]=useState('Tümü');
 const [keyMatches,setKeyMatches]=useState<Record<string,KeyMatch>>({}),[keyReviewed,setKeyReviewed]=useState(false);
 const [includeInk,setIncludeInk]=useState(false),[teacher,setTeacher]=useState(false);
 const [ocrReady,setOcrReady]=useState(false),[offline,setOffline]=useState(false),[size,setSize]=useState(0),[progress,setProgress]=useState(''),[progressPct,setProgressPct]=useState<number|null>(null),[settings,setSettings]=useState(false),[mode,setMode]=useState<'pen'|'erase'|'swipe'>('pen'),[zoom,setZoom]=useState(1),[now,setNow]=useState(Date.now()),[review,setReview]=useState(false),[comment,setComment]=useState(''),[reason,setReason]=useState('Baskı hatası');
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
  void trackWrite(mutate<CoachQuestion[]>('coachQuestions',stored=>patchCoachQuestions(base,next,stored??[]))).then(saved=>{if(recoveryToken)forgetCoachChanges([recoveryToken]);if(token===versions.current.coachQuestions)updateCoach(saved)},async e=>{if(recoveryToken&&e instanceof ConcurrentEditError)forgetCoachChanges([recoveryToken]);setError(errorText(e));if(token===versions.current.coachQuestions){try{const saved=await read<CoachQuestion[]>('coachQuestions');if(token===versions.current.coachQuestions)updateCoach(saved??[])}catch{}}});
 }
 function changeArchive(next:Archive){
  const base=archiveRef.current,token=++versions.current.archive;updateArchive(next);
  void trackWrite(mutate<Archive>('archive',stored=>patchArchive(base,next,stored??{}))).then(saved=>{if(token===versions.current.archive)updateArchive(saved)},async e=>{setError(errorText(e));if(token===versions.current.archive){try{const saved=await read<Archive>('archive');if(token===versions.current.archive)updateArchive(saved??{})}catch{}}});
 }
 function askCoach(a:Attempt,q:Question){const topic=topicIndex(all.current,programRef.current).get(q.id)??topicFor(a,q,programRef.current);changeCoachQuestions(markQuestion(coachRef.current,a,q,topic,Date.now()))}
 async function changePrograms(next:ProgramData,base=programRef.current){
  const token=++versions.current.programs;updatePrograms(next);
  try{const saved=await trackWrite(mutate<ProgramData>('programs',stored=>patchPrograms(base,next,stored??emptyPrograms())));if(token===versions.current.programs)updatePrograms(saved)}
  catch(e){setError(errorText(e));if(token===versions.current.programs){try{const saved=await read<ProgramData>('programs');if(token===versions.current.programs)updatePrograms(saved??emptyPrograms())}catch{}}throw e}
 }
 const [dailyGoal,setDailyGoal]=useState<number|null>(null),[goalDraft,setGoalDraft]=useState(''),[backup,setBackup]=useState<PersonalBackup|null>(null),[restoreBusy,setRestoreBusy]=useState(false),[dataNotice,setDataNotice]=useState('');
 const [goalCustom,setGoalCustom]=useState(false),[dropOver,setDropOver]=useState<'pdf'|'zip'|null>(null),[reviewInfo,setReviewInfo]=useState(false);
 const [solveQuery,setSolveQuery]=useState(''),[solveSubject,setSolveSubject]=useState('Tümü');
 const [focusSessions,setFocusSessions]=useState<FocusSession[]>([]);
 const goalChips=[20,40,60,100] as const;
 const abort=useRef<AbortController|null>(null), current=useRef<Attempt|null>(null), all=useRef<Attempt[]>([]), tick=useRef(Date.now());
 const personalKeys=['attempts','archive','emojiPrompt','dailyGoal','programs','coachQuestions'];
 function fromSnapshot(values:Record<string,unknown>):PersonalData{return {attempts:(values.attempts as Attempt[]|undefined)??[],archive:(values.archive as Archive|undefined)??{},emojiPrompt:(values.emojiPrompt as boolean|undefined)??true,dailyGoal:(values.dailyGoal as number|null|undefined)??null,programs:(values.programs as ProgramData|undefined)??emptyPrograms(),coachQuestions:(values.coachQuestions as CoachQuestion[]|undefined)??[]}}
 function applySnapshot(data:PersonalData){all.current=data.attempts;setAttempts(data.attempts);updateArchive(data.archive);updateCoach(data.coachQuestions??[]);updatePrograms(data.programs??emptyPrograms());setPrompt(data.emojiPrompt);setDailyGoal(data.dailyGoal);setGoalDraft(data.dailyGoal?String(data.dailyGoal):'');setGoalCustom(data.dailyGoal!==null&&!(goalChips as readonly number[]).includes(data.dailyGoal))}
 useEffect(()=>{
  const recovery=pendingAttempts(),coachRecovery=pendingCoachChanges();
  mutateMany(personalKeys,values=>{const data=fromSnapshot(values);const recovered=recoverAttempts(data.attempts,recovery);const attempts=normalizeAttempts(recovered.attempts).map(x=>!x.finished&&x.end&&x.end<=Date.now()?{...x,finished:x.end,reviewedDay:localDay(new Date(x.end))}:x);const coach=recoverCoachChanges(data.coachQuestions??[],coachRecovery,row=>attempts.some(a=>a.id===row.attemptId&&a.bank.questions.some(q=>q.id===row.questionId)));const coachQuestions=coachRecovery.length?coach.items:data.coachQuestions;return {values:{attempts,...(coachRecovery.length?{coachQuestions}:{})},result:{data:{...data,attempts,coachQuestions},conflicts:recovered.conflicts+coach.conflicts}}}).then(({data,conflicts})=>{clearRecovered(recovery);if(coachRecovery.length)forgetCoachChanges(coachRecovery.map(e=>e.token));applySnapshot(data);setRoleReady(inferRoleOnboarded({attempts:data.attempts,programs:data.programs??emptyPrograms()}));setLoaded(true);if(conflicts)setError('Başka sekmede değişen veya artık bulunmayan kayıt korundu; bekleyen düzenleme uygulanmadı.')}).catch(e=>setError('Yerel veriler açılamadı: '+errorText(e)));
  read<FocusSession[]>(FOCUS_STORAGE_KEY).then(rows=>{if(validFocusSessions(rows))setFocusSessions(rows)}).catch(()=>{});
  ocr.ready().then(setOcrReady);ocr.size().then(setSize).catch(()=>{});navigator.serviceWorker?.ready.then(()=>setOffline(true))
 },[]);
 async function saveFocusSession(session:FocusSession){
  const next=await trackWrite(mutate<FocusSession[]>(FOCUS_STORAGE_KEY,stored=>{
   const base=validFocusSessions(stored)?stored:[];
   return [session,...base].slice(0,500);
  }));
  setFocusSessions(next);
 }
 const focusClock=useFocusClock(saveFocusSession,{autoStart:loaded&&roleReady&&programs.role==='student'});
 useFocusDocumentTitle(focusClock,brand.documentTitle);
 function chooseTrack(id:StudyTrackId){
  const labels=applyStudyTrack(id);setStudyTrack(id);setStudyLabels(labels);
  if(labels[0])focusClock.setLabel(labels[0]);
 }
 function updateStudyLabels(next:string[]){
  const saved=writeStudyLabels(next);setStudyLabels(saved);
  if(!saved.includes(focusClock.label)&&saved[0])focusClock.setLabel(saved[0]);
 }
 function persist(a:Attempt){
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
 function resume(a:Attempt){setSettings(false);setTransition(null);setSlideOut(null);tick.current=Date.now();setReview(false);persist(a.end&&a.end<=Date.now()&&!a.finished?{...a,finished:a.end}:a)}
 function start(b:Bank,extra:Partial<Attempt>={}){setPages([]);setBank(null);resume({id:uid(),bank:{...b,questions:b.questions.map(q=>q.answer===''?{...q,answer:undefined}:q)},index:0,answers:{},ink:{},flags:{},times:{},feedback,prompt,checked:{},start:Date.now(),end:secondsPerQuestion>0?Date.now()+b.questions.length*secondsPerQuestion*1000:null,...extra})}
 async function open(file:File){setConflictPage(null);setDuplicatePage(null);setPracticePage(null);setReviewSelection(null);setReviewDismissed([]);setPdfNotice(null);setError('');setBusy('PDF hazırlanıyor…');try{const p=await openPdf(file,(done,total)=>setBusy('PDF hazırlanıyor… '+done+'/'+total+' sayfa'));setPages(p);setTeacher(false);setKey('');setKeyMatches({});setKeyReviewed(false);setRegions(orderCompleteScopes(groupPdfRegions(p),extractKeys(p)));setPage(0);setSelected(0);setTitle(file.name.replace(/\.pdf$/i,''));setRange('1-'+p.length);if(p.some(x=>!x.text.trim())&&await ocr.ready())await runOCR(p)}catch(e){setError(String(e))}finally{setBusy('')}}
 async function recoverConflictRegions(source:Page[],groups:Region[][],first:number,last:number){
  const jobs=source.flatMap((p,i)=>i>=first&&i<=last&&p.headerConflictRegions?.length&&!p.headerRecoveryAttempted&&p.headerBooklets?.length?[{page:i,image:p.image,allowed:p.headerBooklets}]:[]);
  if(!jobs.length||!await ocr.ready())return groups;
  setBusy('Çakışan PDF katmanları görüntüden okunuyor… 0/'+jobs.length);
  const keys=extractKeys(source);
  const result=await ocr.recognizeConflictingPages(jobs,keys,groups.flat(),(done,total)=>setBusy('Çakışan PDF katmanları görüntüden okunuyor… '+done+'/'+total));
  const next=[...groups,...result.regions.map(r=>[r])].sort((a,b)=>(a[0]?.page??0)-(b[0]?.page??0)||(Number((a[0]?.x??0)>.4)-Number((b[0]?.x??0)>.4))||(a[0]?.y??0)-(b[0]?.y??0));
  const ordered=orderCompleteScopes(next,keys);
  setPages(old=>old.map((p,i)=>result.attempted.includes(i)?{...p,headerRecoveryAttempted:true,headerRecoveredCount:result.regions.filter(r=>r.page===i).length}:p));
  if(result.regions.length)setRegions(ordered);
  return ordered
 }
 async function reviewConflictRecovery(){
  if(busy)return;
  setError('');
  try{await recoverConflictRegions(pages,regions,0,pages.length-1)}catch(e){setError('Görüntüden kurtarma tamamlanamadı: '+errorText(e))}finally{setBusy('')}
 }
 async function prepare(autoStart=false){
 setBusy('Soru görselleri hazırlanıyor…');try{
 const bounds=range.split('-').map(Number);
 if(!bounds[0]||bounds[0]<1||bounds[0]>(bounds[1]??bounds[0])||(bounds[1]??bounds[0])>pages.length)throw Error('Geçerli bir sayfa aralığı girin.');
 let workingRegions=regions;
 let conflictRetryError='';
 try{workingRegions=await recoverConflictRegions(pages,workingRegions,bounds[0]-1,(bounds[1]??bounds[0])-1)}catch(e){conflictRetryError='Görüntüden kurtarma tamamlanamadı: '+errorText(e)}
 const indexQuestions=(source:Page[],sourceRegions:Region[][])=>{
 let scope:string|undefined;let prevNum:number|undefined;
 const scopes=source.map((p,pageIndex)=>{
  if(p.isAnswerKey||isKeyPage(p.text))return scope;
  const detected=pageTest(p.text);
  const nums=sourceRegions.flatMap(rs=>rs.filter(r=>!r.shared&&r.page===pageIndex)).map(r=>r.number).filter((n):n is number=>typeof n==='number');
  const restart=nums.includes(1)&&typeof prevNum==='number'&&prevNum>1;
  if(detected)scope=detected;
  else if(restart)scope=undefined;
  if(nums.length)prevNum=Math.max(...nums);
  return scope;
 });
 return sourceRegions.map((rs,i)=>({rs,id:String(i),number:rs[0]?.number,test:rs[0]?.test||scopes[rs[0]?.page],page:rs[0]?.page,y:rs[0]?.y}));
 };
 let indexed=indexQuestions(pages,workingRegions);
 let chosen=indexed.filter(({rs})=>rs.some(r=>!r.shared&&r.page+1>=bounds[0]&&r.page+1<=(bounds[1]??bounds[0])));
 if(!chosen.length)throw Error('Belirtilen aralıkta soru bulunamadı.');
 let extracted=extractKeys(pages);
 let coverage=testCoverage(indexed,extracted);
 let retryError=conflictRetryError;
 const gaps=coverage.filter(t=>t.missingNumbers.length&&t.startPage!==undefined&&t.endPage!==undefined);
 const strictKeys=extracted.length>0&&extracted.every(k=>k.validatedScope);
 const targetProposals=strictKeys?suggestMissingRegions(pages,extracted,workingRegions.flat()).filter(r=>!reviewDismissed.includes(r.id)&&canAutoRetryReview(r,workingRegions.flat())):[];
 if((strictKeys?targetProposals.length:gaps.length)&&await ocr.ready()){
  const retryPages=[...new Set((strictKeys?targetProposals.map(r=>r.page):gaps.flatMap(t=>Array.from({length:t.endPage!-t.startPage!+1},(_,i)=>t.startPage!-1+i))).filter(p=>p>=bounds[0]-1&&p<=(bounds[1]??bounds[0])-1))].sort((a,b)=>a-b);
  if(retryPages.length){
   setBusy('Eksik soru numaraları için '+retryPages.length+' sayfa yeniden taranıyor…');
   const recovered=new Map<number,Region[]>();
   try{
    if(strictKeys){
     const regional=targetProposals.filter(r=>r.kind==='anchor'&&retryPages.includes(r.page));
     if(regional.length){
      setBusy('Eksik soru bölgeleri çevrimdışı taranıyor… 0/'+regional.length);
      try{
       await ocr.recognizeRegional(regional,r=>cropForRegionalOCR(pages[r.page],r),workingRegions.flat(),r=>{
        const list=recovered.get(r.page)??[];list.push(r);recovered.set(r.page,list)
       },(done,total)=>setBusy('Eksik soru bölgeleri çevrimdışı taranıyor… '+done+'/'+total))
      }catch(e){retryError='Bölgesel OCR tamamlanamadı: '+errorText(e)}
     }
    }
    const remainingPages=strictKeys?retryPages.filter(page=>targetProposals.some(r=>r.page===page&&!(recovered.get(page)??[]).some(q=>q.test===r.test&&q.number===r.number))):retryPages;
    if(remainingPages.length)await ocr.recognize(remainingPages.map(i=>pages[i].image),(text,offset,boxes)=>{
     const pageIndex=remainingPages[offset];
     const localGaps=gaps.filter(t=>pageIndex+1>=t.startPage!&&pageIndex+1<=t.endPage!);
     for(const box of boxes){
      if(strictKeys){
       const proposals=targetProposals.filter(r=>r.page===pageIndex&&r.number===box.number);
       if(proposals.length!==1||boxes.filter(b=>b.number===box.number).length!==1)continue;
       const verified=validateReviewOCRBox(proposals[0],box,workingRegions.flat().concat([...recovered.values()].flat()));
       if(!verified)continue;
       const list=recovered.get(pageIndex)??[];list.push(verified);recovered.set(pageIndex,list);continue
      }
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
    workingRegions=orderCompleteScopes(workingRegions,extracted);
    setRegions(workingRegions);
    indexed=indexQuestions(pages,workingRegions);
    chosen=indexed.filter(({rs})=>rs.some(r=>!r.shared&&r.page+1>=bounds[0]&&r.page+1<=(bounds[1]??bounds[0])));
    extracted=extractKeys(pages);
    coverage=testCoverage(indexed,extracted);
   }
  }
 }
 const report=coverage.filter(t=>t.missingNumbers.length||t.duplicateNumbers?.length||t.unexpectedNumbers?.length||t.outOfOrder).map(t=>{
  const name=t.testId.replace('test-','Test ').replace('subject-','');
  const pages=t.startPage===undefined?'':` PDF sayfa aralığı: ${t.startPage}${t.endPage!==t.startPage?'-'+t.endPage:''}.`;
  return `${name}: ${t.extractedCount}/${t.expectedCount} soru eşleştirildi. ${t.missingNumbers.length?'Eksik: '+t.missingNumbers.join(', ')+'. ':''}${t.duplicateNumbers?.length?'Tekrar: '+t.duplicateNumbers.join(', ')+'. ':''}${t.unexpectedNumbers?.length?'Anahtar dışı: '+t.unexpectedNumbers.join(', ')+'. ':''}${t.outOfOrder?'Sıra kontrolü gerekli. ':''}${pages}`;
 }).join(' ');
 const sourceIssues=taramaKeyInventory(pages).issues;
 const missingCount=coverage.reduce((sum,t)=>sum+t.missingNumbers.length,0);
 const sourceIssueDetail=sourceIssues.map(t=>`${t.testId.replace('test-','Test ')}: kaynak cevap anahtarı ${t.reason==='conflict'?'çelişkili':'numaralandırma hatalı'} (PDF sayfa ${t.pages.join(', ')}).`).join(' ');
 const auto=matchKeys(indexed,extracted);
 const manual=matchKeys(chosen.map(r=>({...r,page:r.page})),manualKeys(key));
 const matches:Record<string,KeyMatch>={};
 const ordered=chosen.map(r=>[...r.rs.filter(x=>!pages[x.page]?.isAnswerKey&&x.shared),...r.rs.filter(x=>!pages[x.page]?.isAnswerKey&&!x.shared)]);
 const images=await cropBatch(pages,ordered,(done,total)=>setBusy('Soru görselleri hazırlanıyor… '+done+'/'+total+' sayfa'));
 const questions=chosen.map((r,i):Question=>{
 const id=uid();const explicit=key.trim()&&manual[r.id]?.status!=='missing';const m=explicit?manual[r.id]:auto[r.id];
 const questionLabels=labels(r.rs[0]?.choiceCount??count);
 const valid=m?.letter&&questionLabels.includes(m.letter);
 matches[id]=valid?m:m?.status==='ambiguous'?m:{status:'missing'};
 const sourceTest=r.test;
 return {id,section:sourceTest?sourceTest.replace('test-','Test ').replace('subject-',''):section,number:i+1,sourceNumber:r.number,sourceTest,labels:questionLabels,images:images[i],regions:ordered[i],answer:valid&&m?m.letter:undefined};
 });
 const unkeyed=questions.filter(q=>!q.answer).length;
 setPdfNotice(report||unkeyed||sourceIssues.length||retryError?{summary:`${questions.length} soru hazır · ${missingCount} eksik numara · ${unkeyed?unkeyed+' sorunun cevap anahtarı eksik veya belirsiz':'Tüm seçili soruların cevabı var'}${sourceIssues.length?' · '+sourceIssues.length+' hatalı kaynak anahtarı':''}`,detail:[retryError,report,sourceIssueDetail,unkeyed?'Cevabı belirsiz sorular puanlanmayacak.':''].filter(Boolean).join(' ')}:null);
 const nextBank={id:uid(),title,questions};setKeyMatches(matches);setKeyReviewed(true);setPages([]);
 if(autoStart){setBank(null);start(nextBank);return}
 setBank(nextBank);
 }catch(e){setError(String(e))}finally{setBusy('')}}
 async function runOCR(source=pages){setBusy('OCR çalışıyor…');try{await ocr.recognize(source.filter(p=>!p.text.trim()).map(p=>p.image),(text,i,boxes)=>{const n=source.map((p,j)=>!p.text.trim()?j:-1).filter(j=>j>=0)[i];setPages(old=>old.map((p,j)=>j===n?{...p,text,isAnswerKey:isKeyPage(text)}:p));setRegions(old=>old.some(rs=>rs.some(r=>r.page===n))||isKeyPage(text)?old:[...old,...boxes.map(r=>[{...r,page:n}])].sort((a,b)=>a[0].page-b[0].page));setBusy('OCR sayfa '+(i+1))})}catch(e){setError(String(e))}finally{setBusy('')}}
 async function install(){abort.current=new AbortController();setError('');setProgress('İndiriliyor…');setProgressPct(0);try{await ocr.install(abort.current.signal,(d,t)=>{const pct=t?Math.round(d/t*100):0;setProgressPct(pct);setProgress(pct+'% · '+(d/1048576).toFixed(1)+' MB')});setOcrReady(true);ocr.size().then(setSize).catch(()=>{});if(pages.some(p=>!p.text.trim()))await runOCR(pages)}catch(e){setError(String(e));setOcrReady(false)}finally{setProgress('');setProgressPct(null);abort.current=null}}
 async function exportPersonal(){
  try{
   await waitWrites();
   const data=fromSnapshot(await readMany(personalKeys));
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
   const merged=await mutateMany(personalKeys,values=>{const merged=mergeBackup(fromSnapshot(values),backup);return {values:merged.data,result:merged}});
   applySnapshot(merged.data);
   writeRoleOnboarded();setRoleReady(true);
   setDataNotice(merged.added+' deneme eklendi, '+merged.skipped+' mevcut deneme korundu.');setBackup(null);
  }catch(e){setError(errorText(e))}finally{setRestoreBusy(false)}
 }
 async function applyGoal(value:number|null=goalDraft.trim()===''?null:Number(goalDraft)){
  if(value!==null&&(!Number.isInteger(value)||value<1||value>10000)){setError('1 ile 10000 arasında bir tam sayı gir.');return}
  try{await trackWrite(save('dailyGoal',value));setDailyGoal(value);setGoalDraft(value?String(value):'');setGoalCustom(value!==null&&!(goalChips as readonly number[]).includes(value))}catch(e){setError(String(e))}
 }
 function acceptDrop(kind:'pdf'|'zip',files:FileList|null|undefined){
  const file=files?.[0];if(!file)return;
  const name=file.name.toLowerCase();
  if(kind==='pdf'&&(file.type==='application/pdf'||name.endsWith('.pdf'))){void open(file);return}
  if(kind==='zip'&&(file.type==='application/zip'||file.type==='application/x-zip-compressed'||name.endsWith('.zip'))){
   void (async()=>{try{setKeyMatches({});setKeyReviewed(true);setBank(await importBank(file))}catch(e){setError(String(e))}})();
  }
 }
 const settingsPanel=<><section className="card"><h2>Kullanım biçimi</h2><p>Öğrenci ve koç menüleri ayrıdır. Seçimin bu cihazda hatırlanır.</p><div className="role-switch" aria-label="Kullanım biçimi"><button aria-pressed={programs.role==='student'} onClick={()=>switchRole('student')}>Öğrenci</button><button aria-pressed={programs.role==='coach'} onClick={()=>switchRole('coach')}>Eğitim koçu</button></div></section>
 <section className="card"><h2>Çevrimdışı kullanım</h2><label><input type="checkbox" checked={prompt} onChange={e=>setPromptPreference(e.target.checked)}/> Cevap işaretlenince eminliğini sor</label><p>{offline?'● Uygulama çevrimdışı hazır':'○ Uygulama hazırlanıyor'}</p></section>
 <section className={'card ocr-setup-card'+(ocrReady?' is-ready':'')} aria-label="Türkçe OCR paketi">
  <span className="eyebrow">Türkçe OCR</span>
  <h2>{ocrReady?'OCR paketi hazır':'Taranmış PDF’ler için OCR'}</h2>
  <p>{ocrReady?('Cihazında '+(size/1048576).toFixed(1)+' MB Türkçe OCR paketi var. İstediğin zaman kaldırabilirsin.'):'PDF’lerdeki metinleri ve konuları otomatik tanımak için bir kez indir (46.7 MB).'}</p>
  {progressPct!==null&&<><progress className="ocr-progress" max={100} value={progressPct} aria-label="OCR indirme yüzdesi"/><p role="status">{progress||(progressPct+'%')}</p></>}
  {progressPct!==null?<button type="button" onClick={()=>abort.current?.abort()}>İptal</button>:ocrReady?<button type="button" onClick={()=>ocr.remove().then(()=>{setOcrReady(false);setSize(0)})}>OCR paketini kaldır</button>:<button type="button" className="primary" onClick={install}>Türkçe OCR paketini indir</button>}
 </section>
 <section className="card"><h2>Alan / hedef</h2><p>Odak etiketleri buna göre şekillenir.</p>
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
 </section>
 <section className="card data-card"><h2>Verilerim</h2><p>Yedeğini başka cihazda açabilir veya mevcut kayıtlarına ekleyebilirsin.</p>
 <p className="backup-reminder" role="status">{backupAgeLabel(lastBackupAt)}</p>
 <button type="button" className="primary" onClick={exportPersonal}>Tek tıkla yedekle</button>
 <FileDrop accept=".json,application/json" label="Yedek dosyası" hint="Dosya seç veya buraya sürükle" disabled={restoreBusy||!loaded||!!active||!!pages.length||!!bank} aria-label="Yedek dosyası seç" onFile={async file=>{setBackup(null);setDataNotice('');try{setBackup(parseBackup(await readFileText(file)))}catch{setError('Geçersiz veya desteklenmeyen kişisel yedek.')}}}/>
 {backup&&<div className="backup-preview"><h3>Yedek önizleme</h3><p>{backup.attempts.length} deneme · {new Set(backup.attempts.flatMap(a=>a.bank.questions.map(q=>q.id))).size} farklı soru · {backup.attempts.reduce((n,a)=>n+Object.keys(a.activity||{}).length,0)} çalışma kaydı</p><p>Mevcut denemeler korunur; aynı kimlikli kayıtlar atlanır.</p><button className="primary" disabled={restoreBusy} onClick={restorePersonal}>Geri yükle</button><button disabled={restoreBusy} onClick={()=>setBackup(null)}>İptal</button></div>}
 {dataNotice&&<p role="status">{dataNotice}</p>}</section></>;
 const q=active?.bank.questions[active.index];const nextQuestion=active?.bank.questions[active.index+1];const solving=!!(active&&q&&(!active.finished||review));const update=(patch:Partial<Attempt>)=>{
  const a=current.current;if(!a)return;
  let next={...a,...patch};
  if(!a.finished&&(patch.answers||patch.flags||patch.index!==undefined||patch.finished)){
   next=trackQuestion(next,a.bank.questions[a.index].id,Date.now(),undefined,patch.answers?'answer':patch.flags?'confidence':'visit');
  }
  persist(next);
 };
 function go(i:number){accrue();update({index:i});setZoom(1);setSlideOut(null);setMode(m=>m==='swipe'?'pen':m);document.querySelector('.questionScroll')?.scrollTo(0,0);window.scrollTo(0,0)}
 function back(){flushSwipe();setTransition(null);setSlideOut(null);accrue();current.current=null;setActive(null);setReview(false)}
 function setPromptPreference(v:boolean){setPrompt(v);void trackWrite(save('emojiPrompt',v)).catch(e=>setError(errorText(e)));if(current.current&&!current.current.finished)update({prompt:v})}
 function markArchive(id:string,state:'archived'|'hidden'|null){const next={...archiveRef.current};if(state)next[id]=state;else delete next[id];changeArchive(next)}
 function finish(){accrue();if(current.current&&!current.current.finished)update({finished:Date.now()});setTransition(null);setReview(false)}
 function proceed(target:number){if(target<0){if(current.current?.finished){setTransition(null);setReview(false);return}setTransition({target,phase:'finish'});return}setTransition(null);go(target)}
 function continueFeedback(target:number){
  const a=current.current;if(!a||a.finished)return;
  if(target<0||window.matchMedia('(prefers-reduced-motion: reduce)').matches){proceed(target);return}
  setTransition(null);setSlideOut({dir:'left',dx:0,dy:0});
  pendingSwipe.current=()=>{const live=current.current;if(live?.id===a.id&&live.index===a.index&&!live.finished)proceed(target);else setSlideOut(null)};
  slideTimer.current=window.setTimeout(flushSwipe,260);
 }
 function rememberReflection(value:QuestionReflection){const a=current.current;if(!a)return;const id=a.bank.questions[a.index].id;update({reflections:{...a.reflections,[id]:value}})}
 function afterCode(target:number,code?:Code){const a=current.current;if(!a||a.finished){setTransition(null);return}const item=a.bank.questions[a.index];if(code)update({flags:{...a.flags,[item.id]:[code]}});if(a.feedback==='instant'&&!a.checked?.[item.id]){update({checked:{...a.checked,[item.id]:true}});setSlideOut(null);setMode('pen');setTransition({target,phase:'feedback'})}else proceed(target)}
 function requestMove(target:number){
  if(!active||!q||transition||slideOut)return;
  if(active.finished||review){if(target<0)setReview(false);else go(target);return}
  if(target<active.index){go(target);return}
  // Confidence is asked on A–E / Boş mark only — not on bare next/finish.
  afterCode(target);
 }
 function markAnswer(letter:string){
  if(!active||!q||active.finished||transition||slideOut||active.checked?.[q.id])return;
  update({answers:{...active.answers,[q.id]:letter},flags:{...active.flags,[q.id]:[]}});
  setMode('swipe');
 }
 function markBlankAdvance(){
  if(!active||!q||active.finished||transition||slideOut)return;
  const target=active.index>=active.bank.questions.length-1?-1:active.index+1;
  update({answers:{...active.answers,[q.id]:''},flags:{...active.flags,[q.id]:[]}});
  if(active.prompt??true)setMode('swipe');
  else afterCode(target);
 }
 const marked=!!(active&&q&&q.id in active.answers),hasAnswer=!!(active&&q&&active.answers[q.id]);
 const swipeOptions=hasAnswer?ANSWERED_SWIPES:BLANK_SWIPES;
 const swipeReady=!!(active&&q&&!active.finished&&!review&&!transition&&(marked||(active.times[q.id]||0)>=BLANK_HINT_MS));
 function applySwipe(dir:SwipeDir,offset:{dx:number;dy:number}={dx:0,dy:0}){
  const attempt=current.current;
  if(!attempt||!q)return;
  if(attempt.finished||review){if(dir==='left'&&attempt.index<attempt.bank.questions.length-1)go(attempt.index+1);else if(dir==='right'&&attempt.index>0)go(attempt.index-1);return}
  if(slideOut)return;
  const item=attempt.bank.questions[attempt.index],isMarked=item.id in attempt.answers;
  if(!isMarked&&(attempt.times[item.id]||0)<BLANK_HINT_MS)return;
  const options=attempt.answers[item.id]?ANSWERED_SWIPES:BLANK_SWIPES;
  const option=options.find(o=>o.dir===dir);
  if(!option)return;
  const target=attempt.index>=attempt.bank.questions.length-1?-1:attempt.index+1;
  if(!isMarked)update({answers:{...attempt.answers,[item.id]:''}});
  if(target<0||attempt.feedback==='instant'&&!attempt.checked?.[item.id]||window.matchMedia('(prefers-reduced-motion: reduce)').matches){afterCode(target,option.code);return}
  setSlideOut({dir,...offset});
  if(slideTimer.current!==null)window.clearTimeout(slideTimer.current);
  pendingSwipe.current=()=>{
   const live=current.current;
   if(!live||live.id!==attempt.id||live.index!==attempt.index||live.finished){setSlideOut(null);return}
   if(live.feedback!=='instant'||live.checked?.[item.id])setSlideOut(null);
   afterCode(target,option.code);
  };
  slideTimer.current=window.setTimeout(flushSwipe,260);
 }
 const swipeBody=useSwipe(mode==='swipe'&&(swipeReady||!!(active&&(active.finished||review))),applySwipe,answer=>{if(answer)markAnswer(answer)});
 const swipeOptic=useSwipe(!!active&&!active.finished&&!review&&!transition||!!(active&&(active.finished||review)),applySwipe,answer=>{if(answer)markAnswer(answer)});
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
 const feedbackOptions=<section className="card feedback-options" aria-labelledby="feedback-title"><div className="prep-feedback-heading"><h2 id="feedback-title">Cevapları ne zaman gör?</h2><span>Geri bildirim</span></div><div className="feedback-choices"><label className="feedback-choice"><input type="radio" name="feedback" aria-label="Deneme bitince" checked={feedback==='end'} onChange={()=>setFeedback('end')}/><span>Deneme sonunda</span></label><label className="feedback-choice"><input type="radio" name="feedback" aria-label="Her soru tamamlanınca" checked={feedback==='instant'} onChange={()=>setFeedback('instant')}/><span>Her soruda</span></label></div><label className="confidence-choice"><input type="checkbox" checked={prompt} onChange={e=>setPromptPreference(e.target.checked)}/><span>Cevap işaretleyince eminliğimi sor</span></label></section>;
 const entries=latestQuestions(attempts);
 const topicStats=useMemo(()=>buildTopicStats(attempts,programs),[attempts,programs]);
 const visibleEntries=entries.filter(({q})=>historyTab==='Arşiv'?archive[q.id]==='archived':!archive[q.id]);
 const reviewEntries=visibleEntries.filter(entry=>matchesFilter(entry,filter));
 const day=localDay(new Date(now));
 const stats=dailyStats(attempts,day);
 const daily=attempts.find(a=>a.dailyDay===day);
 const schedule=useMemo(()=>buildReviewSchedule(attempts),[attempts]);
 const scheduleSnapshot=JSON.stringify([...schedule.values()]);
 useEffect(()=>{if(loaded)save('reviewSchedule',JSON.parse(scheduleSnapshot)).catch(e=>setError(String(e)))},[loaded,scheduleSnapshot]);
 const summary=reviewSummary(entries,archive,schedule,day);
 const candidates=dueReviews(entries,archive,schedule,day).slice(0,5);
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
 function launchDaily(){
  const existing=all.current.find(a=>a.dailyDay===day);
  if(existing){resume(existing);return}
  if(!candidates.length)return;
  start({id:uid(),title:'Bugünün 5 Sorusu',questions:candidates.map(e=>e.q)},{
   dailyDay:day,end:null,feedback:'end',
   previousWrong:candidates.filter(e=>outcome(e.a,e.q)==='Yanlış').map(e=>e.q.id)
  });
 }
 const secondsField=<label>Soru başı süre (saniye)<input type="number" min="0" aria-label="Soru başı süre (saniye)" value={secondsPerQuestion} onChange={e=>setSecondsPerQuestion(Math.max(0,+e.target.value))}/><small>{secondsPerQuestion>0?'Toplam süre, soru sayısı × '+secondsPerQuestion+' sn olarak hesaplanır.':'0 = süresiz deneme.'}</small></label>;
 const reviewKeys=useMemo(()=>pages.length?extractKeys(pages):[],[pages]);
 const reviewProposals=useMemo(()=>pages.length?suggestMissingRegions(pages,reviewKeys,regions.flat()):[],[pages,regions,reviewKeys]);
 const availableReviews=reviewProposals.filter(r=>!reviewDismissed.includes(r.id));
 function openReview(proposal:ReviewProposal){reviewDrag.current=null;setReviewHint('');setReviewSelection({proposal,box:{x:proposal.x,y:proposal.y,w:proposal.w,h:proposal.h},choiceCount:5})}
 function confirmReview(){if(!reviewSelection)return;const {proposal,box,choiceCount}=reviewSelection;const next=insertReviewedRegion(regions,proposal,box,choiceCount);if(next===regions){setReviewHint('Kutuyu yalnızca ilgili soruyu kapsayacak şekilde yeniden çiz.');return}setRegions(next);setReviewSelection(null)}
 async function verifyReviewOCR(){
  const selection=reviewSelection;if(!selection||busy)return;
  setReviewHint('');setBusy('Seçili soru çevrimdışı OCR ile kontrol ediliyor…');
  try{
   const {proposal,box}=selection;
   const hasBox=box.w>=.01&&box.h>=.01;
   const image=hasBox?(await cropBatch(pages,[[{...box,page:proposal.page,number:proposal.number,test:proposal.test}]]))[0]?.[0]:pages[proposal.page]?.image;
   if(!image)throw Error('Soru görseli açılamadı.');
   let found=false;
   const onRecognition:Parameters<typeof ocr.recognize>[1]=(_text,_i,boxes)=>{
    const matches=boxes.filter(b=>b.number===proposal.number&&(b.choiceCount===4||b.choiceCount===5));
    if(matches.length!==1)return;
    const b=matches[0];found=true;
    setReviewSelection(old=>old?.proposal.id===proposal.id?{...old,choiceCount:b.choiceCount!,box:hasBox?old.box:{x:b.x,y:b.y,w:b.w,h:b.h}}:old)
   };
   await ocr.recognize([image],onRecognition,'retry');
   if(!found)await ocr.recognize([image],onRecognition,'normal');
   setReviewHint(found?'OCR soru numarasını ve şıkları buldu. Görseli kontrol edip onayla.':'OCR bu bölgede güvenilir şık dizisini bulamadı; kutuyu elle kontrol edebilirsin.');
  }catch(e){setReviewHint('OCR kontrolü tamamlanamadı: '+errorText(e))}finally{setBusy('')}
 }
 const reviewPanel=reviewProposals.length>0&&<details className="card" aria-label="Eksik soruları kontrol et">
  <summary><b>{availableReviews.length} eksik soru için kontrol önerisi</b></summary>
  <p>Bu bölgeler henüz soru sayısına veya puana dahil değil. İstersen sayfayı inceleyip yalnızca ilgili soruyu seçebilirsin.</p>
  {availableReviews.length>1&&<label>İncelenecek soru<select aria-label="Eksik soru seç" disabled={!!busy} value={reviewSelection?.proposal.id??''} onChange={e=>{const proposal=availableReviews.find(r=>r.id===e.target.value);if(proposal)openReview(proposal)}}>
   <option value="" disabled>Soru seç</option>{availableReviews.map(r=><option key={r.id} value={r.id}>{r.number}. soru · {r.test.replace('test-','Test ').replace('subject-','')} · sayfa {r.pageOptions.map(p=>p+1).join('–')}</option>)}
  </select></label>}
  {reviewDismissed.length>0&&<button type="button" disabled={!!busy} onClick={()=>setReviewDismissed([])}>Atlanan önerileri geri getir</button>}
  {!reviewSelection?availableReviews.length>0&&<button type="button" disabled={!!busy} onClick={()=>openReview(availableReviews[0])}>Eksik soruyu incele</button>:<section aria-label="Soru bölgesini doğrula">
   <h3>{reviewSelection.proposal.number}. soru · PDF sayfa {reviewSelection.proposal.page+1}</h3>
   {reviewSelection.proposal.pageOptions.length>1&&<label>Olası PDF sayfası<select value={reviewSelection.proposal.page} onChange={e=>{setReviewHint('');setReviewSelection(old=>old?{...old,proposal:{...old.proposal,page:Number(e.target.value)},box:{x:0,y:0,w:0,h:0}}:old)}}>{reviewSelection.proposal.pageOptions.map(p=><option key={p} value={p}>{p+1}. sayfa</option>)}</select></label>}
   <p>{reviewSelection.proposal.kind==='anchor'?'Önerilen kutuyu kontrol et. Gerekirse sayfada yeni bir kutu çiz.':'Soru konumu kesin değil. Olası sayfayı seçip ilgili sorunun tamamını kapsayan kutuyu çiz.'}</p>
   <div className="paper" style={{position:'relative',maxWidth:'100%',margin:'0 auto'}}>
    <img src={pages[reviewSelection.proposal.page]?.image} alt={'PDF sayfa '+(reviewSelection.proposal.page+1)} style={{display:'block',width:'100%',height:'auto'}}/>
    <svg viewBox="0 0 1 1" preserveAspectRatio="none" style={{position:'absolute',inset:0,width:'100%',height:'100%',touchAction:'none'}} aria-label="Soru kutusu çiz" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const b=e.currentTarget.getBoundingClientRect();reviewDrag.current={x:Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y:Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))}}} onPointerMove={e=>{const start=reviewDrag.current;if(!start)return;const b=e.currentTarget.getBoundingClientRect(),x=Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y=Math.max(0,Math.min(1,(e.clientY-b.top)/b.height));setReviewSelection(old=>old?{...old,box:{x:Math.min(x,start.x),y:Math.min(y,start.y),w:Math.abs(x-start.x),h:Math.abs(y-start.y)}}:old)}} onPointerUp={()=>{reviewDrag.current=null}} onPointerCancel={()=>{reviewDrag.current=null}}>
      <rect x={reviewSelection.box.x} y={reviewSelection.box.y} width={reviewSelection.box.w} height={reviewSelection.box.h} stroke="#16816b" strokeWidth=".004" fill="#219b7730"/>
    </svg>
   </div>
   <label>Şık sayısı<select value={reviewSelection.choiceCount} onChange={e=>setReviewSelection(old=>old?{...old,choiceCount:Number(e.target.value) as 4|5}:old)}><option value={4}>4</option><option value={5}>5</option></select></label>
   <button type="button" disabled={!ocrReady||!!busy} onClick={()=>verifyReviewOCR()}>Bu bölgeyi OCR ile kontrol et</button>{!ocrReady&&<small>Çevrimdışı OCR paketi kurulu değil.</small>}{reviewHint&&<p role="status">{reviewHint}</p>}
   <div style={{display:'flex',flexWrap:'wrap',gap:'.5rem'}}>
    <button type="button" className="primary" disabled={reviewSelection.box.w<.01||reviewSelection.box.h<.01||!!busy} onClick={confirmReview}>Bu soruyu ekle</button>
    <button type="button" disabled={!!busy} onClick={()=>{setReviewDismissed(old=>[...old,reviewSelection.proposal.id]);setReviewSelection(null)}}>Şimdilik atla</button>
    <button type="button" disabled={!!busy} onClick={()=>setReviewSelection(null)}>Kapat</button>
   </div>
  </section>}
 </details>;
 const practicePages=useMemo(()=>pages.flatMap((p,i)=>p.practiceRegions?.length?[{page:i,count:p.practiceRegions.length}]:[]),[pages]);
 const practiceCount=practicePages.reduce((n,p)=>n+p.count,0);
 const practicePanel=practiceCount>0&&<details className="card" aria-label="Çözümlü örnekler">
  <summary><b>{practiceCount} çözümlü örnek ayrı tutuldu</b></summary>
  <p>Bu sayfalar kaynakta çözümlü örnek olarak belirtilmiş; test soru sayısına ve puanlamaya dahil edilmedi. İstersen kaynaktaki çözümü incele.</p>
  {practicePage===null?<button type="button" onClick={()=>setPracticePage(practicePages[0].page)}>Çözümlü örnekleri incele</button>:<>
   <label>Çözüm sayfası<select value={practicePage} onChange={e=>setPracticePage(Number(e.target.value))}>{practicePages.map(p=><option key={p.page} value={p.page}>PDF sayfa {p.page+1} · {p.count} örnek</option>)}</select></label>
   <img src={pages[practicePage]?.image} alt={'Çözümlü örnekler · PDF sayfa '+(practicePage+1)} style={{display:'block',maxWidth:'100%',height:'auto',margin:'auto'}}/>
   <button type="button" onClick={()=>setPracticePage(null)}>Kapat</button>
  </>}
 </details>;
 const duplicatePages=useMemo(()=>pages.flatMap((p,i)=>p.rejectedDuplicateRegions?.length?[{page:i,numbers:p.rejectedDuplicateRegions.map(r=>r.number)}]:[]),[pages]);
 const duplicateCount=duplicatePages.reduce((n,p)=>n+p.numbers.length,0);
 const duplicatePanel=duplicateCount>0&&<details className="card" aria-label="Tekrar adayları">
  <summary><b>{duplicateCount} sıra dışı tekrar adayı ayrı tutuldu</b></summary>
  <p>Aynı testte iki komşu soru arasında yer alan tek numara korundu. Diğer tekrarlar puanlamaya dahil edilmedi; kaynak sayfasını inceleyebilirsin.</p>
  {duplicatePage===null?<button type="button" onClick={()=>setDuplicatePage(duplicatePages[0].page)}>Tekrar adaylarını incele</button>:<>
   <label>PDF sayfası<select value={duplicatePage} onChange={e=>setDuplicatePage(Number(e.target.value))}>{duplicatePages.map(p=><option key={p.page} value={p.page}>PDF sayfa {p.page+1} · {p.numbers.join(', ')}</option>)}</select></label>
   <img src={pages[duplicatePage]?.image} alt={'Tekrar adayları · PDF sayfa '+(duplicatePage+1)} style={{display:'block',maxWidth:'100%',height:'auto',margin:'auto'}}/>
   <button type="button" onClick={()=>setDuplicatePage(null)}>Kapat</button>
  </>}
 </details>;
 const conflictPages=useMemo(()=>pages.flatMap((p,i)=>p.headerConflictRegions?.length?[i]:[]),[pages]);
 const conflictCount=conflictPages.reduce((n,i)=>n+(pages[i].headerConflictRegions?.length??0),0);
 const conflictRecovered=conflictPages.reduce((n,i)=>n+(pages[i].headerRecoveredCount??0),0);
 const conflictPending=conflictPages.some(i=>!pages[i].headerRecoveryAttempted);
 const conflictPanel=conflictCount>0&&<details className="card" aria-label="Çakışan PDF katmanları">
  <summary><b>{conflictPages.length} sayfada çakışan test başlığı</b></summary>
  <p>Bu PDF sayfalarında birden fazla deneme başlığı okundu. {conflictCount} belirsiz soru adayı puanlamaya eklenmedi. Algılanan diğer sorularla devam edebilir, kaynak sayfalarını inceleyebilirsin.</p>
  {conflictRecovered>0&&<p role="status">{conflictRecovered} soru görüntüden yeniden algılandı.</p>}
  {conflictPending&&<button type="button" disabled={!ocrReady||!!busy} onClick={()=>reviewConflictRecovery()}>Görüntüden kurtar</button>}
  {!ocrReady&&<small>Görüntüden kurtarma için çevrimdışı OCR paketi gerekir.</small>}
  {conflictPage===null?<button type="button" onClick={()=>setConflictPage(conflictPages[0])}>Kaynak sayfaları incele</button>:<>
   <label>PDF sayfası<select value={conflictPage} onChange={e=>setConflictPage(Number(e.target.value))}>{conflictPages.map(i=><option key={i} value={i}>PDF sayfa {i+1}</option>)}</select></label>
   <img src={pages[conflictPage]?.image} alt={'Çakışan katmanlar · PDF sayfa '+(conflictPage+1)} style={{display:'block',maxWidth:'100%',height:'auto',margin:'auto'}}/>
   <button type="button" onClick={()=>setConflictPage(null)}>Kapat</button>
  </>}
 </details>;
 const pdfStudentPrep=<section className="pdf-prepare">
  <button type="button" className="prepare-back" onClick={()=>setPages([])}>← Ana ekran</button>
  <div className="prepare-title"><h1>{brand.prepareTitle}</h1><p>{brand.prepareSupport}</p></div>
  {feedbackOptions}
  <div className="prepare-fields">
   <label className="prepare-field">Sayfa aralığı<input aria-label="Sayfa aralığı" value={range} onChange={e=>setRange(e.target.value)} placeholder="örn. 1-10"/></label>
   <label className="prepare-field">Soru başı süre (saniye)<input type="number" min="0" aria-label="Soru başı süre (saniye)" value={secondsPerQuestion} onChange={e=>setSecondsPerQuestion(Math.max(0,+e.target.value))}/><small>{secondsPerQuestion>0?'0 = süresiz':'Süre sınırı yok'}</small></label>
  </div>
  <section className="card auto-summary prep-summary" aria-label="Deneme özeti">
   <div><span className="eyebrow">{brand.autoDetectEyebrow}</span><h2>{regions.length} soru bulundu</h2><p>{regions.length?'Tahmini süre '+examDurationLabel(regions.length):'Sorular bulunamadı; PDF’yi OCR ile okumayı deneyin.'}</p></div>
   <button type="button" className="primary" aria-label="Deneme başlat" disabled={(!regions.length&&!(ocrReady&&conflictPending))||!!busy||!!progress} onClick={()=>prepare(true)}>Başlat</button>
   {pages.some(p=>!p.text.trim())&&<div className="prep-ocr"><span>Taranmış sorular mı?</span><button type="button" disabled={!ocrReady||!!busy} onClick={()=>runOCR()}>OCR ile oku</button></div>}
  </section>
  {reviewPanel}
  {practicePanel}
  {duplicatePanel}{conflictPanel}
  <details className="prepare-key"><summary>İsteğe bağlı cevap anahtarı</summary><label>Doğrulanmış cevap anahtarı (ör. 1-A 2-C)<textarea value={key} onChange={e=>setKey(e.target.value)}/></label></details>
 </section>;
 const form=<div className="fields"><label>Test adı<input value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Bölüm<input value={section} onChange={e=>setSection(e.target.value)}/></label>{secondsField}<label>Şık sayısı<select value={count} onChange={e=>setCount(+e.target.value)}><option>4</option><option>5</option></select></label></div>;
 const point=(e:React.PointerEvent<SVGSVGElement>)=>{const b=e.currentTarget.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(e.clientX-b.left)/b.width)),y:Math.max(0,Math.min(1,(e.clientY-b.top)/b.height))}};
 function editRegion(patch:Partial<Region>){setRegions(old=>old.map((rs,i)=>i===selected?rs.map((r,j)=>j===0?{...r,...patch}:r):rs))}
 const homeScreen=!active&&!pages.length&&!bank;
 const [studentTab,setStudentTab]=useState<WorkspaceTab>(()=>readWorkspaceTab('student'));
 const [coachTab,setCoachTab]=useState<WorkspaceTab>(()=>readWorkspaceTab('coach'));
 const [progressTab,setProgressTab]=useState(()=>{try{const t=sessionStorage.getItem('duayen-progress-tab');return ['Öğrenme','Konu analizi','Koçuma sor','Videolar'].includes(t??'')?t!:'Öğrenme'}catch{return 'Öğrenme'}});
 const tab=programs.role==='coach'?coachTab:studentTab;
 const previousTab=useRef<{student:WorkspaceTab,coach:WorkspaceTab}>({student:'today',coach:'coach-programs'});
 function navigate(next:WorkspaceTab){if(tab!=='profile')previousTab.current[programs.role]=tab;setMaterialPlan(null);setSettings(false);(programs.role==='coach'?setCoachTab:setStudentTab)(next);try{sessionStorage.setItem('duayen-tab-'+programs.role,next)}catch{}window.scrollTo(0,0)}
 async function switchRole(role:ProgramData['role']){if(role===programs.role)return;try{await changePrograms({...programs,role},programs);setMaterialPlan(null);setSettings(false);window.scrollTo(0,0)}catch(e){setError(String(e))}}
 async function chooseRole(role:ProgramData['role']){
  // Dismiss the gate immediately so async program writes cannot leave a blocking overlay.
  writeRoleOnboarded();setRoleReady(true);setRoleModalOpen(false);setMaterialPlan(null);setSettings(false);
  (role==='coach'?setCoachTab:setStudentTab)(role==='coach'?'coach-programs':'today');
  window.scrollTo(0,0);
  try{
   if(role!==programs.role)await changePrograms({...programs,role},programs);
  }catch(e){setError(String(e))}
 }
 function dismissRoleModal(){
  writeRoleOnboarded();setRoleReady(true);setRoleModalOpen(false);
 }
 async function pickRole(role:ProgramData['role']){
  // RoleOnboarding kendi dismiss akışını yönetir (öğrenci → alan seçimi).
  writeRoleOnboarded();setRoleReady(true);setMaterialPlan(null);setSettings(false);
  (role==='coach'?setCoachTab:setStudentTab)(role==='coach'?'coach-programs':'today');
  window.scrollTo(0,0);
  try{
   if(role!==programs.role)await changePrograms({...programs,role},programs);
  }catch(e){setError(String(e))}
 }
 useEffect(()=>{
  if(!loaded||roleReady)return;
  if(readRoleOnboarded()){setRoleReady(true);setRoleModalOpen(false);return}
  setRoleModalOpen(true);
 },[loaded,roleReady]);
 const todayProgram=programs.received.find(p=>p.id===programs.activeId);
 const todayTasks=(todayProgram?.tasks??[]).filter(t=>t.date===day).sort((a,b)=>a.order-b.order);
 const todayDone=todayProgram?todayTasks.filter(t=>taskProgress(todayProgram,t,attempts,programs.completions).done).length:0;
 const focusTodayMs=focusMsForDay(focusSessions,day);
 const studiedMs=stats.milliseconds+focusTodayMs;
 const goalPanel=<><section className="card goal-card"><div className="goal-head"><h2>{brand.goalTitle}</h2><div className="goal-value"><strong>{stats.unique}</strong>{dailyGoal!==null?' / '+dailyGoal+' soru':' farklı soru'}</div></div>{dailyGoal!==null&&<><progress max={dailyGoal} value={Math.min(stats.unique,dailyGoal)} aria-label="Günlük hedef ilerlemesi"/><p>%{Math.round(stats.unique/dailyGoal*100)} tamamlandı</p></>}<div className="goal-chips" role="group" aria-label="Hedef seçimi">{goalChips.map(n=><button key={n} type="button" aria-pressed={dailyGoal===n} aria-label={n+' soru'} onClick={()=>applyGoal(n)}>{n}</button>)}<button type="button" aria-pressed={goalCustom||(dailyGoal!==null&&!goalChips.includes(dailyGoal as 20|40|60|100))} onClick={()=>{setGoalCustom(true);setGoalDraft(dailyGoal&&!goalChips.includes(dailyGoal as 20|40|60|100)?String(dailyGoal):'')}}>Özel</button><button type="button" aria-pressed={dailyGoal===null&&!goalCustom} onClick={()=>applyGoal(null)}>Yok</button></div>{goalCustom&&<div className="goal-custom"><label>Özel hedef<input aria-label="Günlük soru hedefi" type="number" min="1" max="10000" value={goalDraft} placeholder="örn. 35" onChange={e=>setGoalDraft(e.target.value)}/></label><button type="button" onClick={()=>applyGoal()}>Kaydet</button></div>}<div className="kpi-row" aria-label="Bugünkü özet">{[{v:stats.total,l:'cevaplama',tone:'neutral'},{v:stats.correct,l:'doğru',tone:'ok'},{v:stats.wrong,l:'yanlış',tone:'bad'},{v:stats.blank,l:'boş',tone:'warn'},{v:fmt(studiedMs/1000),l:'çalışma',tone:'time'}].map(k=><div key={k.l} className={'kpi kpi-'+k.tone}><strong className="tabular-nums">{k.v}</strong><span> {k.l}</span></div>)}</div>{!!(stats.repeated||focusTodayMs)&&<p className="goal-meta">{stats.repeated?stats.repeated+' yeniden çözüm':''}{stats.repeated&&focusTodayMs?' · ':''}{focusTodayMs?fmt(focusTodayMs/1000)+' odak':''}</p>}</section></>;
 const dailyEmpty=!daily&&!candidates.length;
 const dailyPanel=<><section className={'card daily-card'+(dailyEmpty?' is-empty':'')}><div className="daily-copy"><div className="daily-title-row"><h2>{brand.dailyTitle}</h2><button type="button" className="info-chip" aria-expanded={reviewInfo} aria-controls="review-info" aria-label="Aralıklı tekrar bilgisi" onClick={()=>setReviewInfo(v=>!v)}>?</button></div>{reviewInfo&&<p id="review-info" className="review-info">Doğru cevaplar 1, 3, 7, 14 ve 30 günlük aralıklarla yeniden gelir. Yanlış, boş veya kararsız cevaplar öğrenme aşamasına döner. Arşivlenen sorular tekrar listesinde yer almaz.</p>}{dailyEmpty?<div className="daily-empty"><span className="daily-empty-art" aria-hidden="true">◎</span><div><strong>Akıllı takvim seni bekliyor</strong><p>İlk PDF’ni çözdüğünde yapamadığın sorular burada akıllı takvime girecek.</p></div></div>:<><p>{daily?daily.finished?'Bugünkü tekrar tamamlandı.':Object.values(daily.answers).filter(Boolean).length+' / '+daily.bank.questions.length+' cevaplandı':candidates.length+' soru tekrar için hazır.'}</p><small>{summary.due} zamanı gelen · {summary.future} planlanan{summary.next?' · Sonraki: '+summary.next:''}</small></>}</div>{!dailyEmpty&&<button className="primary" disabled={!daily&&!candidates.length} onClick={launchDaily}>{daily?.finished?'Sonuçları gör':daily?'Devam et':'Tekrarı başlat'}</button>}</section></>;
 const pdfCards=<><div className="cards drop-cards"><label className={'card pick pick-pdf'+(dropOver==='pdf'?' is-drop':'')} onDragEnter={e=>{e.preventDefault();setDropOver('pdf')}} onDragOver={e=>e.preventDefault()} onDragLeave={()=>setDropOver(null)} onDrop={e=>{e.preventDefault();setDropOver(null);acceptDrop('pdf',e.dataTransfer.files)}}><div className="pick-top"><span className="pick-symbol"><BrandIcon name="pdf"/></span><span className="pick-tag">PDF</span></div><h2>{brand.pdfTitle}</h2><p>{brand.pdfBody}</p><span className="pick-cta">{brand.pdfCta} · sürükle-bırak <BrandIcon name="arrow"/></span><input type="file" accept="application/pdf" onChange={e=>e.target.files?.[0]&&open(e.target.files[0])}/></label><label className={'card pick pick-zip'+(dropOver==='zip'?' is-drop':'')} onDragEnter={e=>{e.preventDefault();setDropOver('zip')}} onDragOver={e=>e.preventDefault()} onDragLeave={()=>setDropOver(null)} onDrop={e=>{e.preventDefault();setDropOver(null);acceptDrop('zip',e.dataTransfer.files)}}><div className="pick-top"><span className="pick-symbol"><BrandIcon name="zip"/></span><span className="pick-tag">ZIP</span></div><h2>{brand.zipTitle}</h2><p>{brand.zipBody}</p><span className="pick-cta">{brand.zipCta} · sürükle-bırak <BrandIcon name="arrow"/></span><input type="file" accept=".zip,application/zip" onChange={async e=>{try{if(e.target.files?.[0]){setKeyMatches({});setKeyReviewed(true);setBank(await importBank(e.target.files[0]))}}catch(e){setError(String(e))}}}/></label></div></>;
 const ongoingPanel=<><div className="section-intro"><div><span className="eyebrow">{brand.focusEyebrow}</span><h2>{brand.focusTitle}</h2></div></div>{attempts.filter(a=>!a.finished).map(a=><button className="result" key={a.id} onClick={()=>resume(a)}>{a.bank.title} · {a.index+1}/{a.bank.questions.length} · Devam et →</button>)}{!attempts.some(a=>!a.finished)&&<div className="empty-state"><span aria-hidden="true">◎</span><div><strong>{brand.emptyOngoingTitle}</strong><p>{brand.emptyOngoingBody}</p></div></div>}</>;
 const coachPanel=<><CoachQuestionPanel items={coachQuestions} attempts={attempts} edit={(id,patch)=>changeCoachQuestions(editCoachQuestion(coachRef.current,id,patch,Date.now()))}/></>;
 const topicPanel=<><TopicPanel stats={topicStats} restart={s=>{const qs=entriesForTopic(attempts,programs,s.subject,s.topic).map(e=>e.q);if(!qs.length)return;start({id:uid(),title:s.subject+' · '+s.topic,questions:qs},{end:null,feedback:'end'})}}/></>;
 const videoPanel=<><VideoPanel data={programs} stats={topicStats} day={day} change={next=>changePrograms(next,programs)} error={setError}/></>;
 const resultFilters=['Tümü','Yanlış','Boş','Doğru','Anahtar yok'] as const;
 const learningPanel=<><section className="learning-section"><span className="eyebrow">{brand.growthEyebrow}</span><h2>{brand.growthTitle}</h2><p>{brand.growthSupport}</p><div className="learning-counts">{['Yanlış','Boş','Doğru','Anahtar yok'].map(f=><button key={f} aria-label={f+" soru sayısı"} onClick={()=>{setHistoryTab('Öğrenme listesi');setFilter(f)}}><b>{entries.filter(({a,q})=>!archive[q.id]&&outcome(a,q)===f).length}</b>{f}</button>)}</div><div className="history-tabs">{['Öğrenme listesi','Arşiv'].map(t=><button key={t} aria-pressed={historyTab===t} onClick={()=>{setHistoryTab(t);setFilter('Tümü')}}>{t}</button>)}</div>
 <div className="learning-filter-stack">
  <div className="history-filters result-filters" role="group" aria-label="Sonuç durumu">{resultFilters.map(f=><button key={f} type="button" aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}</div>
  <div className="history-filters smart-filters" role="group" aria-label="Akıllı filtreler">{smartFilters.map(f=><button key={f} type="button" className="smart-chip" aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f==='Eminim ama yanlış'?'⚠️ ':f==='Tahmin ettim ama doğru'?'🍀 ':''}{f} · {visibleEntries.filter(e=>matchesFilter(e,f)).length}</button>)}{codes.map(c=><button key={c.id} type="button" className="confidence-chip" aria-pressed={filter===c.id} onClick={()=>setFilter(c.id)}>{c.emoji} {c.label}</button>)}</div>
 </div>
 {historyTab==='Arşiv'&&<button disabled={!visibleEntries.length} onClick={()=>{if(confirm('Arşivdeki sorular listeden kaldırılacak. Deneme geçmişi korunacak. Emin misin?')){const next={...archiveRef.current};for(const {q} of visibleEntries)next[q.id]='hidden';changeArchive(next)}}}>Arşivi temizle</button>}{smartFilters.some(x=>x===filter)&&reviewEntries.length>0&&<button className="primary" onClick={()=>start({id:uid(),title:filter,questions:reviewEntries.map(e=>e.q)},{end:null,feedback:'end'})}>Kategoriyi yeniden çöz</button>}{!reviewEntries.length&&<p>Bu kategoride soru yok.</p>}{reviewEntries.map(({a,q})=><article className="learning-item" key={q.id}><img src={q.images[0]} alt={q.number+'. soru'}/><div><strong>{a.bank.title} · {q.number}. soru</strong><p>{q.objective||q.section} · {outcome(a,q)} · {codeOf(a,q)?.emoji} {codeOf(a,q)?.label}</p>{!archive[q.id]&&schedule.has(q.id)&&outcome(a,q)!=='Anahtar yok'&&<small className="review-date">{schedule.get(q.id)!.status==='review'?'Aralıklı tekrar · aşama '+schedule.get(q.id)!.stage+'/5':'Öğrenme'} · {schedule.get(q.id)!.due<=day?'Tekrar zamanı geldi':'Sonraki tekrar: '+schedule.get(q.id)!.due}</small>}<button onClick={()=>{setKeyMatches({});setKeyReviewed(true);setBank({...a.bank,questions:[q]})}}>Yeniden çöz</button><button disabled={coachQuestions.some(x=>x.questionId===q.id&&x.state==='open')} onClick={()=>askCoach(a,q)}>{coachQuestions.some(x=>x.questionId===q.id&&x.state==='open')?'Koçuma sor listesinde ✓':'Koçuma sor'}</button>{historyTab==='Arşiv'?<button onClick={()=>markArchive(q.id,null)}>Geri al</button>:<button onClick={()=>markArchive(q.id,'archived')}>Anladım ✓</button>}</div></article>)}</section></>;
 const unfinished=attempts.filter(a=>!a.finished);
 const finishedAttempts=attempts.filter(a=>a.finished);
 const solveSubjects=['Tümü',...[...new Set(finishedAttempts.flatMap(a=>a.bank.questions.map(q=>q.section)))].sort((a,b)=>a.localeCompare(b,'tr'))];
 const solveHistory=finishedAttempts.filter(a=>{
  const q=solveQuery.trim().toLowerCase();
  const titleOk=!q||a.bank.title.toLowerCase().includes(q)||a.bank.questions.some(x=>x.section.toLowerCase().includes(q));
  const subjectOk=solveSubject==='Tümü'||a.bank.questions.some(x=>x.section===solveSubject);
  return titleOk&&subjectOk;
 });
 const recentBanks: {title:string;attempt:Attempt}[]=[];
 for(const a of attempts){if(!recentBanks.some(r=>r.title===a.bank.title))recentBanks.push({title:a.bank.title,attempt:a});if(recentBanks.length>=4)break}
 function attemptScore(a:Attempt){const scored=a.bank.questions.filter(q=>q.answer);const correct=scored.filter(q=>a.answers[q.id]===q.answer).length;return {correct,total:scored.length,pct:scored.length?Math.round(correct/scored.length*100):null}}
 const solveDesk=<div className="solve-desk"><h1>{brand.solveTitle}</h1>
 <section className={'card solve-startbar'+(dropOver?' is-drop':'')} aria-label="Yeni deneme" onDragEnter={e=>{e.preventDefault();setDropOver('pdf')}} onDragOver={e=>e.preventDefault()} onDragLeave={()=>setDropOver(null)} onDrop={e=>{e.preventDefault();setDropOver(null);const f=e.dataTransfer.files?.[0];if(!f)return;const n=f.name.toLowerCase();if(f.type==='application/pdf'||n.endsWith('.pdf'))acceptDrop('pdf',e.dataTransfer.files);else acceptDrop('zip',e.dataTransfer.files)}}>
  <div className="solve-start-actions">
   <label className="solve-start pick-pdf"><BrandIcon name="pdf"/><span>PDF yükle</span><input type="file" accept="application/pdf" onChange={e=>e.target.files?.[0]&&open(e.target.files[0])}/></label>
   <label className="solve-start pick-zip"><BrandIcon name="zip"/><span>ZIP aç</span><input type="file" accept=".zip,application/zip" onChange={async e=>{try{if(e.target.files?.[0]){setKeyMatches({});setKeyReviewed(true);setBank(await importBank(e.target.files[0]))}}catch(err){setError(String(err))}}}/></label>
  </div>
  <div className="solve-recent" aria-label="Son kullanılanlar">
   <span className="eyebrow">Son kullanılanlar</span>
   {recentBanks.length?recentBanks.map(r=><button type="button" key={r.attempt.id} className="solve-recent-chip" onClick={()=>resume(r.attempt)}>{r.title}</button>):<small>Henüz deneme yok · PDF veya ZIP ile başla</small>}
  </div>
 </section>
 <section className="solve-section" aria-label="Yarıda kalanlar"><div className="section-intro"><div><span className="eyebrow">{brand.focusEyebrow}</span><h2>Yarıda kalanlar</h2></div></div>
  {unfinished.map(a=>{const answered=Object.values(a.answers).filter(Boolean).length;const pct=Math.round(answered/Math.max(1,a.bank.questions.length)*100);const left=a.end?fmt(Math.max(0,(a.end-now)/1000)):'Süresiz';return <button type="button" className="result solve-ongoing-item" key={a.id} onClick={()=>resume(a)}><span className="solve-ongoing-title">{a.bank.title}</span><span className="solve-ongoing-meta tabular-nums">{answered}/{a.bank.questions.length} · %{pct} · {left}</span><span className="solve-ongoing-cta">Devam et →</span><progress max={100} value={pct} aria-hidden="true"/></button>})}
  {!unfinished.length&&<div className="empty-state"><span aria-hidden="true">◎</span><div><strong>{brand.emptyOngoingTitle}</strong><p>{brand.emptyOngoingBody}</p></div></div>}
 </section>
 <section className="solve-section solve-archive" aria-label="Deneme geçmişi"><div className="section-intro"><div><span className="eyebrow">{brand.historyEyebrow}</span><h2>Deneme geçmişi</h2></div></div>
  <div className="solve-filters"><label className="solve-search">Ara<input value={solveQuery} onChange={e=>setSolveQuery(e.target.value)} placeholder="Başlık veya ders" aria-label="Deneme ara"/></label><div className="solve-subjects" role="group" aria-label="Ders filtresi">{solveSubjects.map(s=><button type="button" key={s} aria-pressed={solveSubject===s} onClick={()=>setSolveSubject(s)}>{s}</button>)}</div></div>
  {!solveHistory.length&&<p className="solve-empty-history">{finishedAttempts.length?'Filtreye uyan deneme yok.':'Tamamlanan deneme yok; ilk sonucun burada listelenir.'}</p>}
  {solveHistory.map(a=>{const score=attemptScore(a);const subjects=[...new Set(a.bank.questions.map(q=>q.section))].slice(0,2).join(' · ');return <button type="button" className="result solve-history-item" key={a.id} onClick={()=>resume(a)}><span className="solve-history-main"><strong>{a.bank.title}</strong><small>{subjects||'Genel'} · {a.bank.questions.length} soru</small></span>{score.pct!==null&&<span className={'solve-badge'+(score.pct>=70?' is-good':score.pct>=40?' is-mid':' is-low')} aria-label={`Başarı %${score.pct}`}>%{score.pct}</span>}<span className="solve-history-cta">Sonuçları gör</span></button>})}
 </section>
 </div>;
 const coachAskButton=active&&q&&review&&outcome(active,q)==='Yanlış'?<button disabled={coachQuestions.some(x=>x.questionId===q.id&&x.state==='open')} onClick={()=>askCoach(active,q)}>{coachQuestions.some(x=>x.questionId===q.id&&x.state==='open')?'Koçuma sor listesinde ✓':'Koçuma sor'}</button>:null;
 const roleLabel=programs.role==='coach'?'Eğitim koçu':'Öğrenci';
 const offlineHint=offline?'Cihazında güvende':'Uygulama çevrimdışı için hazırlanıyor';
 const showFocusHero=homeScreen&&programs.role==='student'&&tab==='today'&&!materialPlan;
 // Hide over exam optical controls — the pill sat on answer bubbles after auto-start.
 const showFocusFloat=focusClock.active&&!showFocusHero&&!solving&&!pages.length&&!bank;
 return <>{!solving&&<header className="top-app-bar"><div className="brand-lockup"><img src={import.meta.env.BASE_URL+'icon.svg'} alt="" className="brand-icon"/><div><span className="brand">{brand.markPrimary}<span>{brand.markAccent}</span></span></div></div><div className="header-actions">{loaded&&<span className={'offline-badge'+(offline?' is-ready':'')} role="status" title={offlineHint} aria-label={offlineHint}><i aria-hidden="true"/><span className="offline-badge-text">{offline?'Cihazında güvende':'Hazırlanıyor'}</span></span>}{loaded&&<button type="button" className="role-pill" aria-label={roleLabel+' rolünü değiştir'} aria-haspopup="dialog" aria-expanded={roleModalOpen} onClick={()=>setRoleModalOpen(true)}><span aria-hidden="true">{roleLabel} ⇄</span></button>}<ThemeToggle night={visual==='night'} onToggle={toggleTheme}/><button type="button" className="header-settings" aria-label="Ayarlar" title="Ayarlar ve profil" onClick={()=>homeScreen?navigate(tab==='profile'?previousTab.current[programs.role]:'profile'):setSettings(!settings)}><BrandIcon name="settings"/></button></div></header>}<main className={solving?'exam-main':!active&&!pages.length&&!bank?'home-main':'content-main'}>{pdfNotice&&<div className="notice" role="alert"><details><summary>{pdfNotice.summary}</summary><p style={{maxHeight:'12rem',overflowY:'auto'}}>{pdfNotice.detail}</p></details><button onClick={()=>setPdfNotice(null)}>Kapat</button></div>}{error&&<div role="alert" className="notice">{error}<button onClick={()=>setError('')}>Kapat</button></div>}{busy&&<p role="status" className="notice">{busy}</p>}{settings&&!solving&&!homeScreen&&settingsPanel}
{!loaded?<p>Yükleniyor…</p>:active&&q?<>{active.finished&&!review?<><div className="topline"><button aria-label="Denemeden çık, ilerlemeyi kaydet" onClick={back}>‹</button><strong>{active.bank.title}</strong><span className="question-counter">{active.bank.questions.length} soru</span></div><section className="card results-card"><span className="eyebrow">{brand.progressEyebrow}</span><h1>{active.dailyDay?'Bugünün tekrar özeti':'Deneme özeti'}</h1><p>{Object.values(active.answers).filter(Boolean).length} cevaplanan · {active.bank.questions.length-Object.values(active.answers).filter(Boolean).length} boş</p><p>Toplam süre {fmt((active.finished-active.start)/1000)} · {active.bank.questions.filter(q=>q.answer).length} puanlanan soru · {active.bank.questions.filter(q=>q.answer&&q.answer===active.answers[q.id]).length} doğru</p>{active.dailyDay&&<><p>{active.bank.questions.filter(q=>outcome(active,q)==='Yanlış').length} yanlış · {active.bank.questions.filter(q=>!q.answer).length} doğrulanmış anahtar yok</p><p>{active.bank.questions.filter(q=>active.previousWrong?.includes(q.id)&&outcome(active,q)==='Doğru').length} önceki yanlışını bu kez doğru cevapladın.</p></>}{active.bank.questions.map((x,i)=><button className="result" key={x.id} onClick={()=>{go(i);setReview(true)}}>{i+1}. soru · {active.answers[x.id]||'Boş'} · {x.answer?'Anahtar: '+x.answer:'Anahtar yok'} · {codeOf(active,x)?.emoji} {codeOf(active,x)?.label} · {fmt((active.times[x.id]||0)/1000)}</button>)}{['Yanlışlar','Boşlar','İşaretlenenler'].map((x,i)=><button key={x} onClick={()=>{const qs=active.bank.questions.filter(q=>i===0?q.answer&&active.answers[q.id]&&q.answer!==active.answers[q.id]:i===1?!active.answers[q.id]:active.flags[q.id]?.length);if(qs.length)start({...active.bank,questions:qs})}}>{x} yeniden çöz</button>)}</section></>:<>{settings&&!active.finished&&<div className="exam-preferences"><label><input type="checkbox" checked={active.prompt??true} onChange={e=>setPromptPreference(e.target.checked)}/> Cevap işaretlenince eminliğini sor</label><button onClick={()=>setSettings(false)}>Kapat</button></div>}<div className="exam-chrome" role="toolbar" aria-label="Deneme araçları"><button aria-label="Denemeden çık, ilerlemeyi kaydet" onClick={back}>‹</button>{(['pen','erase'] as const).map((x,i)=><button key={x} aria-pressed={mode===x} onClick={()=>setMode(x)}>{['Kalem','Silgi'][i]}</button>)}<button className={swipeReady?"swipe-tool":"swipe-tool is-reserved"} disabled={!swipeReady} aria-hidden={!swipeReady||undefined} aria-pressed={mode==='swipe'} aria-label="Soruyu kaydırarak geç" onClick={()=>setMode('swipe')}>Kaydır</button><button onClick={()=>update({ink:{...active.ink,[q.id]:(active.ink[q.id]||[]).slice(0,-1)}})}>Geri al</button><button aria-label="Yakınlaştır" onClick={()=>setZoom(Math.min(2,+(zoom+.25).toFixed(2)))}>＋</button><button aria-label="Uzaklaştır" onClick={()=>setZoom(Math.max(1,+(zoom-.25).toFixed(2)))}>−</button><span className="question-counter">{active.index+1} / {active.bank.questions.length}</span>{!active.finished&&<button className="exam-settings" aria-label="Deneme ayarları" onClick={()=>setSettings(!settings)}><BrandIcon name="settings"/></button>}</div><div className={`questionScroll${mode==='swipe'?' swipe-mode':''}`} {...swipeBody.handlers}>
{[q,...(!review&&!active.finished&&nextQuestion?[nextQuestion]:[])].map((card,index)=>{
 const front=index===0;
 return <div key={card.id} data-card-id={card.id} data-card-role={front?"current":"next"} aria-hidden={front?undefined:true}
 className={`question-sheet${front?" is-front":" is-under"}${swipeOffset?" is-dragging":""}${front&&slideOut?" is-exiting":""}${!front&&revealNext?" is-revealed":""}`}
 style={{transform:front?frontTransform:backTransform,opacity:front?1:slideOut?1:.91+.09*dragProgress}}>
 <ContinuousInk images={[...card.images,undefined]} strokes={active.ink[card.id]||[]} mode={front?mode:"swipe"} preview={!front} change={s=>{if(front&&current.current?.bank.questions[current.current.index]?.id===card.id)update({ink:{...current.current.ink,[card.id]:s}})}}/>
 </div>;
})}</div>{review&&<details open><summary>Soru detayı ve paylaşım</summary>{coachAskButton}<p>Kazanım: {q.objective||'Belirtilmemiş'}</p><p>Çözüm: {q.solution||'Eklenmemiş'}</p><label><input type="checkbox" checked={includeInk} onChange={e=>setIncludeInk(e.target.checked)}/> Çizimleri dahil et</label><button onClick={async()=>{const images=await Promise.all(q.images.map(async src=>{const im=new Image();im.src=src;await im.decode();return im}));const c=document.createElement('canvas');c.width=Math.max(...images.map(im=>im.width));c.height=images.reduce((n,im)=>n+im.height,0);const ctx=c.getContext('2d')!;let y=0;const ink=active.ink[q.id]||[];const parts=Math.max(q.images.length+1,1,...ink.filter(t=>t.part>=0).map(t=>t.part+1));images.forEach((im,i)=>{ctx.drawImage(im,0,y);if(includeInk){ctx.strokeStyle=INK_COLOR;ctx.lineWidth=3;for(const s of ink){const mapped=mapStrokeToSurface(s,parts);ctx.beginPath();mapped.points.forEach(([x,v],j)=>j?ctx.lineTo(x*c.width,v*c.height):ctx.moveTo(x*c.width,v*c.height));ctx.stroke()}}y+=im.height});c.toBlob(blob=>blob&&download(blob,'soru.png'))}}>PNG indir</button><label>Bildirim nedeni<select value={reason} onChange={e=>setReason(e.target.value)}><option>Baskı hatası</option><option>Anahtar hatası</option><option>Diğer</option></select></label><textarea value={comment} onChange={e=>setComment(e.target.value)} placeholder="Yorum"/><button onClick={async()=>{const report={question:q.id,reason,comment,date:Date.now()};await mutate<unknown[]>('reports',stored=>[...(stored??[]),report]);download(new Blob([JSON.stringify(report)],{type:'application/json'}),'bildirim.json')}}>Bildirimi kaydet ve indir</button></details>}<footer className="optical">
{(active.checked?.[q.id]||review)&&!slideOut&&transition?.phase!=='feedback'&&<div className="review-answer">{outcome(active,q)} · {q.answer?"Doğru cevap: "+q.answer:"Doğrulanmış anahtar yok"}</div>}{!active.finished&&!review&&<div className="swipe-slot">{swipeReady?<div className="swipe-hint" role="group" aria-label={hasAnswer?'Cevabından ne kadar eminsin? Kaydırarak seç':'Bu soruyu neden boş bıraktın? Kaydırarak seç'}><p className="swipe-hint-title">{hasAnswer?'Ne kadar eminsin?':'Neden boş?'} <span>Optiği tutup kaydır</span></p><div className="swipe-options">{swipeOptions.map(o=><button type="button" key={o.dir} className={`swipe-option swipe-${o.dir}`} data-active={swipeOptic.live===o.dir||swipeBody.live===o.dir} aria-pressed={codeOf(active,q)?.id===o.code} aria-label={`${o.label}: ${o.dir==='left'?'sola':o.dir==='right'?'sağa':'yukarı'} kaydır`} onClick={()=>applySwipe(o.dir)}><i aria-hidden="true">{o.arrow}</i><span aria-hidden="true">{o.emoji}</span><b>{o.label}</b></button>)}</div></div>:<span className="swipe-idle" aria-hidden="true">Cevabını seç, ardından kaydır.</span>}{active.index===active.bank.questions.length-1&&<button className="finish finish-inline" disabled={!!slideOut||!!transition} aria-label="Denemeyi bitir" title="Denemeyi bitir" onClick={()=>{if(!active.answers[q.id]){markBlankAdvance();return}setTransition({target:-1,phase:'finish'})}}>Bitir</button>}</div>}<div className="optical-heading"><span className="optical-title">OPTİK <b>{q.number}</b></span><span className="exam-clock" aria-label={`Kalan sınav süresi ${active.end?fmt((active.end-now)/1000):"süresiz"}, soru süresi ${fmt((active.times[q.id]||0)/1000)}`} title="Kalan sınav süresi / soru süresi"><span aria-hidden="true">◷</span> {active.end?fmt((active.end-now)/1000):'∞'} <small title="Soru süresi">· {fmt((active.times[q.id]||0)/1000)}</small></span>{!(q.id in active.answers)&&!active.finished&&!review?<button type="button" className="answer-status blank-answer" aria-label="Boş bırak" title="Boş bırak; ardından yön seç" onClick={markBlankAdvance}>Boş bırak</button>:<span className="answer-status" aria-live="polite">{active.answers[q.id]?'İşaretlendi: '+active.answers[q.id]:'Boş işaretlendi'}</span>}<button className="clear-answer" aria-label="Cevabı temizle" disabled={!!active.finished||!!active.checked?.[q.id]||!active.answers[q.id]} onClick={()=>{const answers={...active.answers};delete answers[q.id];update({answers,flags:{...active.flags,[q.id]:[]}});setMode(m=>m==='swipe'?'pen':m)}}>Sil</button></div>
<div className={`optical-row${swipeReady?' swipe-ready':''}`} data-swipe={swipeOptic.live||undefined} {...swipeOptic.handlers}><button className="arrow" aria-label="← Önceki" disabled={active.index===0||!!slideOut||!!transition} onClick={()=>requestMove(active.index-1)}>‹</button><div role="radiogroup" aria-label="Optik cevap" className="bubbles">{q.labels.map(l=><button role="radio" data-answer={review?undefined:l} aria-checked={active.answers[q.id]===l} key={l} disabled={!!active.finished||!!active.checked?.[q.id]||!!slideOut} onClick={()=>!active.finished&&(review?update({answers:{...active.answers,[q.id]:l}}):markAnswer(l))}>{l}</button>)}</div><button className="arrow" aria-label="Sonraki →" disabled={!!slideOut||!!transition} onClick={()=>{if(review||active.finished){if(active.index<active.bank.questions.length-1)requestMove(active.index+1);return}if(!active.answers[q.id])markBlankAdvance();else requestMove(active.index>=active.bank.questions.length-1?-1:active.index+1)}}>›</button></div>
{active.finished&&<button className="finish" onClick={()=>{if(active.finished){requestMove(-1);return}if(!review&&!active.answers[q.id]){markBlankAdvance();return}setTransition({target:-1,phase:'finish'})}}>{active.finished?'Özete dön':'Denemeyi bitir'}</button>}</footer>{transition?.phase==='feedback'&&!active.finished&&<QuestionFeedback key={q.id} question={q} answer={active.answers[q.id]} reflection={active.reflections?.[q.id]||{}} onReflection={rememberReflection} onContinue={()=>continueFeedback(transition.target)}/>}
{transition?.phase==='finish'&&!active.finished&&<div className="transition-overlay"><section className="transition-sheet" role="dialog" aria-modal="true" aria-label="Deneme kontrolü"><><h2>Denemeyi bitirmeden önce</h2><p>Tekrar bakabileceğin sorular, önerilen sırada.</p><div className="return-list">{active.bank.questions.map((x,i)=>({x,i})).filter(({x})=>!active.answers[x.id]||['unsure','guess'].includes(codeOf(active,x)?.id||'')).sort((a,b)=>priority(active,a.x)-priority(active,b.x)).map(({x,i})=><button key={x.id} onClick={()=>proceed(i)}>{codeOf(active,x)?.emoji||'○'} {x.number}. soru · {codeOf(active,x)?.label||'Boş'}</button>)}</div><button className="primary" onClick={finish}>Sonuçları gör</button><button onClick={()=>setTransition(null)}>Soruda kal</button></></section></div>}</>}</>:pages.length?(isStudent?pdfStudentPrep:<>{form}<label>Sayfa aralığı<input value={range} onChange={e=>setRange(e.target.value)}/></label>{pages.some(p=>!p.text.trim())&&<>{settingsPanel}<button disabled={!ocrReady||!!busy} onClick={()=>runOCR()}>Taranmış sayfaları OCR ile oku</button></>}<section className="card auto-summary"><span className="eyebrow">{brand.autoDetectEyebrow}</span><h2>{regions.length} soru bulundu</h2><p>{regions.length?'Soruları önizleyip denemeye geçebilirsin.':'Henüz soru bulunamadı. Taranmış PDF için OCR paketini indir veya yeniden dene.'}</p>{!!regions.length&&<div className="question-chips">{regions.map((rs,i)=><span key={i}>{i+1}. soru</span>)}</div>}<button className="primary" disabled={!regions.length||!!busy||!!progress} onClick={()=>prepare()}>Soruları hazırla</button><button aria-expanded={teacher} onClick={()=>setTeacher(!teacher)}>{teacher?'Öğretmen düzenlemesini kapat':'Öğretmen modu · İsteğe bağlı düzeltme'}</button></section>{reviewPanel}{practicePanel}{duplicatePanel}{conflictPanel}{teacher&&<><div className="editor"><div><div className="nav"><button disabled={!page} onClick={()=>setPage(page-1)}>←</button><b>Sayfa {page+1}/{pages.length}</b><button disabled={page===pages.length-1} onClick={()=>setPage(page+1)}>→</button></div><p>Soru bölgesi çizmek için sayfada sürükle.</p><div className="paper"><img src={pages[page].image} alt="PDF sayfası"/><svg viewBox="0 0 1 1" preserveAspectRatio="none" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);const p=point(e);setDraft({page,...p,w:0,h:0})}} onPointerMove={e=>{if(draft){const p=point(e);setDraft({...draft,w:p.x-draft.x,h:p.y-draft.y})}}} onPointerUp={()=>{if(draft&&Math.abs(draft.w)>.01&&Math.abs(draft.h)>.01){const r={...draft,x:Math.min(draft.x,draft.x+draft.w),y:Math.min(draft.y,draft.y+draft.h),w:Math.abs(draft.w),h:Math.abs(draft.h)};setSelected(regions.length);setRegions([...regions,[r]])}setDraft(null)}}>{regions.flatMap((rs,i)=>rs.filter(r=>r.page===page).map((r,j)=><g key={i+'-'+j}><rect x={r.x} y={r.y} width={r.w} height={r.h} fill="#219b7730" stroke={i===selected?'#d36a16':'#16816b'} strokeWidth=".003"/><text x={r.x+.01} y={r.y+.02} fontSize=".025">{i+1}</text></g>))}{draft&&<rect x={Math.min(draft.x,draft.x+draft.w)} y={Math.min(draft.y,draft.y+draft.h)} width={Math.abs(draft.w)} height={Math.abs(draft.h)} fill="#efb34d55"/>}</svg></div></div><aside className="card"><h2>{regions.length} soru</h2><button onClick={()=>{setRegions([]);setSelected(0)}}>Tüm bölgeleri temizle</button>{regions.map((rs,i)=><button key={i} aria-pressed={selected===i} onClick={()=>{setSelected(i);setPage(rs[0].page)}}>{i+1}. soru · {rs.length} bölge</button>)}{regions[selected]&&<><div className="fields">{(['x','y','w','h'] as const).map(k=><label key={k}>{({x:'Yatay',y:'Dikey',w:'Genişlik',h:'Yükseklik'})[k]}<input type="number" step=".01" min="0" max="1" value={regions[selected][0][k].toFixed(3)} onChange={e=>editRegion({[k]:+e.target.value})}/></label>)}</div><button onClick={()=>{setRegions(regions.filter((_,i)=>i!==selected));setSelected(0)}}>Sil</button><button disabled={selected===0} onClick={()=>{const r=[...regions];[r[selected-1],r[selected]]=[r[selected],r[selected-1]];setRegions(r);setSelected(selected-1)}}>Yukarı taşı</button><button disabled={selected>=regions.length-1} onClick={()=>setRegions(regions.flatMap((r,i)=>i===selected?[[...r,...regions[i+1]]]:i===selected+1?[]:[r]))}>Sonrakiyle birleştir</button><button onClick={()=>{const r=regions[selected][0];setRegions(regions.flatMap((rs,i)=>i===selected?[[{...r,h:r.h/2}],[{...r,y:r.y+r.h/2,h:r.h/2}]]:[rs]))}}>Böl</button><button disabled={selected>=regions.length-1} onClick={()=>setRegions(regions.map((r,i)=>i===selected+1?[regions[selected][0],...r]:r))}>Sonraki soruya ortak bölge ekle</button></>}</aside></div></>}<details><summary>İsteğe bağlı cevap anahtarı</summary><label>Doğrulanmış cevap anahtarı (ör. 1-A 2-C)<textarea value={key} onChange={e=>setKey(e.target.value)}/></label><p>{extractKeys(pages).length?extractKeys(pages).length+' cevap anahtarı kaydı otomatik bulundu. Soruları hazırlayınca eşleşmeler uygulanır.':'Otomatik anahtar henüz bulunamadı. İstersen elle girebilirsin.'}</p></details><details><summary>Metin / OCR çıktısı</summary><pre>{pages.map(p=>p.text).join('\n')}</pre></details></>):bank?<><button onClick={()=>setBank(null)}>← Ana ekran</button><h1>{bank.title}</h1>{isStudent?<>{feedbackOptions}{Object.keys(keyMatches).length===0?secondsField:<p role="status">Doğrulanan cevaplar denemede kullanılacak.</p>}<section className="card auto-summary"><h2>{bank.questions.length} soru</h2><p>Toplam süre: {examDurationLabel(bank.questions.length)}{secondsPerQuestion>0?` · soru başı ${secondsPerQuestion} sn`:''}.</p></section><button className="primary start-button" onClick={()=>start(bank)}>Deneme başlat</button></>:<>{feedbackOptions}<p>{bank.questions.length} soru · {bank.questions.filter(q=>q.answer).length} doğrulanmış cevap · {examDurationLabel(bank.questions.length)}</p>{Object.keys(keyMatches).length>0&&<section className="card key-review"><h2>Cevap anahtarı eşleştirmesi</h2><p>{bank.questions.filter(q=>keyMatches[q.id]?.status==='found').length} uygulandı · {bank.questions.filter(q=>keyMatches[q.id]?.status==='ambiguous').length} belirsiz · {bank.questions.filter(q=>keyMatches[q.id]?.status==='missing').length} eksik</p><p>Algılanan cevaplar işaretlendi. Gerekirse aşağıdan düzeltebilirsin.</p><div className="key-grid">{bank.questions.map(q=>{const m=keyMatches[q.id];return <div key={q.id} className="key-row"><span><b>{q.sourceTest?q.sourceTest.replace('test-','Test ').replace('subject-','')+' · ':''}Soru {q.sourceNumber??q.number}</b><small>{m?.source|| (m?.status==='ambiguous'?'Belirsiz: '+(m.choices||[]).join(' / '):'Anahtar bulunamadı')}</small></span><span className="key-suggestion">{m?.letter?'Öneri: '+m.letter:'—'}</span><select aria-label={'Doğrulanmış cevap '+q.number} value={q.answer||''} onChange={e=>setBank({...bank,questions:bank.questions.map(x=>x.id===q.id?{...x,answer:e.target.value||undefined}:x)})}><option value="">Boş</option>{q.labels.map(l=><option key={l}>{l}</option>)}</select></div>})}</div><p role="status">Doğrulanan cevaplar denemede kullanılacak.</p></section>}<button className="primary start-button" onClick={()=>materialPlan?addMaterial(bank):start(bank)}>{materialPlan?"Programa materyal olarak kaydet":"Deneme başlat"}</button><h2>Soru önizlemeleri</h2>{bank.questions.map((q,i)=><details key={q.id} data-source-page={((q.regions?.find(r=>!r.shared)?.page??-1)+1)||undefined}><summary>{i+1}. soru</summary>{q.images.map((img,j)=><img className="preview" key={j} src={img}/>)}{['answer','objective','solution'].map(k=><label key={k}>{({answer:'Doğrulanmış cevap',objective:'Kazanım',solution:'Çözüm'})[k]}<input maxLength={k==='answer'?1:undefined} value={q[k as 'answer'|'objective'|'solution']||''} onChange={e=>setBank({...bank,questions:bank.questions.map(x=>x.id===q.id?{...x,[k]:k==='answer'?(x.labels.includes(e.target.value.toUpperCase())?e.target.value.toUpperCase():undefined):e.target.value}:x)})}/></label>)}</details>)}<button onClick={()=>exportBank(bank)}>Öğretmen paketini indir</button><button onClick={()=>window.print()}>Testi yazdır</button></>}</>:<>{!loaded?<p role="status">Kayıtların yükleniyor…</p>:<>
{materialPlan&&programs.role==='coach'?<><section className="card"><h2>Programa materyal ekle</h2><p>Aşağıdan PDF veya ZIP seç; hazırlama ekranında programa kaydet.</p><button onClick={()=>setMaterialPlan(null)}>İptal</button></section>{pdfCards}</>:tab==='profile'?<><h1>{brand.profileTitle}</h1>{settingsPanel}</>:programs.role==='coach'?tab==='coach-reports'?<><h1>{brand.reportsTitle}</h1><ReportPanel key="coach" data={programs} attempts={attempts} change={next=>changePrograms(next,programs)} error={setError} focusSessions={focusSessions}/></>:<><h1>{brand.coachTitle}</h1><ProgramPanel data={programs} change={changePrograms} attempts={attempts} day={day} launch={launchTask} prepare={id=>{setMaterialPlan(id);window.scrollTo(0,0)}} selected={selectedPlan} select={setSelectedPlan} error={setError}/></>:tab==='program'?<><h1>{brand.programTitle}</h1><ProgramPanel data={programs} change={changePrograms} attempts={attempts} day={day} launch={launchTask} prepare={id=>{setMaterialPlan(id);window.scrollTo(0,0)}} selected={selectedPlan} select={setSelectedPlan} error={setError}/><ReportPanel key="student" data={programs} attempts={attempts} change={next=>changePrograms(next,programs)} error={setError} focusSessions={focusSessions}/></>:tab==='solve'?solveDesk:tab==='progress'?<><h1>{brand.progressTitle}</h1><div className="history-tabs workspace-subnav" aria-label="Gelişim bölümleri">{['Öğrenme','Konu analizi','Koçuma sor','Videolar'].map(x=><button key={x} aria-label={x+" bölümü"} aria-pressed={progressTab===x} onClick={()=>{setProgressTab(x);try{sessionStorage.setItem('duayen-progress-tab',x)}catch{}}}>{x}</button>)}</div>{progressTab==='Öğrenme'?learningPanel:progressTab==='Konu analizi'?topicPanel:progressTab==='Koçuma sor'?coachPanel:videoPanel}</>:<>
<FocusHero
 day={day}
 headline={brand.todayHeadline}
 emphasis={brand.todayEmphasis}
 support={brand.todaySupport}
 studiedMs={studiedMs}
 clock={focusClock}
/>
<FocusHistory sessions={focusSessions} day={day}/>
<div className="today-launch">
{pdfCards}
{todayProgram?<section className="card today-plan today-task-card"><h2>Bugünkü görev</h2><p>{todayProgram.title} · {todayDone}/{todayTasks.length} tamamlandı</p><progress max={Math.max(1,todayTasks.length)} value={todayDone}/>{todayTasks.slice(0,3).map(t=><p key={t.id}>{taskProgress(todayProgram,t,attempts,programs.completions).done?'✓':'○'} [{t.kind==='video'?'Video':t.kind==='questions'?'Soru':'Ödev'}] {t.subject} · {t.title}{t.minutes?` · ${t.minutes} dk`:''}</p>)}<button type="button" className="primary" onClick={()=>navigate('program')}>Programı aç</button></section>:<button type="button" className="workspace-link today-coach-banner" onClick={()=>navigate('program')}>Koç programını yükle veya incele →</button>}
</div>
{goalPanel}{dailyPanel}{ongoingPanel}</>}
<WorkspaceNav role={programs.role} tab={tab} navigate={navigate}/>
<RoleOnboarding open={roleModalOpen} onChoose={pickRole} onDismiss={dismissRoleModal} onTrackChosen={chooseTrack}/>
</>}</>}
 </main>{showFocusFloat&&<FloatingFocusPill clock={focusClock}/>}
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
