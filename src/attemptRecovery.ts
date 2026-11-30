import type {Attempt} from './storage';

type State=Omit<Attempt,'bank'>;
type Entry={token:string;id:string;before:State;after:State};
const KEY='duayenpdf-study-pending-attempts';
const state=(a:Attempt):State=>{const {bank,...rest}=a;return rest};
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
function read():Entry[]{try{const entries=JSON.parse(sessionStorage.getItem(KEY)??'[]');return Array.isArray(entries)?entries:[]}catch{return []}}
function write(entries:Entry[]){try{if(entries.length)sessionStorage.setItem(KEY,JSON.stringify(entries));else sessionStorage.removeItem(KEY)}catch{/* IndexedDB remains the authoritative store if session storage is unavailable. */}}

// Only mutable attempt state is journaled; PDF/image data never enters sessionStorage.
export function rememberAttempt(before:Attempt|undefined,after:Attempt):string|undefined{
 if(!before||same(state(before),state(after)))return undefined;
 const token=crypto.randomUUID();
 write([...read(),{token,id:after.id,before:state(before),after:state(after)}]);
 return token;
}
export function forgetAttempt(token:string|undefined){if(token)write(read().filter(e=>e.token!==token))}
export function pendingAttempts(){return read()}
export function clearRecovered(entries:Entry[]){const tokens=new Set(entries.map(e=>e.token));write(read().filter(e=>!tokens.has(e.token)))}
export function recoverAttempts(attempts:Attempt[],entries:Entry[]){
 let conflicts=0;
 const result=attempts.map(a=>{
  const chain=entries.filter(e=>e.id===a.id);
  if(!chain.length)return a;
  const last=chain[chain.length-1];
  const current=state(a);
  if(same(current,last.after))return a;
  // A reload may interrupt any of the queued IndexedDB commits. Only replay
  // if the durable state is one of our own snapshots, never over another tab's edit.
  if(!chain.some(e=>same(current,e.before)||same(current,e.after))){conflicts++;return a}
  return {...last.after,bank:a.bank};
 });
 return {attempts:result,conflicts};
}
