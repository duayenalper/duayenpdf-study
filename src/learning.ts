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
export function outcome(a:Attempt,q:Question){const answer=a.answers[q.id];return !answer?'Boş':!q.answer?'Anahtar yok':answer===q.answer?'Doğru':'Yanlış'}
export function priority(a:Attempt,q:Question){const c=codeOf(a,q)?.id;return c==='skip'?0:c==='time'?1:c==='unsure'?2:c==='guess'?3:c==='unknown'?4:c==='sure'?6:!a.answers[q.id]?0:5}
export type Entry={a:Attempt,q:Question};
export function latestQuestions(attempts:Attempt[]):Entry[]{const seen=new Set<string>();return attempts.filter(a=>a.finished).sort((a,b)=>b.finished!-a.finished!||b.id.localeCompare(a.id)).flatMap(a=>a.bank.questions.flatMap(q=>{if(seen.has(q.id))return [];seen.add(q.id);return [{a,q}]}))}

export const smartFilters=['Eminim ama yanlış','Tahmin ettim ama doğru'] as const;

export function matchesFilter({a,q}:Entry,filter:string){
 const result=outcome(a,q), confidence=codeOf(a,q)?.id;
 if(filter===smartFilters[0])return result==='Yanlış'&&confidence==='sure';
 if(filter===smartFilters[1])return result==='Doğru'&&confidence==='guess';
 return filter==='Tümü'||result===filter||confidence===filter;
}

function dailyRank(entry:Entry){
 const {a,q}=entry, result=outcome(a,q), confidence=codeOf(a,q)?.id;
 if(result==='Yanlış')return confidence==='sure'?0:confidence==='unsure'?1:2;
 if(result==='Doğru'&&confidence==='guess')return 3;
 if(result==='Boş')return 4;
 if(result==='Doğru'&&confidence==='unsure')return 5;
 return Infinity;
}

export function dailyQuestions(entries:Entry[],archive:Record<string,string>){
 return entries.filter(e=>!archive[e.q.id]&&Number.isFinite(dailyRank(e)))
  .sort((a,b)=>dailyRank(a)-dailyRank(b)).slice(0,5);
}

export function localDay(date:Date){
 return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
