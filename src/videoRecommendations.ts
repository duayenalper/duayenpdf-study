import type {ProgramData} from './program';
import type {Topic} from './insights';

export type VideoResource=Topic&{id:string;title:string;teacher:string;url:string;minutes:number;archived?:boolean};
export type PersonalVideoTask=Omit<VideoResource,'archived'>&{kind:'video';date:string;resourceId:string;completedAt?:number};
export type VideoSuggestion=VideoResource&{source:'local'|'coach'};
export function youtubeId(value:string):string|null{
 try{
  const u=new URL(value.trim());
  if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
  let id:string|null=null;
  if(u.hostname==='youtu.be')id=u.pathname.split('/')[1]??null;
  else if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)){
   if(u.pathname==='/watch')id=u.searchParams.get('v');
   else if(/^\/(shorts|live|embed)\//.test(u.pathname))id=u.pathname.split('/')[2]??null;
  }
  return id&&/^[A-Za-z0-9_-]{11}$/.test(id)?id:null;
 }catch{return null}
}
export function normalizeVideoUrl(value:string):string|null{
 const id=youtubeId(value);
 return id?'https://www.youtube.com/watch?v='+id:null;
}
export function youtubeThumbnail(value:string):string|null{
 const id=youtubeId(value)||youtubeId(normalizeVideoUrl(value)??'');
 return id?'https://i.ytimg.com/vi/'+id+'/hqdefault.jpg':null;
}
/** Privacy-enhanced embed URL for in-app playback (null if not a safe YouTube id). */
export function youtubeEmbedUrl(value:string):string|null{
 const id=youtubeId(value)||youtubeId(normalizeVideoUrl(value)??'');
 return id?`https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`:null;
}
export async function fetchYoutubeMeta(url:string,signal?:AbortSignal):Promise<{title:string;author:string}|null>{
 const normalized=normalizeVideoUrl(url);
 if(!normalized)return null;
 try{
  const res=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(normalized),{signal});
  if(!res.ok)return null;
  const data=await res.json() as {title?:unknown;author_name?:unknown};
  const title=typeof data.title==='string'?data.title.trim():'';
  const author=typeof data.author_name==='string'?data.author_name.trim():'';
  return title?{title:title.slice(0,200),author:author.slice(0,200)}:null;
 }catch{return null}
}
const norm=(s:string)=>s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/\p{M}/gu,'').replace(/ı/g,'i').replace(/[^a-z0-9]+/g,' ').trim();
const tokens=(s:string)=>norm(s).split(' ').filter(x=>x.length>1);
function matching(a:string,b:string){
 const x=norm(a),y=norm(b);
 if(!x||!y)return 0;
 if(x===y)return 3;
 if(x.includes(y)||y.includes(x))return 2;
 const t=new Set(tokens(x));return tokens(y).some(w=>t.has(w))?1:0;
}
export function videoKey(v:Pick<VideoResource,'url'|'subject'|'topic'>){return JSON.stringify([v.url,norm(v.subject),norm(v.topic)])}
export function suggestions(data:ProgramData,topic?:Topic):VideoSuggestion[]{
 const entries:VideoSuggestion[]=(data.videoLibrary??[]).filter(v=>!v.archived).map(v=>({...v,source:'local'}));
 for(const p of data.received)for(const t of p.tasks){
  if(t.kind!=='video'||!t.url)continue;
  const url=normalizeVideoUrl(t.url);
  if(url){
   const resource:VideoResource={id:JSON.stringify([p.id,t.id]),title:t.title,teacher:t.teacher??'',subject:t.subject,topic:t.topic.trim()||'Konu belirtilmemiş',url,minutes:t.minutes};
   if(validVideoResource(resource))entries.push({...resource,source:'coach'});
  }
 }
 const seen=new Set<string>();
 return entries.filter(v=>{const key=videoKey(v);if(seen.has(key))return false;seen.add(key);return !topic||(matching(v.subject,topic.subject)>0&&matching(v.topic,topic.topic)>0)})
 .sort((a,b)=>topic?matching(b.topic,topic.topic)-matching(a.topic,topic.topic)||matching(b.subject,topic.subject)-matching(a.subject,topic.subject):0);
}
const str=(v:any)=>typeof v==='string'&&v.length<=10000;
const id=(v:any)=>str(v)&&v.length>0&&v.length<=500;
const integer=(v:any)=>Number.isSafeInteger(v)&&v>=0;
const day=(v:any)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
export function validVideoResource(v:any):v is VideoResource{
 return !!v&&typeof v==='object'&&id(v.id)&&['title','subject','topic','teacher'].every(k=>str(v[k]))&&v.title.trim().length>0&&v.subject.trim().length>0&&v.topic.trim().length>0&&str(v.url)&&normalizeVideoUrl(v.url)===v.url&&integer(v.minutes)&&v.minutes<=1440&&(v.archived===undefined||typeof v.archived==='boolean');
}
export function validVideoLibrary(v:any):v is VideoResource[]{
 return Array.isArray(v)&&v.length<=10000&&v.every(validVideoResource)&&new Set(v.map(x=>x.id)).size===v.length&&new Set(v.map(videoKey)).size===v.length;
}
export function validPersonalVideoTasks(v:any):v is PersonalVideoTask[]{
 return Array.isArray(v)&&v.length<=20000&&v.every(x=>x&&x.kind==='video'&&day(x.date)&&id(x.resourceId)&&(x.completedAt===undefined||integer(x.completedAt))&&validVideoResource(x))&&new Set(v.map(x=>x.id)).size===v.length&&new Set(v.map(x=>JSON.stringify([videoKey(x),x.date]))).size===v.length;
}
export function saveResource(library:VideoResource[],resource:VideoResource){
 if(!validVideoResource(resource))throw Error('Ders, konu, video başlığı ve geçerli YouTube video bağlantısı girin.');
 if(library.some(v=>v.id!==resource.id&&videoKey(v)===videoKey(resource)))throw Error('Bu video aynı ders ve konuda zaten kayıtlı.');
 return [...library.filter(v=>v.id!==resource.id),resource];
}
export function createVideoTask(tasks:PersonalVideoTask[],v:VideoResource,date:string,newId:string){
 if(!validVideoResource(v)||!id(newId))throw Error('Geçersiz video kaynağı.');
 if(!day(date))throw Error('Geçerli bir çalışma tarihi seçin.');
 if(tasks.some(t=>t.date===date&&videoKey(t)===videoKey(v)))return tasks;
 const {id:resourceId,archived,...rest}=v;
 // Snapshot the resource so editing the library cannot alter old tasks.
 const task:PersonalVideoTask={...rest,id:newId,kind:'video',date,resourceId};
 return [...tasks,task];
}
export function mergeVideoLibrary(local:VideoResource[],incoming:VideoResource[]){
 const ids=new Set(local.map(v=>v.id)),keys=new Set(local.map(videoKey));
 return [...local,...incoming.filter(v=>{const key=videoKey(v);if(ids.has(v.id)||keys.has(key))return false;ids.add(v.id);keys.add(key);return true})];
}
export function mergeVideoTasks(local:PersonalVideoTask[],incoming:PersonalVideoTask[]){
 const key=(v:PersonalVideoTask)=>JSON.stringify([videoKey(v),v.date]);
 const ids=new Set(local.map(v=>v.id)),keys=new Set(local.map(key));
 return [...local,...incoming.filter(v=>{if(ids.has(v.id)||keys.has(key(v)))return false;ids.add(v.id);keys.add(key(v));return true})];
}
