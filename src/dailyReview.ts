import type {Archive} from './backup';
import {dailyQuestions,dailyRank,type Entry} from './learning';
import {buildReviewSchedule,dueReviews} from './spacedRepetition';
import {shiftCalendarDay} from './studyCalendar';

export function dailyReviewOptions(
 day:string,lastStudyDay:string|undefined,entries:Entry[],archive:Archive,
 schedule:ReturnType<typeof buildReviewSchedule>
){
 const normal=dailyQuestions(dueReviews(entries,archive,schedule,day),archive);
 const short=lastStudyDay&&lastStudyDay<=shiftCalendarDay(day,-3)?normal.slice(0,3):[];
 return {normal,short};
}

export function sameDailySelection(shown:Entry[],current:Entry[]){
 return shown.length===current.length&&shown.every(({a,q},index)=>{
  const latest=current[index];
  return a.id===latest.a.id&&q.id===latest.q.id&&q.answer===latest.q.answer&&dailyRank(shown[index])===dailyRank(latest)&&
   q.labels.length===latest.q.labels.length&&q.labels.every((label,i)=>label===latest.q.labels[i])&&
   q.images.length===latest.q.images.length&&q.images.every((image,i)=>image===latest.q.images[i]);
 });
}
