import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';

registerHooks({
 resolve(specifier,context,next){
  if(specifier.startsWith('.')&&!/\.[a-z]+$/i.test(specifier)){
   try{return next(specifier+'.ts',context)}catch{}
  }
  return next(specifier,context);
 },
});
const {analyzeColumns,hasGraphicOperators,questionStarts,trimBeforeSequentialRun,questionRegions,sharedStems}=await import('../src/pdfLayout.ts');

function fixture(count,style){
 const objects=[null,'',''],pages=[];
 for(let first=1;first<=count;first+=4){
  const lines=[];
  const positions=[[45,750],[45,480],[315,750],[315,480]];
  for(let offset=0;offset<4&&first+offset<=count;offset++){
   const [x,y]=positions[offset],number=first+offset;
   lines.push(`BT /F1 12 Tf ${x} ${y} Td (${number}. Question) Tj ET`);
   lines.push(`BT /F1 10 Tf ${x+12} ${y-24} Td (1. Item) Tj ET`);
   lines.push(`BT /F1 10 Tf ${x+12} ${y-46} Td (2. Item) Tj ET`);
   const layout=style==='mixed'?['inline','vertical','image','graphic'][number%4]:style;
   if(layout==='inline')lines.push(`BT /F1 10 Tf ${x+12} ${y-75} Td (A\\) 4  B\\) 6  C\\) 8  D\\) 12  E\\) 18) Tj ET`);
   if(layout==='vertical')for(const [i,letter] of ['A','B','C','D','E'].entries())lines.push(`BT /F1 10 Tf ${x+12} ${y-75-i*15} Td (${letter}\\) option) Tj ET`);
   if(layout==='graphic')lines.push(`q 0 g ${x+12} ${y-120} 100 35 re f Q`);
   if(layout==='image')lines.push(`q 100 0 0 35 ${x+12} ${y-120} cm BI /W 1 /H 1 /CS /G /BPC 8 /F /AHx ID 00> EI Q`);
  }
  const stream=lines.join('\n'),streamId=objects.length;
  objects.push(`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`);
  pages.push(objects.length);
  objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /Contents ${streamId} 0 R >>`);
 }
 objects[1]='<< /Type /Catalog /Pages 2 0 R >>';
 objects[2]=`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map(p=>`${p} 0 R`).join(' ')}] >>`;
 let output='%PDF-1.4\n';
 const offsets=[0];
 for(let i=1;i<objects.length;i++){
  offsets.push(Buffer.byteLength(output));
  output+=`${i} 0 obj\n${objects[i]}\nendobj\n`;
 }
 const xref=Buffer.byteLength(output);
 output+=`xref\n0 ${objects.length}\n0000000000 65535 f \n`;
 output+=offsets.slice(1).map(offset=>`${String(offset).padStart(10,'0')} 00000 n \n`).join('');
 output+=`trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
 return new Uint8Array(Buffer.from(output));
}

