/** Conservative answer-key extraction: only key sections, never question options. */
export type KeyPage={text:string;regions:{number?:number;test?:string}[];keyCandidates?:KeyCandidate[]};
export type KeyCandidate={number:number;letter:string;test?:string;page:number;cluster?:number};
export type KeyMatch={letter?:string;status:'found'|'missing'|'ambiguous';source?:string;choices?:string[]};
export type KeyQuestion={id:string;number?:number;test?:string;page?:number};
const fold=(s:string)=>s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
export function isKeyPage(s:string){
 if(/\b(?:cevap\s*anahtar(?:i|lari)?|yanit\s*anahtar(?:i|lari)?|answer\s*key)\b/.test(fold(s)))return true;
 // OCR can omit a high-contrast title. Require strong structural evidence:
 // a test heading plus a compact, explicit answer row and no printed option row.
 const lines=s.split(/\r?\n/);
 return lines.some(l=>testId(l))&&lines.some(l=>pairs(l).length>=3)&&!lines.some(l=>/\b[A-E]\)\s*\S/.test(l));
}
export function testId(s:string):string|undefined{
 const t=fold(s);const m=t.match(/(?:^|\b)(?:test|deneme|bolum)(?:\s+|\s*[-:.]\s*)(\d{1,3}|[a-z])(?=\s|[.:–—-]|$)|(?:^|\b)(\d{1,3})\s*[.)-]?\s*(?:test|deneme|bolum)\b/);
 if(m)return 'test-'+(m[1]||m[2]);
 const code=t.match(/\b(?:tyt|ayt)\s*\/\s*(tur|sos|mat|tem|fen|tde-sb1|sb2)\b/);
 const codes:Record<string,string>={tur:'turkce',sos:'sosyal bilimler',mat:'matematik',tem:'matematik',fen:'fen bilimleri','tde-sb1':'turk dili ve edebiyati-sosyal bilimler-1',sb2:'sosyal bilimler-2'};
 if(code)return 'subject-'+codes[code[1]];
 // Single-subject KPSS codes only — skip combined GY-GK booklet lines.
 if(!/\bgy\b/.test(t)||!/\bgk\b/.test(t)){
  const kpss=t.match(/\bkpss\s*\/\s*(gy|gk)\b/)||t.trim().match(/^(gy|gk)(?:\s+testi)?$/);
  if(kpss)return 'subject-'+(kpss[1]==='gy'?'genel yetenek':'genel kultur');
 }
 const subject=t.trim().match(/^(turkce|(?:temel )?matematik|geometri|fen bilimleri|sosyal bilimler(?:-[12])?|turk dili ve edebiyati-sosyal bilimler-1|sosyal bilgiler|tarih|cografya|fizik|kimya|biyoloji|ingilizce|din kulturu|genel yetenek|genel kultur)(?:\s+testi|\s+bolumu)?\s*[:.]?$/);
 return subject?'subject-'+subject[1].replace(/^temel /,''):undefined;
}
export function pageTest(s:string){
 const lines=s.split(/\r?\n/);
 // Prefer an explicit subject/test title near the top; fall back to any clear title on the page.
 return lines.slice(0,8).map(testId).find(Boolean)||lines.map(testId).find(Boolean);
}
function pairs(line:string):{number:number;letter:string}[]{
 const clean=line.trim().replace(/^(?:soru(?:lar)?|cevap(?:lar)?|yanıt(?:lar)?)\s*[:|]?\s*/i,'');
 const pattern=/(\d{1,3})\s*[-–—.:)=|/]?\s*([A-E])(?=\s|[,;|/]|$)/gi;
 const matches=[...clean.matchAll(pattern)];
 if(!matches.length)return [];
 // Reject prose, equations and explanatory solutions; only pair separators remain.
 if(clean.replace(pattern,'').replace(/[\s,;|/]+/g,'')!=='')return [];
 return matches.map(m=>({number:+m[1],letter:m[2].toUpperCase()})).filter(x=>x.number>0);
}

/** True when a key run looks like a finished consecutive series (enough to split on restart). */
function coherentKeyRun(cur:KeyCandidate[]):boolean{
 const nums=[...new Set(cur.map(k=>k.number))].sort((a,b)=>a-b);
 if(nums.length<2)return false;
 const span=nums[nums.length-1]-nums[0]+1;
 return nums.length/span>=.75;
}

