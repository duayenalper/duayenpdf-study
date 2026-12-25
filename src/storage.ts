import type {QuestionActivity} from './activity';
export type Region={page:number,x:number,y:number,w:number,h:number,number?:number,test?:string,shared?:true,choiceCount?:4|5};
export type Question={id:string,section:string,number:number,sourceNumber?:number,sourceTest?:string,labels:string[],images:string[],accessibleText?:string,regions?:Region[],answer?:string,objective?:string,solution?:string};
export type Bank={id:string,title:string,questions:Question[]};
export type Point=[number,number];
export type Stroke={part:number,points:Point[]};
export type ReflectionReason='concept'|'attention'|'calculation'|'interpretation'|'time'|'other';
export type QuestionReflection={understoodAt?:number;reason?:ReflectionReason;pdfArchived?:boolean;understanding?:'understood'|'review'};
export type Attempt={
 firstMarks?:Record<string,{answer:string;at:number}>
 checkOf?:Record<string,string>
 id:string,bank:Bank,index:number,answers:Record<string,string>,ink:Record<string,Stroke[]>,flags:Record<string,string[]>,times:Record<string,number>,start:number,end:number|null,finished?:number,reviewedDay?:string,feedback?:'instant'|'end',prompt?:boolean,checked?:Record<string,boolean>,reflections?:Record<string,QuestionReflection>,programId?:string,taskId?:string,dailyDay?:string,previousWrong?:string[],activity?:Record<string,QuestionActivity>};
export const uid=()=>crypto.randomUUID();
import {INDEX,PROGRAMS,equal,fingerprint,stableJson,withoutBank,sameAttempt,type AttemptIndex,type StoredAttempt,type StoredProgram,type StoredPrograms} from './storageCodec';
import type {Program,ProgramData} from './program';
import {patchAttempt,ConcurrentEditError} from './dataMerge';

const stores=['data','attempts','banks','media'] as const;
type Store=typeof stores[number];
const db=new Promise<IDBDatabase>((resolve,reject)=>{
 const r=indexedDB.open('duayenpdf-study',2);let blocked=false;
 r.onupgradeneeded=()=>{for(const name of stores)if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name)};
 r.onblocked=()=>{blocked=true;reject(Error('Yerel veri güncellemesi için uygulamanın eski sekmelerini kapatıp yeniden açın.'))};
 r.onsuccess=()=>{if(blocked){r.result.close();return}r.result.onversionchange=()=>r.result.close();resolve(r.result)};
 r.onerror=()=>reject(r.error);
});
const attemptCache=new Map<string,{rev:string;attempt:Attempt}>();
const bankCache=new Map<string,Bank>(),mediaCache=new Map<string,string>(),bankRefs=new WeakMap<Bank,string>();
function request<T>(r:IDBRequest<T>):Promise<T>{return new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}