for(const [expected,style] of [[120,'inline'],[225,'vertical'],[120,'mixed'],[225,'image'],[1,'graphic'],[1,'image']]){
 const doc=await pdfjs.getDocument({data:fixture(expected,style),standardFontDataUrl:'node_modules/pdfjs-dist/standard_fonts/'}).promise;
 const found=[];
 try{
  for(let page=1;page<=doc.numPages;page++){
   const pdfPage=await doc.getPage(page),viewport=pdfPage.getViewport({scale:2});
   const items=(await pdfPage.getTextContent()).items.filter(item=>'str' in item&&item.str.trim()).map(item=>{
    const [x,y]=viewport.convertToViewportPoint(item.transform[4],item.transform[5]);
    return {text:item.str.trim(),x:x/viewport.width,y:y/viewport.height,w:item.width*2/viewport.width};
   });
   const columns=analyzeColumns(items);
   const starts=trimBeforeSequentialRun(questionStarts(items,columns));
   let regions=questionRegions(items,starts,columns,page-1,undefined,'pdf');
   if(regions.length<starts.length&&hasGraphicOperators((await pdfPage.getOperatorList()).fnArray,pdfjs.OPS)){
    regions=questionRegions(items,starts,columns,page-1,undefined,'pdf',true);
   }
   const first=(page-1)*4+1,expectedNumbers=Array.from({length:Math.min(4,expected-first+1)},(_,i)=>first+i);
   const validNumbers=expectedNumbers.filter(number=>style==="inline"||style==="vertical"||style==="mixed"&&[0,1].includes(number%4));
   assert.deepEqual(regions.map(region=>region.number),validNumbers,`PDF ${expected}, page ${page}: anchors ${starts.map(start=>start.number).join(',')}`);
   for(const [index,region] of regions.entries()){
    const [x,y]=[[45,750],[45,480],[315,750],[315,480]][region.number-first];
    const layout=style==='mixed'?['inline','vertical','image','graphic'][region.number%4]:style;
    const bottomY=layout==='vertical'?y-135:layout==='inline'?y-75:y-120;
    assert.ok(region.y<=(842-y)/842&&region.y+region.h>=(842-bottomY)/842,`PDF ${expected}, ${layout}, question ${region.number}: vertical crop`);
    assert.ok(region.x<=(x+12)/595&&region.x+region.w>=(x+(layout==='image'||layout==='graphic'?112:12))/595,`PDF ${expected}, ${layout}, question ${region.number}: horizontal crop`);
   }
   found.push(...regions.map(region=>region.number));
  }
  assert.deepEqual(found,Array.from({length:expected},(_,i)=>i+1).filter(number=>style==="inline"||style==="vertical"||style==="mixed"&&[0,1].includes(number%4)));
  console.log(`PASS synthetic ${style} PDF: ${found.length}/${expected} questions and crop bounds`);
 }finally{await doc.destroy()}
}

const item=(text,x,y)=>({text,x,y});
const scan=[item('1. Soru',.08,.1),item('görsel şıklar',.1,.3),item('2. Soru',.08,.5),item('görsel şıklar',.1,.7)];
const scanColumns=analyzeColumns(scan),scanStarts=questionStarts(scan,scanColumns);
assert.deepEqual(questionRegions(scan,scanStarts,scanColumns,0,undefined,'ocr').map(r=>r.number),[]);
assert.deepEqual(questionRegions(scan,scanStarts,scanColumns,0,undefined,'pdf'),[]);
assert.deepEqual(questionRegions(scan,scanStarts,scanColumns,0,undefined,'pdf',true).map(r=>r.number),[]);
const lone=[item('7. Soru',.08,.1)],loneColumns=analyzeColumns(lone),loneStarts=questionStarts(lone,loneColumns);
assert.deepEqual(questionRegions(lone,loneStarts,loneColumns,0,undefined,'pdf'),[]);
assert.equal(questionRegions(lone,loneStarts,loneColumns,0,undefined,'pdf',true).length,0);
const shared=[item('2 - 3. soruları aşağıdaki parçaya göre cevaplayın.',.56,.10),item('2.',.54,.48),item('3.',.54,.70)];
const sharedColumns=analyzeColumns(shared),sharedStarts=questionStarts(shared,sharedColumns);
const sharedRegions=sharedStarts.map(s=>({page:0,number:s.number,x:0,y:s.y-.025,w:1,h:.1}));
assert.equal(sharedStems(shared,sharedStarts,sharedRegions).length,1);
console.log('PASS OCR anchors and single-column shared stem');

const broken=[item('7. Yönerge',.08,.05),item('\x14\x11',.08,.2),item('Soru',.12,.2),
 item('A',.12,.3),item('B',.12,.34),item('C seçenek',.12,.38),item('D',.12,.42),item('E',.12,.46),
 item('2. Dört şıklı soru',.08,.58),item('A) bir',.12,.65),item('B) iki',.12,.69),item('C) üç',.12,.73),item('D) dört',.12,.77)];
