import {expect,test} from '@playwright/test';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createServer} from 'vite';
import {assessTopic,type TopicEncounter,type TopicQuestion} from '../src/topicEvidence';
import {makeBackup} from '../src/backup';
import type {Attempt,Bank} from '../src/storage';
import {enterStudent} from './helpers';

const topic='test-topic';
type Row={q:TopicQuestion;a:TopicEncounter};
function batch(stage:TopicQuestion['stage'],id:string,day:string,marks:(boolean)[],offset=0):Row[]{
 const startedAt=new Date(day+'T12:00:00').getTime()+offset;
 return marks.map((right,i)=>{
  const questionId=id+'-'+i;
  const ref={questionId,sourceId:'synthetic-source',sourceVersion:'1',keyVersion:'key-1',key:'A'};
  return {
   q:{...ref,topicId:topic,familyId:'family-'+questionId,stage,verification:'verified',options:['A','B']},
   a:{...ref,kind:'personal',attemptId:id,startedAt,finishedAt:startedAt+10000,finishedDay:day,
    firstMark:{answer:right?'A':'B',at:startedAt+10*(i+1),day},finalAnswer:right?'A':'B',confidence:'sure',helpAt:null}
  };
 });
}
const assess=(rows:Row[])=>assessTopic(topic,rows.map(r=>r.q),rows.map(r=>r.a));
const foundation=batch(1,'first','2026-12-11',[true,true,false]);
const application=batch(2,'second','2026-12-12',[true,true,true,true,false]);
const early=batch(3,'early','2026-12-18',[true,true,false]);
const delayed=batch(3,'delayed','2026-12-19',[true,true,false]);

test('tam eşikler, 6. ve 7. yerel gün, kararlı tarihler ve kaynak silme',()=>{
 expect(assess([...foundation,...application,...early]).completed.map(x=>x.stage)).toEqual([1,2]);
 const rows=[...foundation,...application,...early,...delayed];
 const result=assess(rows);
 expect(result.completed.map(({stage,day})=>[stage,day])).toEqual([[1,'2026-12-11'],[2,'2026-12-12'],[3,'2026-12-19']]);
 expect(assess([...rows].reverse())).toEqual(result);
 const rehearsed=delayed.map((row,i)=>({...row,q:{...row.q,familyId:early[i].q.familyId}}));
 expect(assess([...foundation,...application,...early,...rehearsed]).completed).toHaveLength(2);
 const laterWrong={...delayed[0].a,attemptId:'after',startedAt:delayed[0].a.finishedAt!,
  finishedAt:delayed[0].a.finishedAt!+400,firstMark:{answer:'B',day:'2026-12-19',at:delayed[0].a.finishedAt!+1},finalAnswer:'B'};
 expect(assessTopic(topic,rows.map(r=>r.q),[...rows.map(r=>r.a),laterWrong])).toEqual(result);
 expect(assess([...rows,{q:{...delayed[0].q},a:laterWrong},...foundation])).toEqual(result);
 const conflicting={...foundation[0],q:{...foundation[0].q,topicId:'different-topic'}};
 expect(assess([...rows,conflicting]).completed).toEqual([]);
 expect(assessTopic(topic,rows.filter(r=>r.q.stage!==1).map(r=>r.q),rows.map(r=>r.a)).completed).toEqual([]);
});

test('yedi yerel gün, yaz saati değişiminde saat farkına dönüşmez',()=>{
 const a=batch(1,'before-dst','2027-03-24',[true,true,false]);
 const b=batch(2,'on-dst-week','2027-03-25',[true,true,true,true,false]);
 const c=batch(3,'after-dst','2027-04-01',[true,true,false]);
 expect(assess([...a,...b,...c]).completed.at(-1)?.day).toBe('2027-04-01');
});

test('tam pencere son N aileyi alır, bir sonraki oturumdan kanıt geldiğinde tamamlanır',()=>{
 const failed=batch(1,'failed','2026-12-11',[true,true,false,false]);
 const fifth=batch(1,'fifth','2026-12-12',[true]);
 const sixth=batch(1,'sixth','2026-12-13',[true]);
 expect(assess(failed).completed).toEqual([]);
 expect(assess([...failed,...fifth]).completed).toEqual([]);
 expect(assess([...failed,...fifth,...sixth]).completed.map(x=>x.day)).toEqual(['2026-12-13']);
 const rolling=batch(2,'rolling','2026-12-13',[false,true,true,true,true]);
 const fromFailed=batch(2,'notyet','2026-12-12',[false]);
 expect(assess([...foundation,...fromFailed,...rolling]).completed.map(x=>x.stage)).toEqual([1,2]);
});