function textKeysFromPage(text:string,page:number,carried?:string):{keys:KeyCandidate[];scope?:string}{
 const result:KeyCandidate[]=[];
 let scope=carried;let numbers:number[]|undefined;let cluster=0;
 for(const raw of text.split(/\r?\n/)){
  let line=raw.trim();if(!line)continue;
  if(isKeyPage(line)){line=line.replace(/(?:cevap|yanıt)\s*anahtar[ıiİI]?(?:ları)?\s*[:–—-]?\s*/i,'').trim();if(!line)continue}
  const id=testId(line);
  if(id){
   if(scope&&id!==scope&&result.some(k=>k.cluster===cluster))cluster++;
   scope=id;numbers=undefined;
   const match=line.match(/(?:test|deneme|bölüm)\s*[-:.]?\s*(?:\d{1,3}|[a-z])\s*[:–—-]?\s*(.*)$/i);
   line=match?.[1]?.trim()||'';if(!line)continue;
  }
  const bump=()=>{
   if(result.some(k=>k.cluster===cluster&&k.number===1)&&coherentKeyRun(result.filter(k=>k.cluster===cluster)))cluster++;
  };
  const explicit=pairs(line);
  if(explicit.length){
   if(explicit.some(x=>x.number===1))bump();
   result.push(...explicit.map(x=>({...x,test:scope,page,cluster})));
   numbers=undefined;continue;
  }
  const cleaned=line.replace(/^(?:soru(?:lar)?(?:\s*no)?|numara(?:lar)?|cevap(?:lar)?|yanıt(?:lar)?)\s*[:|]?\s*/i,'').trim();
  const interval=cleaned.match(/^(\d{1,3})\s*[-–—]\s*(\d{1,3})\s*:\s*([A-E\s,;|]+)$/i);
  if(interval){
   const first=+interval[1],last=+interval[2],letters=interval[3].replace(/[\s,;|]/g,'').toUpperCase();
   if(first>0&&last>=first&&last-first+1===letters.length){
    if(first===1)bump();
    result.push(...[...letters].map((letter,i)=>({number:first+i,letter,test:scope,page,cluster})));
   }
   numbers=undefined;continue;
  }
  const tokens=cleaned.split(/[\s,;|]+/).filter(Boolean);
  if(tokens.length>=2&&tokens.every(t=>/^\d{1,3}$/.test(t))){numbers=tokens.map(Number);continue}
  if(tokens.length&&tokens.every(t=>/^[A-E]$/i.test(t))){
   if(numbers&&numbers.length===tokens.length){
    if(numbers[0]===1)bump();
    result.push(...tokens.map((l,i)=>({number:numbers![i],letter:l.toUpperCase(),test:scope,page,cluster})));
   }
   numbers=undefined;continue;
  }
  numbers=undefined;
 }
 return {keys:result,scope};
}

/**
 * Merge positional column keys with text extraction.
 * Positional may only catch the top band; text must still add the lower cluster.
 */
export function extractKeys(pages:KeyPage[]):KeyCandidate[]{
 const result:KeyCandidate[]=[];let carried:string|undefined;
 for(let p=0;p<pages.length;p++){
  const page=pages[p];
  const positional=page.keyCandidates?.length?[...page.keyCandidates]:[];
  if(positional.length)result.push(...positional);
  if(!isKeyPage(page.text)){carried=undefined;continue}
  const fromText=textKeysFromPage(page.text,p+1,carried);
  carried=fromText.scope;
  if(!positional.length){result.push(...fromText.keys);continue}

  const posByTest=new Map<string,KeyCandidate[]>();
  for(const k of positional){
   const t=k.test||'';
   const list=posByTest.get(t)??[];list.push(k);posByTest.set(t,list);
  }
  // Group text keys by cluster; keep clusters whose (test, number-set) is not already covered.
  const byCluster=new Map<number,KeyCandidate[]>();
  for(const k of fromText.keys){
   const c=k.cluster??0;
   const list=byCluster.get(c)??[];list.push(k);byCluster.set(c,list);
  }
  for(const [,clusterKeys] of [...byCluster.entries()].sort((a,b)=>a[0]-b[0])){
   const clusterTest=clusterKeys.find(k=>k.test)?.test||'';
   const posSame=posByTest.get(clusterTest)||[];
   const posNums=new Set((posSame.length?posSame:positional).map(k=>k.number));
   const clusterNums=new Set(clusterKeys.map(k=>k.number));
   const overlap=[...clusterNums].filter(n=>posNums.has(n)).length;
   const sameTestCovered=!!clusterTest&&posByTest.has(clusterTest)&&overlap>=Math.min(clusterNums.size,posNums.size)*.8;
   const unscopedCovered=!clusterTest&&overlap>=Math.min(clusterNums.size,posNums.size)*.8;
   if(sameTestCovered||unscopedCovered)continue;
   result.push(...clusterKeys);
  }
 }
 return result;
}

