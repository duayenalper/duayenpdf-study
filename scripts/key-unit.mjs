import assert from 'node:assert/strict';
import {extractKeys,matchKeys,keySchema,keyTestSeries,testCoverage} from '../src/answerKey.ts';
const p=text=>({text,regions:[]});
const keys=extractKeys([p('Test 1\n1. Soru metni A) B) C)'),p('CEVAP ANAHTARI\nTEST 1\n1-C 2-D 3-D 4-B\nTEST 2\nSoru No 1 2 3 4\nCevap C B E B')]);
assert.equal(keys.length,8);
const qs=[{id:'a',number:2,test:'test-1'},{id:'b',number:2,test:'test-2'}];
assert.equal(matchKeys(qs,keys).a.letter,'D');assert.equal(matchKeys(qs,keys).b.letter,'B');
assert.equal(matchKeys([{id:'a',number:2},{id:'b',number:2}],keys).a.status,'ambiguous');
const conflict=extractKeys([p('Cevap anahtarı\n1-A\n1-B\n2. C\n3 | D\n4) E\n5. Bu bir çözüm.')]);
assert.equal(matchKeys([{id:'x',number:1}],conflict).x.status,'ambiguous');
assert.equal(matchKeys([{id:'x',number:3}],conflict).x.letter,'D');
assert.equal(matchKeys([{id:'x',number:5}],conflict).x.status,'missing');
assert.equal(extractKeys([p('1-A 2-B 3-C')]).length,3);
console.log('PASS numbered pairs, tables, scoped keys, conflicts and non-key text');

assert.deepEqual(extractKeys([p('Cevap anahtarı\n1-4: A B C D')]).map(x=>x.letter),['A','B','C','D']);

const named=extractKeys([p('Cevap anahtarı\nMatematik Testi\n1-A\nTürkçe\n1-D')]);assert.equal(matchKeys([{id:'m',number:1,test:'subject-matematik'},{id:'t',number:1,test:'subject-turkce'}],named).t.letter,'D');

import {keySeries,testId} from '../src/answerKey.ts';
assert.equal(testId('GENEL YETENEK TESTİ'),'subject-genel yetenek');
assert.equal(testId('GENEL KÜLTÜR TESTİ'),'subject-genel kultur');
const dual=extractKeys([p('CEVAP ANAHTARI\nGENEL YETENEK TESTİ\n1-B 2-B 3-B\nGENEL KÜLTÜR TESTİ\n1-A 2-A 3-D')]);
assert.equal(keySeries(dual).length,2);
const dualQs=[
 {id:'a',number:1,test:'subject-genel yetenek',page:0},{id:'b',number:2,test:'subject-genel yetenek',page:0},{id:'c',number:3,test:'subject-genel yetenek',page:0},
 {id:'d',number:1,test:'subject-genel kultur',page:1},{id:'e',number:2,test:'subject-genel kultur',page:1},{id:'f',number:3,test:'subject-genel kultur',page:1},
];
const dualM=matchKeys(dualQs,dual);
assert.equal(dualM.a.letter,'B');assert.equal(dualM.d.letter,'A');
assert.equal(dualM.a.status,'found');assert.equal(dualM.d.status,'found');
console.log('PASS KPSS dual-series key matching');

// A wrong shared subject stamp must leave the mismatched block unkeyed, never shift another test's answers.
const stamped=dualQs.map(q=>({...q,test:'subject-genel yetenek'}));
const stampedM=matchKeys(stamped,dual);
assert.equal(stampedM.a.status,'missing');
assert.equal(stampedM.d.status,'missing');
console.log('PASS no answer copy when all questions mislabeled GY');

const continued=extractKeys([
 p('CEVAP ANAHTARI\nTEST 1\n1-A 2-B'),
 p('CEVAP ANAHTARI\nTEST 1\n4-D 5-E'),
]);
const continuedQs=[1,2,4,5].map(number=>({id:'continued-'+number,number,test:'test-1'}));
assert.equal(keyTestSeries(continued).length,1);
assert.equal(matchKeys(continuedQs,continued)['continued-4'].letter,'D');
assert.equal(matchKeys(continuedQs,continued)['continued-5'].letter,'E');
assert.deepEqual(testCoverage(continuedQs,continued)[0].missingNumbers,[3]);
assert.equal(keySchema(continued,continuedQs).totalExpected,5);
console.log('PASS page-spanning key schema and numbering gaps');

