import {createWorker,PSM} from 'tesseract.js';
import {regionalUpscaleSize,contrastStretchRGBA} from './ocrPreprocess';
import {visibleBookletScope,visibleBookletCandidates,reconcileVisibleBookletPasses,uniqueVisibleBookletRecovery} from './pdfConflictRecovery';
import type {KeyCandidate} from './answerKey';
import {confirmRegionalOCR,type ReviewProposal} from './pdfReview';
import type {Region} from './storage';
import {isKeyPage,pageTest,answerKeyHeadingLine} from './answerKey';
import {analyzeColumns,questionRegions,questionStarts} from './pdfLayout';
const base=new URL(import.meta.env.BASE_URL,location.origin);
const root=new URL('ocr/v1/',base);
const cacheName='duayenpdf-study-ocr-v1';
type Asset={file:string,size:number,sha256:string};
const manifest=async():Promise<Asset[]>=>{const r=await fetch(new URL('manifest.json',root));if(!r.ok)throw Error('OCR listesi alınamadı');return r.json()};
export async function ready(){try{const c=await caches.open(cacheName);return !!await c.match(new URL('complete',root))}catch{return false}}
export async function remove(){await caches.delete(cacheName)}
export async function size(){return (await manifest()).reduce((s,a)=>s+a.size,0)}
export async function install(signal:AbortSignal,progress:(done:number,total:number)=>void){await remove();const files=await manifest();const total=files.reduce((s,a)=>s+a.size,0);let done=0;const c=await caches.open(cacheName);try{for(const a of files){const url=new URL(a.file,root);const r=await fetch(url,{signal,cache:'no-store'});if(!r.ok||!r.body)throw Error('İndirme başarısız');const reader=r.body.getReader();const chunks:Uint8Array<ArrayBuffer>[]=[];let count=0;while(true){const x=await reader.read();if(x.done)break;chunks.push(new Uint8Array(x.value));count+=x.value.length;progress(done+count,total)}const blob=new Blob(chunks);const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(x=>x.toString(16).padStart(2,'0')).join('');if(hash!==a.sha256||count!==a.size)throw Error('Dosya bütünlüğü doğrulanamadı: '+a.file+' '+count+'/'+a.size);await c.put(url,new Response(blob,{headers:{'Content-Type':r.headers.get('Content-Type')||'application/octet-stream'}}));done+=count}if(signal.aborted)throw Error('İptal edildi');await c.put(new URL('complete',root),new Response('ok'))}catch(e){await remove();throw e}}
export async function recognize(images:string[],onPage:(text:string,i:number,boxes:{x:number,y:number,w:number,h:number,number?:number,test?:string,choiceCount?:4|5}[])=>void,mode:'normal'|'retry'='normal'){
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
   const keyStart=items.find(l=>answerKeyHeadingLine(l.text)>=0)?.y;
   const questionStartsOnPage=isKeyPage(data.text)?[]:starts.filter(s=>keyStart===undefined||s.y<keyStart-.005);
   const boxes=questionRegions(keyStart===undefined?items:items.filter(i=>i.y<keyStart),questionStartsOnPage,columns,i,pageTest(data.text),'ocr');
   onPage(data.text,i,boxes);
  }
 }finally{await worker.terminate()}
}

