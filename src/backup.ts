import {validStudyIntent,type StudyIntentPreference} from './todayRecommendation';
import {mergeWeeklyGoals,validWeeklyGoal,type WeeklyGoal} from './studyCalendar';
import {normalizeActivity} from './activity';
import {validCoachQuestions,mergeCoachQuestions,type CoachQuestion} from './insights';
import {previewRevision} from './revision';
import {emptyPrograms,mergePrograms,validProgramData,type ProgramData} from './program';
import type {Attempt} from './storage';
import {validFocusSessions,type FocusSession} from './focusSessions';
import {mergeCourseRecords,validCourseRecords,type CourseRecords} from './course/progress';

export type Archive=Record<string,'archived'|'hidden'>;
export type PersonalData={attempts:Attempt[];archive:Archive;emojiPrompt:boolean;dailyGoal:number|null;weeklyGoal?:WeeklyGoal;studyIntent?:StudyIntentPreference;programs?:ProgramData;coachQuestions?:CoachQuestion[];focusSessions?:FocusSession[];course?:CourseRecords};
export type PersonalBackup=PersonalData&{kind:'duayen-personal-backup';version:4};

const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const str=(v:unknown):v is string=>typeof v==='string';
const num=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0;
const day=(v:unknown)=>str(v)&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const map=(v:unknown,check:(item:unknown)=>boolean)=>object(v)&&Object.values(v).every(check);
const strings=(v:unknown)=>Array.isArray(v)&&v.every(str);
const goal=(v:unknown)=>v===null||(num(v)&&Number.isInteger(v)&&v>=1&&v<=10000);

function validAttempt(v:unknown):v is Attempt{
 if(!object(v)||!str(v.id)||!object(v.bank)||!str(v.bank.id)||!str(v.bank.title)||!Array.isArray(v.bank.questions)||!v.bank.questions.length)return false;
 const questions=v.bank.questions;
 if(!questions.every(q=>object(q)&&str(q.id)&&str(q.section)&&num(q.number)&&Array.isArray(q.labels)&&q.labels.length>0&&q.labels.every(str)&&Array.isArray(q.images)&&q.images.length>0&&(q.accessibleText===undefined||str(q.accessibleText))&&q.images.every((i:unknown)=>str(i)&&i.startsWith('data:image/'))&&(q.answer===undefined||q.answer===''||str(q.answer)&&q.labels.includes(q.answer))))return false;
 const ids=new Set(questions.map(q=>q.id));
 if(ids.size!==questions.length||!num(v.index)||!Number.isInteger(v.index)||v.index>=questions.length||!num(v.start)||!(v.end===null||num(v.end))||!(v.finished===undefined||num(v.finished)))return false;
 if(!map(v.answers,str)||!map(v.flags,strings)||!map(v.times,num)||!map(v.ink,s=>Array.isArray(s)&&s.every(x=>object(x)&&(num(x.part)||x.part===-1)&&Array.isArray(x.points)&&x.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>typeof n==='number'&&Number.isFinite(n))))))return false;
 if(v.firstMarks!==undefined&&!map(v.firstMarks,m=>object(m)&&str(m.answer)&&num(m.at)&&m.at<=8640000000000000))return false;
 if(v.checkOf!==undefined&&!map(v.checkOf,str))return false;
 if(v.checked!==undefined&&!map(v.checked,x=>typeof x==='boolean'))return false;
 if(v.reflections!==undefined&&!map(v.reflections,x=>object(x)&&(x.understoodAt===undefined||(x.understanding==='understood'&&num(x.understoodAt)&&x.understoodAt<=8640000000000000))&&(x.pdfArchived===undefined||typeof x.pdfArchived==='boolean')&&(x.reason===undefined||['concept','attention','calculation','interpretation','time','other'].includes(String(x.reason)))&&(x.understanding===undefined||['understood','review'].includes(String(x.understanding)))))return false;
 if((v.programId!==undefined||v.taskId!==undefined)&&(!str(v.programId)||!str(v.taskId)))return false;
 if(v.dailyDay!==undefined&&!day(v.dailyDay))return false;
 if(v.reviewedDay!==undefined&&(!day(v.reviewedDay)||new Date(String(v.reviewedDay)+'T00:00:00Z').toString()==='Invalid Date'||new Date(String(v.reviewedDay)+'T00:00:00Z').toISOString().slice(0,10)!==v.reviewedDay))return false;
 if(v.previousWrong!==undefined&&!strings(v.previousWrong))return false;
 if(v.prompt!==undefined&&typeof v.prompt!=='boolean')return false;
 if(v.feedback!==undefined&&v.feedback!=='end'&&v.feedback!=='instant')return false;
 if(v.activity!==undefined&&!map(v.activity,r=>object(r)&&num(r.firstSeen)&&num(r.lastSeen)&&map(r.milliseconds,num)&&Object.keys(r.milliseconds as object).every(day)&&(r.answerDay===undefined||day(r.answerDay))&&(r.blankDay===undefined||day(r.blankDay))&&(r.days===undefined||map(r.days,s=>object(s)&&num(s.timestamp)&&['Doğru','Yanlış','Boş','Anahtar yok'].includes(String(s.result))&&(s.result==='Boş'?s.answer===undefined:str(s.answer)&&s.answer.length>0)&&(s.confidence===undefined||str(s.confidence)))&&Object.keys(r.days as object).every(day))))return false;
 return [v.answers,v.flags,v.times,v.ink,v.checked,v.firstMarks,v.checkOf,v.reflections,v.activity].every(m=>!m||Object.keys(m).every(id=>ids.has(id)));
}

