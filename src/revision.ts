import type {Program,Task} from './program';
import type {Question} from './storage';

export type RevisionStatus='new'|'update'|'duplicate'|'older'|'conflict';
export type TaskChange={before?:Task;after?:Task;fields:string[]};
export type RevisionPreview={status:RevisionStatus;previous?:Program;incoming:Program;added:TaskChange[];removed:TaskChange[];changed:TaskChange[];unchanged:number;metadata:string[];reason?:string};

// Stable comparison ignores object property order and absent optional fields.
function canonical(value:unknown):string{
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&typeof value==='object')return '{'+Object.entries(value).filter(([,v])=>v!==undefined).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>JSON.stringify(k)+':'+canonical(v)).join(',')+'}';
 return JSON.stringify(value)??'null';
}
const equal=(a:unknown,b:unknown)=>canonical(a)===canonical(b);
const fields:Record<string,string>={title:'Başlık',date:'Tarih',subject:'Ders',topic:'Konu',description:'Açıklama',order:'Sıra',kind:'Tür',target:'Soru hedefi',minutes:'Süre',bankId:'Materyal',questionIds:'Soru seçimi',teacher:'Hoca',url:'Video bağlantısı'};
const programFields:Record<string,string>={title:'Program adı',coach:'Koç',student:'Öğrenci',start:'Başlangıç',end:'Bitiş',grade:'Sınıf',exam:'Sınav hedefi'};
const questionIdentity=(q:Question)=>({images:q.images,labels:q.labels});
function questionMap(p:Program){
 const map=new Map<string,Question>();
 for(const b of p.materials)for(const q of b.questions){
  const existing=map.get(q.id);
  if(existing&&!equal(questionIdentity(existing),questionIdentity(q)))return null;
  map.set(q.id,q);
 }
 return map;
}
function materialFor(p:Program,t:Task){
 const b=p.materials.find(b=>b.id===t.bankId);
 return t.kind==='questions'&&b?{title:b.title,questions:b.questions.filter(q=>t.questionIds?.includes(q.id))}:null;
}
export function previewRevision(previous:Program|undefined,incoming:Program):RevisionPreview{
 const base:RevisionPreview={status:'new',previous,incoming,added:[],removed:[],changed:[],unchanged:0,metadata:[]};
 const incomingQuestions=questionMap(incoming);
 if(!incomingQuestions)return {...base,status:'conflict',reason:'Aynı soru kimliği birden fazla farklı soruya ait.'};
 if(!previous)return {...base,added:incoming.tasks.map(after=>({after,fields:[]}))};
 if(previous.id!==incoming.id)return {...base,status:'conflict',reason:'Program kimlikleri eşleşmiyor.'};
 if(incoming.version<previous.version)return {...base,status:'older'};
 if(incoming.version===previous.version)return equal(previous,incoming)?{...base,status:'duplicate'}:{...base,status:'conflict',reason:'Aynı sürüm numarası farklı içerik taşıyor. Koçtan daha yeni bir sürüm isteyin.'};
 if(previous.createdAt!==incoming.createdAt)return {...base,status:'conflict',reason:'Program kimliği aynı ancak oluşturulma tarihi farklı.'};
 const oldQuestions=questionMap(previous);
 if(!oldQuestions)return {...base,status:'conflict',reason:'Mevcut programda çakışan soru kimlikleri var.'};
 for(const [key,q] of incomingQuestions){
  const old=oldQuestions.get(key);
  if(old&&!equal(questionIdentity(old),questionIdentity(q)))return {...base,status:'conflict',reason:'Bir soru kimliği farklı görsel veya şıklarla yeniden kullanılmış. Koç yeni soru kimliğiyle paylaşmalı.'};
 }
 const oldTasks=new Map(previous.tasks.map(t=>[t.id,t])),newTasks=new Map(incoming.tasks.map(t=>[t.id,t]));
 base.status='update';
 base.metadata=Object.keys(programFields).filter(k=>!equal(previous[k as keyof Program],incoming[k as keyof Program])).map(k=>programFields[k]);
 for(const before of previous.tasks)if(!newTasks.has(before.id))base.removed.push({before,fields:[]});
 for(const after of incoming.tasks){
  const before=oldTasks.get(after.id);
  if(!before){base.added.push({after,fields:[]});continue}
  if(before.kind!==after.kind)return {...base,status:'conflict',reason:'Bir görev kimliği farklı görev türünde yeniden kullanılmış. Koç yeni görev kimliği oluşturmalı.'};
  const changed=Object.keys(fields).filter(k=>!equal(before[k as keyof Task],after[k as keyof Task])).map(k=>fields[k]);
  if(!equal(materialFor(previous,before),materialFor(incoming,after))&&!changed.includes('Materyal'))changed.push('Materyal içeriği');
  if(changed.length)base.changed.push({before,after,fields:changed});else base.unchanged++;
 }
 return base;
}
