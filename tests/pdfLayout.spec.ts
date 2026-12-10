import {test,expect} from '@playwright/test';
import {
 questionStarts,
 analyzeColumns,
 questionPageBottom,
 columnKeys,
 trimBeforeSequentialRun,
 hasQuestionChoices,
 questionRegions,
 lastChoiceFloor,
 questionContentLeft,
 verticalCrop,
 prunePreambleRegions,
 type PositionedText,
} from '../src/pdfLayout';
import {extractKeys,matchKeys,pageTest,questionBlocks,keyBlocks,isKeyPage,keyTests,keySchema,keyTestSeries,testCoverage} from '../src/answerKey';
const item=(text:string,x:number,y:number):PositionedText=>({text,x,y});
test('printed instructions and indented internal numbering do not inflate question count',()=>{
 const result=questionStarts([item('1. Bu testte 40 soru vardır.',.08,.10),item('2. Cevaplarınızı, optiğe işaretleyiniz.',.08,.13),item('12.',.07,.20),item('13.',.07,.50),item('2.',.10,.70),item('14.',.54,.20),item('15.',.54,.55)]);
 expect(result.map(x=>x.number)).toEqual([12,13,14,15]);
 expect(questionStarts([item('1. Özgün soru',.08,.1),item('3. Başka soru',.08,.5)]).map(x=>x.number)).toEqual([1,3]);
});
test('normalized gutter detects columns and keeps reading order without fixed half-page split',()=>{
 const items=[item('1.',.07,.1),item('2.',.07,.4),item('3.',.07,.7),item('4.',.55,.12),item('5.',.55,.43),item('6.',.55,.74)];
 const layout=analyzeColumns(items);
 expect(layout.isSingleColumn).toBeFalsy();
 expect(layout.gutterX).toBeGreaterThanOrEqual(.42);
 expect(layout.gutterX).toBeLessThanOrEqual(.58);
 expect(questionStarts(items,layout).map(s=>s.number)).toEqual([1,2,3,4,5,6]);
 const single=analyzeColumns([item('1.',.06,.1),item('2.',.06,.5)]);
 expect(single.isSingleColumn).toBeTruthy();
});
test('single-column anchors on either side of the page center do not imply two columns',()=>{
 for(const x of [.46,.54]){
  const layout=analyzeColumns([item('1.',x,.1),item('2.',x,.5),item('3.',x,.8)]);
  expect(layout.isSingleColumn).toBeTruthy();
 }
});
test('positional keys stay within their subject columns, never verified automatically',()=>{
 const items=[item('TÜRKÇE TESTİ',.10,.14),item('TEMEL MATEMATİK TESTİ',.54,.14)];
 for(let i=1;i<=4;i++){items.push(item(i+'.',.16,.16+i*.02),item('A',.19,.16+i*.02),item(i+'.',.60,.16+i*.02),item('C',.63,.16+i*.02))}
 const keys=columnKeys(items,9);expect(keys).toHaveLength(8);
 const qs=[{id:'tur',number:1,test:pageTest('2024-TYT/TÜR TÜRKÇE TESTİ')},{id:'mat',number:1,test:pageTest('2024-TYT/TEM')}];
 const matches=matchKeys(qs,extractKeys([{text:'',regions:[],keyCandidates:keys}]));
 expect(matches.tur).toMatchObject({status:'found',letter:'A'});expect(matches.mat).toMatchObject({status:'found',letter:'C'});
 expect(columnKeys(items.filter(i=>i.text!=='C'),9)).toEqual([]);
});