/** Scan only bounded source crops, reusing one local worker. No image is uploaded. */
export async function recognizeRegional(proposals:ReviewProposal[],imageFor:(proposal:ReviewProposal)=>Promise<string>,accepted:Region[],onRecovered:(region:Region)=>void,onProgress:(done:number,total:number)=>void){
 if(!await ready())throw Error('Türkçe OCR paketini indirin');
 const worker=await createWorker('tur',1,{workerPath:new URL('worker.min.js',root).href,corePath:root.href,langPath:root.href,cacheMethod:'none',gzip:false,workerBlobURL:false});
 const recovered:Region[]=[];
 try{
  for(let i=0;i<proposals.length;i++){
   const proposal=proposals[i],image=await imageFor(proposal);
   const img=new Image();img.src=image;await img.decode();
   let found=false;
   // Original first; measured variants only for unresolved anchors.
   for(const variant of ['original','upscale','contrast'] as const){
    if(found)break;
    let canvas:HTMLCanvasElement|undefined;
    let source:string|HTMLCanvasElement=image,width=img.width,height=img.height;
    if(variant!=='original'){
     if(variant==='upscale'){
      const size=regionalUpscaleSize(width,height);if(!size)continue;
      width=size.width;height=size.height;
     }
     canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
     const ctx=canvas.getContext('2d')!;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
     ctx.drawImage(img,0,0,width,height);
     if(variant==='contrast'){const pixels=ctx.getImageData(0,0,width,height);contrastStretchRGBA(pixels.data);ctx.putImageData(pixels,0,0)}
     source=canvas
    }
    try{
     for(const mode of [PSM.SPARSE_TEXT,PSM.SINGLE_BLOCK]){
      await worker.setParameters({tessedit_pageseg_mode:mode,preserve_interword_spaces:'1'});
      const {data}=await worker.recognize(source,{}, {blocks:true});
      const words=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words))).map(w=>({text:w.text,x:w.bbox.x0/width,y:w.bbox.y0/height,w:(w.bbox.x1-w.bbox.x0)/width,h:(w.bbox.y1-w.bbox.y0)/height}));
      const verified=confirmRegionalOCR(proposal,words,accepted.concat(recovered));
      if(verified){recovered.push(verified);onRecovered(verified);found=true;break}
     }
    }finally{if(canvas){canvas.width=0;canvas.height=0}}
   }
   img.src='';onProgress(i+1,proposals.length)
  }
 }finally{await worker.terminate()}
}

/** Read only the rendered source image on quarantined pages. Hidden PDF
 * text is never used for question geometry or selecting the visible scope. */
export async function recognizeConflictingPages(jobs:{page:number;image:string;allowed:number[]}[],keys:KeyCandidate[],accepted:Region[],onProgress:(done:number,total:number)=>void){
 if(!await ready())throw Error('Türkçe OCR paketini indirin');
 const worker=await createWorker('tur',1,{workerPath:new URL('worker.min.js',root).href,corePath:root.href,langPath:root.href,cacheMethod:'none',gzip:false,workerBlobURL:false});
 const candidates:Region[]=[],attempted:number[]=[];let failed=0;
 try{
  for(let i=0;i<jobs.length;i++){
   const job=jobs[i],img=new Image();img.src=job.image;
   const canvases:HTMLCanvasElement[]=[];
   try{
    await img.decode();
    const crop=(top:number,bottom:number)=>{
     const width=img.width,height=Math.max(1,Math.round(img.height*(bottom-top))),size=regionalUpscaleSize(width,height)??{width,height};
     const canvas=document.createElement('canvas');canvas.width=size.width;canvas.height=size.height;canvases.push(canvas);
     const ctx=canvas.getContext('2d')!;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
     ctx.drawImage(img,0,img.height*top,img.width,img.height*(bottom-top),0,0,canvas.width,canvas.height);
     return canvas
    };
    await worker.setParameters({tessedit_pageseg_mode:PSM.SPARSE_TEXT,preserve_interword_spaces:'1'});
    const header=(await worker.recognize(crop(0,.13))).data.text,footer=(await worker.recognize(crop(.90,1))).data.text;
    const scope=visibleBookletScope(header,footer,job.allowed,keys);
    if(scope){
     const body=crop(0,1),passes:Region[][]=[];
     for(const mode of [PSM.SPARSE_TEXT,PSM.SINGLE_BLOCK]){
      await worker.setParameters({tessedit_pageseg_mode:mode,preserve_interword_spaces:'1'});
      const {data}=await worker.recognize(body,{}, {blocks:true});
      const words=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.flatMap(l=>l.words))).map(w=>({text:w.text,x:w.bbox.x0/body.width,y:w.bbox.y1/body.height,w:(w.bbox.x1-w.bbox.x0)/body.width,h:(w.bbox.y1-w.bbox.y0)/body.height}));
      passes.push(visibleBookletCandidates(words,job.page,scope,keys))
     }
     candidates.push(...reconcileVisibleBookletPasses(passes[0],passes[1],accepted))
    }
    attempted.push(job.page)
   }catch{failed++}finally{for(const c of canvases){c.width=0;c.height=0}img.src='';onProgress(i+1,jobs.length)}
  }
 }finally{await worker.terminate()}
 return {regions:uniqueVisibleBookletRecovery(candidates),attempted,failed}
}
