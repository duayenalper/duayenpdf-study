import {shiftCalendarDay,validDay} from './studyCalendar';
import {equal} from './storageCodec';

export const topicStages=[
 {label:'Temel kontrol',families:3,correct:2,delay:0},
 {label:'Bağımsız uygulama',families:5,correct:4,delay:0},
 {label:'Gecikmeli kontrol',families:3,correct:2,delay:7},
] as const;

type SourceQuestion={sourceId:string;sourceVersion:string;questionId:string};
export type TopicQuestion=SourceQuestion&{
 topicId:string;familyId:string;stage:1|2|3;verification:'verified'|'unverified';
 keyVersion:string;key:string;options:readonly string[];
};

// Supplied only by a reviewed source and a recorder with help/answer timing.
// Missing helpAt is unknown. Null is an explicit record of no help.
export type TopicEncounter=SourceQuestion&{
 kind:'personal'|'example'|'preview'|'coach';attemptId:string;startedAt:number;
 finishedAt?:number;finishedDay?:string;keyVersion?:string;key?:string;
 firstMark?:{answer:string;at:number;day:string};finalAnswer?:string;
 confidence?:'sure'|'unsure'|'guess';helpAt?:number|null;
};

type FinishedEncounter=TopicEncounter&{finishedAt:number;finishedDay:string};
type MissingEvidence='key'|'mark'|'help'|'answer';
type Evaluation={success:boolean}|{missing:MissingEvidence};
type Evidence={question:TopicQuestion;attempt:FinishedEncounter;evaluation:Evaluation};
type VerifiedEvidence=Evidence&{evaluation:{success:boolean}};
type Completion={stage:1|2|3;day:string;at:number;attemptId:string};

const sourceKey=(q:SourceQuestion)=>JSON.stringify([q.sourceId,q.sourceVersion,q.questionId]);
const encounterTime=(a:FinishedEncounter)=>{
 const at=a.firstMark?.at;
 return at!==undefined&&at>=a.startedAt&&at<=a.finishedAt?at:a.startedAt;
};

function finishedPersonal(a:TopicEncounter):a is FinishedEncounter{
 return a.kind==='personal'&&!!a.attemptId&&Number.isFinite(a.startedAt)&&
  typeof a.finishedAt==='number'&&Number.isFinite(a.finishedAt)&&a.finishedAt>=a.startedAt&&validDay(a.finishedDay);
}

function evaluate(question:TopicQuestion,attempt:FinishedEncounter):Evaluation{
 const mark=attempt.firstMark;
 if(attempt.keyVersion!==question.keyVersion||attempt.key!==question.key)return {missing:'key'};
 if(!mark||!Number.isFinite(mark.at)||mark.at<attempt.startedAt||mark.at>attempt.finishedAt||
    !validDay(mark.day)||mark.day>attempt.finishedDay||!question.options.includes(mark.answer))return {missing:'mark'};
 // An evidenced mistake stays in the window even if the final answer was corrected.
 if(mark.answer!==question.key||attempt.confidence==='guess'||attempt.confidence==='unsure')return {success:false};
 const help=attempt.helpAt;
 if(help!==null){
  if(help===undefined||!Number.isFinite(help)||help<attempt.startedAt||help>attempt.finishedAt)return {missing:'help'};
  if(help<=mark.at)return {success:false};
 }
 if(attempt.confidence!=='sure'||!attempt.finalAnswer||!question.options.includes(attempt.finalAnswer))return {missing:'answer'};
 return {success:attempt.finalAnswer===question.key};
}

export function assessTopic(topicId:string,questions:readonly TopicQuestion[],encounters:readonly TopicEncounter[]){
 const manifest=new Map<string,TopicQuestion|null>();
 for(const q of questions){
  if(!q.topicId||q.verification!=='verified'||!q.sourceId||!q.sourceVersion||!q.questionId||!q.familyId||
     !q.keyVersion||!q.key.trim()||!topicStages[q.stage-1]||q.options.length<2||!q.options.includes(q.key)||
     q.options.some(option=>!option.trim())||new Set(q.options).size!==q.options.length)continue;
  const key=sourceKey(q);
  const existing=manifest.get(key);
  if(existing===undefined)manifest.set(key,q);
  else if(existing&&!equal(existing,q))manifest.set(key,null);
 }
 const families=new Map<string,Evidence>();
 const chronological=encounters.filter(finishedPersonal).sort((a,b)=>
  encounterTime(a)-encounterTime(b)||
  a.startedAt-b.startedAt||a.attemptId.localeCompare(b.attemptId)||a.questionId.localeCompare(b.questionId));
 for(const attempt of chronological){
  const question=manifest.get(sourceKey(attempt));
  if(!question||question.topicId!==topicId||families.has(question.familyId))continue;
  families.set(question.familyId,{question,attempt,evaluation:evaluate(question,attempt)});
 }
 const sessions=new Map<string,VerifiedEvidence[]>();
 const missing:Record<MissingEvidence,number>={key:0,mark:0,help:0,answer:0};
 const verified:VerifiedEvidence[]=[];
 for(const row of families.values()){
  if('missing' in row.evaluation)missing[row.evaluation.missing]++;
  else verified.push({...row,evaluation:row.evaluation});
 }
 for(const row of [...verified].sort((a,b)=>a.attempt.finishedAt-b.attempt.finishedAt||a.attempt.attemptId.localeCompare(b.attempt.attemptId))){
  const {attemptId}=row.attempt;
  if(!sessions.has(attemptId))sessions.set(attemptId,[]);
  sessions.get(attemptId)!.push(row);
 }
 const completed:Completion[]=[];
 let window:VerifiedEvidence[]=[];
 for(const session of sessions.values()){
  const previous=completed.at(-1),stage=(completed.length+1) as Completion['stage'];
  const threshold=topicStages[stage-1],attempt=session[0].attempt;
  if(previous&&(attempt.startedAt<previous.at||completed.some(s=>s.attemptId===attempt.attemptId)))continue;
  const earliest=previous&&shiftCalendarDay(previous.day,threshold.delay);
  const newEvidence=session.filter(row=>row.question.stage===stage&&(!earliest||row.attempt.firstMark!.day>=earliest));
  window=[...window,...newEvidence].sort((a,b)=>a.attempt.firstMark!.at-b.attempt.firstMark!.at).slice(-threshold.families);
  if(window.length<threshold.families||window.filter(row=>row.evaluation.success).length<threshold.correct)continue;
  completed.push({stage,day:attempt.finishedDay,at:attempt.finishedAt,attemptId:attempt.attemptId});
  if(completed.length===topicStages.length)break;
  window=[];
 }
 return {completed,verifiedFamilies:verified.length,missing};
}

export type TopicAssessment=ReturnType<typeof assessTopic>;