test('aynı aile, aynı oturum, önce başlayan oturum ve test örnekleri yeni kanıt sayılmaz',()=>{
 const copied=batch(1,'copy','2026-12-12',[true,true]);
 copied.forEach(row=>{row.q.familyId=foundation[0].q.familyId});
 expect(assess([foundation[0],...copied]).verifiedFamilies).toBe(1);
 const same=[...foundation,...batch(2,'first','2026-12-11',[true,true,true,true,true]).map((row,i)=>({...row,q:{...row.q,questionId:'same-'+i},a:{...row.a,questionId:'same-'+i}}))];
 expect(assess(same).completed.map(x=>x.stage)).toEqual([1]);
 const reused=application.map((row,i)=>i?row:{...row,q:{...row.q,familyId:foundation[0].q.familyId}});
 expect(assess([...foundation,...reused]).completed.map(x=>x.stage)).toEqual([1]);
 expect(assess([...foundation,...batch(2,'overlap','2026-12-11',[true,true,true,true,true],9000)]).completed.map(x=>x.stage)).toEqual([1]);
 for(const kind of ['example','preview','coach'] as const){
  expect(assess(foundation.map(row=>({...row,a:{...row.a,kind}}))).verifiedFamilies).toBe(0);
 }
 expect(assess(foundation.map(row=>({...row,a:{...row.a,finishedAt:undefined}}))).verifiedFamilies).toBe(0);
 expect(assess(foundation.map(row=>({...row,q:{...row.q,verification:'unverified'}}))).verifiedFamilies).toBe(0);
});

test('yardım, belirsizlik ve sonradan düzeltme başarı üretmez, kanıt eksikliği nedenini saklar',()=>{
 const [x,y,z]=batch(1,'mixed','2026-12-11',[true,true,false]);
 const markedWrong={...z,a:{...z.a,finalAnswer:'A'}};
 expect(assess([x,y,markedWrong]).completed).toHaveLength(1);
 for(const patch of [
  {helpAt:x.a.firstMark!.at}, {confidence:'guess'}, {confidence:'unsure'}
 ] as const){
  const result=assess([{...x,a:{...x.a,...patch}},y,markedWrong]);
  expect(result.completed).toHaveLength(0);
  expect(result.verifiedFamilies).toBe(3);
 }
 const after={...x,a:{...x.a,helpAt:x.a.firstMark!.at+1}};
 expect(assess([after,y,markedWrong]).completed).toHaveLength(1);
 for(const [patch,reason] of [
  [{firstMark:undefined},'mark'], [{firstMark:{...x.a.firstMark!,at:x.a.startedAt-1}},'mark'],
  [{helpAt:undefined},'help'], [{keyVersion:'wrong-version'},'key'], [{confidence:undefined},'answer']
 ] as const){
  const result=assess([{...x,a:{...x.a,...patch}},y,markedWrong]);
  expect(result.missing[reason]).toBe(1);
  expect(result.verifiedFamilies).toBe(2);
  expect(result.completed).toHaveLength(0);
 }
 const repeatedCorrect={...z,a:{...z.a,attemptId:'retry-z',startedAt:z.a.startedAt+20000,finishedAt:z.a.finishedAt!+20000,
  firstMark:{...z.a.firstMark!,answer:'A',at:z.a.firstMark!.at+20000},finalAnswer:'A'}};
 expect(assessTopic(topic,[x.q,y.q,z.q],[{...x.a,confidence:'guess'},y.a,z.a,repeatedCorrect.a]).completed).toHaveLength(0);
});

