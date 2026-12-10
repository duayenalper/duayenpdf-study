/** Conservative answer-key extraction: only key sections, never question options. */
export type KeyPage={text:string;regions:{number?:number;test?:string}[];keyCandidates?:KeyCandidate[];isAnswerKey?:boolean};
export type KeyCandidate={number:number;letter:string;test?:string;page:number;cluster?:number;y?:number;validatedScope?:true};
export type KeyMatch={letter?:string;status:'found'|'missing'|'ambiguous';source?:string;choices?:string[]};
export type KeyQuestion={id:string;number?:number;test?:string;page?:number;y?:number};
export type KeyTest={testId:string;expectedCount:number;answersMap:Record<number,'A'|'B'|'C'|'D'|'E'>;keyStartPage:number;keyEndPage:number;questionStartPage?:number;questionEndPage?:number;kind:'booklet-end'|'test-end'|'unknown'};
export type KeySchema={tests:KeyTest[];totalExpected:number};
export type TestCoverage={testId:string;expectedCount:number;extractedCount:number;missingNumbers:number[];duplicateNumbers?:number[];unexpectedNumbers?:number[];outOfOrder?:boolean;startPage?:number;endPage?:number};
const fold=(s:string)=>s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i');
export function answerKeyHeadingLine(s:string):number{
 return s.split(/\r?\n/).findIndex(line=>/\b(?:cevap\s*anahtar(?:i|lari)?|yanit\s*anahtar(?:i|lari)?|answer\s*key)\b/.test(fold(line)));
}
export function isKeyPage(s:string){
 const lines=s.split(/\r?\n/),heading=answerKeyHeadingLine(s);
 if(heading>=0){
  const hasOptionRows=lines.some(l=>/^\s*[A-E][).]\s+\S/.test(l));
  return heading<=Math.max(1,Math.floor(lines.length*.25))&&!hasOptionRows;
 }
 // OCR can omit a high-contrast title; dense pairs or a scoped compact row are
 // strong evidence unless the page visibly contains printed answer options.
 const hasOptions=lines.some(l=>/^\s*[A-E][).]\s+\S/.test(l));
 const densePairs=lines.some(l=>pairs(l).length>=3);
 const scopedPairs=lines.some(l=>testId(l))&&lines.some(l=>pairs(l).length>=2);
 return !hasOptions&&(densePairs||scopedPairs);
}
/** Explicit numbered Tarama header can be fragmented by embedded fonts.
 * Only normalize the header prefix; never decode arbitrary answer content. */