/** Split questions into blocks when numbering resets or the test scope changes. */
export function questionBlocks(questions:KeyQuestion[]):KeyQuestion[][]{
 const blocks:KeyQuestion[][]=[];
 let cur:KeyQuestion[]=[];
 for(const q of questions){
  const prev=cur[cur.length-1];
  const reset=!!prev&&(
   q.number===1||
   (typeof q.number==='number'&&typeof prev.number==='number'&&q.number<prev.number)||
   (!!q.test&&!!prev.test&&q.test!==prev.test)
  );
  if(reset){blocks.push(cur);cur=[]}
  cur.push(q);
 }
 if(cur.length)blocks.push(cur);
 return blocks;
}

/**
 * Split keys into ordered consecutive series / spatial clusters.
 * First complete 1…n run → first series; restarted 1…n or new cluster/test → next.
 */
export function keySeries(keys:KeyCandidate[]):KeyCandidate[][]{
 const blocks:KeyCandidate[][]=[];
 let cur:KeyCandidate[]=[];
 let lastTest:string|undefined;
 let lastPage=-1;
 let lastCluster:number|undefined;
 for(const k of keys){
  const testChange=!!k.test&&!!lastTest&&k.test!==lastTest&&cur.length>0;
  const pageChange=cur.length>0&&lastPage>=0&&k.page!==lastPage;
  const clusterChange=cur.length>0&&k.cluster!==undefined&&lastCluster!==undefined&&k.cluster!==lastCluster;
  const dup=cur.some(x=>x.number===k.number);
  const restart=dup&&coherentKeyRun(cur);
  if(testChange||pageChange||clusterChange||restart){
   blocks.push(cur);cur=[];
   lastTest=undefined;
   lastCluster=undefined;
  }else if(dup){
   cur.push(k);
   if(k.test)lastTest=k.test;
   if(k.cluster!==undefined)lastCluster=k.cluster;
   lastPage=k.page;
   continue;
  }
  cur.push(k);
  lastPage=k.page;
  if(k.test)lastTest=k.test;
  if(k.cluster!==undefined)lastCluster=k.cluster;
 }
 if(cur.length)blocks.push(cur);
 return blocks;
}

/** @deprecated Prefer keySeries; kept for call sites that only need page/test splits. */
export function keyBlocks(keys:KeyCandidate[]):KeyCandidate[][]{return keySeries(keys)}

function assignBlock(qs:KeyQuestion[],keys:KeyCandidate[],out:Record<string,KeyMatch>){
 const byNumber=new Map<number,KeyCandidate[]>();
 for(const k of keys){
  const list=byNumber.get(k.number)??[];
  list.push(k);
  byNumber.set(k.number,list);
 }
 const dupNums=new Set<number>();
 const seen=new Set<number>();
 for(const q of qs){
  if(q.number==null)continue;
  if(seen.has(q.number))dupNums.add(q.number);
  seen.add(q.number);
 }
 // Series→block assignment is authoritative for this block — replace any early guess.
 for(const q of qs)delete out[q.id];
 for(const q of qs){
  if(q.number==null){out[q.id]={status:'missing'};continue}
  if(dupNums.has(q.number)&&!q.test){
   const all=byNumber.get(q.number)??[];
   if(all.length)out[q.id]={status:'ambiguous',choices:[...new Set(all.map(k=>k.letter))]};
   else out[q.id]={status:'missing'};
   continue;
  }
  const all=byNumber.get(q.number)??[];
  // Within a dedicated block, prefer this series' letters even if question test labels are wrong/copied.
  const letters=[...new Set(all.map(k=>k.letter))];
  if(letters.length===1){
   out[q.id]={status:'found',letter:letters[0],source:'PDF sayfa '+[...new Set(all.map(k=>k.page))].join(', ')};
  }else if(letters.length>1){
   out[q.id]={status:'ambiguous',choices:letters};
  }else{
   out[q.id]={status:'missing'};
  }
 }
}