export function normalizeAttempts(attempts:Attempt[]):Attempt[]{
 return attempts.map(a=>normalizeActivity(a.bank.questions.some(q=>q.answer==='')?{...a,bank:{...a.bank,questions:a.bank.questions.map(q=>q.answer===''?{...q,answer:undefined}:q)}}:a));
}
export function parseBackup(text:string):PersonalBackup{
 const v:unknown=JSON.parse(text);
 if(!object(v)||!((v.version===2&&v.kind===undefined)||((v.version===3||v.version===4)&&v.kind==='duayen-personal-backup'))||!Array.isArray(v.attempts)||!v.attempts.every(validAttempt)||new Set(v.attempts.map(a=>a.id)).size!==v.attempts.length||
 !map(v.archive,x=>x==='archived'||x==='hidden')||typeof v.emojiPrompt!=='boolean'||(v.version!==2&&!goal(v.dailyGoal))||(v.version===4&&!validProgramData(v.programs))||(v.coachQuestions!==undefined&&!validCoachQuestions(v.coachQuestions)))throw Error('Geçersiz veya desteklenmeyen kişisel yedek.');
 const focusSessions=v.focusSessions;
 if(focusSessions!==undefined&&(v.version!==4||!validFocusSessions(focusSessions)
  ||new Set(focusSessions.map(s=>s.id)).size!==focusSessions.length
  ||focusSessions.some(s=>!s.id||!num(s.startedAt)||!num(s.endedAt)||s.endedAt<s.startedAt
   ||!num(s.milliseconds)||!day(s.day)||(s.workMinutes!==undefined&&!num(s.workMinutes))
   ||(s.preset!==undefined&&!['25/5','50/10','custom'].includes(s.preset)))))throw Error('Geçersiz odak geçmişi.');
 const course=v.course;
 if(course!==undefined&&(v.version!==4||!validCourseRecords(course)))throw Error('Geçersiz fasikül geçmişi.');
 const studyIntent=v.studyIntent;
 if(studyIntent!==undefined&&(v.version!==4||!validStudyIntent(studyIntent)))throw Error('Geçersiz çalışma niyeti.');
 const weeklyGoal=v.weeklyGoal;
 if(weeklyGoal!==undefined&&(v.version!==4||!validWeeklyGoal(weeklyGoal)))throw Error('Geçersiz haftalık hedef geçmişi.');
 if(v.version===4&&v.coachQuestions!==undefined){
  const refs=new Map(v.attempts.map(a=>[a.id,new Set(a.bank.questions.map(q=>q.id))]));
  if(!(v.coachQuestions as CoachQuestion[]).every(x=>refs.get(x.attemptId)?.has(x.questionId)))throw Error('Kişisel yedekte koç sorusu referansı eksik.');
 }
 return {kind:'duayen-personal-backup',version:4,attempts:normalizeAttempts(v.attempts),archive:v.archive as Archive,emojiPrompt:v.emojiPrompt,dailyGoal:v.version===2?null:v.dailyGoal as number|null,...(weeklyGoal?{weeklyGoal}:{}),...(studyIntent?{studyIntent}:{}),...(focusSessions?{focusSessions}:{}),...(course?{course}:{}),programs:v.version===4?v.programs as ProgramData:emptyPrograms(),coachQuestions:v.version===4?(v.coachQuestions as CoachQuestion[]|undefined)??[]:[]};
}