import {sharedStems,groupPdfRegions} from '../src/pdfLayout';
test('explicit shared stem is copied to each linked question but not counted as a question',()=>{
 const items=[item('2 - 3. soruları aşağıdaki parçaya göre cevaplayın.',.56,.10),item('2.',.54,.48),item('3.',.54,.70)];
 const starts=questionStarts(items).map(s=>({...s,y:s.y-.025}));
 const rs=starts.map(s=>({page:0,x:.5,y:s.y,w:.5,h:.20,number:s.number,test:'subject-turkce'}));
 const stems=sharedStems(items,starts,rs);
 expect(stems).toHaveLength(1);
 const groups=groupPdfRegions([{regions:rs,shared:stems}]);
 expect(groups.map(g=>g.length)).toEqual([2,2]);
 expect(groups.map(g=>g[0].number)).toEqual([2,3]);
 expect(groups[1][1]).toMatchObject({shared:true,number:3,page:0});
});


test('only explicit ÖSYM booklet footers shorten the last crop',()=>{
 const header=item('2024-TYT/TEM',.08,.07);
 const footer=item('Diğer sayfaya geçiniz.',.76,.90);
 const question=item('18. Özgün soru',.08,.60);
 const starts=questionStarts([question]);
 expect(questionPageBottom([header,question,footer],starts)).toBeCloseTo(.876);
 expect(questionPageBottom([question,footer],starts)).toBe(.97);
 expect(questionPageBottom([header,question,{...footer,y:.75}],starts)).toBe(.97);
 expect(questionPageBottom([header,question,footer],[{...starts[0],y:.87}])).toBe(.97);
});

test('preamble numbers before consecutive 1-2-3 are trimmed',()=>{
 const starts=questionStarts([
  item('7. Kapak notu',.08,.05),
  item('9. Yönerge',.08,.08),
  item('1. İlk soru',.08,.20),
  item('2. İkinci',.08,.40),
  item('3. Üçüncü',.08,.60),
  item('4. Dördüncü',.08,.80),
 ]);
 expect(trimBeforeSequentialRun(starts).map(s=>s.number)).toEqual([1,2,3,4]);
 expect(trimBeforeSequentialRun(questionStarts([item('12.',.08,.2),item('13.',.08,.5)])).map(s=>s.number)).toEqual([12,13]);
});

