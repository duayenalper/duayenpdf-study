import type {Archive} from './backup';
import {trackQuestion} from './activity';
import {dailyReviewOptions,sameDailySelection} from './dailyReview';
import {latestQuestions,localDay,outcome,type Entry} from './learning';
import {buildReviewSchedule,dailySession} from './spacedRepetition';
import {mutateMany,uid,type Attempt} from './storage';
import {studyCalendar} from './studyCalendar';

export function openDailyReview(options:{day:string;shown:Entry[];size:'normal'|'short';title:string;prompt:boolean}){
 return mutateMany(['attempts','archive'],values=>{
  const attempts=(values.attempts as Attempt[]|undefined)??[];
  const archive=(values.archive as Archive|undefined)??{};
  const now=Date.now(),day=localDay(new Date(now));
  const existing=dailySession(attempts,day);
  const current={attempts,archive,attempt:existing};
  if(existing||day!==options.day)return {values:{},result:current};

  const entries=latestQuestions(attempts),schedule=buildReviewSchedule(attempts);
  const selected=dailyReviewOptions(day,studyCalendar(attempts).lastStudyDay,entries,archive,schedule)[options.size];
  if(!selected.length||!sameDailySelection(options.shown,selected))return {values:{},result:current};

  const bank={id:uid(),title:options.title,questions:selected.map(({q})=>q)};
  const attempt=trackQuestion({
   id:uid(),bank,index:0,start:now,end:null,feedback:'end',prompt:options.prompt,
   answers:{},flags:{},times:{},ink:{},checked:{},dailyDay:day,
   previousWrong:selected.filter(({a,q})=>outcome(a,q)==='Yanlış').map(({q})=>q.id)
  },bank.questions[0].id,now);
  const next=[attempt,...attempts];
  return {values:{attempts:next},result:{attempts:next,archive,attempt}};
 });
}