export function makeBackup(data:PersonalData):PersonalBackup{return {kind:'duayen-personal-backup',version:4,...data,attempts:normalizeAttempts(data.attempts),programs:data.programs??emptyPrograms(),coachQuestions:data.coachQuestions??[]}}

export function mergeBackup(local:PersonalData,incoming:PersonalBackup){
 // Avoid mixing attempts/completions from a different program with the same identity.
 for(const p of incoming.programs?.received??[]){
  const revision=previewRevision(local.programs?.received.find(x=>x.id===p.id),p);
  if(revision.status==='conflict')throw Error('Yedek program çakışması: '+revision.reason);
 }
 const existing=new Set(local.attempts.map(a=>a.id));
 const added=incoming.attempts.filter(a=>!existing.has(a.id));
 // Local records win collisions, including differing copies of the same attempt.
 const fresh=local.attempts.length===0&&Object.keys(local.archive).length===0;
 const mergedAttempts=[...local.attempts,...added];
 const markers=mergeCoachQuestions(local.coachQuestions??[],incoming.coachQuestions??[]).map(x=>{
  const source=mergedAttempts.find(a=>a.id===x.attemptId&&a.bank.questions.some(q=>q.id===x.questionId))??mergedAttempts.find(a=>a.bank.questions.some(q=>q.id===x.questionId));
  if(!source)throw Error('Yedek koç sorusu referansı çakışıyor.');
  return source.id===x.attemptId?x:{...x,attemptId:source.id};
 });
 const knownQuestions=new Set(local.attempts.flatMap(a=>a.bank.questions.map(q=>q.id)));
 const incomingArchive=Object.fromEntries(Object.entries(incoming.archive).filter(([id])=>!knownQuestions.has(id)));
 const studyIntent=local.studyIntent??incoming.studyIntent;
 const weeklyGoal=mergeWeeklyGoals(local.weeklyGoal,incoming.weeklyGoal);
 const focusById=new Map((local.focusSessions??[]).map(row=>[row.id,row]));
 for(const row of incoming.focusSessions??[])if(!focusById.has(row.id))focusById.set(row.id,row);
 const focusSessions=local.focusSessions||incoming.focusSessions?[...focusById.values()]:undefined;
 const course=mergeCourseRecords(local.course,incoming.course);
 return {data:{...(focusSessions?{focusSessions}:{}),...(course?{course}:{}),...(weeklyGoal?{weeklyGoal}:{}),...(studyIntent?{studyIntent}:{}),attempts:mergedAttempts,archive:{...incomingArchive,...local.archive},emojiPrompt:fresh?incoming.emojiPrompt:local.emojiPrompt,dailyGoal:fresh&&local.dailyGoal===null?incoming.dailyGoal:local.dailyGoal,programs:mergePrograms(local.programs??emptyPrograms(),incoming.programs??emptyPrograms()),coachQuestions:markers},added:added.length,skipped:incoming.attempts.length-added.length};
}
