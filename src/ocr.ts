import {createWorker,PSM} from 'tesseract.js';
import {isKeyPage,pageTest,answerKeyHeadingLine} from './answerKey';
import {analyzeColumns,questionRegions,questionStarts} from './pdfLayout';
const base=new URL(import.meta.env.BASE_URL,location.href);
const root=new URL('ocr/v1/',base);
const cacheName='duayenpdf-study-ocr-v1';
type Asset={file:string,size:number,sha256:string};
const manifest=async():Promise<Asset[]>=>{const r=await fetch(new URL('manifest.json',root));if(!r.ok)throw Error('OCR listesi alınamadı');return r.json()};
export async function ready(){if(import.meta.env.MODE==='ios')return true;try{const c=await caches.open(cacheName);return !!await c.match(new URL('complete',root))}catch{return false}}
export async function remove(){await caches.delete(cacheName)}
export async function size(){return (await manifest()).reduce((s,a)=>s+a.size,0)}
export async function install(signal:AbortSignal,progress:(done:number,total:number)=>void){await remove();const files=await manifest();const total=files.reduce((s,a)=>s+a.size,0);let done=0;const c=await caches.open(cacheName);try{for(const a of files){const url=new URL(a.file,root);const r=await fetch(url,{signal,cache:'no-store'});if(!r.ok||!r.body)throw Error('İndirme başarısız');const reader=r.body.getReader();const chunks:Uint8Array<ArrayBuffer>[]=[];let count=0;while(true){const x=await reader.read();if(x.done)break;chunks.push(new Uint8Array(x.value));count+=x.value.length;progress(done+count,total)}const blob=new Blob(chunks);const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==a.sha256||count!==a.size)throw Error('Dosya bütünlüğü doğrulanamadı: '+a.file+' '+count+'/'+a.size);await c.put(url,new Response(blob,{headers:{'Content-Type':r.headers.get('Content-Type')||'application/octet-stream'}}));done+=count}if(signal.aborted)throw Error('İptal edildi');await c.put(new URL('complete',root),new Response('ok'))}catch(e){await remove();throw e}}
async function createBundledWorker(options:{cacheMethod:'none',gzip:false,workerBlobURL:false}){
 // WKWebView workers cannot fetch assets through the app's custom URL handler.
 // Use same-origin Blob URLs for the model and the worker with its embedded WASM core.
 const read=async (name:string)=>{
  const response=await fetch(new URL(name,root));
  if(!response.ok)throw Error('Yerel OCR dosyası açılamadı: '+name);
  return response;
 };
 const [core,script,model]=await Promise.all([
  read('tesseract-core-lstm.wasm.js').then(r=>r.text()),
  read('worker.min.js').then(r=>r.text()),
  read('tur.traineddata').then(r=>r.blob()),
 ]);
 const langPath=URL.createObjectURL(model);
 // Tesseract appends /tur.traineddata to langPath. Resolve that one request to the model Blob.
 const modelUrl=JSON.stringify(langPath);
 const fetchModel=`
  (() => {
   const fetchResource = self.fetch.bind(self);
   const model = ${modelUrl};
   self.fetch = (url, options) => fetchResource(url === model + '/tur.traineddata' ? model : url, options);
  })();
 `;
 const workerPath=URL.createObjectURL(new Blob([fetchModel,core,'\n',script],{type:'text/javascript'}));
 let rejectStartup:(reason:Error)=>void=()=>{};
 const startupError=new Promise<never>((_,reject)=>{rejectStartup=reject});
 const timer=setTimeout(()=>rejectStartup(Error('Türkçe OCR başlatılamadı.')),30000);
 const startup=createWorker('tur',1,{...options,workerPath,langPath,errorHandler:error=>rejectStartup(Error(String(error)))});
 try{return await Promise.race([startup,startupError])}
 catch(error){void startup.then(worker=>worker.terminate(),()=>{});throw error}
 finally{
  clearTimeout(timer);
  rejectStartup=()=>{};
  URL.revokeObjectURL(workerPath);
  URL.revokeObjectURL(langPath);
 }
}
export async function recognize(images:string[],onPage:(text:string,i:number,boxes:{x:number,y:number,w:number,h:number,number?:number,test?:string,choiceCount?:4|5}[])=>void,mode:'normal'|'retry'='normal'){
 if(!await ready())throw Error('Türkçe OCR paketini indirin');
 const options={cacheMethod:'none',gzip:false,workerBlobURL:false} as const;
 const worker=import.meta.env.MODE==='ios'
  ? await createBundledWorker(options)
  : await createWorker('tur',1,{...options,workerPath:new URL('worker.min.js',root).href,corePath:root.href,langPath:root.href});
 try{
  if(mode==='retry')await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT,preserve_interword_spaces:'1'});
  for(let i=0;i<images.length;i++){
   const {data}=await worker.recognize(images[i],{}, {blocks:true});
   const img=new Image();img.src=images[i];await img.decode();
   const lines=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines));
   const items=lines.map(l=>({text:l.text.trim(),x:l.bbox.x0/img.width,y:l.bbox.y0/img.height,w:(l.bbox.x1-l.bbox.x0)/img.width,h:(l.bbox.y1-l.bbox.y0)/img.height}));
   const columns=analyzeColumns(items),starts=questionStarts(items,columns);
   const keyStart=items.find(l=>answerKeyHeadingLine(l.text)>=0)?.y;
   const questionStartsOnPage=isKeyPage(data.text)?[]:starts.filter(s=>keyStart===undefined||s.y<keyStart-.005);
   const boxes=questionRegions(keyStart===undefined?items:items.filter(i=>i.y<keyStart),questionStartsOnPage,columns,i,pageTest(data.text),'ocr');
   onPage(data.text,i,boxes);
  }
 }finally{await worker.terminate()}
}
