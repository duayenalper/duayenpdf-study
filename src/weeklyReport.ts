import {codeOf,explicitBlank,localDay,type Entry} from './learning';
import {verification} from './learningChecks';
import {historyIndex} from './questionHistory';
import {feedbackMode,firstMarkedCorrect,verifiedKey} from './sessionFeedback';
import type {Attempt,Question} from './storage';
import {goalAt,markedStudyAnswer,shiftCalendarDay,studyCalendar,weekStart,type WeeklyGoal} from './studyCalendar';

type Calendar=ReturnType<typeof studyCalendar>;
type Range={week:string;lastDay:string;cutoff?:number;clock?:string;matchClock?:boolean;comparable:boolean};
type DatedAttempt={a:Attempt;day:string};
const sampleMinimum=10;

function ranges(week:string,now:number):{selected:Range;previous:Range}{
 const current=new Date(now),today=localDay(current),thisWeek=weekStart(today),previousWeek=shiftCalendarDay(week,-7);
 if(week!==thisWeek)return {
  selected:{week,lastDay:shiftCalendarDay(week,6),comparable:true},
  previous:{week:previousWeek,lastDay:shiftCalendarDay(previousWeek,6),comparable:true}
 };
 const time=current.toTimeString().slice(0,8),ms=current.getMilliseconds();
 const previousDay=shiftCalendarDay(today,-7),previous=new Date(previousDay+'T'+time);
 previous.setMilliseconds(ms);
 return {
  selected:{week,lastDay:today,cutoff:now,clock:time.slice(0,5),comparable:true},
  previous:{week:previousWeek,lastDay:previousDay,cutoff:previous.getTime(),clock:time.slice(0,5),matchClock:true,
   comparable:localDay(previous)===previousDay&&previous.toTimeString().slice(0,8)===time}
 };
}

function through(rows:DatedAttempt[],range:Range){
 // Stored civil dates stay authoritative after moving a backup to another zone.
 // A cutoff-day entry whose clock cannot be aligned is kept out of a partial comparison.
 return rows.filter(row=>row.day<range.lastDay||(row.day===range.lastDay&&
  (range.cutoff===undefined||((!range.matchClock||localDay(new Date(row.a.finished!))===row.day)&&row.a.finished!<=range.cutoff))));
}

function scope(a:Attempt,q:Question,key:string){
 const kind=a.dailyDay?'daily':a.checkOf?'check':a.programId&&a.taskId?'program':typeof a.end==='number'?'timed':a.feedback?feedbackMode(a):undefined;
 return kind?JSON.stringify([kind,q.id,key,q.labels]):undefined;
}

function measures(rows:DatedAttempt[],target:number|null){
 const questions=new Set<string>(),days=new Set<string>(),scopes=new Set<string>();
 let completeScope=true,marked=0,blank=0,unkeyed=0,correct=0,wrong=0,uncertain=0,sure=0;
 for(const {a,day} of rows){
  const seen=new Set<string>();
  for(const q of a.bank.questions){
   if(seen.has(q.id))continue;
   seen.add(q.id);
   if(!markedStudyAnswer(a,q)){
    if(explicitBlank(a,q))blank++;
    continue;
   }
   questions.add(q.id);days.add(day);marked++;
   const key=verifiedKey(q),confidence=codeOf(a,q)?.id;
   if(!key){unkeyed++;continue}
   const signature=scope(a,q,key);
   if(signature)scopes.add(signature);
   else completeScope=false;
   if(a.answers[q.id]!==key){wrong++;continue}
   correct++;
   if(confidence==='sure')sure++;
   if(confidence==='unsure'||confidence==='guess')uncertain++;
  }
 }
 return {days:days.size,target,marked,unique:questions.size,blank,unkeyed,correct,wrong,keyed:correct+wrong,uncertain,sure,scopes,completeScope};
}

