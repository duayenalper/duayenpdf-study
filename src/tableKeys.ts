import {buildTopicIndex,type KeyCandidate} from './answerKey';
import type {PositionedText} from './pdfLayout';
const compact=(s:string)=>s.replace(/þ/g,'ş').replace(/Þ/g,'Ş').replace(/ā/g,'ğ').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
const decodedHeader=(s:string)=>compact(s.replace(/ğ/g,'i').replace(/Ğ/g,'İ').replace(/Ö(?=[a-zçğıöşü]|\s|$)/g,'ı').replace(/ā|Ā/g,'ğ').replace(/İ(?=[a-zçğıöşü])/g,'Ş'));
const label=(s:string)=>s.trim().match(/^(\d{1,2})\s*\.\s*T\s*E\s*S\s*T(?:\s*-?\s*([A-E]))?$/iu);
const scope=(topic:string,n:string,suffix='')=>'table:'+topic+':'+Number(n)+suffix.toLowerCase();
const center=(i:PositionedText)=>i.x+(i.w??0)/2;

/** Link answer cells to their printed numeric columns, not to the order of
 * non-empty cells. Accept only explicit topic + consecutive header + test rows. */
export function tableKeyCandidates(items:PositionedText[],page:number):KeyCandidate[]{
 const rows:PositionedText[][]=[];
 for(const i of [...items].sort((a,b)=>a.y-b.y)){
  if(i.y<.04||i.y>.97)continue;
  const last=rows[rows.length-1];
  if(last&&Math.abs(last[0].y-i.y)<.003)last.push(i);else rows.push([i]);
 }
 let columns:PositionedText[]=[],topic='',prior:string|undefined;
 const result:KeyCandidate[]=[];
 for(const row of rows){
  row.sort((a,b)=>a.x-b.x);
  if(row.length>=5&&row.every((v,i)=>v.text===String(i+1))&&prior){
   const gaps=row.slice(1).map((v,i)=>center(v)-center(row[i]));
   if(gaps.every(g=>g>.012)&&Math.max(...gaps)<Math.min(...gaps)*1.4){
    columns=row;topic=prior;prior=undefined;continue;
   }
  }
  const m=label(row[0].text);
  if(m&&columns.length&&topic){
   const cells=row.slice(1),mapped:KeyCandidate[]=[];
   const tolerance=(center(columns[1])-center(columns[0]))*.35;
   if(cells.length<2||cells.some(c=>!/^[A-E]$/.test(c.text))){columns=[];continue}
   let valid=true;
   for(const cell of cells){
    const indexes=columns.map((c,i)=>Math.abs(center(c)-center(cell))<tolerance?i:-1).filter(i=>i>=0);
    if(indexes.length!==1||mapped.some(k=>k.number===indexes[0]+1)){valid=false;break}
    mapped.push({number:indexes[0]+1,letter:cell.text,test:scope(topic,m[1],m[2]),page,y:cell.y});
   }
   // An internal blank remains unresolved, and invalidates this run.
   if(valid&&mapped.every((k,i)=>k.number===i+1))result.push(...mapped);
   continue;
  }
  columns=[];topic='';
  const title=row.map(x=>x.text).join(' ').trim().replace(/^\d{1,3}\.\s+/,'');
  prior=/\p{L}/u.test(title)&&title.length>=4&&title.length<140&&title===title.toLocaleUpperCase('tr-TR')?compact(title):undefined;
 }
 // Duplicate rows with the same identity but differing values are not valid.
 const grouped=new Map<string,KeyCandidate[]>();
 for(const k of result){const a=grouped.get(k.test!)??[];a.push(k);grouped.set(k.test!,a)}
 return grouped.size>=2?[...grouped.values()].filter(a=>a.every((k,i)=>k.number===i+1)).flat():[];
}


/** A narrowly bounded spelling repair for an explicit title (not question
 * prose). Require a unique close key topic and an existing exact test ID. */