/**
 * Match answer keys to questions:
 * 1) unambiguous number hits only when the question number is globally unique
 * 2) ordered key clusters/series → successive question blocks (never copy one test onto the next)
 */
export function matchKeys(questions:KeyQuestion[],keys:KeyCandidate[]):Record<string,KeyMatch>{
 const out:Record<string,KeyMatch>={};
 const series=keySeries(keys);
 const multiSeries=series.length>1;
 const qBlocks=questionBlocks(questions);
 const multiBlocks=qBlocks.length>1;

 for(const q of questions){
  if(!q.number){out[q.id]={status:'missing'};continue}
  const sameNum=questions.filter(x=>x.number===q.number);
  const duplicates=sameNum.length;
  const distinctTests=new Set(sameNum.map(x=>x.test).filter(Boolean) as string[]);
  const all=keys.filter(x=>x.number===q.number);
  const scoped=q.test?all.filter(x=>x.test===q.test):[];
  const unscoped=all.filter(x=>!x.test);
  const uniqueAcross=duplicates===1;
  const candidates=scoped.length?scoped:uniqueAcross?unscoped:[];
  const unique=[...new Set(candidates.map(c=>c.letter))];

  if(duplicates>1){
   // Only early-resolve when each duplicate carries a distinct test label and scope is clear.
   const labelsOk=!!q.test&&distinctTests.size===duplicates;
   if(labelsOk&&unique.length===1&&scoped.length&&!multiSeries){
    out[q.id]={status:'found',letter:unique[0],source:'PDF sayfa '+[...new Set(candidates.map(c=>c.page))].join(', ')};
   }else if(!q.test&&!multiSeries&&!multiBlocks){
    out[q.id]={status:'ambiguous',choices:[...new Set(all.map(x=>x.letter))]};
   }
   // Otherwise leave unset — ordered series→blocks must assign (prevents GY copy onto GK).
   continue;
  }
  if(multiSeries||multiBlocks){
   // Defer to ordered assignment whenever multiple key/question runs exist.
   if(unique.length===1&&scoped.length&&distinctTests.size<=1&&!multiBlocks){
    out[q.id]={status:'found',letter:unique[0],source:'PDF sayfa '+[...new Set(candidates.map(c=>c.page))].join(', ')};
   }
   continue;
  }
  if(unique.length>1){out[q.id]={status:'ambiguous',choices:[...new Set(all.map(x=>x.letter))]};continue}
  if(!candidates.length&&all.length){out[q.id]={status:'ambiguous',choices:[...new Set(all.map(x=>x.letter))]};continue}
  out[q.id]=unique.length===1?{status:'found',letter:unique[0],source:'PDF sayfa '+[...new Set(candidates.map(c=>c.page))].join(', ')}:{status:'missing'};
 }

 const used=new Set<number>();
 for(const kb of series){
  const keyPage=Math.min(...kb.map(k=>k.page));
  const blockTest=kb.find(k=>k.test)?.test;
  let idx=qBlocks.findIndex((b,i)=>{
   if(used.has(i))return false;
   const maxQPage=Math.max(...b.map(q=>(q.page??-1)+1));
   if(maxQPage>=keyPage&&b.some(q=>q.page!==undefined))return false;
   if(blockTest){
    const tests=new Set(b.map(q=>q.test).filter(Boolean) as string[]);
    // Skip mismatched labels unless every question block was stamped with the same wrong subject.
    if(tests.size&&!tests.has(blockTest)){
     const allSame=[...new Set(qBlocks.flatMap(block=>block.map(q=>q.test).filter(Boolean)))];
     if(!(allSame.length===1&&allSame[0]!==blockTest))return false;
    }
   }
   return true;
  });
  // Ordered fallback: earlier key cluster → earlier question block; never reuse a block.
  if(idx<0)idx=qBlocks.findIndex((_,i)=>!used.has(i));
  if(idx<0)continue;
  used.add(idx);
  assignBlock(qBlocks[idx],kb,out);
}

 for(const q of questions){
  if(!out[q.id])out[q.id]={status:'missing'};
 }
 return out;
}
export function manualKeys(text:string){return extractKeys([{text:'Cevap anahtarı\n'+text,regions:[]}])}
