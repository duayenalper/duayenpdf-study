import type {Region} from './storage';
import type {KeyCandidate} from './answerKey';
import {normalizeMarker,questionPageBottom,type PositionedText,type QuestionStart,type PageColumns} from './pdfLayout';

export type ReviewAnchor={number:number;page:number;x:number;y:number;w:number;h:number;anchorX:number;anchorY:number};
export type ReviewProposal=ReviewAnchor&{test:string;id:string;kind:'anchor'|'page';pageOptions:number[]};
type ReviewPage={regions:Region[];reviewAnchors?:ReviewAnchor[];isAnswerKey?:boolean};
const identity=(test:string,n:number)=>JSON.stringify([test,n]);
const order=(r:{page:number;x:number;y:number})=>[r.page,Number(r.x>.4),r.y] as const;
const compare=(a:{page:number;x:number;y:number},b:{page:number;x:number;y:number})=>{const x=order(a),y=order(b);return x[0]-y[0]||x[1]-y[1]||x[2]-y[2]};

/** Printed, aligned numeric anchors without a complete text option sequence.
 * This is a REVIEW proposal, not a detected question and never a scored answer. */
export function collectReviewAnchors(items:PositionedText[],starts:QuestionStart[],columns:PageColumns,regions:Region[],page:number):ReviewAnchor[]{
 const out:ReviewAnchor[]=[],bottom=Math.min(.96,questionPageBottom(items,starts));
 for(const s of starts){
  if(s.y<.07||s.y>.90||s.x>.78)continue;
  const col=columns.isSingleColumn?0:Number(s.x>=columns.gutterX);
  const x0=columns.isSingleColumn||col===0?0:columns.gutterX,x1=columns.isSingleColumn||col===1?1:columns.gutterX;
  const aligned=columns.isSingleColumn?columns.leftStart:col===0?columns.leftStart:columns.rightStart;
  if(Math.abs(s.x-aligned)>.025)continue;
  const marker=new RegExp('^'+s.number+'[.)](?:\\s|$)');
  const markerItem=items.find(i=>Math.abs(i.x-s.x)<.004&&Math.abs(i.y-s.y)<.003&&marker.test(normalizeMarker(i.text)));
  if(!markerItem)continue;
  if(regions.some(r=>s.x>=r.x&&s.x<r.x+r.w&&s.y>=r.y&&s.y<r.y+r.h))continue;
  const next=starts.filter(t=>t!==s&&t.y>s.y+.025&&Math.abs(t.x-s.x)<.028&&t.x>=x0&&t.x<x1).sort((a,b)=>a.y-b.y)[0];
  const y=Math.max(0,s.y-.022),end=Math.min(bottom,next?next.y-.022:bottom);
  if(end-y<.055)continue;
  const body=normalizeMarker(markerItem.text).replace(marker,'')+' '+items.filter(i=>i.x>=s.x+.012&&i.x<x1&&i.y>=s.y-.003&&i.y<Math.min(end,s.y+.05)).map(i=>i.text).join(' ');
  if((body.match(/\p{L}/gu)||[]).length<12)continue;
  // Never suggest a box which contains an already accepted question.
  if(regions.some(r=>r.x<x1&&r.x+r.w>x0&&r.y<end-.008&&r.y+r.h>y+.008))continue;
  out.push({page,number:s.number,x:x0,y,w:x1-x0,h:end-y,anchorX:s.x,anchorY:s.y});
 }
 return out
}

/** Match only validated printed identities with adjacent accepted evidence.
 * Ambiguous candidates, mixed-scope pages and duplicates remain unresolved. */
