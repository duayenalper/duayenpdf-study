import {download} from './storage';

// Web Share must be called directly from a new user gesture, not after ZIP generation.
export function supportsFileShare(file:File):boolean{
 try{return typeof navigator.share==='function'&&typeof navigator.canShare==='function'&&navigator.canShare({files:[file]})}catch{return false}
}
export async function shareFile(file:File,title:string){
 if(supportsFileShare(file)){
  try{await navigator.share({files:[file],title});return}catch(e){if(e instanceof DOMException&&e.name==='AbortError')return}
 }
 download(file,file.name);
}
