import {codeOf,localDay} from './learning';
import type {Attempt,Question} from './storage';

export type WeeklyGoalChange={week:string;days:number|null};
export type WeeklyGoal={version:1;changes:WeeklyGoalChange[]};

export const calendarDate=(day:string)=>new Date(day+'T12:00:00');
export function shiftCalendarDay(day:string,offset:number){
 const date=calendarDate(day);
 date.setDate(date.getDate()+offset);
 return localDay(date);
}

export function weekStart(day:string){
 return shiftCalendarDay(day,-((calendarDate(day).getDay()+6)%7));
}

export function weekDays(day:string){
 const monday=weekStart(day);
 return Array.from({length:7},(_,i)=>shiftCalendarDay(monday,i));
}

export function validDay(value:unknown):value is string{
 return typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&localDay(calendarDate(value))===value;
}

export function validWeeklyGoal(value:unknown):value is WeeklyGoal{
 const goal=value as WeeklyGoal|undefined;
 return goal?.version===1&&Array.isArray(goal.changes)&&goal.changes.length>0&&
  goal.changes.every((item,i)=>item&&validDay(item.week)&&weekStart(item.week)===item.week&&
   (i===0||goal.changes[i-1].week<item.week)&&
   (item.days===null||Number.isInteger(item.days)&&item.days>=1&&item.days<=7));
}

export function goalAt(goal:WeeklyGoal|undefined,week:string){
 const changes=goal?.changes??[];
 for(let i=changes.length-1;i>=0;i--)if(changes[i].week<=week)return changes[i].days;
 return null;
}

export function setWeeklyGoal(goal:WeeklyGoal|undefined,today:string,days:number|null):WeeklyGoal|undefined{
 const week=weekStart(today);
 if(!goal)return days===null?undefined:{version:1,changes:[{week,days}]};
 const next=shiftCalendarDay(week,7);
 if(goalAt(goal,next)===days)return goal;
 const changes=[...goal.changes.filter(change=>change.week!==next),{week:next,days}];
 return {version:1,changes:changes.sort((a,b)=>a.week.localeCompare(b.week))};
}

export function mergeWeeklyGoals(local:WeeklyGoal|undefined,incoming:WeeklyGoal|undefined):WeeklyGoal|undefined{
 if(!local||!incoming)return local??incoming;
 const weeks=new Map(incoming.changes.map(change=>[change.week,change]));
 for(const change of local.changes)weeks.set(change.week,change);
 return {version:1,changes:[...weeks.values()].sort((a,b)=>a.week.localeCompare(b.week))};
}

export function markedStudyAnswer(a:Attempt,q:Question){
 const answer=a.answers[q.id];
 return !!answer&&q.labels.includes(answer)&&codeOf(a,q)?.id!=='skip';
}

export function studyCalendar(attempts:Attempt[]){
 const dates=new Map<string,Attempt[]>();
 const studied=new Set<string>();
 let undated=false;
 let lastDatedTime=0,lastUndatedTime=0;
 let lastStudyDay:string|undefined;
 for(const attempt of attempts){
  if(!Number.isFinite(attempt.finished)||!attempt.finished)continue;
  const answered=attempt.bank.questions.some(q=>markedStudyAnswer(attempt,q));
  const day=attempt.reviewedDay;
  if(!validDay(day)){
   if(answered){undated=true;lastUndatedTime=Math.max(lastUndatedTime,attempt.finished!)}
   continue;
  }
  const entries=dates.get(day);
  if(entries)entries.push(attempt);
  else dates.set(day,[attempt]);
  if(answered){
   studied.add(day);
   lastDatedTime=Math.max(lastDatedTime,attempt.finished!);
   if(!lastStudyDay||day>lastStudyDay)lastStudyDay=day;
  }
 }
 return {dates,studied,undated,lastStudyDay:lastUndatedTime>=lastDatedTime?undefined:lastStudyDay};
}

export function studiedDaysInWeek(studied:ReadonlySet<string>,week:string,today:string){
 return weekDays(week).filter(day=>day<=today&&studied.has(day)).length;
}

export function weeklyStreak(studied:ReadonlySet<string>,goal:WeeklyGoal|undefined,today:string){
 const thisWeek=weekStart(today);
 let week=thisWeek;
 let count=0;
 const target=goalAt(goal,week);
 if(target!==null&&studiedDaysInWeek(studied,week,today)<target)week=shiftCalendarDay(week,-7);
 for(;;week=shiftCalendarDay(week,-7)){
  const needed=goalAt(goal,week);
  if(needed===null||studiedDaysInWeek(studied,week,today)<needed)return count;
  count++;
 }
}

export function weeklyProgressText(studied:ReadonlySet<string>,goal:WeeklyGoal|undefined,today:string){
 const week=weekStart(today);
 const count=studiedDaysInWeek(studied,week,today);
 const target=goalAt(goal,week);
 return `Bu hafta ${target===null?count:count+'/'+target} gün soru çözdün.`;
}
