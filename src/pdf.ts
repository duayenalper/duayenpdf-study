import {readFileBytes} from './fileRead';
import * as pdfjs from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type {Region} from './storage';
import {answerKeyHeadingLine,isKeyPage,pageTest,testId,type KeyCandidate} from './answerKey';
import {
 analyzeColumns,
 questionStarts,
 columnKeys,
 sharedStems,
 questionRegions,
 normalizeMarker,
 type PositionedText,
 type SharedStem,
} from './pdfLayout';
pdfjs.GlobalWorkerOptions.workerSrc=worker;
export type Page={skipped?:boolean;image:string,text:string,regions:Region[];keyCandidates?:KeyCandidate[];shared?:SharedStem[];isAnswerKey?:boolean;answerKeyStartY?:number;analysisMs?:number};
// Only remove an isolated printed number if the rendered strip contains no
// other ink. That preserves diagrams and indented/wrapped content that text
// geometry alone would otherwise cut off.
function trimPrintedNumber(canvas:HTMLCanvasElement,region:Region,items:PositionedText[]){
 const band=items.filter(i=>i.y>=region.y&&i.y<region.y+region.h&&i.x>=region.x&&i.x<region.x+region.w);
 const n=band.find(i=>i.y<region.y+.04&&normalizeMarker(i.text).match(/^\d{1,3}[.)]$/)&&Number.parseInt(normalizeMarker(i.text))===region.number);
 if(!n)return;
 const content=band.filter(i=>i!==n);
 if(!content.length)return;
 const left=Math.min(...content.map(i=>i.x))-.012;
 if(left<=n.x+(n.w??.015)||left<=region.x+.01)return;
 const x=Math.floor(region.x*canvas.width),y=Math.floor(region.y*canvas.height);
 const w=Math.floor(left*canvas.width)-x,h=Math.min(canvas.height-y,Math.ceil(region.h*canvas.height));
 if(w<=0||h<=0)return;
 const data=canvas.getContext('2d')!.getImageData(x,y,w,h).data;
 const nx0=(n.x-.008)*canvas.width,nx1=(n.x+(n.w??.015)+.008)*canvas.width;
 const ny0=(n.y-(n.h??.015)-.006)*canvas.height,ny1=(n.y+.008)*canvas.height;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  if(x+i>=nx0&&x+i<=nx1&&y+j>=ny0&&y+j<=ny1)continue;
  const k=(j*w+i)*4;
  if(data[k+3]>0&&Math.min(data[k],data[k+1],data[k+2])<220)return;
 }
 region.w=region.x+region.w-left;region.x=left;
}