test('regions without A-E choices are rejected; E floor shortens crop',()=>{
 const start={x:.08,y:.20,number:1};
 const withChoices=[
  item('1. Soru metni',.08,.20),
  item('A)',.10,.35),
  item('B)',.10,.42),
  item('C)',.10,.49),
  item('D)',.10,.56),
  item('E)',.10,.63),
  item('Diğer sayfaya geçiniz.',.70,.92),
 ];
 expect(hasQuestionChoices(withChoices,start,.90,0,1)).toBeTruthy();
 expect(hasQuestionChoices([item('1. Sadece metin',.08,.20),item('Devam',.08,.50)],start,.90,0,1)).toBeFalsy();
 const floor=lastChoiceFloor(withChoices,.20,.97,0,1);
 expect(floor).not.toBeNull();
 expect(floor!).toBeLessThan(.80);
 expect(floor!).toBeGreaterThan(.63);
 expect(lastChoiceFloor(withChoices.filter(i=>i.text!=='E)'),.20,.97,0,1)).not.toBeNull();
});
test('crop padding preserves the requested bottom boundary',()=>{
 const crop=verticalCrop(.20,.70);
 expect(crop.y).toBeCloseTo(.192);
 expect(crop.y+crop.h).toBeCloseTo(.70);
 expect(verticalCrop(.004,.70)).toMatchObject({y:0,h:.70});
});
test('numbered sub-items do not discard a question and three-digit anchors survive',()=>{
 const items=[item('99. Soru',.08,.1),item('1. iç madde',.12,.15),item('2. iç madde',.12,.2),item('A) bir',.1,.25),item('B) iki',.1,.3),item('C) üç',.1,.32),item('D) dört',.1,.34),item('E) beş',.1,.35),item('100. Diğer soru',.08,.5),item('A) bir',.1,.6),item('B) iki',.1,.7),item('C) üç',.1,.75),item('D) dört',.1,.8)];
 const columns=analyzeColumns(items);
 const starts=questionStarts(items,columns);
 expect(starts.map(s=>s.number)).toEqual([99,100]);
 const regions=questionRegions(items,starts,columns,0,'test-1','pdf');
 expect(regions.map(r=>r.number)).toEqual([99,100]);
 expect(regions[0].y).toBeCloseTo(.078);
 expect(regions[0].y+regions[0].h).toBeLessThan(starts[1].y);
 const lastPage=[item('225. Soru',.08,.1),item('1. iç madde',.12,.15),item('2. iç madde',.12,.2),item('A) bir B) iki C) üç D) dört',.1,.3)];
 const lastColumns=analyzeColumns(lastPage);
 expect(questionRegions(lastPage,questionStarts(lastPage,lastColumns),lastColumns,1,'test-1','pdf').map(r=>r.number)).toEqual([225]);
});
test('OCR and mixed PDFs reject unverified anchors without choices',()=>{
 const items=[item('1. Soru',.08,.1),item('görsel şıklar',.1,.3),item('2. Soru',.08,.5),item('görsel şıklar',.1,.7)];
 const columns=analyzeColumns(items),starts=questionStarts(items,columns);
 expect(questionRegions(items,starts,columns,0,undefined,'ocr').map(r=>r.number)).toEqual([]);
 expect(questionRegions(items,starts,columns,0,undefined,'pdf')).toEqual([]);
 expect(questionRegions(items,starts,columns,0,undefined,'pdf',true).map(r=>r.number)).toEqual([]);
 const single=[item('7. Soru',.08,.1)],singleColumns=analyzeColumns(single),singleStarts=questionStarts(single,singleColumns);
 expect(questionRegions(single,singleStarts,singleColumns,0,undefined,'pdf')).toEqual([]);
 expect(questionRegions(single,singleStarts,singleColumns,0,undefined,'pdf',true).map(r=>r.number)).toEqual([]);
});
test('a PDF text item containing multiple choices is not discarded',()=>{
 const items=[item('1. Soru',.08,.1),item('A) bir B) iki C) üç D) dört E) beş',.1,.3)];
 const columns=analyzeColumns(items),starts=questionStarts(items,columns);
 expect(questionRegions(items,starts,columns,0,undefined,'pdf').map(r=>r.number)).toEqual([1]);
});

test('document preamble regions before first 1-2-3 run are pruned',()=>{
 const pages=[
  {regions:[{page:0,x:0,y:.1,w:1,h:.1,number:5},{page:0,x:0,y:.3,w:1,h:.1,number:8}]},
  {regions:[{page:1,x:0,y:.1,w:1,h:.1,number:1},{page:1,x:0,y:.3,w:1,h:.1,number:2},{page:1,x:0,y:.5,w:1,h:.1,number:3}]},
 ];
 prunePreambleRegions(pages);
 expect(pages[0].regions).toHaveLength(0);
 expect(pages[1].regions.map(r=>r.number)).toEqual([1,2,3]);
});