// Positional top band only + text bottom band still yields two series.
const onlyTop=[
  {number:1,letter:'B',test:'subject-genel yetenek',page:1,cluster:0},
  {number:2,letter:'B',test:'subject-genel yetenek',page:1,cluster:0},
  {number:3,letter:'B',test:'subject-genel yetenek',page:1,cluster:0},
];
const merged=extractKeys([{text:'CEVAP ANAHTARI\nGENEL YETENEK TESTİ\n1-B 2-B 3-B\nGENEL KÜLTÜR TESTİ\n1-A 2-A 3-D',regions:[],keyCandidates:onlyTop}]);
assert.equal(keySeries(merged).length,2);
const mergedM=matchKeys(dualQs,merged);
assert.equal(mergedM.a.letter,'B');
assert.equal(mergedM.d.letter,'A');
console.log('PASS text cluster fills missing positional lower band');

const repeated=extractKeys([p('CEVAP ANAHTARI\n1-A 2-B 3-C\n1-D 2-E 3-A')]);
const missing=[{id:'a1',number:1},{id:'a3',number:3},{id:'b1',number:1},{id:'b2',number:2},{id:'b3',number:3}];
assert.equal(matchKeys(missing,repeated).a3.letter,'C');
assert.equal(matchKeys(missing,repeated).b1.letter,'D');
assert.deepEqual(testCoverage(missing,repeated)[0].missingNumbers,[2]);
console.log('PASS unlabelled repeated sections with a missing printed number');


import {taramaTestId,taramaKeyInventory} from '../src/answerKey.ts';
assert.equal(taramaTestId('T Y T TARAMA TESTİ - 12'),'test-12');
const tarama=p('CEVAP ANAHTARI\nTYT TARAMA TESTİ - 1\nMATEMATİK\n1-A 2-C 3-E\nTYT TARAMA TESTİ - 2\n1-D 2-B');
assert.equal(extractKeys([tarama,tarama]).length,5);
assert.equal(matchKeys([{id:'q',number:2,test:'test-1'}],extractKeys([tarama])).q.letter,'C');
const bad=p('TYT TARAMA TESTİ - 1\n1-A 1-B 3-E');
assert.equal(taramaKeyInventory([bad]).issues[0].reason,'invalid_sequence');
assert.equal(extractKeys([bad]).length,0);
assert.equal(taramaKeyInventory([tarama,p('TYT TARAMA TESTİ - 1\n1-A 2-D 3-E')]).issues[0].reason,'conflict');
console.log('PASS explicit tarama scope, repeated keys and original key defects');

