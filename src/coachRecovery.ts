import {validCoachQuestions,type CoachQuestion} from './insights';
import {equal} from './storageCodec';

type Entry={token:string;before?:CoachQuestion;after:CoachQuestion};
const KEY='duayenpdf-study-pending-coach';
export function pendingCoachChanges():Entry[]{
 try{
  const rows=JSON.parse(sessionStorage.getItem(KEY)??'[]');
  return Array.isArray(rows)?rows.filter(e=>e&&typeof e.token==='string'&&validCoachQuestions([e.after])&&
   (e.before===undefined||(validCoachQuestions([e.before])&&e.before.questionId===e.after.questionId))):[];
 }catch{return []}
}
function write(rows:Entry[]){
 try{if(rows.length)sessionStorage.setItem(KEY,JSON.stringify(rows));else sessionStorage.removeItem(KEY)}
 catch{/* IndexedDB is still the durable source. */}
}
export function rememberCoachChange(before:CoachQuestion[],after:CoachQuestion[]):string|undefined{
 const previous=new Map(before.map(row=>[row.questionId,row]));
 const changed=after.filter(row=>!equal(previous.get(row.questionId),row));
 if(!changed.length)return;
 const token=crypto.randomUUID();
 write([...pendingCoachChanges(),...changed.map(row=>({token,before:previous.get(row.questionId),after:row}))]);
 return token;
}
export function forgetCoachChanges(tokens:(string|undefined)[]){
 const ids=new Set(tokens);
 write(pendingCoachChanges().filter(e=>!ids.has(e.token)));
}
export function recoverCoachChanges(stored:CoachQuestion[],entries:Entry[],canLink:(row:CoachQuestion)=>boolean){
 const merged=new Map(stored.map(row=>[row.questionId,row]));
 const groups=new Map<string,Entry[]>();
 for(const e of entries){const id=e.after.questionId;const rows=groups.get(id)??[];rows.push(e);groups.set(id,rows)}
 let conflicts=0;
 for(const [id,rows] of groups){
  const current=merged.get(id),latest=rows[rows.length-1].after;
  if(equal(current,latest))continue;
  if(!canLink(latest)||!rows.some(e=>equal(current,e.before)||equal(current,e.after))){conflicts++;continue}
  merged.set(id,latest);
 }
 return {items:[...merged.values()],conflicts};
}