test('stacked answer keys map to successive question blocks before each key page',()=>{
 const questions=[
  {id:'t1-1',number:1,test:'test-1',page:0},
  {id:'t1-2',number:2,test:'test-1',page:0},
  {id:'t2-1',number:1,test:'test-2',page:2},
  {id:'t2-2',number:2,test:'test-2',page:2},
 ];
 expect(questionBlocks(questions)).toHaveLength(2);
 const keys=extractKeys([
  {text:'sorular',regions:[]},
  {text:'CEVAP ANAHTARI\nTEST 1\n1-A 2-B',regions:[]},
  {text:'daha sorular',regions:[]},
  {text:'CEVAP ANAHTARI\nTEST 2\n1-C 2-D',regions:[]},
 ]);
 // pages are 1-based in extractKeys: key pages 2 and 4
 expect(keyBlocks(keys).length).toBeGreaterThanOrEqual(2);
 const m=matchKeys(questions,keys);
 expect(m['t1-1']).toMatchObject({status:'found',letter:'A'});
 expect(m['t1-2']).toMatchObject({status:'found',letter:'B'});
 expect(m['t2-1']).toMatchObject({status:'found',letter:'C'});
 expect(m['t2-2']).toMatchObject({status:'found',letter:'D'});
});
test('partial answer-key blocks are parsed without marking question content as an answer-key page',()=>{
 const text=['1. Soru gövdesi','A) seçenek','B) seçenek','Cevap Anahtarı','TYT TARAMA TESTİ-2','1-D 2-A 3-C'].join('\n');
 expect(isKeyPage(text)).toBeFalsy();
 expect(extractKeys([{text,regions:[]}]).map(k=>[k.test,k.number,k.letter])).toEqual([
  ['test-2',1,'D'],['test-2',2,'A'],['test-2',3,'C'],
 ]);
});
test('a dense answer row without a recognized heading is still identified as a key page',()=>{
 const text='1-A 2-B 3-C 4-D';
 expect(isKeyPage(text)).toBeTruthy();
 expect(extractKeys([{text,regions:[]}]).map(k=>[k.number,k.letter])).toEqual([[1,'A'],[2,'B'],[3,'C'],[4,'D']]);
});
test('key metadata and coverage preserve explicit numbering gaps without shifting later answers',()=>{
 const keys=extractKeys([{text:'CEVAP ANAHTARI\nTEST 2\n1-A 2-B 3-C 4-D 5-E',regions:[]}]);
 const questions=[1,2,3,5].map(number=>({id:'q'+number,number,test:'test-2',page:2}));
 const mapped=matchKeys(questions,keys);
 expect(mapped.q3).toMatchObject({status:'found',letter:'C'});
 expect(mapped.q5).toMatchObject({status:'found',letter:'E'});
 const info=keyTests(keys,questions);
 expect(info[0]).toMatchObject({testId:'test-2',expectedCount:5,answersMap:{1:'A',2:'B',3:'C',4:'D',5:'E'}});
 expect(testCoverage(questions,keys)[0]).toMatchObject({expectedCount:5,extractedCount:4,missingNumbers:[4],startPage:3,endPage:3});
});
test('explicit test ids map answers independently of booklet order and page-spanning keys merge',()=>{
 const pages=[
  {text:'CEVAP ANAHTARI\nTEST 1\n1-A 2-B',regions:[]},
  {text:'CEVAP ANAHTARI\nTEST 1\n3-C 4-D',regions:[]},
  {text:'CEVAP ANAHTARI\nTEST 2\n1-E 2-A',regions:[]},
 ];
 const questions=[
  {id:'t2-1',number:1,test:'test-2',page:0},
  {id:'t2-2',number:2,test:'test-2',page:0},
  {id:'t1-1',number:1,test:'test-1',page:1},
  {id:'t1-2',number:2,test:'test-1',page:1},
  {id:'t1-3',number:3,test:'test-1',page:1},
  {id:'t1-4',number:4,test:'test-1',page:1},
 ];
 const keys=extractKeys(pages);
 expect(keyTestSeries(keys).map(run=>run[0].test)).toEqual(['test-1','test-2']);
 expect(keySchema(keys,questions)).toMatchObject({totalExpected:6,tests:[{testId:'test-1',expectedCount:4,answersMap:{1:'A',2:'B',3:'C',4:'D'}},{testId:'test-2',expectedCount:2,answersMap:{1:'E',2:'A'}}]});
 expect(matchKeys(questions,keys)).toMatchObject({
  't2-1':{status:'found',letter:'E'},
  't2-2':{status:'found',letter:'A'},
  't1-1':{status:'found',letter:'A'},
  't1-3':{status:'found',letter:'C'},
  't1-4':{status:'found',letter:'D'},
 });
});
test('a missing key number on a continued page does not shift later answers',()=>{
 const keys=extractKeys([
  {text:'CEVAP ANAHTARI\nTEST 1\n1-A 2-B',regions:[]},
  {text:'CEVAP ANAHTARI\nTEST 1\n4-D 5-E',regions:[]},
 ]);
 const questions=[1,2,4,5].map(number=>({id:'q'+number,number,test:'test-1'}));
 expect(keyTestSeries(keys)).toHaveLength(1);
 expect(matchKeys(questions,keys).q4).toMatchObject({status:'found',letter:'D'});
 expect(matchKeys(questions,keys).q5).toMatchObject({status:'found',letter:'E'});
 expect(testCoverage(questions,keys)[0].missingNumbers).toEqual([3]);
});
test('key location distinguishes a test-end block from a booklet-end key page',()=>{
 const questions=[{id:'q1',number:1,test:'test-1',page:0,y:.1}];
 const samePage=extractKeys([{text:'CEVAP ANAHTARI\nTEST 1\n1-A',regions:[]}]);
 const laterPage=extractKeys([{text:'',regions:[]},{text:'',regions:[]},{text:'CEVAP ANAHTARI\nTEST 1\n1-A',regions:[]}]);
 expect(keyTests(samePage,questions)[0].kind).toBe('test-end');
 expect(keyTests(laterPage,questions)[0].kind).toBe('booklet-end');
});

