import type {Attempt} from './storage';
import type {Program,Task,Completion} from './program';

export function taskProgress(p:Program,t:Task,attempts:Attempt[],completions:Completion[]){
 const linked=attempts.filter(a=>a.programId===p.id&&a.taskId===t.id);
 const allowed=new Set(t.questionIds??[]);
 const count=new Set(linked.flatMap(a=>a.bank.questions.filter(q=>allowed.has(q.id)&&!!a.answers[q.id]).map(q=>q.id))).size;
 const done=t.kind==='questions'?t.target>0&&count>=t.target:completions.some(c=>c.programId===p.id&&c.taskId===t.id);
 return {count,done,started:done||linked.length>0};
}