function editDistance(a:string,b:string):number{
 let prior=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){
  const row=[i];
  for(let j=1;j<=b.length;j++)row.push(Math.min(row[j-1]+1,prior[j]+1,prior[j-1]+(a[i-1]===b[j-1]?0:1)));
  prior=row
 }
 return prior[b.length]
}
function approximateTopic(lines:string[],number:string,suffix:string,topics:string[],validIds:Set<string>):string|undefined{
 const text=lines.filter(s=>!/^\d{1,2}\.?$/.test(s)&&!/^[A-E]$/i.test(s)).join(' ')
  .replace(/\b\d{1,2}\s*\.?\s*T\s*E\s*S\s*T(?:\s*-?\s*[A-E])?(?:\s|$)/giu,' ')
  .replace(/T\s*E\s*S\s*T/giu,' ');
 const strip=(h:string)=>h.replace(/^(?:turkdiliveedebiyati|turkdiliveedebiyaty|tcinkilaptarihiveataturkculuk|matematik|matematgk|kimya|kgmya|biyoloji|fizik|fgzgk|tarih|cografya|felsefe|turkce|edebiyat)+/,'')
  .replace(/(?:turkdiliveedebiyati|tcinkilaptarihiveataturkculuk|matematik|matematgk|kimya|kgmya|biyoloji|fizik|fgzgk|tarih|cografya|felsefe|turkce|edebiyat)+$/,'');
 const variants=[...new Set([strip(compact(text)),strip(decodedHeader(text))])].filter(s=>s.length>=12);
 const ranked=topics.filter(t=>t.length>=12&&validIds.has(scope(t,number,suffix))).map(t=>({t,d:Math.min(...variants.map(h=>Math.abs(h.length-t.length)>3?99:editDistance(h,t)))})).sort((a,b)=>a.d-b.d);
 const best=ranked[0];
 return best&&best.d<=Math.min(3,Math.floor(best.t.length*.075))&&(ranked[1]?.d??99)>=best.d+2?best.t:undefined
}
export function applyTableScopes<T extends {text:string;regions:{test?:string;number?:number}[];shared?:{region:{test?:string}}[];keyCandidates?:KeyCandidate[]}>(pages:T[]):void{
 const validIds=new Set(pages.flatMap(p=>p.keyCandidates??[]).filter(k=>k.test?.startsWith('table:')).map(k=>k.test!));
 const topics=[...new Set([...validIds].map(k=>k.split(':')[1]))].sort((a,b)=>b.length-a.length);
 if(!topics.length)return;
 const unresolved:{page:number;number:string;suffix:string}[]=[];
 for(const [page,p] of pages.entries()){
  if(!p.regions.length)continue;
  const first=p.text.split(/\r?\n/).slice(0,6).map(s=>s.trim());
  const qIndex=first.findIndex(s=>/^\d{1,3}\s*[.)]\s+\p{L}/u.test(s)&&!/^\d{1,2}\s*\.\s*T\s*E\s*S\s*T/i.test(s));
  const lines=(qIndex>=0?first.slice(0,qIndex):first).filter(Boolean);
  const header=lines.join(' '),embedded=header.match(/(?:^|\s)(\d{1,2})\s*\.?\s*T\s*E\s*S\s*T(?:\s*-?\s*([A-E]))?(?:\s|$)/iu);
  let number=embedded?.[1],suffix=embedded?.[2]??'';
  if(!number){
   const testIndex=lines.findIndex(s=>/T\s*E\s*S\s*T$/iu.test(s));
   if(testIndex<0)continue;
   // First test page can print the number on its own row or next to topic.
   const tail=lines.slice(testIndex+1, testIndex+4);
   const numeric=tail.map((s,i)=>({m:s.match(/(?:^|\s)(\d{1,2})$/),i})).find(x=>x.m);
   if(!numeric?.m)continue;
   number=numeric.m[1];suffix=/^[A-E]$/i.test(tail[numeric.i+1]??'')?tail[numeric.i+1]:'';
  }
  const normalized=compact(header.replace(/T\s*E\s*S\s*T/giu,''));
  const stripped=normalized.replace(/(?:matematik|matematgk|kimya|kgmya|biyoloji|fizik|fgzgk|tarih|cografya|felsefe|turkce|edebiyat)/g,'');
  const decoded=decodedHeader(header.replace(/T\s*E\s*S\s*T/giu,''));
  const decodedStripped=decoded.replace(/(?:matematik|matematgk|kimya|kgmya|biyoloji|fizik|fgzgk|tarih|cografya|felsefe|turkce|edebiyat)/g,'');
  const direct=topics.find(t=>normalized.includes(t))??topics.find(t=>stripped.includes(t))??topics.find(t=>decoded.includes(t))??topics.find(t=>decodedStripped.includes(t));
  // Key and question heading may use singular vs plural before "ve".
  // Only a single unambiguous known title with the exact test suffix qualifies.
  const plural=topics.filter(t=>[normalized,stripped,decoded,decodedStripped].some(h=>h.includes(t.replace(/(?:ler|lar)(?=ve)/g,'')))&&validIds.has(scope(t,number!,suffix)));
  const topic=direct??(plural.length===1?plural[0]:undefined)??approximateTopic(lines,number,suffix,topics,validIds);
  if(!topic){unresolved.push({page,number,suffix});continue}
  const id=scope(topic,number,suffix);
  // Scope must actually exist in the key inventory; printed solved examples
  // and appendix questions stay separate.
  if(!validIds.has(id)){unresolved.push({page,number,suffix});continue}
  for(const r of p.regions)r.test=id;
  for(const s of p.shared??[])s.region.test=id;
 }
 // A reversed label ("TEST 3") is a separate fallback, never allowed
 // to override the original explicitly validated scope.
 for(const [page,p] of pages.entries()){
  if(!p.regions.length||p.regions.some(r=>r.test?.startsWith('table:')))continue;
  const header=p.text.split(/\r?\n/)[0]?.trim()??'';
  const m=header.match(/^(.*?)\s+T\s*E\s*S\s*T\s+(\d{1,2})(?:\s*-\s*([A-E]))?$/iu);
  if(!m)continue;
  const variants=[compact(m[1]),decodedHeader(m[1])];
  const matches=topics.filter(t=>variants.some(v=>v.endsWith(t))&&validIds.has(scope(t,m[2],m[3]??'')));
  if(matches.length!==1)continue;
  const id=scope(matches[0],m[2],m[3]??'');
  for(const r of p.regions)r.test=id;for(const s of p.shared??[])s.region.test=id;
 }
 const sourceIndex=buildTopicIndex(pages,topics,'table:',compact);
 for(const u of unresolved){
  const topic=sourceIndex.get(u.page);if(!topic)continue;
  const id=scope(topic,u.number,u.suffix);if(!validIds.has(id))continue;
  const p=pages[u.page];if(p.regions.some(r=>r.test?.startsWith('table:')))continue;for(const r of p.regions)r.test=id;for(const s of p.shared??[])s.region.test=id
 }

 // Explicit labels may have embedded-font digits, or print the A/B
 // variant adjacent to the title rather than next to the numeric test.
 // This fallback never replaces a validated scope.
 for(const p of pages){
  if(!p.regions.length||p.regions.some(r=>r.test?.startsWith('table:')))continue;
  const rows=p.text.split(/\r?\n/).slice(0,7).map(r=>r.trim());
  const end=rows.findIndex(r=>/^\d{1,3}[.)](?:\s|$)/.test(r)&&!/^\d{1,2}\.\s*T\s*E\s*S\s*T/i.test(r));
  const head=(end<0?rows:rows.slice(0,end)).join(' ').replace(/[\x13-\x1c](?=\.\s*T\s*E\s*S\s*T)/g,c=>String.fromCharCode(c.charCodeAt(0)+29));
  const forward=[...head.matchAll(/(?:^|\s)(\d{1,2})\s*\.\s*T\s*E\s*S\s*T(?:\s*-\s*([A-E]))?(?=\s|$)/giu)];
  const reverse=[...head.matchAll(/(?:^|\s)T\s*E\s*S\s*T\s+(\d{1,2})(?:\s*-\s*([A-E]))?(?=\s|$)/giu)];
  const labels=forward.length?forward:reverse;
  if(!labels.length||new Set(labels.map(m=>m[1]+(m[2]??''))).size!==1)continue;
  const number=labels[0][1],variant=head.match(/\bTest\s+([A-E])(?=\s|$)/i)?.[1];
  const suffix=labels[0][2]??variant??'';
  if(labels[0][2]&&variant&&variant.toLowerCase()!==labels[0][2].toLowerCase())continue;
  const text=head.replace(/(?:^|\s)\d{1,2}\s*\.\s*T\s*E\s*S\s*T(?:\s*-\s*[A-E])?(?=\s|$)/giu,' ')
   .replace(/(?:^|\s)T\s*E\s*S\s*T\s+\d{1,2}(?:\s*-\s*[A-E])?(?=\s|$)/giu,' ')
   .replace(/\bTest\s+[A-E](?=\s|$)/gi,' ');
  const variants=[compact(text),decodedHeader(text),compact(text.replace(/ğ/g,'i').replace(/İ(?=[a-zçğıöşü])/g,'Ş').replace(/Ö/g,'ı'))].map(v=>v.replace(/turkdiliveedebiyati|turkdiliveedebiyaty|turkdglgveedebgyati|matematik|matematgk|kimya|fizik|biyoloji|tarih|cografya|felsefe/g,''));
  const matches=topics.filter(t=>validIds.has(scope(t,number,suffix))&&variants.some(v=>v===t||v.endsWith(t)));
  if(matches.length!==1)continue;
  const id=scope(matches[0],number,suffix);for(const r of p.regions)r.test=id;for(const s of p.shared??[])s.region.test=id
 }
 // Recompute index agreement after explicit alternate labels are resolved.
 // The index may establish the topic, but the test number and variant
 // must still appear in the header.
 const verifiedIndex=buildTopicIndex(pages,topics,'table:',compact);
 for(const [i,p] of pages.entries()){
  if(!p.regions.length||p.regions.some(r=>r.test?.startsWith('table:')))continue;
  const topic=verifiedIndex.get(i);if(!topic)continue;
  const rows=p.text.split(/\r?\n/).slice(0,7).map(r=>r.trim());
  const end=rows.findIndex(r=>/^\d{1,3}[.)](?:\s|$)/.test(r)&&!/^\d{1,2}\.\s*T\s*E\s*S\s*T/i.test(r));
  const headerRows=end<0?rows:rows.slice(0,end),head=headerRows.join(' ').replace(/[\x13-\x1c](?=\.\s*T\s*E\s*S\s*T)/g,c=>String.fromCharCode(c.charCodeAt(0)+29));
  if(/(?:Ç|C)ÖZÜMLÜ|(?:Ç|C)OZUMLU/i.test(head))continue;
  const forward=[...head.matchAll(/(?:^|\s)(\d{1,2})\s*\.\s*T\s*E\s*S\s*T(?:\s*-\s*([A-E]))?(?=\s|$)/giu)];
  const reverse=[...head.matchAll(/(?:^|\s)T\s*E\s*S\s*T\s+(\d{1,2})(?:\s*-\s*([A-E]))?(?=\s|$)/giu)];
  const labels=forward.length?forward:reverse;
  let number:string|undefined,suffix='';
  if(labels.length){
   if(new Set(labels.map(m=>m[1]+(m[2]??''))).size!==1)continue;
   number=labels[0][1];suffix=labels[0][2]??'';
  }else{
   const ti=headerRows.findIndex(r=>/T\s*E\s*S\s*T$/i.test(r));
   if(ti<0)continue;
   const tail=headerRows.slice(ti+1,ti+4);
   const numeric=tail.map((r,j)=>({m:r.match(/(?:^|\s)(\d{1,2})$/),j})).filter(v=>v.m);
   if(numeric.length!==1)continue;
   number=numeric[0].m![1];suffix=/^[A-E]$/i.test(tail[numeric[0].j+1]??'')?tail[numeric[0].j+1]:'';
  }
  const variant=head.match(/\bTest\s+([A-E])(?=\s|$)/i)?.[1];
  if(suffix&&variant&&suffix.toLowerCase()!==variant.toLowerCase())continue;
  const id=scope(topic,number!,suffix||variant||'');if(!validIds.has(id))continue;
  for(const r of p.regions)r.test=id;for(const s of p.shared??[])s.region.test=id
 }
 // Continuation without a legible printed TEST label: require the same
 // explicit title at the top, immediately adjacent page, and a complete
 // consecutive tail ending at the last independently printed key number.
 const maxNumbers=new Map<string,number>();
 for(const k of pages.flatMap(p=>p.keyCandidates??[])){
  if(k.test?.startsWith('table:'))maxNumbers.set(k.test,Math.max(maxNumbers.get(k.test)??0,k.number))
 }
 for(let i=1;i<pages.length;i++){
  const p=pages[i],prev=pages[i-1];
  if(!p.regions.length||!prev.regions.length||p.regions.some(r=>r.test?.startsWith('table:')))continue;
  const scopes=[...new Set(prev.regions.map(r=>r.test))];
  if(scopes.length!==1||!scopes[0]?.startsWith('table:'))continue;
  const id=scopes[0],topic=id.split(':')[1];
  const header=p.text.split(/\r?\n/).slice(0,3).filter(r=>!/^\s*\d+[.)]/.test(r)).join(' ');
  if(/T\s*E\s*S\s*T|(?:Ç|C)ÖZÜMLÜ/i.test(header))continue;
  if(![compact(header),decodedHeader(header)].some(t=>t.includes(topic)))continue;
  const nums=p.regions.map(r=>r.number??0),last=Math.max(...prev.regions.map(r=>r.number??0));
  if(!last||nums[0]!==last+1||nums.some((n,j)=>j>0&&n!==nums[j-1]+1)||nums[nums.length-1]!==maxNumbers.get(id))continue;
  for(const r of p.regions)r.test=id;for(const s of p.shared??[])s.region.test=id
 }

}