function datedProof(history:DatedAttempt[],selected:DatedAttempt[]){
 if(!selected.length)return {recovered:0,delayed:0};
 const selectedIds=new Set(selected.map(row=>row.a.id));
 const index=historyIndex(history.map(row=>row.a));
 let recovered=0,delayed=0;
 for(const entries of index.values()){
  const checks=entries.filter(({a,q})=>selectedIds.has(a.id)&&markedStudyAnswer(a,q)&&!!verifiedKey(q))
   .sort((a,b)=>a.a.start-b.a.start||a.a.id.localeCompare(b.a.id));
  if(!checks.length)continue;
  const earliestWrong=new Map<string,number>();
  const declarations:{entry:Entry;at:number;ready:number}[]=[];
  for(const entry of entries){
   const {a,q}=entry,key=verifiedKey(q),reflection=a.reflections?.[q.id],at=reflection?.understoodAt;
   if(key&&markedStudyAnswer(a,q)&&a.answers[q.id]!==key)earliestWrong.set(key,Math.min(earliestWrong.get(key)??Infinity,a.finished!));
   if(key&&reflection?.understanding==='understood'&&at!==undefined&&Number.isFinite(at)&&
      localDay(new Date(a.finished!))===a.reviewedDay)declarations.push({entry,at,ready:Math.max(at,a.finished!)});
  }
  declarations.sort((a,b)=>a.ready-b.ready||a.at-b.at||a.entry.a.id.localeCompare(b.entry.a.id));
  let prior:typeof declarations[number]|undefined,i=0,regained=false;
  let last:Entry|undefined,lastState:string|undefined;
  for(const check of checks){
   const {a,q}=check,key=verifiedKey(q)!;
   if(firstMarkedCorrect(a,q)&&(earliestWrong.get(key)??Infinity)<=a.start)regained=true;
   while(i<declarations.length&&declarations[i].ready<=a.start){
    const next=declarations[i++];
    if(!prior||next.at>prior.at)prior=next;
   }
   if(!prior||prior.entry.a.id===a.id||localDay(new Date(a.finished!))!==a.reviewedDay)continue;
   const state=verification(prior.entry,check);
   if(state==='Doğrulanamıyor')continue;
   if(!last||a.finished!>last.a.finished!||(a.finished===last.a.finished&&a.id>last.a.id)){
    last=check;lastState=state;
   }
  }
  if(regained)recovered++;
  if(lastState==='Gecikmeli tekrarda doğru')delayed++;
 }
 return {recovered,delayed};
}

function records(rows:DatedAttempt[],goal:WeeklyGoal|undefined){
 const weeks=new Map<string,Set<string>>();
 const studied=new Set(rows.filter(({a})=>a.bank.questions.some(q=>markedStudyAnswer(a,q))).map(row=>row.day));
 for(const day of studied){
  const week=weekStart(day);
  if(!weeks.has(week))weeks.set(week,new Set());
  weeks.get(week)!.add(day);
 }
 let bestDays=0,bestStreak=0,streak=0,last='';
 for(const week of [...weeks.keys()].sort()){
  const days=weeks.get(week)!.size,target=goalAt(goal,week);
  bestDays=Math.max(bestDays,days);
  streak=target!==null&&days>=target?(last&&shiftCalendarDay(last,7)===week?streak+1:1):0;
  bestStreak=Math.max(bestStreak,streak);
  last=week;
 }
 return {bestDays,bestStreak};
}

export function weeklyReport(calendar:Calendar,goal:WeeklyGoal|undefined,week:string,now:number){
 const {selected,previous}=ranges(week,now);
 const seen=new Set<string>(),dated:DatedAttempt[]=[];
 for(const [day,attempts] of calendar.dates)for(const a of attempts){
  if(!a.finished||a.finished>now||seen.has(a.id))continue;
  seen.add(a.id);dated.push({a,day});
 }
 const history=through(dated,selected);
 const current=history.filter(row=>row.day>=selected.week);
 const selectedMetrics=measures(current,goalAt(goal,selected.week));
 const previousMetrics=measures(through(dated,previous).filter(row=>row.day>=previous.week),goalAt(goal,previous.week));
 const uncertainCutoff=[selected,previous].some(range=>!range.comparable||range.cutoff!==undefined&&dated.some(row=>
  row.day===range.lastDay&&localDay(new Date(row.a.finished!))!==row.day&&row.a.bank.questions.some(q=>markedStudyAnswer(row.a,q))));
 const enough=selectedMetrics.keyed>=sampleMinimum&&previousMetrics.keyed>=sampleMinimum;
 const sameScope=selectedMetrics.completeScope&&previousMetrics.completeScope&&selectedMetrics.scopes.size===previousMetrics.scopes.size&&
  [...selectedMetrics.scopes].every(key=>previousMetrics.scopes.has(key));
 const comparison=uncertainCutoff?'time':!enough?'sample':!sameScope?'scope':'comparable';
 return {selected,previous,selectedMetrics,previousMetrics,comparison,undated:calendar.undated,
  ...datedProof(history,current),...records(history,goal)};
}