test('konu bileşeni gerçekleşen aşamaları ve belirsizlik nedenini gösterir',async({page})=>{
 // Playwright's JSX transform produces component descriptors. Use the same
 // Vite JSX transform as the app, with no production route for these fixtures.
 const vite=await createServer({
  configFile:false,cacheDir:'/tmp/w06-vite-'+process.pid,optimizeDeps:{noDiscovery:true,include:[]},
  server:{middlewareMode:true,hmr:false,watch:null}
 });
 try{
  const {TopicEvidence}=await vite.ssrLoadModule('/src/TopicEvidenceView.tsx');
  const panel=page.getByRole('region',{name:'Konu değerlendirmesi'});
  await page.setContent(renderToStaticMarkup(createElement(TopicEvidence)));
  await expect(panel).toContainText('0 doğrulanmış soru ailesi');
  await expect(panel).toContainText('Konu değerlendirmesi için yeterli doğrulanmış soru yok');
  await expect(panel.locator('svg')).toHaveCount(0);
  await page.setContent(renderToStaticMarkup(createElement(TopicEvidence,{assessment:assess([...foundation,...application,...delayed])})));
  await expect(panel.getByRole('listitem')).toHaveCount(3);
  await expect(panel).toContainText('1. yıldız · Temel kontrol');
  await expect(panel).toContainText('2. yıldız · Bağımsız uygulama');
  await expect(panel).toContainText('3. yıldız · Gecikmeli kontrol');
  await expect(panel.locator('time[datetime="2026-12-19"]')).toHaveText('19.12.2026');
  const assessment=assess([{...foundation[0],a:{...foundation[0].a,helpAt:undefined}}]);
  await page.setContent(renderToStaticMarkup(createElement(TopicEvidence,{assessment})));
  await expect(panel).toContainText('Yardım kaydı eksik');
  await expect(panel.locator('svg')).toHaveCount(0);
 }finally{await vite.close()}
});

test('Gelişim çevrimdışı · eski PDF etiketi yıldız üretmez, ertesi gün G03 kontrolü görünür',async({page,context})=>{
 const now=new Date(2026,11,16,12).getTime();
 const before=new Date(2026,11,15,12).getTime();
 await page.clock.install({time:now});
 const question={id:'old-pdf',number:8,section:'Matematik',objective:'Sayılar',answer:'A',labels:['A','B'],images:['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=']};
 const bank:Bank={id:'legacy-book',title:'Sentetik PDF',questions:[question]};
 const wrong:Attempt={id:'wrong',bank,index:0,start:before-1500,end:null,finished:before,reviewedDay:'2026-12-15',answers:{[question.id]:'B'},flags:{},times:{},ink:{},reflections:{[question.id]:{understanding:'understood',understoodAt:before+20}}};
 const check:Attempt={...wrong,id:'check',start:now-1500,finished:now-100,reviewedDay:'2026-12-16',answers:{[question.id]:'A'},flags:{[question.id]:['sure']},reflections:{},firstMarks:{[question.id]:{answer:'A',at:now-500}}};
 await enterStudent(page);
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await page.getByLabel('Ayarlar',{exact:true}).click();
 await page.locator('summary').filter({hasText:/^Verilerim$/}).click();
 await page.getByLabel('Yedek dosyası seç').setInputFiles({name:'w06.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(makeBackup({attempts:[wrong,check],archive:{},emojiPrompt:false,dailyGoal:null})))});
 await page.getByRole('button',{name:'Geri yükle',exact:true}).click();
 await expect(page.getByText(/2 deneme eklendi/)).toBeVisible();
 await context.setOffline(true);
 await page.reload();
 await page.getByLabel('Gelişim sekmesi').click();
 const delayed=page.getByRole('button',{name:/Gecikmeli tekrarda doğru/});
 await expect(delayed.locator('b')).toHaveText('1');
 await delayed.click();
 const detail=page.getByRole('dialog',{name:'Gecikmeli tekrarda doğru'});
 await expect(detail.getByText('Sentetik PDF · Soru 8')).toBeVisible();
 await detail.getByLabel('Kapat').click();
 await page.getByRole('button',{name:'Konular',exact:true}).click();
 const topicButton=page.getByRole('button',{name:/Sayılar/});
 await topicButton.focus();
 await page.keyboard.press('Enter');
 const evidence=page.getByRole('region',{name:'Konu değerlendirmesi'});
 await expect(evidence).toContainText('0 doğrulanmış soru ailesi');
 await expect(evidence).toContainText('Konu değerlendirmesi için yeterli doğrulanmış soru yok');
 await expect(evidence.locator('svg')).toHaveCount(0);
 for(const theme of ['light','night'])for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:844});
  await page.evaluate(value=>{document.documentElement.dataset.visual=value},theme);
  expect(await evidence.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});
