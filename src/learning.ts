import type {Attempt,Question} from './storage';
export const codes=[
 {id:'sure',emoji:'✅',label:'Eminim',answered:true},
 {id:'unsure',emoji:'🤔',label:'Kararsızım',answered:true},
 {id:'guess',emoji:'🎲',label:'Tahmin ettim',answered:true},
 {id:'time',emoji:'⏳',label:'Zaman lazım',answered:false},
 {id:'unknown',emoji:'❓',label:'Bilmiyorum',answered:false},
 {id:'skip',emoji:'⏭️',label:'Atladım',answered:false}
] as const;
export type Code=typeof codes[number]['id'];
export const legacy:Record<string,Code>={'Hallettim':'sure','Favori':'unsure','Direkt geç':'skip','Fikrim yok':'unknown','Zaman alır':'time'};
export const codeOf=(a:Attempt,q:Question)=>codes.find(c=>c.id===(legacy[a.flags[q.id]?.[0]]||a.flags[q.id]?.[0]));
type AnswerGrade='Anahtar yok'|'Doğru'|'Yanlış';
let gradeAnswer:(answer:string,key?:string)=>AnswerGrade=(answer,key)=>!key?'Anahtar yok':answer===key?'Doğru':'Yanlış';
export function setAnswerGrader(grader:typeof gradeAnswer){gradeAnswer=grader}
export function answerResult(answer:string,key?:string){
 return gradeAnswer(answer,key);
}
// Absence of an answer alone is not evidence of an intentional blank.
export function outcome(a:Attempt,q:Question){
 const answer=a.answers[q.id];
 if(answer)return answerResult(answer,q.answer);
 const code=codeOf(a,q)?.id;
 if(code==='skip')return 'Atlandı';
 if(answer===''||code==='time'||code==='unknown')return 'Boş';
 return a.activity?.[q.id]||a.times[q.id]?'Yanıtlanmadı':'Kayıt yok';
}
// Result screens group unmarked answers as blanks. The review pool uses the original outcome.
export function displayGrade(a:Attempt,q:Question){
 if(!a.answers[q.id])return 'Boş';
 const result=outcome(a,q);
 return result==='Anahtar yok'?'Anahtarsız':result;
}
export const explicitBlank=(a:Attempt,q:Question)=>outcome(a,q)==='Boş';
export const submitted=(a:Attempt,q:Question)=>!!a.answers[q.id]||explicitBlank(a,q);
export function reviewGroup(a:Attempt,q:Question){
 const result=outcome(a,q),code=codeOf(a,q)?.id;
 return result==='Yanlış'?0:result==='Boş'?1:result==='Doğru'&&(code==='guess'||code==='unsure')?2:-1;
}
export function isOpen(a:Attempt,q:Question,archive:Record<string,string>){
 const r=a.reflections?.[q.id];
 return !archive[q.id]&&!r?.pdfArchived&&r?.understanding!=='understood';
}
export function priority(a:Attempt,q:Question){const c=codeOf(a,q)?.id;return c==='skip'?0:c==='time'?1:c==='unsure'?2:c==='guess'?3:c==='unknown'?4:c==='sure'?6:!a.answers[q.id]?0:5}
export type Entry={a:Attempt,q:Question};
export function latestQuestions(attempts:Attempt[]):Entry[]{const seen=new Set<string>();return attempts.filter(a=>a.finished).sort((a,b)=>b.finished!-a.finished!||b.id.localeCompare(a.id)).flatMap(a=>a.bank.questions.flatMap(q=>{if(!submitted(a,q)||seen.has(q.id))return [];seen.add(q.id);return [{a,q}]}))}

export const smartFilters=['Eminim ama yanlış','Tahmin ettim ama doğru'] as const;

export function matchesFilter({a,q}:Entry,filter:string){
 const result=outcome(a,q), confidence=codeOf(a,q)?.id;
 if(filter===smartFilters[0])return result==='Yanlış'&&confidence==='sure';
 if(filter===smartFilters[1])return result==='Doğru'&&confidence==='guess';
 return filter==='Tümü'||result===filter||confidence===filter;
}

export function dailyRank({a,q}:Entry){
 const result=outcome(a,q), confidence=codeOf(a,q)?.id;
 if(result==='Yanlış')return confidence==='sure'?0:confidence==='unsure'||confidence==='guess'?1:2;
 if(result==='Boş')return 3;
 if(result==='Doğru'&&confidence==='guess')return 4;
 if(result==='Doğru'&&confidence==='unsure')return 5;
 return Infinity;
}

// Preserve the due-date order from dueReviews. Confident successes stay
// in the calendar for inspection only, never in the automatic set.
export function dailyQuestions(due:Entry[],archive:Record<string,string>){
 return due.filter(e=>isOpen(e.a,e.q,archive)&&Number.isFinite(dailyRank(e))).slice(0,5);
}

export function dailyBreakdown(entries:Entry[]){
 const counts=[0,0,0];
 for(const {a,q} of entries)counts[reviewGroup(a,q)]++;
 return [entries.length+' soru',...['yanlış','boş','şüpheli doğru'].map((label,i)=>
  counts[i]?counts[i]+' '+label:'')].filter(Boolean).join(' · ');
}

export function localDay(date:Date){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}

export type Row={a:Attempt;q:Question;id:string;group:number;origin?:string;originId?:string;older?:boolean;day:string;current:boolean}
export function records(attempts:Attempt[],archive:Record<string,string>){
 const rows:Row[]=[]
 const origins=new Map<string,Attempt['bank']>()
 const ordered=attempts.filter(a=>a.finished).sort((a,b)=>b.finished!-a.finished!||b.id.localeCompare(a.id))
 for(const a of ordered)for(const q of a.bank.questions)if(!a.dailyDay&&!a.checkOf&&a.bank.title!=='Defterim')origins.set(q.id,a.bank)
 const seen=new Set<string>()
 for(const a of ordered)for(const q of a.bank.questions){
  if(!submitted(a,q))continue
  const fresh=!seen.has(q.id)
  seen.add(q.id)
  const group=reviewGroup(a,q)
  if(group<0||archive[q.id]==='hidden')continue
  rows.push({a,q,id:a.id+'/'+q.id,day:localDay(new Date(a.finished!)),group,origin:origins.get(q.id)?.title,originId:origins.get(q.id)?.id,older:!fresh,current:fresh&&isOpen(a,q,archive)})
 }
 return rows.sort((x,y)=>y.a.finished!-x.a.finished!)
}