assert.equal(taramaTestId('TARAMA TESTİ-6 TÜRKÇE'),'test-6');
assert.equal(taramaTestId('T<T TA5A0A TESTİ-2 FİZİK'),'test-2');
const explicit=extractKeys([p('TYT TARAMA TESTİ-1\n1-A 2-B 3-C 4-D')]);
const falseRestart=[{id:'a',number:1,test:'test-1'},{id:'b',number:2,test:'test-1'},{id:'c',number:2,test:'test-1'},{id:'d',number:4,test:'test-1'}];
assert.equal(matchKeys(falseRestart,explicit).a.letter,'A');
assert.equal(matchKeys(falseRestart,explicit).b.status,'ambiguous');
assert.equal(matchKeys(falseRestart,explicit).d.letter,'D');
console.log('PASS explicit scope with duplicate printed identity; only duplicate remains ambiguous');
const unlabeled=[...falseRestart,{id:'e',number:3}];
assert.equal(matchKeys(unlabeled,explicit).e.status,'missing');
assert.deepEqual(testCoverage(unlabeled,explicit)[0].missingNumbers,[3]);
assert.deepEqual(testCoverage(unlabeled,explicit)[0].duplicateNumbers,[2]);
console.log('PASS validated keys cannot leak to unscoped questions');
await import('./table-key-unit.mjs');
assert.equal(taramaTestId('YDT TARAMA TESTİ-ǽȄ'),'test-29');
assert.equal(taramaTestId('YDT TARAMA TESTİ-ǾȄ'),'test-39');
console.log('PASS alternate embedded header font digit encoding');
import {stepKeyInventory,applyStepScopes} from '../src/answerKey.ts';
const stepPage=p('CEVAP ANAHTARI\nKümeler\n1-A 2-C 3-D\n1. ADIM\n4-B\n1-C 2-D\n2. ADIM\n1-E 2-C\n3. ADIM');
const stepKeys=stepKeyInventory([stepPage]);
assert.equal(stepKeys.length,8);
assert.equal(stepKeys.find(k=>k.test==='step:kumeler:1'&&k.number===4).letter,'B');
const stepPages=[{text:'MATEMATİK\n1.\nTYT\nADIM\nKümeler\n1. Soru',regions:[{number:1},{number:2}]},{text:'MATEMATİK 1. ADIM\n3. Soru',regions:[{number:3},{number:4}]},{text:'MATEMATİK\n2.\nTYT\nADIM\nKümeler\n1. Soru',regions:[{number:1}]},stepPage];
applyStepScopes(stepPages);
assert.equal(stepPages[0].regions[0].test,'step:kumeler:1');
assert.equal(stepPages[1].regions[0].test,'step:kumeler:1');
assert.equal(stepPages[2].regions[0].test,'step:kumeler:2');
assert.equal(matchKeys([{id:'wrong',number:1}],stepKeys).wrong.status,'missing');
console.log('PASS topic and step key rows, continuation and scope isolation');
import {bookletKeyInventory,applyBookletScopes,stepBookletKeyInventory,applyStepBookletScopes} from '../src/answerKey.ts';
const ydtKey=p('YKS DENEMELERİ\nYDT\n5. DENEME CEVAP ANAHTARI\nİNGİLİZCE\nTESTİ\n'+Array.from({length:40},(_,i)=>`${i+1}. A  ${i+41}. B`).join('\n'));
const ydtKeys=bookletKeyInventory([ydtKey]);
assert.equal(ydtKeys.length,80);
assert.equal(ydtKeys.find(k=>k.number===41).letter,'B');
const bookletPages=[{text:'İNGİLİZCE TESTİ\nYDT DENEMELERİ\n5. DENEME\n1. Soru',regions:[{number:1}]},{text:'YDT DENEMELERİ 5. DENEME\n2. Soru',regions:[{number:2}]},{text:'YDT DENEMELERİ 6. DENEME\n2. Soru',regions:[{number:2}]},ydtKey];
applyBookletScopes(bookletPages);
assert.equal(bookletPages[0].regions[0].test,'exam:5:ing');
assert.equal(bookletPages[1].regions[0].test,'exam:5:ing');
assert.equal(bookletPages[2].regions[0].test,undefined);
assert.equal(bookletKeyInventory([p(ydtKey.text.replace('2. A  42. B','2. A'))]).length,0);
const stepExam=p('AYT CEVAP ANAHTARI 2. ADIM\nMATEMATİK\n'+Array.from({length:20},(_,i)=>i+1).join(' ')+'\n'+Array(20).fill('A').join(' ')+'\n'+Array.from({length:20},(_,i)=>i+21).join(' ')+'\nDENEME\n'+Array(20).fill('B').join(' ')+'\n4.\n•\n2. ADIM');
const stepExamKeys=stepBookletKeyInventory([stepExam]);
assert.equal(stepExamKeys.length,40);
assert.equal(stepExamKeys[0].test,'examstep:2:4:mat');
const stepExamPages=[{text:'AYT • MAT 2. ADIM • 4. DENEME\n1. Soru',regions:[{number:1}]},stepExam];
applyStepBookletScopes(stepExamPages);
assert.equal(stepExamPages[0].regions[0].test,'examstep:2:4:mat');
assert.equal(matchKeys([{id:'x',number:1,test:'examstep:1:4:mat'}],stepExamKeys).x.status,'missing');
console.log('PASS explicit mock booklet identity, subject columns, missing cells and step scope');
import {englishStepKeyInventory,applyEnglishStepScopes,pastKeyInventory,applyPastScopes} from '../src/answerKey.ts';
const engStep=p('ANSWER KEY\nVocabulary-1\nST\n1 STEP 1-A 2-B 3-C\nND\n2 STEP 1-D 2-E 3-A');
assert.equal(englishStepKeyInventory([engStep]).length,6);
const engPages=[{text:'ENGLISH ST\n1\nSTEP\nVocabulary-1\n1. Soru',regions:[{number:1}]},{text:'ST\nENGLISH 1 STEP\n2. Soru',regions:[{number:2},{number:3}]},engStep];
applyEnglishStepScopes(engPages);assert.equal(engPages[1].regions[0].test,'engstep:vocabulary1:1');
const pastCover=p('YKS ÇIKMIŞ SORULAR\nYDT');
const pastKey=p('CEVAP ANAHTARI\nVOCABULARY\n1. A 2. B 3. C\nGRAMMAR\n1. D 2. E 3. A');
const pastPages=[pastCover,{text:'İNGİLİZCE\nYDT\nVOCABULARY\n1. Question',regions:[{number:1},{number:2}]},{text:'İNGİLİZCE\nYDT\n3. Question\nGRAMMAR\n1. Question',regions:[{number:3},{number:1}]},{text:'İNGİLİZCE\nYDT\n2. Question',regions:[{number:2},{number:3}]},pastKey];
assert.equal(pastKeyInventory(pastPages).length,6);
applyPastScopes(pastPages);
assert.equal(pastPages[2].regions[0].test,'past:vocabulary');
assert.equal(pastPages[2].regions[1].test,'past:grammar');
assert.equal(pastPages[3].regions[0].test,'past:grammar');
assert.equal(pastKeyInventory([pastKey]).length,0);
console.log('PASS English STEP and mixed-topic page scope isolation');
assert.equal(englishStepKeyInventory([p('ANSWER KEY\nGrammar-1\nST\n1 STEP '+Array.from({length:16},(_,i)=>(i===14?'1 5':i+1)+'-A').join(' '))]).length,16);
const punct=p('CEVAP ANAHTARI\nVOCABULARY\n1. A 2. B 3 C 4. D');
assert.equal(pastKeyInventory([pastCover,punct]).length,4);
const titleRepairKey=p('CEVAP ANAHTARI\nParagraf Yapı-1\n1-A 2-B 3-C\n1. ADIM\n1-D 2-E\n2. ADIM');
const titleRepairPages=[{text:'TÜRKÇE\nTYT 1.\nADIM\nParagrafta Yapı-1\n1. Soru',regions:[{number:1},{number:2}]},{text:'TÜRKÇE 1. ADIM\n3. Soru',regions:[{number:3}]},titleRepairKey];
applyStepScopes(titleRepairPages);assert.equal(titleRepairPages[0].regions[0].test,'step:paragrafyapi1:1');assert.equal(titleRepairPages[1].regions[0].test,'step:paragrafyapi1:1');
const engC=p('ANSWER KEY\nVocabulary-1\nRD\n3 STEP-C 1-A 2-B 3-C');
assert.equal(englishStepKeyInventory([engC])[0].test,'engstep:vocabulary1:3c');
const engCPages=[{text:'ENGLISH RD\n3\nSTEP\nC\nVocabulary-1\n1. Soru',regions:[{number:1}]},engC];
applyEnglishStepScopes(engCPages);assert.equal(engCPages[0].regions[0].test,'engstep:vocabulary1:3c');
console.log('PASS bounded topic spelling repair and explicit English C variant');
const {buildTopicIndex}=await import('../src/answerKey.ts');
const indexPages=Array.from({length:31},(_,i)=>({text:'Question\n'+(i-1),regions:[{number:1,test:'table:'+(i<12?'alpha':i<22?'beta':'gamma')+':1'}]}));
indexPages[0]={text:'icindekiler\nalpha ........ 1\nbeta ........ 11\ngamma ........ 21',regions:[]};
indexPages[15].regions=[{number:1}];
assert.equal(buildTopicIndex(indexPages,['alpha','beta','gamma'],'table:',s=>s.toLowerCase().trim()).get(15),'beta');
const invalidIndex=indexPages.map(p=>({...p,regions:p.regions.map(r=>({...r,test:'table:alpha:1'}))}));
assert.equal(buildTopicIndex(invalidIndex,['alpha','beta','gamma'],'table:',s=>s.toLowerCase().trim()).size,0);
console.log('PASS source contents index requires independent page offset and scope agreement');
const longTopics=['firstindependenttopic','secondindependenttopic','thirdindependenttopic'];
const fuzzyPages=indexPages.map((p,i)=>({...p,regions:p.regions.map(r=>({...r,test:r.test?'table:'+longTopics[i<12?0:i<22?1:2]+':1':undefined}))}));
fuzzyPages[0]={text:'icindekiler\nfirstindependenttopic ........ 1\nsecondindependetopic ........ 11\nthirdindependenttopic ........ 21',regions:[]};
assert.equal(buildTopicIndex(fuzzyPages,longTopics,'table:',s=>s.toLowerCase().trim()).get(15),longTopics[1]);
console.log('PASS unique near-exact contents spelling still requires observed scope agreement');
const yearKey=p('CEVAP ANAHTARI\nUzun Örnek Konu Başlığı-1\n1-A 2-B 3-C\n3. ADIM-A\n1-D 2-E\n3. ADIM-B');
const yearPages=[{text:'FİZİK\n3.\nAYT\nADIM\nUzun Örnek Konu\nBaşlığı-1 - A\n2020 AYT 1. x = 3',regions:[{number:1}]},{text:'FİZİK 3. ADIM\n2. Soru',regions:[{number:2},{number:3}]},yearKey];
applyStepScopes(yearPages);assert.equal(yearPages[0].regions[0].test,'step:uzunornekkonubasligi1:3a');assert.equal(yearPages[1].regions[0].test,'step:uzunornekkonubasligi1:3a');
console.log('PASS explicit topic suffix before printed exam citation');

const spacedIndex=indexPages.map((p,i)=>i===0?{...p,text:'icindekiler\nalpha ........ 1\nbeta ........ 1 1\ngamma ........ 2 1'}:p);
assert.equal(buildTopicIndex(spacedIndex,['alpha','beta','gamma'],'table:',s=>s.toLowerCase().trim()).get(15),'beta');
console.log('PASS contents number split into glyph fragments');
