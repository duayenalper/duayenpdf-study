import {readFileBytes} from './fileRead';
import JSZip from 'jszip';
import {normalizeProgram,validProgram,type Program} from './program';

export async function encodeProgram(program:Program){
 const normalized=normalizeProgram(program);
 if(!validProgram(normalized))throw Error('Program bilgilerini ve görev materyallerini tamamlayın.');
 const zip=new JSZip();
 zip.file('manifest.json',JSON.stringify({kind:'duayenplan',schema:1,program:normalized}));
 return zip.generateAsync({type:'blob',compression:'DEFLATE'});
}
export async function decodeProgram(file:Blob):Promise<Program>{
 if(file.size>100*1024*1024)throw Error('Program dosyası çok büyük.');
 const zip=await JSZip.loadAsync(await readFileBytes(file));
 const entry=zip.file('manifest.json');
 if(!entry)throw Error('Program bildirimi eksik.');
 const m=JSON.parse(await entry.async('string'));
 if(m.kind!=='duayenplan'||m.schema!==1||!validProgram(m.program))throw Error('Geçersiz veya eksik program.');
 return normalizeProgram(m.program);
}
export async function prepareProgramFile(p:Program){
 const normalized=normalizeProgram(p);
 const blob=await encodeProgram(normalized);
 const name=(normalized.title||p.title).replace(/[^\p{L}\p{N} _-]/gu,'_')+ '-v'+normalized.version+'.duayenplan';
 return new File([blob],name,{type:'application/zip'});
}
