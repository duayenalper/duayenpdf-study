import JSZip from 'jszip';
import {validProgram,type Program} from './program';
import {download} from './storage';
export async function encodeProgram(program:Program){
 if(!validProgram(program))throw Error('Program bilgilerini ve görev materyallerini tamamlayın.');
 const zip=new JSZip();
 zip.file('manifest.json',JSON.stringify({kind:'duayenplan',schema:1,program}));
 return zip.generateAsync({type:'blob',compression:'DEFLATE'});
}
export async function decodeProgram(file:Blob):Promise<Program>{
 if(file.size>100*1024*1024)throw Error('Program dosyası çok büyük.');
 const zip=await JSZip.loadAsync(await file.arrayBuffer());
 const entry=zip.file('manifest.json');
 if(!entry)throw Error('Program bildirimi eksik.');
 const m=JSON.parse(await entry.async('string'));
 if(m.kind!=='duayenplan'||m.schema!==1||!validProgram(m.program))throw Error('Geçersiz veya eksik program.');
 return m.program;
}
export async function shareProgram(p:Program){
 const blob=await encodeProgram(p);
 const name=p.title.replace(/[^\p{L}\p{N} _-]/gu,'_')+ '-v'+p.version+'.duayenplan';
 const file=new File([blob],name,{type:'application/zip'});
 if(navigator.canShare?.({files:[file]})){try{await navigator.share({files:[file],title:p.title});return}catch(e){if(e instanceof DOMException&&e.name==='AbortError')return}}
 download(blob,name);
}