test('same-page GY/GK key series map to successive question blocks without Belirsiz',()=>{
 const questions=[
  ...[1,2,3].map(n=>({id:'gy-'+n,number:n,test:'subject-genel yetenek',page:0})),
  ...[1,2,3].map(n=>({id:'gk-'+n,number:n,test:'subject-genel kultur',page:1})),
 ];
 expect(questionBlocks(questions)).toHaveLength(2);
 const text=[
  'DENEME SINAVI — CEVAP ANAHTARI',
  'GENEL YETENEK TESTİ',
  '1-B 2-B 3-B',
  'GENEL KÜLTÜR TESTİ',
  '1-A 2-A 3-D',
 ].join('\n');
 const keys=extractKeys([{text,regions:[]}]);
 expect(keys.filter(k=>k.number===1).map(k=>k.letter).sort().join('')).toBe('AB');
 const m=matchKeys(questions,keys);
 expect(m['gy-1']).toMatchObject({status:'found',letter:'B'});
 expect(m['gy-2']).toMatchObject({status:'found',letter:'B'});
 expect(m['gy-3']).toMatchObject({status:'found',letter:'B'});
 expect(m['gk-1']).toMatchObject({status:'found',letter:'A'});
 expect(m['gk-2']).toMatchObject({status:'found',letter:'A'});
 expect(m['gk-3']).toMatchObject({status:'found',letter:'D'});
});

test('a mismatched test id cannot shift answers from another key series',()=>{
 const questions=[
  ...[1,2,3].map(n=>({id:'gy-'+n,number:n,test:'subject-genel yetenek',page:0})),
  ...[1,2,3].map(n=>({id:'gk-'+n,number:n,test:'subject-genel yetenek',page:1})),
 ];
 const keys=extractKeys([{text:'CEVAP ANAHTARI\nGENEL YETENEK TESTİ\n1-B 2-C 3-D\nGENEL KÜLTÜR TESTİ\n1-A 2-E 3-C',regions:[]}]);
 const m=matchKeys(questions,keys);
 expect(m['gy-1']).toMatchObject({status:'missing'});
 expect(m['gk-1']).toMatchObject({status:'missing'});
 expect(m['gk-2']).toMatchObject({status:'missing'});
 expect(m['gk-3']).toMatchObject({status:'missing'});
});

