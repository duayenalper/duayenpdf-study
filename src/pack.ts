import {readFileBytes} from './fileRead';
import JSZip from 'jszip';
import type {Bank} from './storage';
export async function exportBank(bank:Bank){const zip=new JSZip();const questions=bank.questions.map(q=>({...q,regions:undefined,images:q.images.map((img,i)=>{const path='images/'+q.id+'-'+i+'.png';zip.file(path,img.split(',')[1],{base64:true});return path})}));zip.file('manifest.json',JSON.stringify({version:1,...bank,questions},null,2));return zip.generateAsync({type:'blob'})}
export async function importBank(file:File):Promise<Bank>{
 const zip=await JSZip.loadAsync(await readFileBytes(file));
 const manifest=zip.file('manifest.json');
 if(!manifest)throw Error('Paket bilgisi bulunamadı');
 const m=JSON.parse(await manifest.async('string'));
 const validId=(id:unknown)=>typeof id==='string'&&!!id.trim()&&!(id in Object.prototype);
 if(m?.version!==1||!validId(m.id)||typeof m.title!=='string'||!Array.isArray(m.questions)||!m.questions.length)throw Error('Geçersiz paket');
 const ids=new Set<string>();
 for(const q of m.questions){
  if(!validId(q?.id)||ids.has(q.id)||typeof q.section!=='string'||!Number.isSafeInteger(q.number)||q.number<0||
   !Array.isArray(q.labels)||!q.labels.length||!q.labels.every((l:unknown)=>typeof l==='string'&&!!l.trim())||
   new Set(q.labels).size!==q.labels.length||!(q.answer===undefined||q.answer===''||q.labels.includes(q.answer))||
   !Array.isArray(q.images)||!q.images.length)throw Error('Geçersiz soru veya cevap anahtarı');
  ids.add(q.id);
  q.images=await Promise.all(q.images.map(async(path:unknown)=>{
   const image=typeof path==='string'&&zip.file(path);
   if(!image)throw Error('Soru görseli bulunamadı');
   return 'data:image/png;base64,'+await image.async('base64');
  }));
 }
 return {id:m.id,title:m.title,questions:m.questions};
}
