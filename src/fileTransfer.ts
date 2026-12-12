import {registerPlugin} from '@capacitor/core';

type Transfer = {id:string};
const files = import.meta.env.MODE==='ios' ? registerPlugin<{
 begin(options:{name:string}):Promise<Transfer>;
 append(options:Transfer&{data:string}):Promise<void>;
 finish(options:Transfer&{share:boolean}):Promise<{completed:boolean}>;
 discard(options:Transfer):Promise<void>;
 makePDF(options:{html:string}):Promise<{data:string}>;
}>('StudyFiles') : null;

function readChunk(chunk:Blob):Promise<string>{
 return new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onerror=()=>reject(reader.error);
  reader.onload=()=>resolve(String(reader.result).split(',')[1]);
  reader.readAsDataURL(chunk);
 });
}

async function transfer(data:Blob,name:string,share:boolean){
 const plugin=files!;
 const transfer=await plugin.begin({name:name.replaceAll('/','_').replaceAll('\\','_')});
 try{
  // Bound each message to avoid copying a large ZIP or backup through the bridge at once.
  const chunkSize=512*1024;
  for(let offset=0;offset<data.size;offset+=chunkSize){
   await plugin.append({...transfer,data:await readChunk(data.slice(offset,offset+chunkSize))});
  }
  return (await plugin.finish({...transfer,share})).completed;
 }finally{
  await plugin.discard(transfer).catch(()=>{});
 }
}

export async function download(data:Blob,name:string){
 if(files)return transfer(data,name,false);
 const link=document.createElement('a');
 const url=URL.createObjectURL(data);
 link.href=url;
 link.download=name;
 link.style.display='none';
 document.body.append(link);
 link.click();
 link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
 return true;
}

// Web Share must be called directly from a new user gesture.
export function supportsFileShare(file:File):boolean{
 if(files)return true;
 try{return typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})}catch{return false}
}
export async function shareFile(file:File,title:string){
 if(files)return transfer(file,file.name,true);
 if(supportsFileShare(file)){
  try{await navigator.share({files:[file],title});return true}catch(e){if(e instanceof DOMException&&e.name==='AbortError')return false}
 }
 return download(file,file.name);
}


export async function exportSummaryPDF(html:string){
 if(!files)return false;
 const {data}=await files.makePDF({html});
 const bytes=Uint8Array.from(atob(data),char=>char.charCodeAt(0));
 await download(new Blob([bytes],{type:'application/pdf'}),'kocuma-sor.pdf');
 return true;
}
