import {expect,test,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {enterStudent} from './helpers';
import {emptyPrograms,type Program,type Task} from '../src/program';
import {selectToday} from '../src/todayRecommendation';
import {makeBackup,mergeBackup,parseBackup,type PersonalData} from '../src/backup';
import type {Attempt,Bank} from '../src/storage';

const day='2026-12-16';
const now=new Date(2026,11,16,12).getTime();
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=';
const q={id:'question',number:1,section:'Matematik',labels:['A','B'],images:[image],answer:'A'};
const bank:Bank={id:'bank',title:'Kendi denemem',questions:[q]};
const finished:Attempt={id:'past',bank,index:0,start:now-10000,end:null,finished:now-1000,reviewedDay:day,answers:{[q.id]:'B'},flags:{},ink:{},times:{}};
const pending:Attempt={...finished,id:'live',finished:undefined,reviewedDay:undefined,answers:{},end:now+600000};
const base={date:day,subject:'Matematik',topic:'',description:'',target:0,minutes:10};
const general:Task={...base,id:'home',title:'Konuyu oku',kind:'general',order:1};
const questions:Task={...base,id:'solve',title:'Koçun soru görevi',kind:'questions',order:2,target:1,bankId:bank.id,questionIds:[q.id]};
const video:Task={...base,id:'video',title:'Koç videosu',kind:'video',order:0,url:'https://youtu.be/abcDEF12345'};
const plan:Program={id:'plan',version:1,title:'Sentetik plan',coach:'Koç',student:'',start:day,end:day,grade:'',exam:'',createdAt:now,materials:[bank],tasks:[questions,video,general,{...general,id:'extra',order:3,title:'İkinci ödev'}]};
const programs={...emptyPrograms(),received:[plan],activeId:plan.id};
const personal:PersonalData={attempts:[],dailyGoal:null,emojiPrompt:true,archive:{}};

test('Bugün seçicisi · gerçek çalışma, uygun sıra, günlük tekrar ve kitap',()=>{
 const common={programs,day,now,hasBook:true,reviewDue:true,reviewFinished:false};
 expect(selectToday({...common,attempts:[pending,finished]}).main).toMatchObject({kind:'resume',attempt:{id:'live'}});
 const first=selectToday({...common,attempts:[finished]});
 expect(first.main).toMatchObject({kind:'task',task:{id:'home'}});
 expect(first.secondary).toMatchObject([{kind:'review'},{kind:'task',task:{id:'solve'}}]);
 expect(first.secondary).toHaveLength(2);
 const runningTask={...pending,programId:plan.id,taskId:questions.id};
 const withRunningTask=selectToday({...common,reviewDue:false,attempts:[runningTask]});
 expect(withRunningTask.main).toMatchObject({kind:'resume',attempt:{id:runningTask.id}});
 expect(withRunningTask.secondary).toMatchObject([{kind:'task',task:{id:'home'}},{kind:'task',task:{id:'extra'}}]);
 const withoutRunnable={...programs,received:[{...plan,tasks:[video,{...questions,bankId:'missing'}]}]};
 expect(selectToday({...common,programs:withoutRunnable,attempts:[finished]}).main.kind).toBe('review');
 expect(selectToday({...common,programs:withoutRunnable,reviewDue:false,attempts:[finished]}).main.kind).toBe('library');
 expect(selectToday({...common,programs:emptyPrograms(),hasBook:false,reviewDue:false,attempts:[]}).main.kind).toBe('add');
 const completed={...programs,completions:['home','extra','video'].map(taskId=>({taskId,programId:plan.id,at:now,source:'student' as const}))};
 const linked={...finished,programId:plan.id,taskId:questions.id};
 const allDone=selectToday({...common,programs:completed,reviewDue:false,attempts:[linked]});
 expect(allDone.plan).toMatchObject({done:4,total:4});
 expect(allDone.main.kind).toBe('library');
 expect(allDone.secondary).toEqual([]);
});

test('tek niyet v4 yedekte isteğe bağlıdır, yerel kaldırma tekrar içe aktarmada korunur',()=>{
 const fromBackup=parseBackup(JSON.stringify(makeBackup({...personal,studyIntent:{version:1,value:'plan'}})));
 const first=mergeBackup(personal,fromBackup).data;
 expect(first.studyIntent).toEqual({version:1,value:'plan'});
 const cleared:PersonalData={...first,studyIntent:{version:1,value:null}};
 expect(mergeBackup(cleared,fromBackup).data.studyIntent).toEqual(cleared.studyIntent);
 expect(parseBackup(JSON.stringify(makeBackup(personal))).studyIntent).toBeUndefined();
 expect(()=>parseBackup(JSON.stringify({...fromBackup,studyIntent:{version:1,value:'invalid'}}))).toThrow();
 expect(()=>parseBackup(JSON.stringify({...fromBackup,studyIntent:{version:1,value:['plan']}}))).toThrow();
});

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const tab=(page:Page,name:string)=>page.getByLabel(name+' sekmesi');
const details=(page:Page,name:string)=>page.locator('summary').filter({hasText:new RegExp('^'+name+'$')});
const hero=(page:Page)=>page.locator('.hero');
async function load(page:Page,fixture:Partial<PersonalData>){
 await page.getByLabel('Ayarlar',{exact:true}).click();
 await details(page,'Verilerim').click();
 await page.getByLabel('Yedek dosyası seç').setInputFiles({
  name:'w03.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(makeBackup({...personal,...fixture})))
 });
 await button(page,'Geri yükle').click();
 await expect(page.getByText(/deneme eklendi/)).toBeVisible();
 await tab(page,'Bugün').click();
}
async function finishExample(page:Page){
 await button(page,'Denemeyi bitir').click();
 await button(page,'Sonuçları gör').click();
 await expect(page.locator('.report-head')).toContainText('Örnek çalışma sonucu');
}

test('temiz ekranda örnek ve PDF yolu, kayıtlı kitap görünürken rafa dönüş',async({page,context})=>{
 await enterStudent(page);
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await context.setOffline(true);
 for(const theme of ['light','night'])for(const width of [1280,768,430,375,390,320]){
  await page.evaluate(value=>{document.documentElement.dataset.visual=value},theme);
  await page.setViewportSize({width,height:844});
  const example=button(page,'Örnek soruları dene');
  await expect(example).toContainText('5 soru');
  await expect(example).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await button(page,'Örnek soruları dene').click();
 await expect(page.locator('.sample-bar')).toContainText('Sayfayı yenilersen örnek sona erer.');
 await finishExample(page);
 await expect(page.getByText('Örnek sonuçlar kişisel geçmişine eklenmez.',{exact:false})).toBeVisible();
 await button(page,'Bugüne dön').click();
 await expect(hero(page).getByRole('button',{name:'Kitabını ekle'})).toBeVisible();
 await hero(page).getByRole('button',{name:'Kitabını ekle'}).click();
 const library=page.frameLocator('.study-library');
 await expect(library.locator('#sources')).toBeVisible();
 const chooser=page.waitForEvent('filechooser');
 await library.locator('#sources').getByRole('button',{name:'PDF ekle',exact:true}).click();
 await (await chooser).setFiles('public/examples/metin.pdf');
 const dialog=library.getByRole('dialog',{name:'PDF ekle'});
 await dialog.locator('[name=subject]').fill('Matematik');
 await dialog.getByRole('button',{name:'Kitaplığa ekle'}).click();
 await expect(library.getByLabel('metin · Seç')).toBeVisible();
 await tab(page,'Bugün').click();
 await expect(hero(page)).toContainText('Kitabından devam et');
 await hero(page).getByRole('button',{name:'Kitaplığı aç'}).click();
 await expect(library.getByLabel('metin · Seç')).toBeVisible();
});

test('offline görev ve tekrar aynı gün · tek seçki, biten görev ve Plan erişimi',async({page,context})=>{
 await page.clock.install({time:now});
 await enterStudent(page);
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 const dueQuestion={...q,id:'independent',number:2};
 const withIndependentReview={...finished,bank:{...bank,questions:[q,dueQuestion]},answers:{...finished.answers,[dueQuestion.id]:'B'}};
 await load(page,{programs,attempts:[withIndependentReview]});
 await context.setOffline(true);
 await page.reload();
 await expect(hero(page)).toContainText('Konuyu oku');
 await expect(page.getByRole('button',{name:'Tekrarı başlat',exact:true})).toHaveCount(1);
 await expect(page.locator('.today-plan .item')).toHaveCount(2);
 await hero(page).getByRole('button',{name:'Görevi aç'}).click();
 const homework=page.locator('#task-home');
 await expect(homework.locator('details')).toHaveAttribute('open','');
 await expect(homework.locator('summary')).toBeFocused();
 await expect(page.locator('#task-video')).toBeVisible();
 await button(page,'Konuyu oku · Tamamla').click();
 await button(page,'İkinci ödev · Tamamla').click();
 await tab(page,'Bugün').click();
 await expect(hero(page)).toContainText('Koçun soru görevi');
 await hero(page).getByRole('button',{name:'Görevi aç'}).click();
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await page.getByRole('button',{name:/Eminim: sağa kaydır/}).click();
 await button(page,'Sonuçları gör').click();
 await page.getByLabel('Denemeden çık, ilerlemeyi kaydet').click();
 await expect(hero(page)).toContainText('Günün Beşi');
 await expect(page.getByRole('button',{name:'Tekrarı başlat',exact:true})).toHaveCount(1);
 await expect(page.locator('.today-plan')).toContainText('3/4 tamamlandı');
 await button(page,'Programı aç').click();
 await expect(page.locator('#task-video')).toBeVisible();
 await expect(page.locator('.youtube-embed iframe')).toHaveCount(0);
});

test('mevcut Yardım örneği, gerçek deneme önceliği ve yedekte niyet',async({page})=>{
 await page.clock.install({time:now});
 await enterStudent(page);
 await load(page,{attempts:[pending,finished],programs,dailyGoal:20,studyIntent:{version:1,value:'plan'}});
 await expect(hero(page)).toContainText('Kendi denemem');
 await expect(page.getByText('Planını takip et',{exact:true})).toBeVisible();
 await page.getByLabel('Ayarlar',{exact:true}).click();
 await details(page,'Yardım').click();
 await button(page,'Örnek soruları dene').click();
 await finishExample(page);
 await button(page,'Çalışmama dön').click();
 await expect(page.getByLabel('Kalan sınav süresi')).toBeVisible();
 await page.getByLabel('Denemeden çık, ilerlemeyi kaydet').click();
 await page.getByLabel('Ayarlar',{exact:true}).click();
 await details(page,'Çalışma tercihlerim').click();
 await expect(page.getByLabel('Çalışma niyetin')).toHaveValue('plan');
 await page.getByLabel('Çalışma niyetin').selectOption('');
 await expect(page.getByLabel('Çalışma niyetin')).toHaveValue('');
 await details(page,'Verilerim').click();
 const ready=page.waitForEvent('download');
 await button(page,'Tek tıkla yedekle').click();
 const saved=parseBackup(await readFile((await (await ready).path())!,'utf8'));
 expect(saved.attempts.map(a=>a.id).sort()).toEqual(['live','past']);
 expect(saved.attempts.find(a=>a.id==='live')?.answers).toEqual({});
 expect(saved.dailyGoal).toBe(20);
 expect(saved.studyIntent).toEqual({version:1,value:null});
});

test('çakışma ve kota hatası kaydedilmiş niyeti korur',async({page,context})=>{
 await enterStudent(page);
 const other=await context.newPage();
 try{
  await other.goto(page.url());
  await tab(other,'Bugün').waitFor();
  for(const view of [page,other]){
   await view.getByLabel('Ayarlar',{exact:true}).click();
   await details(view,'Çalışma tercihlerim').click();
  }
  await page.getByLabel('Çalışma niyetin').selectOption('routine');
  await tab(page,'Bugün').click();
  await expect(hero(page)).toContainText('Düzen kurmak için');
  const intent=other.getByLabel('Çalışma niyetin');
  await intent.selectOption('plan');
  await expect(other.getByRole('alert')).toContainText('başka bir sekmede değiştirildi');
  await expect(intent).toHaveValue('routine');
  await other.evaluate(()=>{
   const put=IDBObjectStore.prototype.put;
   IDBObjectStore.prototype.put=function(value,key){
    if(key==='studyIntent')throw new DOMException('Sentetik kota sınırı','QuotaExceededError');
    return put.call(this,value,key);
   };
  });
  await intent.selectOption('review');
  await expect(other.getByRole('alert')).toContainText('Çalışma niyeti kaydedilemedi');
  await expect(intent).toHaveValue('routine');
  await other.reload();
  await other.getByLabel('Ayarlar',{exact:true}).click();
  await details(other,'Çalışma tercihlerim').click();
  await expect(intent).toHaveValue('routine');
 }finally{await other.close()}
});