export async function openPdf(file:File,progress?:(done:number,total:number)=>void,selection?:{from:number;to:number;readOtherText?:boolean}):Promise<Page[]>{
 const doc=await pdfjs.getDocument({data:await readFileBytes(file),cMapUrl:import.meta.env.BASE_URL+'pdf/cmaps/',cMapPacked:true,standardFontDataUrl:import.meta.env.BASE_URL+'pdf/fonts/'}).promise;
 const pages:Page[]=[];
 let test:string|undefined;
 try{
  for(let i=1;i<=doc.numPages;i++){
   // Preserve original page indices without rasterising an entire large book.
   const skipped=!!selection&&doc.numPages>30&&(i<selection.from||i>selection.to);
   if(skipped&&!selection?.readOtherText){
    pages.push({image:'',text:'',regions:[],skipped:true});
    continue;
   }
   const p=await doc.getPage(i);
   const base=p.getViewport({scale:1});
   const scale=Math.min(2,Math.sqrt(4_000_000/(base.width*base.height)),4096/Math.max(base.width,base.height));
   const v=p.getViewport({scale});
   const c=skipped?undefined:document.createElement('canvas');
   if(c){
    c.width=v.width;c.height=v.height;
    await p.render({canvasContext:c.getContext('2d')!,viewport:v}).promise;
   }
   const analysisStarted=performance.now();
   const items=(await p.getTextContent()).items.filter(x=>'str' in x);
   const rows:{y:number,items:{x:number,text:string}[]}[]=[];
   for(const item of items){
    const [x,y]=v.convertToViewportPoint(item.transform[4],item.transform[5]);
    let row=rows.find(r=>Math.abs(r.y-y)<5);
    if(!row){row={y,items:[]};rows.push(row)}
    row.items.push({x,text:item.str});
   }
   const text=rows.sort((a,b)=>a.y-b.y).map(r=>r.items.sort((a,b)=>a.x-b.x).map(i=>i.text).join(' ')).join('\n');
   const positioned=items.filter(x=>x.str.trim()).map(x=>{
    const [px,py]=v.convertToViewportPoint(x.transform[4],x.transform[5]);
    return {text:x.str.trim(),x:px/v.width,y:py/v.height,w:Math.max(0,x.width*scale/v.width),h:Math.max(0,x.height*scale/v.height)};
   });
   const columns=analyzeColumns(positioned);
   const isAnswerKey=isKeyPage(text);
   const headingIndex=answerKeyHeadingLine(text);
   const keyHeading=headingIndex>=0?positioned.find(x=>answerKeyHeadingLine(x.text)>=0):undefined;
   const answerKeyStartY=!isAnswerKey&&keyHeading?keyHeading.y:undefined;
   const keyCandidates=columnKeys(positioned,i);
   const rawStarts=questionStarts(positioned,columns)
    .filter(s=>answerKeyStartY===undefined||s.y<answerKeyStartY-.005);
   const starts=rawStarts;
   if(!isAnswerKey){
    const top=positioned.filter(x=>x.y<.18);
    const detected=top.filter(x=>!x.text.includes("/")).map(x=>testId(x.text)).find(t=>t?.startsWith("subject-"))||top.map(x=>testId(x.text)).find(Boolean)||pageTest(text);
    if(detected)test=detected;
    else if(starts.some(s=>s.number===1)&&typeof test==='string'){
     // Numbering restarted without a new subject title — do not copy the previous test onto the next block.
     test=undefined;
    }
   }
   const questionItems=answerKeyStartY===undefined?positioned:positioned.filter(x=>x.y<answerKeyStartY);
   const regions=questionRegions(questionItems,starts,columns,i-1,test,'pdf');
   const shared=sharedStems(questionItems,starts,regions);
   if(c)for(const region of regions)trimPrintedNumber(c,region,questionItems);
   const analysisMs=performance.now()-analysisStarted;
   pages.push({
    analysisMs,
    ...(skipped?{skipped:true}:{}),
    image:c?.toDataURL('image/png')??'',
    text,
    regions:isAnswerKey?[]:regions,
    keyCandidates:keyCandidates.length?keyCandidates:undefined,
    shared:!skipped&&shared.length?shared:undefined,
    isAnswerKey,
    answerKeyStartY,
   });
   if(c){c.width=0;c.height=0}p.cleanup();
   progress?.(i,doc.numPages);
   await new Promise<void>(resolve=>setTimeout(resolve,0));
  }
 }finally{await doc.destroy()}

 return pages;
}
function cropDecoded(img:HTMLImageElement,r:Region){const c=document.createElement('canvas');c.width=Math.max(1,img.width*r.w);c.height=Math.max(1,img.height*r.h);c.getContext('2d')!.drawImage(img,img.width*r.x,img.height*r.y,c.width,c.height,0,0,c.width,c.height);// Trim empty margins while preserving every non-white pixel and a padding band.
const ctx=c.getContext('2d')!,pixels=ctx.getImageData(0,0,c.width,c.height).data;
let left=c.width,right=-1,top=c.height,bottom=-1;
for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4;if(pixels[i+3]>0&&Math.min(pixels[i],pixels[i+1],pixels[i+2])<220){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)}}
if(right>=left&&bottom>=top){const pad=Math.max(12,Math.round(c.width*.025));left=Math.max(0,left-pad);top=Math.max(0,top-pad);right=Math.min(c.width-1,right+pad);bottom=Math.min(c.height-1,bottom+pad);const trimmed=document.createElement('canvas');trimmed.width=right-left+1;trimmed.height=bottom-top+1;trimmed.getContext('2d')!.drawImage(c,left,top,trimmed.width,trimmed.height,0,0,trimmed.width,trimmed.height);const result=trimmed.toDataURL('image/png');trimmed.width=0;trimmed.height=0;c.width=0;c.height=0;return result}
const result=c.toDataURL('image/png');c.width=0;c.height=0;return result}


// Group regions by source page so each image is decoded once. At most two
// decoded pages are alive, rather than one decode per question.
export async function cropBatch(pages:Page[],regions:Region[][],progress?:(done:number,total:number)=>void):Promise<string[][]>{
 const result=regions.map(rs=>new Array<string>(rs.length));
 const grouped=new Map<number,{question:number;part:number;region:Region}[]>();
 for(let question=0;question<regions.length;question++)for(let part=0;part<regions[question].length;part++){
  const region=regions[question][part];if(pages[region.page]?.isAnswerKey)continue;const items=grouped.get(region.page)??[];items.push({question,part,region});grouped.set(region.page,items);
 }
 const jobs=[...grouped];let cursor=0,done=0;
 async function worker(){
  while(cursor<jobs.length){
   const [page,items]=jobs[cursor++];const img=new Image();img.src=pages[page].image;await img.decode();
   const crops=new Map<string,string>();
   for(const item of items){const r=item.region,key=[r.x,r.y,r.w,r.h].join(':');let cropped=crops.get(key);if(cropped===undefined){cropped=cropDecoded(img,r);crops.set(key,cropped)}result[item.question][item.part]=cropped}
   img.src='';done++;if(done===jobs.length||done%4===0)progress?.(done,jobs.length);
   await new Promise<void>(resolve=>setTimeout(resolve,0));
  }
 }
 await Promise.all(Array.from({length:Math.min(2,jobs.length)},worker));
 return result;
}

// Preview an on-device export without re-running question extraction.
export function previewDocument(data:ArrayBuffer){
 return pdfjs.getDocument({data})
}
