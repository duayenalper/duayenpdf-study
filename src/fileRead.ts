// A selected file may originate from a cloud provider on iOS. Prefer a direct
// file read and retry through FileReader for browsers with Blob API differences.
export async function readFileBytes(file:Blob):Promise<ArrayBuffer>{
 try{return await file.arrayBuffer()}catch{
  if(typeof FileReader!=='undefined')try{return await new Promise<ArrayBuffer>((resolve,reject)=>{
   const reader=new FileReader();
   reader.onload=()=>reader.result instanceof ArrayBuffer?resolve(reader.result):reject(Error('Dosya okunamadı.'));
   reader.onerror=()=>reject(reader.error);reader.onabort=()=>reject(Error('Dosya okuma iptal edildi.'));
   reader.readAsArrayBuffer(file);
  })}catch{}
  throw Error('Dosya okunamadı. Dosyayı önce cihazınıza kaydedip yeniden seçin.');
 }
}
export async function readFileText(file:Blob){return new TextDecoder().decode(await readFileBytes(file))}
