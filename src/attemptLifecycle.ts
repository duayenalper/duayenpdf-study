import type {Attempt,Bank} from './storage';
import {localDay} from './learning';
import {feedbackMode} from './sessionFeedback';

type AttemptOptions=Pick<Attempt,'id'|'start'|'prompt'>&
 Partial<Pick<Attempt,'end'|'feedback'|'checkOf'|'programId'|'taskId'|'dailyDay'|'previousWrong'|'index'|'answers'|'ink'>>;

export function createAttempt(bank:Bank,options:AttemptOptions):Attempt{
 const attempt:Attempt={
  bank,index:0,end:null,feedback:'end',answers:{},flags:{},times:{},ink:{},checked:{},...options,
 };
 return {...attempt,feedback:feedbackMode(attempt)};
}

export function completeAttempt(attempt:Attempt,finished:number):Attempt{
 return {...attempt,finished,reviewedDay:attempt.reviewedDay??localDay(new Date(finished))};
}