class Context{
 attempts=new Map<string,{rev:string;attempt:Attempt}>();
 banks=new Map<string,Bank>();media=new Map<string,string>();refs=new Map<Bank,string>();
 constructor(private tx:IDBTransaction){}
 get<T>(store:Store,key:string):Promise<T|undefined>{return request(this.tx.objectStore(store).get(key))}
 put(store:Store,key:string,value:unknown){this.tx.objectStore(store).put(value,key)}
 remove(store:Store,key:string){this.tx.objectStore(store).delete(key)}
 commit(){for(const [k,v] of this.attempts)attemptCache.set(k,v);for(const [k,v] of this.banks)bankCache.set(k,v);for(const [k,v] of this.media)mediaCache.set(k,v);for(const [k,v] of this.refs)bankRefs.set(k,v)}
 async intern(store:'banks'|'media',value:Bank|string){
  const raw=typeof value==='string'?value:stableJson(value),base=fingerprint(raw);
  for(let i=0;;i++){
   const key=i?base+':'+i:base,old=await this.get<Bank|string>(store,key);
   if(old===undefined){this.put(store,key,value);return key}
   if(equal(old,value))return key;
  }
 }
 async encodeBank(bank:Bank):Promise<string>{
  const known=this.refs.get(bank)??bankRefs.get(bank);if(known)return known;
  const images=new Map<string,string>();
  const questions=[];
  for(const q of bank.questions){
   const refs:string[]=[];
   for(const image of q.images){
    let ref=images.get(image);
    if(!ref){ref=await this.intern('media',image);images.set(image,ref);this.media.set(ref,image)}
    refs.push(ref);
   }
   questions.push({...q,images:refs});
  }
  const ref=await this.intern('banks',{...bank,questions});
  this.refs.set(bank,ref);this.banks.set(ref,bank);return ref;
 }
 async decodeBank(ref:string):Promise<Bank>{
  const cached=this.banks.get(ref)??bankCache.get(ref);if(cached)return cached;
  const stored=await this.get<Bank>('banks',ref);if(!stored)throw Error('Soru materyali eksik; veriler değiştirilmedi.');
  const questions=[];
  for(const q of stored.questions){
   const images:string[]=[];
   for(const key of q.images){
    let value=this.media.get(key)??mediaCache.get(key);
    if(value===undefined){value=await this.get<string>('media',key);if(value===undefined)throw Error('Soru görseli eksik; veriler değiştirilmedi.');this.media.set(key,value)}
    images.push(value);
   }
   questions.push({...q,images});
  }
  const bank={...stored,questions};this.banks.set(ref,bank);this.refs.set(bank,ref);return bank;
 }
 async index():Promise<AttemptIndex[]>{
  let index=await this.get<AttemptIndex[]>('data',INDEX)??[];
  const legacy=await this.get<Attempt[]>('data','attempts');
  if(legacy!==undefined){
   const ids=new Set(index.map(x=>x.id));
   for(const a of legacy){
    if(ids.has(a.id)){const current=await this.loadAttempt(index.find(x=>x.id===a.id)!);if(!sameAttempt(current,a))throw Error('Eski deneme kaydı çakıştı; kaynak veriler korundu.');continue}
    index=[...index,await this.writeAttempt(a)];ids.add(a.id);
   }
   this.put('data',INDEX,index);this.remove('data','attempts');
  }
  return index;
 }
 async loadAttempt(entry:AttemptIndex):Promise<Attempt>{
  const cached=this.attempts.get(entry.id)??attemptCache.get(entry.id);
  if(cached?.rev===entry.rev)return cached.attempt;
  const row=await this.get<StoredAttempt>('attempts',entry.id);if(!row)throw Error('Deneme kaydı eksik; veriler değiştirilmedi.');
  const {bankRef,...state}=row,attempt={...state,bank:await this.decodeBank(bankRef)};
  this.attempts.set(entry.id,{rev:entry.rev,attempt});return attempt;
 }
 async writeAttempt(a:Attempt):Promise<AttemptIndex>{
  const bankRef=await this.encodeBank(a.bank),rev=uid();
  this.put('attempts',a.id,{...withoutBank(a),bankRef});
  this.attempts.set(a.id,{rev,attempt:a});return {id:a.id,rev,...(a.dailyDay?{dailyDay:a.dailyDay}:{})};
 }
 async loadAttempts(index?:AttemptIndex[]):Promise<Attempt[]>{
  const rows=index??await this.index();
  return Promise.all(rows.map(e=>this.loadAttempt(e)));
 }
 async saveAttempts(next:Attempt[]){
  const index=await this.index(),byId=new Map(index.map(e=>[e.id,e]));
  let changed=false;
  const ordered:AttemptIndex[]=[];
  for(const a of next){
   const existing=byId.get(a.id);
   if(existing&&sameAttempt(await this.loadAttempt(existing),a))ordered.push(existing);
   else{ordered.push(await this.writeAttempt(a));changed=true}
   byId.delete(a.id);
  }
  // No app flow deletes attempts. Keep any unmentioned durable entries.
  ordered.push(...byId.values());
  if(changed||!equal(index,ordered))this.put('data',INDEX,ordered);
 }
 async encodeProgram(p:Program):Promise<StoredProgram>{
  const {materials,...rest}=p,materialRefs=[];
  for(const b of materials)materialRefs.push(await this.encodeBank(b));
  return {...rest,materialRefs};
 }
 async decodeProgram(p:StoredProgram):Promise<Program>{
  const {materialRefs,...rest}=p,materials=[];
  for(const ref of materialRefs)materials.push(await this.decodeBank(ref));
  return {...rest,materials};
 }
 async loadPrograms():Promise<ProgramData|undefined>{
  const stored=await this.get<StoredPrograms>('data',PROGRAMS),legacy=await this.get<ProgramData>('data','programs');
  let result:ProgramData|undefined;
  if(stored)result={...stored,drafts:await Promise.all(stored.drafts.map(p=>this.decodeProgram(p))),received:await Promise.all(stored.received.map(p=>this.decodeProgram(p)))};
  if(legacy){
   // A real v1 upgrade has no normalized counterpart. If both exist, never
   // silently overwrite the newer representation.
   if(result&&!equal(result,legacy))throw Error('Eski program kaydı çakıştı; kaynak veriler korundu.');
   result=result??legacy;await this.savePrograms(result);this.remove('data','programs');
  }
  return result;
 }
 async savePrograms(data:ProgramData){
  const drafts=[],received=[];
  for(const p of data.drafts)drafts.push(await this.encodeProgram(p));
  for(const p of data.received)received.push(await this.encodeProgram(p));
  const next={...data,drafts,received};
  const previous=await this.get<StoredPrograms>('data',PROGRAMS);
  if(!equal(previous,next))this.put('data',PROGRAMS,next);
 }
 async readDataPrefix(prefix:string):Promise<Record<string,unknown>>{
  const store=this.tx.objectStore('data'),range=IDBKeyRange.bound(prefix,prefix+'\uffff');
  const [keys,values]=await Promise.all([request(store.getAllKeys(range)),request(store.getAll(range))]);
  return Object.fromEntries(keys.map((key,index)=>[key,values[index]]));
 }
 async logical(key:string):Promise<unknown>{return key==='attempts'?this.loadAttempts():key==='programs'?this.loadPrograms():this.get('data',key)}
 async saveLogical(key:string,value:unknown){
  if(key==='attempts')await this.saveAttempts(value as Attempt[]);
  else if(key==='programs')await this.savePrograms(value as ProgramData);
  else this.put('data',key,value);
 }
}
// All awaited operations inside the transaction are IndexedDB requests (or
// already resolved promises). No external asynchronous operation is used.
async function run<R>(work:(ctx:Context)=>Promise<R>):Promise<R>{
 const d=await db;
 return new Promise((resolve,reject)=>{
  const tx=d.transaction([...stores],'readwrite'),ctx=new Context(tx);let result:R,failure:unknown;
  tx.oncomplete=()=>{ctx.commit();resolve(result)};
  tx.onerror=()=>reject(failure??tx.error);tx.onabort=()=>reject(failure??tx.error??Error('Kayıt işlemi iptal edildi.'));
  void work(ctx).then(value=>{result=value},e=>{failure=e;try{tx.abort()}catch{reject(e)}});
 });
}
async function logicalSnapshot(ctx:Context,keys:string[],dataPrefix?:string){
 const values:Record<string,unknown>={};
 for(const key of keys)values[key]=await ctx.logical(key);
 if(dataPrefix)Object.assign(values,await ctx.readDataPrefix(dataPrefix));
 return values;
}
export function readMany(keys:string[],dataPrefix?:string):Promise<Record<string,unknown>>{
 return run(ctx=>logicalSnapshot(ctx,keys,dataPrefix));
}
export async function read<T>(key:string):Promise<T|undefined>{return (await readMany([key]))[key] as T|undefined}
export function mutateMany<R>(keys:string[],update:(current:Record<string,unknown>)=>{values:Record<string,unknown>;result:R},dataPrefix?:string):Promise<R>{
 return run(async ctx=>{const current=await logicalSnapshot(ctx,keys,dataPrefix);const changed=update(current);for(const [key,value] of Object.entries(changed.values))await ctx.saveLogical(key,value);return changed.result});
}
export function mutate<T>(key:string,update:(current:T|undefined)=>T):Promise<T>{
 return mutateMany([key],current=>{const next=update(current[key] as T|undefined);return {values:{[key]:next},result:next}});
}
export async function saveMany(values:Record<string,unknown>){await mutateMany([],()=>({values,result:undefined}))}
export const save=(key:string,value:unknown)=>saveMany({[key]:value});
// Hot path: only the changed attempt and small index are written. Other
// attempts are returned from revision-checked cache (or fetched if another tab changed them).
export function mutateAttempt(base:Attempt|undefined,next:Attempt):Promise<Attempt[]>{
 return run(async ctx=>{
  let index=await ctx.index();
  const entry=index.find(e=>e.id===next.id);
  if(!entry&&next.dailyDay&&index.some(e=>e.dailyDay===next.dailyDay))throw new ConcurrentEditError();
  const current=entry?await ctx.loadAttempt(entry):undefined;
  const updated=patchAttempt(base,next,current?[current]:[])[0];
  if(!entry||!sameAttempt(current,updated)){
   const row=await ctx.writeAttempt(updated);index=[row,...index.filter(e=>e.id!==next.id)];ctx.put('data',INDEX,index);
  }
  return ctx.loadAttempts(index);
 });
}
export function download(data:Blob,name:string){const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=name;a.style.display='none';document.body.append(a);a.click();a.remove();const url=a.href;setTimeout(()=>URL.revokeObjectURL(url),60000)}
