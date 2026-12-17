import {codeOf,isOpen,outcome,reviewGroup} from './learning';
import type {Attempt,Question} from './storage';

export function feedbackMode(a:Pick<Attempt,'feedback'|'end'|'programId'|'taskId'|'dailyDay'|'checkOf'>){
 return a.feedback==='instant'&&a.end===null&&!a.programId&&!a.taskId&&!a.dailyDay&&!a.checkOf?'instant':'end';
}

export function verifiedKey(q:Question){
 return q.answer&&q.labels.includes(q.answer)?q.answer:undefined;
}

export function firstMarkedCorrect(a:Attempt,q:Question){
 const key=verifiedKey(q),mark=a.firstMarks?.[q.id];
 return !!(a.finished&&key&&mark?.answer===key&&a.answers[q.id]===key&&
  mark.at>=a.start&&mark.at<=a.finished&&codeOf(a,q)?.id!=='skip');
}

export function sessionSummary(a:Attempt,history:readonly Attempt[],archive:Record<string,string>){
 const practice=a.bank.questions.filter(q=>!archive[q.id]&&!a.reflections?.[q.id]?.pdfArchived&&
  (reviewGroup(a,q)>=0||a.reflections?.[q.id]?.understanding==='review'));
 const requested=a.bank.questions.filter(q=>isOpen(a,q,archive)&&a.reflections?.[q.id]?.understanding==='review').length;
 const improved=new Map<string,string>();
 for(const q of a.bank.questions){
  if(firstMarkedCorrect(a,q))improved.set(q.id,verifiedKey(q)!);
 }
 const recovered=new Set<string>();
 if(improved.size)for(const earlier of history){
  if(!earlier.finished||earlier.id===a.id||earlier.finished>a.start)continue;
  for(const q of earlier.bank.questions){
   if(improved.has(q.id)&&improved.get(q.id)===verifiedKey(q)&&outcome(earlier,q)==='Yanlış'&&codeOf(earlier,q)?.id!=='skip')recovered.add(q.id);
  }
 }
 return {practice,requested,recovered:recovered.size,answered:a.bank.questions.filter(q=>q.labels.includes(a.answers[q.id])&&codeOf(a,q)?.id!=='skip').length};
}