test('continuing multi-column key bands stitch 1-20|21-40 and restart under next header',()=>{
 const items=[item('GENEL YETENEK TESTİ',.35,.08)];
 for(let i=1;i<=4;i++){
  items.push(item(String(i),.12,.12+i*.02),item('B',.16,.12+i*.02));
  items.push(item(String(i+4),.40,.12+i*.02),item('C',.44,.12+i*.02));
  items.push(item(String(i+8),.68,.12+i*.02),item('D',.72,.12+i*.02));
 }
 items.push(item('GENEL KÜLTÜR TESTİ',.35,.42));
 for(let i=1;i<=4;i++){
  items.push(item(String(i),.12,.46+i*.02),item('A',.16,.46+i*.02));
  items.push(item(String(i+4),.40,.46+i*.02),item('E',.44,.46+i*.02));
  items.push(item(String(i+8),.68,.46+i*.02),item('C',.72,.46+i*.02));
 }
 const keys=columnKeys(items,15);
 expect(keys.length).toBe(24);
 expect(keys[0].page).toBe(15);
 expect(keys.filter(k=>k.test==='subject-genel yetenek').map(k=>k.number)).toEqual([1,2,3,4,5,6,7,8,9,10,11,12]);
 expect(keys.filter(k=>k.test==='subject-genel kultur').map(k=>k.number)).toEqual([1,2,3,4,5,6,7,8,9,10,11,12]);
 expect(keys.find(k=>k.test==='subject-genel yetenek'&&k.number===1)?.letter).toBe('B');
 expect(keys.find(k=>k.test==='subject-genel kultur'&&k.number===1)?.letter).toBe('A');
 const questions=[
  ...[1,2,3].map(n=>({id:'gy-'+n,number:n,test:'subject-genel yetenek',page:0})),
  ...[1,2,3].map(n=>({id:'gk-'+n,number:n,test:'subject-genel kultur',page:1})),
 ];
 const m=matchKeys(questions,extractKeys([{text:'',regions:[],keyCandidates:keys}]));
 expect(m['gy-1']).toMatchObject({status:'found',letter:'B'});
 expect(m['gk-1']).toMatchObject({status:'found',letter:'A'});
});

test('question crop starts at the text, leaving out the number and its hanging blank',()=>{
 const items=[item('1.',.08,.125),item('Miras kalan serveti',.18,.125),item('A) Bencil',.18,.2),item('2.',.08,.4)];
 const start={x:.08,y:.10,number:1};
 expect(questionContentLeft(items,start,.38,0,1)).toBeCloseTo(.165,3);
 expect(questionContentLeft([item('1. Miras kalan',.08,.125),item('A) Bencil',.18,.2)],start,.38,0,1)).toBeNull();
});

test('broken embedded numeric glyphs and bare option labels are recovered without accepting numbered prose',()=>{
 const items=[item('7. Yönerge',.08,.05),item('\x14\x11',.08,.2),item('Soru',.12,.2),
 item('A',.12,.3),item('B',.12,.34),item('C seçenek',.12,.38),item('D',.12,.42),item('E',.12,.46),
 item('2. Dört şıklı soru',.08,.58),item('A) bir',.12,.65),item('B) iki',.12,.69),item('C) üç',.12,.73),item('D) dört',.12,.77)];
 const columns=analyzeColumns(items);
 const regions=questionRegions(items,questionStarts(items,columns),columns,0,undefined,'pdf');
 expect(regions.map(r=>r.number)).toEqual([1,2]);
 expect(regions[0].y+regions[0].h).toBeGreaterThan(.46);
 expect(regions[0].y+regions[0].h).toBeLessThan(regions[1].y);
});

test('unlabelled restarted key sections match by printed numbers, never by answer position',()=>{
 const keys=extractKeys([{text:'CEVAP ANAHTARI\n1-A 2-B 3-C\n1-D 2-E 3-A',regions:[]}]);
 const qs=[{id:'a1',number:1},{id:'a3',number:3},{id:'b1',number:1},{id:'b2',number:2},{id:'b3',number:3}];
 expect(matchKeys(qs,keys).a3).toMatchObject({status:'found',letter:'C'});
 expect(matchKeys(qs,keys).b1).toMatchObject({status:'found',letter:'D'});
 expect(testCoverage(qs,keys)[0].missingNumbers).toEqual([2]);
});
