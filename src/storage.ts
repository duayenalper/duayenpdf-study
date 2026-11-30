import type {QuestionActivity} from './activity';
export type Region={page:number,x:number,y:number,w:number,h:number,number?:number,test?:string};
export type Question={id:string,section:string,number:number,sourceNumber?:number,sourceTest?:string,labels:string[],images:string[],regions?:Region[],answer?:string,objective?:string,solution?:string};
export type Bank={id:string,title:string,questions:Question[]};
export type Point=[number,number];
export type Stroke={part:number,points:Point[]};
export type Attempt={id:string,bank:Bank,index:number,answers:Record<string,string>,ink:Record<string,Stroke[]>,flags:Record<string,string[]>,times:Record<string,number>,start:number,end:number|null,finished?:number,reviewedDay?:string,feedback?:'instant'|'end',prompt?:boolean,checked?:Record<string,boolean>,programId?:string,taskId?:string,dailyDay?:string,previousWrong?:string[],activity?:Record<string,QuestionActivity>};
export const uid=()=>crypto.randomUUID();
const db=new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study',1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
// Read one consistent snapshot or update it inside a single IndexedDB transaction.
// The callback must be synchronous so the transaction never goes inactive.
export async function readMany(keys:string[]):Promise<Record<string,unknown>>{
 const d=await db;
 return new Promise((resolve,reject)=>{
  const tx=d.transaction('data','readonly'),store=tx.objectStore('data'),values:Record<string,unknown>={};
  for(const key of keys){const r=store.get(key);r.onsuccess=()=>{values[key]=r.result}}
  tx.oncomplete=()=>resolve(values);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
 });
}
export async function read<T>(key:string):Promise<T|undefined>{return (await readMany([key]))[key] as T|undefined}
export async function mutateMany<R>(keys:string[],update:(current:Record<string,unknown>)=>{values:Record<string,unknown>;result:R}):Promise<R>{
 const d=await db;
 return new Promise((resolve,reject)=>{
  const tx=d.transaction('data','readwrite'),store=tx.objectStore('data'),current:Record<string,unknown>={};
  let remaining=keys.length,result:R,failure:unknown;
  const apply=()=>{try{const changed=update(current);result=changed.result;for(const [key,value] of Object.entries(changed.values))store.put(value,key)}catch(e){failure=e;tx.abort()}};
  tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(failure??tx.error);tx.onabort=()=>reject(failure??tx.error??Error('Kayıt işlemi iptal edildi.'));
  if(!remaining)apply();else for(const key of keys){const request=store.get(key);request.onsuccess=()=>{current[key]=request.result;if(!--remaining)apply()}}
 });
}
export function mutate<T>(key:string,update:(current:T|undefined)=>T):Promise<T>{
 return mutateMany([key],current=>{const next=update(current[key] as T|undefined);return {values:{[key]:next},result:next}});
}
export async function saveMany(values:Record<string,unknown>){await mutateMany([],()=>({values,result:undefined}))}
export const save=(key:string,value:unknown)=>saveMany({[key]:value});
export function download(data:Blob,name:string){const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
