import {createWorker,PSM} from 'tesseract.js';
import {isKeyPage,pageTest} from './answerKey';
import {analyzeColumns,hasQuestionChoices,questionContentLeft,questionRegions,questionStarts} from './pdfLayout';
const base=new URL(import.meta.env.BASE_URL,location.origin);
const root=new URL('ocr/v1/',base);
const cacheName='duayenpdf-study-ocr-v1';
type Asset={file:string,size:number,sha256:string};
const manifest=async():Promise<Asset[]>=>{const r=await fetch(new URL('manifest.json',root));if(!r.ok)throw Error('OCR listesi alınamadı');return r.json()};
export async function ready(){try{const c=await caches.open(cacheName);return !!await c.match(new URL('complete',root))}catch{return false}}
export async function remove(){await caches.delete(cacheName)}
export async function size(){return (await manifest()).reduce((s,a)=>s+a.size,0)}
export async function install(signal:AbortSignal,progress:(done:number,total:number)=>void){await remove();const files=await manifest();const total=files.reduce((s,a)=>s+a.size,0);let done=0;const c=await caches.open(cacheName);try{for(const a of files){const url=new URL(a.file,root);const r=await fetch(url,{signal,cache:'no-store'});if(!r.ok||!r.body)throw Error('İndirme başarısız');const reader=r.body.getReader();const chunks:Uint8Array<ArrayBuffer>[]=[];let count=0;while(true){const x=await reader.read();if(x.done)break;chunks.push(new Uint8Array(x.value));count+=x.value.length;progress(done+count,total)}const blob=new Blob(chunks);const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==a.sha256||count!==a.size)throw Error('Dosya bütünlüğü doğrulanamadı: '+a.file+' '+count+'/'+a.size);await c.put(url,new Response(blob,{headers:{'Content-Type':r.headers.get('Content-Type')||'application/octet-stream'}}));done+=count}if(signal.aborted)throw Error('İptal edildi');await c.put(new URL('complete',root),new Response('ok'))}catch(e){await remove();throw e}}
export async function recognize(images:string[],onPage:(text:string,i:number,boxes:{x:number,y:number,w:number,h:number,number?:number,test?:string}[])=>void,mode:'normal'|'retry'='normal'){
 if(!await ready())throw Error('Türkçe OCR paketini indirin');
 const worker=await createWorker('tur',1,{workerPath:new URL('worker.min.js',root).href,corePath:root.href,langPath:root.href,cacheMethod:'none',gzip:false,workerBlobURL:false});
 try{
  if(mode==='retry')await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT,preserve_interword_spaces:'1'});
  for(let i=0;i<images.length;i++){
   const {data}=await worker.recognize(images[i],{}, {blocks:true});
   const img=new Image();img.src=images[i];await img.decode();
   const lines=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines));
   const items=lines.map(l=>({text:l.text.trim(),x:l.bbox.x0/img.width,y:l.bbox.y0/img.height,w:(l.bbox.x1-l.bbox.x0)/img.width,h:(l.bbox.y1-l.bbox.y0)/img.height}));
   const columns=analyzeColumns(items),starts=questionStarts(items,columns);
   const keyStart=items.find(l=>/(?:cevap|yanit)\s*anahtar|answer\s*key/i.test(l.text))?.y;
   const questionStartsOnPage=isKeyPage(data.text)?[]:starts.filter(s=>keyStart===undefined||s.y<keyStart-.005);
   const two=!columns.isSingleColumn;
   const boxes=questionRegions(items,questionStartsOnPage,columns,i,pageTest(data.text),'ocr');
   for(const r of boxes){
    const start=questionStartsOnPage.find(s=>s.number===r.number&&s.y>=r.y&&s.y<r.y+r.h&&(!two||Number(s.x>=columns.gutterX)===Number(r.x>0)));
    if(!start)continue;
    const x0=two?(start.x>=columns.gutterX?columns.gutterX:0):0,x1=two?(x0?1:columns.gutterX):1;
    if(!hasQuestionChoices(items,start,r.y+r.h+.005,x0,x1))continue;
    const left=questionContentLeft(items,start,r.y+r.h,x0,x1);
    if(left!=null&&left>r.x+.01){r.w=r.x+r.w-left;r.x=left}
   }
   onPage(data.text,i,boxes);
  }
 }finally{await worker.terminate()}
}