const brokenColumns=analyzeColumns(broken);
const checked=questionRegions(broken,questionStarts(broken,brokenColumns),brokenColumns,0,undefined,'pdf');
assert.deepEqual(checked.map(r=>[r.number,r.choiceCount]),[[1,5],[2,4]]);
assert.ok(checked[0].y+checked[0].h>.46&&checked[0].y+checked[0].h<checked[1].y);
console.log('PASS malformed font and four/five option validation');

 
// A narrow right-column margin must not be mistaken for the gutter. Recover
// split digits and punctuation-less isolated anchors only with layout evidence.
const tight=[
 {text:'1.',x:.08,y:.15,w:.015},{text:'Example question',x:.12,y:.15,w:.23},
 {text:'2',x:.08,y:.5,w:.009},{text:'Example question',x:.12,y:.5,w:.23},
 {text:'3',x:.506,y:.15,w:.009},{text:'.',x:.515,y:.15,w:.004},{text:'Example question',x:.546,y:.15,w:.23},
 {text:'4.',x:.506,y:.50,w:.015},{text:'Example question',x:.546,y:.50,w:.23},
 ...[.12,.546].flatMap(x=>[.15,.5].flatMap(y=>['A','B','C','D','E'].map((l,j)=>({text:l+') option',x,y:y+.04+j*.025,w:.1})))),
];
const tightCols=analyzeColumns(tight);
assert.equal(tightCols.isSingleColumn,false);
assert.ok(tightCols.gutterX<.496);
assert.deepEqual(questionRegions(tight,questionStarts(tight,tightCols),tightCols,0,undefined,'pdf').map(r=>r.number),[1,2,3,4]);
const isolated=[{text:'12',x:.08,y:.2,w:.02},{text:'Unrelated text',x:.12,y:.2,w:.2}];
assert.deepEqual(questionStarts(isolated),[]);

// Shared-root ranges with broken numeric glyphs and a mistyped cloze label.
// The independently numbered blanks, not the incorrect header, determine
// the corrected range. No incomplete blank sequence is accepted.
const glyph=(n)=>String(n).split('').map(d=>String.fromCharCode(+d+19)).join('');
const clozeItems=[
 item(glyph(1)+'\x11 \x10 '+glyph(3)+'\x11 sorularda\x0f aþaāıdaki Saroada',.1,.15),
 item('numaralanmıþ yerlere uygun',.1,.17),
 item('Text (4)---- example (5)----',.1,.22),item('(6)---- text',.1,.27),
 item('4.',.08,.4),item('5.',.08,.6),item('6.',.08,.8)
];
const clozeStarts=questionStarts(clozeItems).filter(s=>s.number>=4);
const clozeRegions=clozeStarts.map(s=>({page:0,number:s.number,x:0,y:s.y-.022,w:1,h:.1}));
const clozeShared=sharedStems(clozeItems,clozeStarts,clozeRegions);
assert.deepEqual(clozeShared.map(s=>[s.first,s.last]),[[4,6]]);
assert.equal(sharedStems(clozeItems.filter(i=>!i.text.includes('(6)')),clozeStarts,clozeRegions).length,0);
console.log('PASS narrow-column markers and shared cloze ranges');


const {analyzePdfPage}=await import('../src/pdfPageAnalysis.ts');
const anchors=[{text:'1.',x:.90,y:.035,w:.016,h:.012}];
for(const [column,x] of [[0,.06],[1,.523]]){
 for(let i=0;i<3;i++){
  const y=.15+i*.27,number=column*3+i+1;
  anchors.push({text:number+'.',x,y,w:.012,h:.012},{text:'A question stem with enough text',x:x+.03,y,w:.28,h:.012});
  for(let j=0;j<5;j++)anchors.push({text:String.fromCharCode(65+j)+') option',x:x+.04,y:y+.035+j*.025,w:.15,h:.012});
 }
}
const analyzed=analyzePdfPage(anchors,'TYT\n1. ADIM\nExample questions',0);
assert.deepEqual(analyzed.regions.map(r=>r.number),[1,2,3,4,5,6]);
assert.ok(analyzed.regions.every(r=>r.w<.55));
console.log('PASS adaptive column detector ignores header marker and preserves six numbered questions');

