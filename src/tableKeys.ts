import type {KeyCandidate} from './answerKey';
import type {PositionedText} from './pdfLayout';
const compact=(s:string)=>s.replace(/þ/g,'ş').replace(/Þ/g,'Ş').replace(/ā/g,'ğ').toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
const decodedHeader=(s:string)=>compact(s.replace(/ğ/g,'i').replace(/Ğ/g,'İ').replace(/Ö(?=[a-zçğıöşü]|\s|$)/g,'ı').replace(/ā|Ā/g,'ğ').replace(/İ(?=[a-zçğıöşü])/g,'Ş'));
const label=(s:string)=>s.trim().match(/^(\d{1,2})\s*\.\s*TEST(?:\s*-?\s*([A-E]))?$/iu);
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

export function applyTableScopes<T extends {text:string;regions:{test?:string;number?:number}[];shared?:{region:{test?:string}}[];keyCandidates?:KeyCandidate[]}>(pages:T[]):void{
 const validIds=new Set(pages.flatMap(p=>p.keyCandidates??[]).filter(k=>k.test?.startsWith('table:')).map(k=>k.test!));
 const topics=[...new Set([...validIds].map(k=>k.split(':')[1]))].sort((a,b)=>b.length-a.length);
 if(!topics.length)return;
 for(const p of pages){
  if(!p.regions.length)continue;
  const first=p.text.split(/\r?\n/).slice(0,6).map(s=>s.trim());
  const qIndex=first.findIndex(s=>/^\d{1,3}\s*[.)]\s+\p{L}/u.test(s)&&!/^\d{1,2}\s*\.\s*T\s*EST/i.test(s));
  const lines=(qIndex>=0?first.slice(0,qIndex):first).filter(Boolean);
  const header=lines.join(' '),embedded=header.match(/(?:^|\s)(\d{1,2})\s*\.?\s*T\s*EST(?:\s*-?\s*([A-E]))?(?:\s|$)/iu);
  let number=embedded?.[1],suffix=embedded?.[2]??'';
  if(!number){
   const testIndex=lines.findIndex(s=>/T\s*EST$/iu.test(s));
   if(testIndex<0)continue;
   // First test page can print the number on its own row or next to topic.
   const tail=lines.slice(testIndex+1, testIndex+4);
   const numeric=tail.map((s,i)=>({m:s.match(/(?:^|\s)(\d{1,2})$/),i})).find(x=>x.m);
   if(!numeric?.m)continue;
   number=numeric.m[1];suffix=/^[A-E]$/i.test(tail[numeric.i+1]??'')?tail[numeric.i+1]:'';
  }
  const normalized=compact(header.replace(/T\s*EST/giu,''));
  const stripped=normalized.replace(/(?:matematik|matematgk|kimya|kgmya|biyoloji|fizik|fgzgk|tarih|cografya|felsefe|turkce|edebiyat)/g,'');
  const decoded=decodedHeader(header.replace(/T\s*EST/giu,''));
  const decodedStripped=decoded.replace(/(?:matematik|matematgk|kimya|kgmya|biyoloji|fizik|fgzgk|tarih|cografya|felsefe|turkce|edebiyat)/g,'');
  const direct=topics.find(t=>normalized.includes(t))??topics.find(t=>stripped.includes(t))??topics.find(t=>decoded.includes(t))??topics.find(t=>decodedStripped.includes(t));
  // Key and question heading may use singular vs plural before "ve".
  // Only a single unambiguous known title with the exact test suffix qualifies.
  const plural=topics.filter(t=>[normalized,stripped,decoded,decodedStripped].some(h=>h.includes(t.replace(/(?:ler|lar)(?=ve)/g,'')))&&validIds.has(scope(t,number!,suffix)));
  const topic=direct??(plural.length===1?plural[0]:undefined);
  if(!topic)continue;
  const id=scope(topic,number,suffix);
  // Scope must actually exist in the key inventory; printed solved examples
  // and appendix questions stay separate.
  if(!validIds.has(id))continue;
  for(const r of p.regions)r.test=id;
  for(const s of p.shared??[])s.region.test=id;
 }
}