export function suggestMissingRegions(pages:ReviewPage[],keys:KeyCandidate[],accepted:Region[]=pages.flatMap(p=>p.regions)):ReviewProposal[]{
 const allowed=new Set(keys.filter(k=>k.validatedScope&&k.test).map(k=>identity(k.test!,k.number)));
 const existing=new Set(accepted.filter(r=>r.test&&r.number!==undefined).map(r=>identity(r.test!,r.number!)));
 const byPage=new Map<number,Region[]>();
 for(const r of accepted){if(r.shared)continue;const a=byPage.get(r.page)??[];a.push(r);byPage.set(r.page,a)}
 const proposals=new Map<string,ReviewProposal[]>();
 for(let i=0;i<pages.length;i++){
  const p=pages[i];if(p.isAnswerKey)continue;
  const local=byPage.get(i)??[];
  const scopes=[...new Set(local.map(r=>r.test).filter(Boolean))];
  if(scopes.length!==1)continue;
  const test=scopes[0]!;
  const nearby=[...(byPage.get(i-1)??[]),...local,...(byPage.get(i+1)??[])].filter(r=>r.test===test);
  for(const a of p.reviewAnchors??[]){
   const id=identity(test,a.number);
   if(!allowed.has(id)||existing.has(id))continue;
   const before=nearby.some(r=>r.number===a.number-1&&compare(r,a)<0);
   const after=nearby.some(r=>r.number===a.number+1&&compare(r,a)>0);
   if(!before&&!after)continue;
   const proposal:ReviewProposal={...a,test,id,kind:'anchor',pageOptions:[a.page]};
   const group=proposals.get(id)??[];group.push(proposal);proposals.set(id,group);
  }
 }
 const result=[...proposals.values()].filter(a=>a.length===1).map(a=>a[0]);
 // If an anchor is unreadable, bracket a bounded source-page range from
 // neighboring unique identities. The student must pick the actual page
 // and draw the full question; no guessed crop is added.
 const acceptedByIdentity=new Map<string,Region[]>(),acceptedByScope=new Map<string,Region[]>();
 for(const r of accepted){if(r.shared||!r.test||r.number===undefined)continue;const k=identity(r.test,r.number);const a=acceptedByIdentity.get(k)??[];a.push(r);acceptedByIdentity.set(k,a);const scope=acceptedByScope.get(r.test)??[];scope.push(r);acceptedByScope.set(r.test,scope)}
 const offered=new Set(result.map(r=>r.id));
 for(const k of keys){
  if(!k.validatedScope||!k.test)continue;
  const id=identity(k.test,k.number);
  if(existing.has(id)||proposals.has(id)||offered.has(id))continue;
  const scope=acceptedByScope.get(k.test)??[];
  const unique=scope.filter(r=>acceptedByIdentity.get(identity(k.test!,r.number!))?.length===1);
  const before=unique.filter(r=>r.number!<k.number).sort((a,b)=>b.number!-a.number!)[0];
  const after=unique.filter(r=>r.number!>k.number).sort((a,b)=>a.number!-b.number!)[0];
  if(!before||!after||after.number!-before.number!>7||after.page-before.page>2||compare(before,after)>=0)continue;
  const options=Array.from({length:after.page-before.page+1},(_,j)=>before.page+j).filter(page=>!pages[page]?.isAnswerKey&&!(byPage.get(page)??[]).some(r=>r.test&&r.test!==k.test));
  if(!options.length)continue;
  result.push({id,test:k.test,number:k.number,page:options[0],x:0,y:0,w:0,h:0,anchorX:0,anchorY:0,kind:'page',pageOptions:options});offered.add(id)
 }
 return result.sort((a,b)=>a.page-b.page||a.number-b.number||compare(a,b))
}

export function insertReviewedRegion(groups:Region[][],proposal:ReviewProposal,box:Pick<Region,'x'|'y'|'w'|'h'>,choiceCount:4|5):Region[][]{
 if(!proposal.pageOptions.includes(proposal.page)||groups.some(g=>g.some(r=>!r.shared&&r.test===proposal.test&&r.number===proposal.number)))return groups;
 const {x,y,w,h}=box;
 if(![x,y,w,h].every(Number.isFinite)||x<0||y<0||w<.01||h<.01||x+w>1.000001||y+h>1.000001)return groups;
 const region:Region={page:proposal.page,number:proposal.number,test:proposal.test,x,y,w,h,choiceCount};
 if(groups.some(g=>g.some(r=>!r.shared&&r.page===proposal.page&&intersection(r,region)>.12*Math.min(r.w*r.h,region.w*region.h))))return groups;
 const next=[...groups];const at=next.findIndex(g=>g[0]&&compare(g[0],region)>0);
 next.splice(at<0?next.length:at,0,[region]);return next
}

type OCRBox={x:number;y:number;w:number;h:number;number?:number;choiceCount?:4|5};
const intersection=(a:OCRBox,b:OCRBox)=>Math.max(0,Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y));
/** Auto-retry is allowed only for a unique, independently scoped proposal
 * with a complete OCR choice sequence and a non-overlapping source box. */
export function validateReviewOCRBox(proposal:ReviewProposal,box:OCRBox,accepted:Region[]):Region|undefined{
 if(!proposal.pageOptions.includes(proposal.page)||box.number!==proposal.number||(box.choiceCount!==4&&box.choiceCount!==5))return;
 if(![box.x,box.y,box.w,box.h].every(Number.isFinite)||box.x<0||box.y<0||box.w<.01||box.h<.01||box.x+box.w>1.000001||box.y+box.h>1.000001)return;
 const region:Region={...box,page:proposal.page,number:proposal.number,test:proposal.test};
 if(accepted.some(r=>!r.shared&&r.test===proposal.test&&r.number===proposal.number))return;
 if(accepted.some(r=>!r.shared&&r.page===proposal.page&&intersection(r,region)>.12*Math.min(r.w*r.h,region.w*region.h)))return;
 if(proposal.kind==='anchor'){
  if(intersection(proposal,region)<.55*Math.min(proposal.w*proposal.h,region.w*region.h))return;
  if(proposal.anchorY<region.y-.025||proposal.anchorY>region.y+.055||proposal.anchorX<region.x-.025||proposal.anchorX>region.x+region.w+.005)return
 }else{
  const earlier=accepted.filter(r=>!r.shared&&r.test===proposal.test&&r.number===proposal.number-1&&r.page===proposal.page);
  const later=accepted.filter(r=>!r.shared&&r.test===proposal.test&&r.number===proposal.number+1&&r.page===proposal.page);
  if(earlier.length!==1||later.length!==1||compare(earlier[0],region)>=0||compare(region,later[0])>=0)return
 }
 return region
}