const {collectReviewAnchors,suggestMissingRegions,insertReviewedRegion}=await import('../src/pdfReview.ts');
const reviewItems=[{text:'2.',x:.06,y:.32,w:.012,h:.01},{text:'A printed question stem with image-only options',x:.09,y:.32,w:.34,h:.012}];
const rq1={page:0,number:1,test:'test-1',x:0,y:.12,w:.49,h:.12,choiceCount:5};
const rq3={page:0,number:3,test:'test-1',x:0,y:.7,w:.49,h:.12,choiceCount:5};
const reviewAnchors=collectReviewAnchors(reviewItems,[{number:2,x:.06,y:.32},{number:3,x:.06,y:.722}],{gutterX:.49,isSingleColumn:false,leftStart:.06,rightStart:.53},[rq1,rq3],0);
assert.equal(reviewAnchors.length,1);
const reviewKeys=[1,2,3].map(number=>({number,letter:'A',test:'test-1',page:2,validatedScope:true}));
const reviewPages=[{regions:[rq1,rq3],reviewAnchors}];
const proposed=suggestMissingRegions(reviewPages,reviewKeys);
assert.equal(proposed.length,1);assert.equal(proposed[0].kind,'anchor');assert.equal(reviewPages[0].regions.length,2);
const inserted=insertReviewedRegion([[rq1],[rq3]],proposed[0],proposed[0],5);
assert.deepEqual(inserted.map(g=>g[0].number),[1,2,3]);
assert.equal(insertReviewedRegion(inserted,proposed[0],proposed[0],5).length,3);
assert.equal(suggestMissingRegions([{regions:[rq1,rq3]}],reviewKeys)[0].kind,'page');
assert.equal(suggestMissingRegions(reviewPages,reviewKeys.map(k=>({...k,validatedScope:undefined}))).length,0);
assert.equal(suggestMissingRegions([{regions:[rq1,{...rq3,test:'test-2'}],reviewAnchors}],reviewKeys).length,0);
console.log('PASS exact-key review proposals, manual page fallback, explicit confirmation and duplicate refusal');
const {validateReviewOCRBox}=await import('../src/pdfReview.ts');
assert.ok(validateReviewOCRBox(proposed[0],{...proposed[0],number:2,choiceCount:5},[rq1,rq3]));
assert.equal(validateReviewOCRBox(proposed[0],{...proposed[0],number:2,choiceCount:undefined},[rq1,rq3]),undefined);
assert.equal(validateReviewOCRBox(proposed[0],{...rq1,number:2,choiceCount:5},[rq1,rq3]),undefined);
assert.equal(validateReviewOCRBox(proposed[0],{...proposed[0],number:1,choiceCount:5},[rq1,rq3]),undefined);
console.log('PASS targeted OCR retry requires complete choices and non-overlapping proposal geometry');
const across=suggestMissingRegions([{regions:[rq1]},{regions:[{...rq3,page:1}]}],reviewKeys);
assert.equal(across.length,1);assert.deepEqual(across[0].pageOptions,[0,1]);
assert.equal(insertReviewedRegion([[rq1],[{...rq3,page:1}]],{...across[0],page:2},{x:0,y:.2,w:.5,h:.2},5).length,2);
console.log('PASS bounded page-range manual review, no out-of-range selection');

const {solvedHeader,splitPracticePages}=await import('../src/pdfPractice.ts');
const sh=[{text:'ÇÖZÜMLÜ',x:.1,y:.06,w:.2,h:.02},{text:'S O R U L A R',x:.4,y:.09,w:.2,h:.02}];
assert.equal(solvedHeader('ÇÖZÜMLÜ\nSORULAR\nKonu',sh),true);
assert.equal(solvedHeader('TEST\nÇÖZÜMLÜ SORULAR', [...sh,{text:'TEST',x:.1,y:.04,w:.08,h:.02}]),false);
assert.equal(solvedHeader('Çözümlü sorular',sh.map(x=>({...x,y:.5}))),false);
const practicePages=[{regions:[{...rq1,test:'subject-matematik'}],practiceHeader:true,reviewAnchors},{regions:[{...rq1,test:'table:konu:1',page:1}],practiceHeader:true}];
splitPracticePages(practicePages,[{number:1,letter:'A',test:'table:konu:1',page:3,validatedScope:true}]);
assert.equal(practicePages[0].regions.length,0);assert.equal(practicePages[0].practiceRegions.length,1);
assert.equal(practicePages[1].regions.length,1);
console.log('PASS explicit solved-example separation preserves keyed and mixed-header pages');