export function taramaTestId(s:string):string|undefined{
 const compact=fold(s.replace(/[\u0349-\u0352]/g,c=>String(c.charCodeAt(0)-0x349)).replace(/[\u01fb-\u0204]/g,c=>String(c.charCodeAt(0)-0x1fb))).replace(/[\x13-\x1c]/g,c=>String.fromCharCode(c.charCodeAt(0)+29)).replace(/\x10/g,'-').replace(/\s+/g,'');
 const m=compact.match(/^(?:(?:tyt(?:\/ayt)?|ayt|ydt)taramatesti|taramatesti|t<tta5a0atesti)[-–—:]?(\d{1,3})(?!\d)/);
 return m&&+m[1]>0?'test-'+Number(m[1]):undefined;
}
export function testId(s:string):string|undefined{
 const explicit=taramaTestId(s);if(explicit)return explicit;
 const t=fold(s);const m=t.match(/(?:^|\b)(?:testi?|deneme|bolum)(?:\s+|\s*[-:.]\s*)(\d{1,3}|[a-z])(?=\s|[.:–—-]|$)|(?:^|\b)(\d{1,3})\s*[.)-]?\s*(?:testi?|deneme|bolum)\b/);
 if(m&&(/^\d+$/.test(m[1]||m[2])||/^(?:test|deneme|bolum)\s*[-:.]?\s*[a-z]\s*$/i.test(t.trim())))return 'test-'+(m[1]||m[2]);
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
 const lines=text.split(/\r?\n/),heading=answerKeyHeadingLine(text);
 const parseLines=heading>=0
  ?[{text:lines[heading].replace(/(?:cevap|yanıt)\s*anahtar(?:ı|i|ları)?/iu,'').trim(),index:heading},...lines.slice(heading+1).map((line,i)=>({text:line,index:heading+1+i}))]
  :lines.map((line,index)=>({text:line,index}));
 for(const {text:raw,index} of parseLines){
  let line=raw.trim();if(!line)continue;
  const y=(index+.5)/Math.max(1,lines.length);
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
   result.push(...explicit.map(x=>({...x,test:scope,page,cluster,y})));
   numbers=undefined;continue;
  }
  const cleaned=line.replace(/^(?:soru(?:lar)?(?:\s*no)?|numara(?:lar)?|cevap(?:lar)?|yanıt(?:lar)?)\s*[:|]?\s*/i,'').trim();
  const interval=cleaned.match(/^(\d{1,3})\s*[-–—]\s*(\d{1,3})\s*:\s*([A-E\s,;|]+)$/i);
  if(interval){
   const first=+interval[1],last=+interval[2],letters=interval[3].replace(/[\s,;|]/g,'').toUpperCase();
   if(first>0&&last>=first&&last-first+1===letters.length){
    if(first===1)bump();
    result.push(...[...letters].map((letter,i)=>({number:first+i,letter,test:scope,page,cluster,y})));
   }
   numbers=undefined;continue;
  }
  const tokens=cleaned.split(/[\s,;|]+/).filter(Boolean);
  if(tokens.length>=2&&tokens.every(t=>/^\d{1,3}$/.test(t))){numbers=tokens.map(Number);continue}
  if(tokens.length&&tokens.every(t=>/^[A-E]$/i.test(t))){
   if(numbers&&numbers.length===tokens.length){
    if(numbers[0]===1)bump();
    result.push(...tokens.map((l,i)=>({number:numbers![i],letter:l.toUpperCase(),test:scope,page,cluster,y})));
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
export type TaramaKeyIssue={testId:string;reason:'invalid_sequence'|'conflict';pages:number[]};
export function taramaKeyInventory(pages:KeyPage[]):{keys:KeyCandidate[];issues:TaramaKeyIssue[];recognized:boolean}{
 const runs:{test:string;page:number;keys:KeyCandidate[];valid:boolean}[]=[];
 for(let p=0;p<pages.length;p++){
  let scope:string|undefined,cur:KeyCandidate[]=[],dense=false,continuations=0;
  const finish=()=>{if(scope&&dense&&cur.length)runs.push({test:scope,page:p+1,keys:cur,valid:cur.every((k,i)=>k.number===i+1)});cur=[];dense=false};
  const lines=pages[p].text.split(/\r?\n/);
  for(let i=0;i<lines.length;i++){
   const line=lines[i].trim(),id=taramaTestId(line);
   if(id){finish();scope=id;continuations=0;continue}
   if(!scope||!line)continue;
   const parsed=pairs(line);
   if(parsed.length){dense||=parsed.length>=2;cur.push(...parsed.map(k=>({...k,test:scope,page:p+1,y:(i+.5)/lines.length})));continue}
   if(!cur.length&&continuations<2&&line===line.toLocaleUpperCase('tr-TR')&&/\p{L}/u.test(line)){continuations++;continue}
   finish();scope=undefined;
  }
  finish();
 }
 const keys:KeyCandidate[]=[],issues:TaramaKeyIssue[]=[];
 const grouped=new Map<string,typeof runs>();
 for(const r of runs){const group=grouped.get(r.test)??[];group.push(r);grouped.set(r.test,group)}
 for(const [test,group] of grouped){
  const first=group[0],same=group.every(r=>r.keys.length===first.keys.length&&r.keys.every((k,i)=>k.number===first.keys[i].number&&k.letter===first.keys[i].letter));
  if(group.some(r=>!r.valid)||!same){issues.push({testId:test,reason:group.some(r=>!r.valid)?'invalid_sequence':'conflict',pages:[...new Set(group.map(r=>r.page))]});continue}
  keys.push(...first.keys.map(k=>({...k,validatedScope:true as const})));
 }
 return {keys,issues,recognized:runs.length>0};
}
export function extractKeys(pages:KeyPage[]):KeyCandidate[]{
 const strict=taramaKeyInventory(pages);
 if(strict.recognized)return strict.keys;
 const table=pages.flatMap(p=>p.keyCandidates??[]).filter(k=>k.test?.startsWith("table:"));
 if(table.length){
  const grouped=new Map<string,KeyCandidate[]>();
  for(const k of table){const a=grouped.get(k.test!)??[];a.push(k);grouped.set(k.test!,a)}
  return [...grouped.values()].filter(a=>a.every((k,i)=>k.number===i+1)).flat().map(k=>({...k,validatedScope:true as const}));
 }
 const steps=stepKeyInventory(pages);if(steps.length)return steps;
 const result:KeyCandidate[]=[];let carried:string|undefined;
 for(let p=0;p<pages.length;p++){
  const page=pages[p];
  const positional=page.keyCandidates?.length?[...page.keyCandidates]:[];
  if(positional.length)result.push(...positional);
  if(!isKeyPage(page.text)&&answerKeyHeadingLine(page.text)<0){carried=undefined;continue}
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

function orderedUnscopedBlocks(blocks:KeyQuestion[][],series:KeyCandidate[][]):boolean{
 if(!blocks.length||blocks.length!==series.length||series.some(run=>run.some(k=>k.test)))return false;
 const exact=blocks.map((block,i)=>{
  const qn=block.map(q=>q.number),kn=series[i].map(k=>k.number);
  if(new Set(qn).size!==qn.length||new Set(kn).size!==kn.length||!qn.every(n=>n!==undefined&&kn.includes(n)))return -1;
  return qn.length===kn.length?1:0;
 });
 return !exact.includes(-1)&&exact.filter(n=>n===0).length<=1;
}

/** Build a per-test key index without relying on candidate array positions. */
export function keyTests(keys:KeyCandidate[],questions:KeyQuestion[]=[]):KeyTest[]{
 const series=keyTestSeries(keys),blocks=questionBlocks(questions);
 const tests=series.map((items,index)=>{
  const testId=items.find(k=>k.test)?.test||`test-${index+1}`;
  const numbers=[...new Set(items.map(k=>k.number).filter(n=>n>0))];
  const answersMap:Record<number,'A'|'B'|'C'|'D'|'E'>={};
  for(const number of numbers){
   const letters=[...new Set(items.filter(k=>k.number===number).map(k=>k.letter.toUpperCase()))];
   if(letters.length===1&&/^[A-E]$/.test(letters[0]))answersMap[number]=letters[0] as 'A'|'B'|'C'|'D'|'E';
  }
  const matchingBlocks=blocks.filter(b=>b.some(q=>q.test===testId));
  const matchingBlock=orderedUnscopedBlocks(blocks,series)?blocks[index]:matchingBlocks.length?matchingBlocks.flat():!questions.some(q=>q.test)&&blocks.length===1?blocks[0]:[];
  const questionPages=(matchingBlock||[]).map(q=>q.page).filter((p):p is number=>p!==undefined);
  const questionEndY=matchingBlock.filter(q=>q.page===Math.max(...questionPages)).reduce((max,q)=>Math.max(max,q.y??-1),-1);
  const keyPages=items.map(k=>k.page);
  const questionStartPage=questionPages.length?Math.min(...questionPages)+1:undefined;
  const questionEndPage=questionPages.length?Math.max(...questionPages)+1:undefined;
  const keyStartPage=Math.min(...keyPages),keyEndPage=Math.max(...keyPages);
  const lastQuestionPage=questions.reduce((m,q)=>Math.max(m,q.page===undefined?-1:q.page+1),-1);
  const keyStartY=Math.min(...items.filter(k=>k.page===keyStartPage).map(k=>k.y??-1));
  const samePageAfterQuestions=keyStartPage===questionEndPage&&questionEndY>=0&&keyStartY>questionEndY;
  const kind=questionEndPage===undefined?'unknown':keyStartPage>lastQuestionPage?'booklet-end':keyStartPage>questionEndPage||samePageAfterQuestions?'test-end':'unknown';
  return {testId,expectedCount:numbers.length?Math.max(...numbers):0,answersMap,keyStartPage,keyEndPage,questionStartPage,questionEndPage,kind} satisfies KeyTest;
 });
 return tests;
}

export function keySchema(keys:KeyCandidate[],questions:KeyQuestion[]=[]):KeySchema{
 const tests=keyTests(keys,questions);
 return {tests,totalExpected:tests.reduce((sum,test)=>sum+test.expectedCount,0)};
}

export function extractKeySchema(pages:KeyPage[],questions:KeyQuestion[]=[]):KeySchema{
 return keySchema(extractKeys(pages),questions);
}

/** Report missing printed numbers per test; gaps never change the answer assigned to later numbers. */
export function testCoverage(questions:KeyQuestion[],keys:KeyCandidate[]):TestCoverage[]{
 const blocks=questionBlocks(questions),series=keyTestSeries(keys);
 return series.map((items,index)=>{
  const testId=items.find(k=>k.test)?.test||`test-${index+1}`;
  const explicit=blocks.filter(b=>b.some(q=>q.test===testId));
  const block=items.every(k=>k.validatedScope)?questions.filter(q=>q.test===testId):orderedUnscopedBlocks(blocks,series)?blocks[index]:explicit.length?explicit.flat():!questions.some(q=>q.test)&&blocks.length===1?blocks[0]:[];
  const keyNumbers=[...new Set(items.map(k=>k.number).filter(n=>n>0))];
  const expectedCount=keyNumbers.length?Math.max(...keyNumbers):0;
  const actual=new Set(block.map(q=>q.number).filter((n):n is number=>n!==undefined));
  const missingNumbers=Array.from({length:expectedCount},(_,i)=>i+1).filter(n=>!actual.has(n));
  const sequence=block.map(q=>q.number).filter((n):n is number=>n!==undefined);
  const duplicateNumbers=[...actual].filter(n=>sequence.filter(v=>v===n).length>1);
  const unexpectedNumbers=[...actual].filter(n=>!keyNumbers.includes(n));
  const outOfOrder=sequence.some((n,i)=>i>0&&n<sequence[i-1]);
  const pages=block.map(q=>q.page).filter((p):p is number=>p!==undefined);
  return {testId,expectedCount,extractedCount:actual.size,missingNumbers,duplicateNumbers,unexpectedNumbers,outOfOrder,startPage:pages.length?Math.min(...pages)+1:undefined,endPage:pages.length?Math.max(...pages)+1:undefined};
 });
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

/** Join explicitly labelled, non-overlapping answer runs continued on adjacent key pages. */
export function keyTestSeries(keys:KeyCandidate[]):KeyCandidate[][]{
 const merged:KeyCandidate[][]=[];
 for(const run of keySeries(keys)){
  const previous=merged[merged.length-1];
  const previousTest=previous?.find(k=>k.test)?.test;
  const runTest=run.find(k=>k.test)?.test;
  const previousLast=Math.max(-1,...(previous||[]).map(k=>k.number));
  const runFirst=Math.min(...run.map(k=>k.number));
  const previousNumbers=new Set((previous||[]).map(k=>k.number));
  const noOverlap=run.every(k=>!previousNumbers.has(k.number));
  const previousPage=Math.max(-1,...(previous||[]).map(k=>k.page));
  const runPage=Math.min(...run.map(k=>k.page));
  if(previous&&previousTest&&previousTest===runTest&&noOverlap&&runFirst>previousLast&&runPage>=previousPage&&runPage<=previousPage+1)previous.push(...run);
  else merged.push([...run]);
 }
 return merged;
}

/** @deprecated Prefer keySeries; kept for call sites that only need page/test splits. */
export function keyBlocks(keys:KeyCandidate[]):KeyCandidate[][]{return keySeries(keys)}

/**
 * Match keys by explicit test ID and printed question number. Unscoped keys
 * resolve only when a question number is unique across a single key series.
 */
export function matchKeys(questions:KeyQuestion[],keys:KeyCandidate[]):Record<string,KeyMatch>{
 const out:Record<string,KeyMatch>={};
 const series=keyTestSeries(keys);
 const multiSeries=series.length>1;
 const qBlocks=questionBlocks(questions);
 const multiBlocks=qBlocks.length>1;
 const directQuestions=new Set<string>();
 // A validated explicit key run remains usable when geometry finds a false
 // restart inside its question block. Duplicate identities themselves stay
 // unresolved, as do scopes that recur after another scope.
 const scopedQuestions=new Map<string,KeyQuestion[]>();
 const repeatedScopes=new Set<string>();let lastScope:string|undefined;
 for(const q of questions){
  if(!q.test)continue;
  if(q.test!==lastScope&&scopedQuestions.has(q.test))repeatedScopes.add(q.test);
  const list=scopedQuestions.get(q.test)??[];list.push(q);scopedQuestions.set(q.test,list);lastScope=q.test;
 }
 const validated=new Map<string,KeyCandidate[]>();
 for(const k of keys){if(!k.validatedScope||!k.test)continue;const list=validated.get(k.test)??[];list.push(k);validated.set(k.test,list)}
 for(const [scope,run] of validated){
  if(repeatedScopes.has(scope))continue;
  const block=scopedQuestions.get(scope)??[];
  for(const q of block){
   directQuestions.add(q.id);
   const candidates=run.filter(k=>k.number===q.number);
   if(block.filter(x=>x.number===q.number).length>1){out[q.id]={status:'ambiguous'};continue}
   if(candidates.length===1)out[q.id]={status:'found',letter:candidates[0].letter,source:'PDF sayfa '+candidates[0].page};
   else out[q.id]={status:'missing'};
  }
 }

 if(keys.length&&keys.every(k=>k.validatedScope)){
  for(const q of questions)if(!out[q.id])out[q.id]={status:'missing'};
  return out;
 }
 const questionBlocksByTest=new Map<string,number[]>();
 qBlocks.forEach((block,index)=>{
  const tests=[...new Set(block.map(q=>q.test).filter(Boolean) as string[])];
  if(tests.length===1){const indexes=questionBlocksByTest.get(tests[0])??[];indexes.push(index);questionBlocksByTest.set(tests[0],indexes)}
 });
 const seriesByTest=new Map<string,number[]>();
 series.forEach((run,index)=>{
  const tests=[...new Set(run.map(k=>k.test).filter(Boolean) as string[])];
  if(tests.length===1){const indexes=seriesByTest.get(tests[0])??[];indexes.push(index);seriesByTest.set(tests[0],indexes)}
 });
 for(const [testId,blockIndexes] of questionBlocksByTest){
  const seriesIndexes=seriesByTest.get(testId)||[];
  if(blockIndexes.length!==1||seriesIndexes.length!==1)continue;
  const blockIndex=blockIndexes[0],seriesIndex=seriesIndexes[0],run=series[seriesIndex];
  const byNumber=new Map<number,KeyCandidate[]>();
  for(const key of run){const list=byNumber.get(key.number)??[];list.push(key);byNumber.set(key.number,list)}
  for(const q of qBlocks[blockIndex]){
   if(directQuestions.has(q.id))continue;
   directQuestions.add(q.id);
   if(q.number==null){out[q.id]={status:'missing'};continue}
   if(qBlocks[blockIndex].filter(other=>other.number===q.number).length!==1){out[q.id]={status:'ambiguous'};continue}
   const candidates=byNumber.get(q.number)??[];
   const letters=[...new Set(candidates.map(k=>k.letter))];
   if(letters.length===1)out[q.id]={status:'found',letter:letters[0],source:'PDF sayfa '+[...new Set(candidates.map(k=>k.page))].join(', ')};
   else if(letters.length>1)out[q.id]={status:'ambiguous',choices:letters};
   else out[q.id]={status:'missing'};
  }
 }

 // Unlabelled repeated sections are safe only with a unique, complete
 // document-order correspondence. A missing number must not shift the key.
 if(orderedUnscopedBlocks(qBlocks,series)){
  qBlocks.forEach((block,i)=>block.forEach(q=>{
   const candidates=series[i].filter(k=>k.number===q.number);
   const letters=[...new Set(candidates.map(k=>k.letter))];
   if(letters.length===1){directQuestions.add(q.id);out[q.id]={status:'found',letter:letters[0],source:'PDF sayfa '+candidates[0].page}}
  }));
 }
 for(const q of questions){
  if(directQuestions.has(q.id))continue;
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
   const labelsOk=!!q.test&&distinctTests.size===duplicates;
   if(labelsOk&&unique.length===1&&scoped.length&&!multiSeries){
    out[q.id]={status:'found',letter:unique[0],source:'PDF sayfa '+[...new Set(candidates.map(c=>c.page))].join(', ')};
   }else if(all.length){
    out[q.id]=q.test?{status:'missing'}:{status:'ambiguous',choices:[...new Set(all.map(x=>x.letter))]};
   }
   continue;
  }
  if(multiSeries||multiBlocks){
   if(unique.length===1&&scoped.length&&distinctTests.size<=1&&!multiBlocks){
    out[q.id]={status:'found',letter:unique[0],source:'PDF sayfa '+[...new Set(candidates.map(c=>c.page))].join(', ')};
   }
   else if(scoped.length>1){
    out[q.id]={status:'ambiguous',choices:[...new Set(scoped.map(c=>c.letter))]};
   }
   continue;
  }
  if(unique.length>1){out[q.id]={status:'ambiguous',choices:[...new Set(all.map(x=>x.letter))]};continue}
  if(!candidates.length&&all.length){out[q.id]={status:'ambiguous',choices:[...new Set(all.map(x=>x.letter))]};continue}
  out[q.id]=unique.length===1?{status:'found',letter:unique[0],source:'PDF sayfa '+[...new Set(candidates.map(c=>c.page))].join(', ')}:{status:'missing'};
 }

 for(const q of questions){
  if(!out[q.id])out[q.id]={status:'missing'};
 }
 return out;
}
export function manualKeys(text:string){return extractKeys([{text:'Cevap anahtarı\n'+text,regions:[]}])}


const stepNormalize=(s:string)=>s.toLocaleLowerCase('tr-TR').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ı/g,'i').replace(/[^a-z0-9]/g,'');
const stepLabel=(s:string)=>stepNormalize(s).match(/^([123])adim([ab])?$/);
const makeScope=(topic:string,n:string,suffix='')=>'step:'+topic+':'+n+suffix.toLowerCase();
type StepPage={text:string;regions:{number?:number;test?:string}[];shared?:{region:{test?:string}}[]};

export function stepKeyInventory(pages:{text:string}[]):KeyCandidate[]{
 const groups=new Map<string,KeyCandidate[][]>();
 for(let i=0;i<pages.length;i++){
  const rows=pages[i].text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  if(!rows[0]||!stepNormalize(rows[0]).includes('cevapanahtari')||rows.filter(r=>stepLabel(r)).length<2)continue;
  let topic='',scope:string|undefined,pending:KeyCandidate[]=[];
  const finish=()=>{
   if(topic&&scope&&pending.length>=2&&pending.every((k,j)=>k.number===j+1)){
    const run=pending.map(k=>({...k,test:scope,validatedScope:true as const}));
    const a=groups.get(scope)??[];a.push(run);groups.set(scope,a);
   }
   scope=undefined;pending=[];
  };
  for(const row of rows.slice(1)){
   const label=stepLabel(row);
   if(label){if(topic&&pending.length&&!scope)scope=makeScope(topic,label[1],label[2]);else{finish();scope=undefined}continue}
   const matches=[...row.matchAll(/(?:^|\s)(\d{1,3})\s*-\s*([A-E])(?=\s|$)/g)];
   if(matches.length&&row.replace(/(?:^|\s)\d{1,3}\s*-\s*[A-E](?=\s|$)/g,'').trim()===''){
    if(matches[0][1]==='1'&&pending.length)finish();
    for(const m of matches){
     const k={number:+m[1],letter:m[2],page:i+1};
     const last=pending[pending.length-1];
     if(last?.number===k.number&&last.letter===k.letter)continue;
     pending.push(k);
    }
    continue;
   }
   finish();
   if(/\p{L}/u.test(row)&&row.length<190&&!stepNormalize(row).includes('cevapanahtari'))topic=stepNormalize(row);else topic='';
  }
  finish();
 }
 const keys:KeyCandidate[]=[];
 for(const runs of groups.values()){
  if(runs.every(run=>run.length===runs[0].length&&run.every((k,j)=>k.letter===runs[0][j].letter)))keys.push(...runs[0]);
 }
 return keys;
}

export function applyStepScopes(pages:StepPage[]):void{
 const ids=new Set(stepKeyInventory(pages).map(k=>k.test!));
 if(!ids.size)return;
 const topics=[...new Set([...ids].map(s=>s.split(':')[1]))].sort((a,b)=>b.length-a.length);
 let prior:string|undefined,priorPage=-2,lastNumber=0;
 for(let i=0;i<pages.length;i++){
  const p=pages[i];if(!p.regions.length)continue;
  const lines=p.text.split(/\r?\n/).slice(0,8).map(s=>s.trim()).filter(Boolean);
  const qIndex=lines.findIndex(s=>/^\d{1,3}\s*[.)]\s+\p{L}/u.test(s));
  const header=(qIndex>=0?lines.slice(0,qIndex):lines).join(' ');
  const flat=stepNormalize(header),step=header.match(/([123])\s*\.\s*(?:TYT\s*|AYT\s*)?A\s*D\s*[Iİıi]\s*M(?:\s*-\s*([AB]))?/iu);
  if(!step){prior=undefined;continue}
  const topic=topics.find(t=>flat.includes(t));
  let id=topic?makeScope(topic,step[1],step[2]):undefined;
  // A/B can be printed at the end of the topic instead of near ADIM.
  if(id&&!ids.has(id)&&topic){
   const options=['a','b'].map(s=>makeScope(topic,step[1],s)).filter(s=>ids.has(s));
   const titleTail=flat.slice(flat.indexOf(topic)+topic.length);
   id=options.find(s=>titleTail===s.slice(-1));
  }
  // Continuation requires exact step number, adjacency and printed sequence.
  const genericContinuation=/^[\p{L}\s]+[123]\s*\.\s*A\s*D\s*[Iİıi]\s*M(?:\s*-\s*[AB])?$/iu.test(lines[0]??'');
  if(!id&&genericContinuation&&prior&&priorPage===i-1&&prior.split(':')[2][0]===step[1]&&(!step[2]||prior.endsWith(step[2].toLowerCase()))&&(p.regions[0].number??0)>lastNumber&&!p.regions.some(r=>r.number===1))id=prior;
  if(!id||!ids.has(id)){prior=undefined;continue}
  for(const r of p.regions)r.test=id;
  for(const s of p.shared??[])s.region.test=id;
  prior=id;priorPage=i;lastNumber=Math.max(...p.regions.map(r=>r.number??0));
 }
}
