// The Android document picker receives a local temp file via the host bridge.
// iOS continues to use WKDownload, and browser diagnostics use normal downloads.
const files=window.StudyAndroidFiles;
if(files){
 const original=HTMLAnchorElement.prototype.click;
 const canExport=link=>link.hasAttribute('download')&&
  (link.protocol==='blob:'?new URL(link.href.slice(5)).origin===location.origin:link.origin===location.origin);
 async function exportFile(link){
  let id;
  try{
   const response=await fetch(link.href);
   if(!response.ok)throw new Error('Dosya okunamadı');
   const blob=await response.blob();
   id=files.begin(link.download,blob.type,blob.size);
   if(!id)throw new Error('Dosya hazırlanamadı');
   const chunkSize=128*1024;
   for(let offset=0;offset<blob.size;offset+=chunkSize){
    const chunk=new Uint8Array(await blob.slice(offset,offset+chunkSize).arrayBuffer());
    let binary='';
    for(let i=0;i<chunk.length;i++)binary+=String.fromCharCode(chunk[i]);
    if(!files.append(id,btoa(binary)))throw new Error('Dosya yazılamadı');
   }
   if(!files.finish(id))throw new Error('Dosya kaydedilemedi');
  }catch{
   if(id)files.cancel(id);
   const status=document.createElement('div');
   status.setAttribute('role','alert');
   status.textContent='Dosya kaydedilemedi. Yeniden dene.';
   status.style.cssText='position:fixed;bottom:16px;inset-inline:16px;z-index:9999;padding:12px;background:#842833;color:white;border-radius:12px';
   document.body.append(status);
   setTimeout(()=>status.remove(),5000);
  }
 }
 HTMLAnchorElement.prototype.click=function(){
  if(canExport(this)){void exportFile(this);return}
  original.call(this);
 };
 document.addEventListener('click',event=>{
  const link=event.target instanceof Element&&event.target.closest('a[download]');
  if(link&&canExport(link)){
   event.preventDefault();
   void exportFile(link);
  }
 },true);
}