const {reconcileDuplicateAnchors,orderCompleteScopes}=await import('../src/pdfSequence.ts');
const dupKeys=[1,2,3].map(number=>({number,letter:'A',test:'test-1',page:2,validatedScope:true}));
const true2={...rq1,number:2,y:.4},false2={...rq1,number:2,y:.9};
const dupPages=[{regions:[rq1,true2,rq3,false2]}];
reconcileDuplicateAnchors(dupPages,dupKeys);
assert.deepEqual(dupPages[0].regions.map(r=>r.number),[1,2,3]);assert.equal(dupPages[0].rejectedDuplicateRegions[0],false2);
const ambiguous=[{regions:[rq1,true2,{...true2,y:.5},rq3]}];reconcileDuplicateAnchors(ambiguous,dupKeys);assert.equal(ambiguous[0].regions.length,4);
assert.deepEqual(orderCompleteScopes([[rq3],[rq1],[true2]],dupKeys).map(g=>g[0].number),[1,2,3]);
assert.deepEqual(orderCompleteScopes([[rq3],[rq1]],dupKeys).map(g=>g[0].number),[1,3]);
console.log('PASS unique bracket duplicate rejection and exact complete-scope ordering');

const boundaryPages=[{regions:[rq1,true2,rq3,{...rq1,y:.9}]}];
reconcileDuplicateAnchors(boundaryPages,dupKeys);
assert.deepEqual(boundaryPages[0].regions.map(r=>r.number),[1,2,3]);
const ambiguousBoundary=[{regions:[rq1,{...rq1,y:.2},true2,rq3]}];
reconcileDuplicateAnchors(ambiguousBoundary,dupKeys);
assert.equal(ambiguousBoundary[0].regions.length,4);
assert.deepEqual(orderCompleteScopes([[rq3],[{...rq1,test:'test-2'}],[rq1]],dupKeys).map(g=>g[0].number),[3,1,1]);
assert.deepEqual(orderCompleteScopes([[rq3],[rq1],[{...rq1,y:.85}]],dupKeys).map(g=>g[0].number),[3,1,1]);
console.log('PASS scope boundary duplicate evidence and partial unique scope ordering');
const {confirmRegionalOCR}=await import('../src/pdfReview.ts');
const rp=proposed[0];
const localX=(rp.anchorX-rp.x)/rp.w,localBottom=(rp.anchorY-rp.y)/rp.h;
const ocrWords=[{text:'2.',x:localX,y:localBottom-.025,w:.02,h:.025},...Array.from({length:5},(_,i)=>({text:String.fromCharCode(65+i)+')',x:.08,y:.2+i*.1,w:.04,h:.03}))];
const confirmed=confirmRegionalOCR(rp,ocrWords,[rq1,rq3]);
assert.equal(confirmed?.choiceCount,5);assert.equal(confirmed?.h,rp.h);
assert.equal(confirmRegionalOCR(rp,ocrWords.slice(0,-1),[rq1,rq3]),undefined);
assert.equal(confirmRegionalOCR(rp,ocrWords.slice(0,-1),[{...rq1,choiceCount:4},{...rq3,choiceCount:4}])?.choiceCount,4);
assert.equal(confirmRegionalOCR(rp,[{...ocrWords[0],text:'4.'},...ocrWords.slice(1)],[rq1,rq3]),undefined);
assert.equal(confirmRegionalOCR(rp,[...ocrWords,{...ocrWords[1],y:.85}],[rq1,rq3]),undefined);
assert.equal(confirmRegionalOCR(rp,ocrWords,[rq1,rq3,{...rq1,number:2}]),undefined);
console.log('PASS region OCR requires exact anchor and complete unique option sequence without shrinking source crop');
const boundaryReview=suggestMissingRegions([{regions:[{...rq1,number:2},{...rq3,number:3}]}],reviewKeys);
assert.equal(boundaryReview.length,1);assert.equal(boundaryReview[0].number,1);assert.equal(boundaryReview[0].kind,'page');
assert.equal(validateReviewOCRBox(boundaryReview[0],{...rq1,choiceCount:5},[{...rq1,number:2},{...rq3,number:3}]),undefined);
console.log('PASS bounded missing first/last question review is manual only');
const {canAutoRetryReview}=await import('../src/pdfReview.ts');
assert.equal(canAutoRetryReview(boundaryReview[0],[{...rq1,number:2},{...rq3,number:3}]),false);
assert.equal(canAutoRetryReview(proposed[0],[rq1,rq3]),true);
assert.equal(canAutoRetryReview(suggestMissingRegions([{regions:[rq1,rq3]}],reviewKeys)[0],[rq1,rq3]),true);
const {regionalUpscaleSize,contrastStretchRGBA}=await import('../src/ocrPreprocess.ts');
assert.deepEqual(regionalUpscaleSize(1000,1000),{width:1500,height:1500});
const large=regionalUpscaleSize(1800,1500);assert.ok(large.width*large.height<=4_000_000);
assert.equal(regionalUpscaleSize(4000,4000),undefined);
const bw=new Uint8ClampedArray([80,80,80,255,160,160,160,255,120,120,120,255]);
contrastStretchRGBA(bw);assert.deepEqual([...bw],[0,0,0,255,255,255,255,255,127,127,127,255]);
console.log('PASS bounded OCR upscale and geometry-preserving contrast stretch');
const emptyPageAnchor={...reviewAnchors[0],page:1};
const emptyPageProposal=suggestMissingRegions([{regions:[rq1]},{regions:[],reviewAnchors:[emptyPageAnchor]},{regions:[{...rq3,page:2}]}],reviewKeys);
assert.equal(emptyPageProposal[0]?.kind,'anchor');assert.equal(emptyPageProposal[0]?.page,1);
const practiceEmpty=suggestMissingRegions([{regions:[rq1]},{regions:[],practiceHeader:true,reviewAnchors:[emptyPageAnchor]},{regions:[{...rq3,page:2}]}],reviewKeys);
assert.ok(practiceEmpty.every(r=>r.kind==='page'));
console.log('PASS empty-page anchors require two adjacent same-scope pages and exclude practice');
const attachedOptionWords=ocrWords.map((w,i)=>i===2?{...w,text:'B)23'}:w);
assert.equal(confirmRegionalOCR(rp,attachedOptionWords,[rq1,rq3])?.choiceCount,5);
assert.equal(confirmRegionalOCR(rp,ocrWords.map((w,i)=>i===2?{...w,text:'B)arbitrary'}:w),[rq1,rq3]),undefined);
console.log('PASS OCR numeric option value attached to explicit letter marker');
const {splitHeaderConflicts}=await import('../src/pdfPractice.ts');
const conflicting=analyzePdfPage([{text:'4. DENEME',x:.05,y:.075,w:.15,h:.02},{text:'1. DENEME',x:.05,y:.075,w:.15,h:.02}], '4. DENEME 1. DENEME',0);
assert.equal(conflicting.headerConflict,true);
const conflictPages=[{headerConflict:true,regions:[{...rq1,test:'test-4'}]},{headerConflict:true,regions:[{...rq1,test:'exam:4:mat'}]}];
splitHeaderConflicts(conflictPages,[{number:1,letter:'A',test:'exam:4:mat',page:5,validatedScope:true}]);
assert.equal(conflictPages[0].regions.length,0);assert.equal(conflictPages[0].headerConflictRegions.length,1);assert.equal(conflictPages[1].regions.length,1);
console.log('PASS conflicting explicit booklet headers isolate only unkeyed candidates');
const {visibleBookletScope,visibleBookletCandidates,reconcileVisibleBookletPasses,uniqueVisibleBookletRecovery}=await import('../src/pdfConflictRecovery.ts');
const bookKey=[{number:1,test:'exam:4:mat',letter:'A',validatedScope:true,page:20}];
assert.equal(visibleBookletScope('YKS DENEMELERİ\n4. DENEME','AYT • MATEMATİK TESTİ',[1,4],bookKey),'exam:4:mat');
assert.equal(visibleBookletScope('1. DENEME\n4. DENEME','AYT • MATEMATİK TESTİ',[1,4],bookKey),undefined);
assert.equal(visibleBookletScope('4. DENEME','AYT • FEN BİLİMLERİ TESTİ',[1,4],bookKey),undefined);
const conflict1={...rq1,test:'exam:4:mat'},conflict2={...conflict1,y:conflict1.y+.002,h:conflict1.h-.002};
assert.equal(reconcileVisibleBookletPasses([conflict1],[conflict2],[]).length,1);
assert.equal(reconcileVisibleBookletPasses([conflict1],[{...conflict2,y:.8}],[]).length,0);
assert.equal(reconcileVisibleBookletPasses([conflict1],[conflict2],[conflict1]).length,0);
assert.equal(uniqueVisibleBookletRecovery([conflict1,{...conflict2,page:1}]).length,0);
console.log('PASS visible booklet scope requires exact raster header/footer and independent OCR boxes');
