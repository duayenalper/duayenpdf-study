import {expect,test,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {makeBackup,parseBackup,type Archive} from '../src/backup';
import {dailyReviewOptions,sameDailySelection} from '../src/dailyReview';
import {latestQuestions} from '../src/learning';
import {buildReviewSchedule} from '../src/spacedRepetition';
import type {Attempt} from '../src/storage';
import {trackQuestion} from '../src/activity';
import {patchAttempt,ConcurrentEditError} from '../src/dataMerge';
import {shiftCalendarDay,studyCalendar} from '../src/studyCalendar';
import {enterStudent} from './helpers';

const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=';
const day='2026-12-13';
const now=new Date(2026,11,16,23,58).getTime();
const ids=Array.from({length:11},(_,i)=>'q'+String(i).padStart(2,'0'));
const history:Attempt[]=ids.map((id,i)=>{
 const finished=new Date(2026,11,13,12,0,0,i).getTime();
 const bank={id,title:'Kişisel kitap',questions:[{id,number:1,section:'Matematik',labels:['A','B'],answer:'A',images:[image],solution:'Yalnızca incelemede açılan çözüm'}]};
 return {id:'attempt-'+id,bank,finished,reviewedDay:day,start:finished-100,index:0,end:null,answers:{[id]:'B'},flags:{[id]:['sure']},ink:{},times:{}};
});
function options(attempts:Attempt[],today:string,archive:Archive={}){
 return dailyReviewOptions(today,studyCalendar(attempts).lastStudyDay,latestQuestions(attempts),archive,buildReviewSchedule(attempts));
}
function revisedKey(attempt:Attempt,mark='B',key='B'):Attempt{
 const question=attempt.bank.questions[0];
 return {...attempt,id:'new-'+attempt.id,finished:attempt.finished!+1000,
  bank:{...attempt.bank,questions:[{...question,answer:key}]},answers:{[question.id]:mark}};
}
const questionIds=(set:ReturnType<typeof options>['normal'])=>set.map(({q})=>q.id);

test('G04 sıralaması ve gerçek sayı · 0/1/3/5/11 kayıt, aynı görsel ve 2/3/30 yerel gün',()=>{
 for(const count of [0,1,3,5,11]){
  const past=history.slice(0,count).reverse();
  const two=options(past,'2026-12-15');
  expect(two.short).toHaveLength(0);
  for(const days of [3,30]){
   const chosen=options(past,shiftCalendarDay(day,days));
   expect(questionIds(chosen.normal)).toEqual(ids.slice(0,Math.min(5,count)));
   expect(questionIds(chosen.short)).toEqual(ids.slice(0,Math.min(3,count)));
   expect(chosen).toEqual(options([...past].reverse(),shiftCalendarDay(day,days)));
  }
 }
 const last=history[0];
 const blankDay={...history[1],reviewedDay:'2026-12-16',answers:{q01:''},flags:{}};
 expect(options([last,blankDay],'2026-12-16').short).toHaveLength(2);
 const undated={...last,reviewedDay:undefined,finished:history[10].finished};
 expect(options([history[0],undated],'2026-12-16').short).toHaveLength(0);
 const acrossYear={...last,reviewedDay:'2026-12-30'};
 expect(options([acrossYear],'2027-01-02').short).toHaveLength(1);
 const acrossDst={...last,reviewedDay:'2026-03-27'};
 expect(options([acrossDst],'2026-03-30').short).toHaveLength(1);
});

test('anahtar ve arşiv seçimde tekrar kontrol edilir, atlama veya geçersiz veri geri gelmez',()=>{
 const [first,second,third,fourth,fifth,sixth]=history;
 const old=options(history,'2026-12-16').normal;
 const changedKey=revisedKey(first,'A');
 expect(questionIds(options([first,changedKey],'2026-12-16').normal)).toEqual(['q00']);
 const newPick=options([first,changedKey,...history.slice(1,5)],'2026-12-16').normal;
 expect(newPick.find(e=>e.q.id==='q00')?.q.answer).toBe('B');
 expect(sameDailySelection(old,newPick)).toBe(false);
 const skip={...third,flags:{q02:['skip']}};
 const noKey={...fourth,bank:{...fourth.bank,questions:[{...fourth.bank.questions[0],answer:undefined}]}};
 const pending={...fifth,finished:undefined};
 const archive:Archive={q00:'archived',q01:'hidden'};
 expect(questionIds(options([first,second,skip,noKey,pending,sixth],'2026-12-16',archive).normal)).toEqual(['q05']);
 expect(questionIds(options([first,revisedKey(first)],'2026-12-16').normal)).toEqual([]);
});

const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const hero=(page:Page)=>page.locator('.hero');
const shortLabel='3 soruyla geri dön',fullLabel='Normal tekrarı başlat · 5 soru';
function backup(attempts:Attempt[],archive:Archive={}){
 return makeBackup({attempts,archive,emojiPrompt:false,dailyGoal:null});
}
async function openData(page:Page){
 await button(page,'Ayarlar').click();
 await page.locator('summary').filter({hasText:/^Verilerim$/}).click();
}
async function importBackup(page:Page,data:ReturnType<typeof backup>,added:number){
 await openData(page);
 await page.getByLabel('Yedek dosyası seç').setInputFiles({name:'w04.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
 await button(page,'Geri yükle').click();
 await expect(page.getByText(new RegExp('^'+added+' deneme eklendi'))).toBeVisible();
 await button(page,'Bugün sekmesi').click();
}
async function exportBackup(page:Page){
 await openData(page);
 const download=page.waitForEvent('download');
 await button(page,'Tek tıkla yedekle').click();
 const data=parseBackup(await readFile(await (await download).path(),'utf8'));
 await button(page,'Bugün sekmesi').click();
 return data;
}
async function advance(page:Page,date:Date){
 await page.clock.setSystemTime(date);
 await page.clock.runFor(1100);
}

test('kısa dönüş sabit kalır, sonraki gün ikinci hak açılmaz, bekleyenler ve çift yükleme korunur',async({page,context,browser,baseURL})=>{
 await page.clock.install({time:now});
 await enterStudent(page);
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await importBackup(page,backup(history),history.length);
 for(const theme of ['light','night'])for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:844});
  await page.evaluate(x=>document.documentElement.dataset.visual=x,theme);
  await expect(button(page,shortLabel)).toBeInViewport();
  await expect(button(page,fullLabel)).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await context.setOffline(true);
 await page.reload();
 await expect(hero(page)).toContainText('Tekrar zamanı geldi · 3 soru · 3 yanlış');
 await button(page,shortLabel).focus();
 await page.keyboard.press('Enter');
 await expect(page.locator('.question-counter')).toContainText('1 / 3');
 await expect(page.getByRole('radio',{checked:true})).toHaveCount(0);
 await expect(page.getByText('Yalnızca incelemede açılan çözüm',{exact:true})).toHaveCount(0);
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await button(page,'Sonraki →').click();
 await advance(page,new Date(2026,11,17,12));
 await page.reload();
 await button(page,'Tekrara devam et').click();
 await expect(page.locator('.question-counter')).toContainText('2 / 3');
 await expect(page.getByRole('radio',{checked:true})).toHaveCount(0);
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await button(page,'Sonraki →').click();
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await button(page,'Denemeyi bitir').click();
 await page.getByRole('dialog').getByRole('button',{name:'Sonuçları gör'}).click();
 await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
 await expect(page.locator('.daily-card')).toContainText('Bugünkü tekrar tamamlandı.');
 await expect(button(page,'Tekrarı başlat')).toHaveCount(0);
 const saved=await exportBackup(page);
 const sessions=saved.attempts.filter(a=>a.dailyDay);
 expect(sessions).toHaveLength(1);
 expect(sessions[0]).toMatchObject({dailyDay:'2026-12-16',reviewedDay:'2026-12-17',feedback:'end'});
 expect(sessions[0].bank.questions.map(q=>q.id)).toEqual(ids.slice(0,3));
 expect(saved.attempts.filter(a=>!a.dailyDay)).toHaveLength(history.length);
 const restored=await browser.newContext({baseURL});
 try{
  const fresh=await restored.newPage();
  await fresh.clock.install({time:new Date(2026,11,17,13)});
  await enterStudent(fresh);
  await importBackup(fresh,saved,saved.attempts.length);
  await importBackup(fresh,saved,0);
  expect((await exportBackup(fresh)).attempts).toEqual(saved.attempts);
  await expect(fresh.locator('.daily-card')).toContainText('Bugünkü tekrar tamamlandı.');
  await expect(button(fresh,'Tekrarı başlat')).toHaveCount(0);
 }finally{await restored.close()}
 await advance(page,new Date(2026,11,16,18));
 await expect(page.locator('.daily-card')).toContainText('Bugünkü tekrar tamamlandı.');
 await advance(page,new Date(2026,11,18,12));
 await button(page,'Tekrarı başlat').click();
 await expect(page.locator('.question-counter')).toContainText('1 / 5');
 await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
 const next=await exportBackup(page);
 expect(next.attempts.find(a=>a.dailyDay==='2026-12-18')?.bank.questions.map(q=>q.id)).toEqual(ids.slice(3,8));
});

test('eşzamanlı günlük süre kaydı cevapları değiştirmez veya süreyi ikiye katlamaz',()=>{
 const base:Attempt={...history[0],dailyDay:'2026-12-16',finished:undefined,answers:{},flags:{},start:now};
 const id=base.bank.questions[0].id;
 const day=base.dailyDay!;
 const timed=(ms:number)=>trackQuestion({...base,times:{[id]:ms}},id,now+ms,[now,now+ms]);
 const marked=trackQuestion({...timed(1000),answers:{[id]:'B'}},id,now+1000,undefined,'answer');
 const stored=timed(2000);
 const [merged]=patchAttempt(base,marked,[stored]);
 expect(merged.answers).toEqual({[id]:'B'});
 expect(merged.activity?.[id].days?.[day].answer).toBe('B');
 expect(merged.times[id]).toBe(2000);
 expect(merged.activity?.[id].milliseconds[day]).toBe(2000);
 expect(patchAttempt(base,timed(3000),[merged])[0]).toEqual(merged);
 expect(patchAttempt(base,timed(3000),[stored])[0].times[id]).toBe(3000);
 const otherAnswer=trackQuestion({...base,answers:{[id]:'A'}},id,now+1000,undefined,'answer');
 expect(()=>patchAttempt(base,marked,[otherAnswer])).toThrow(ConcurrentEditError);
});

test('eski öneri güncellenir, normal set seçilebilir ve iki sekme tek günlük oturum açar',async({page,context})=>{
 await page.clock.install({time:now});
 await enterStudent(page);
 await importBackup(page,backup(history),history.length);
 const other=await context.newPage();
 try{
  await other.clock.install({time:now});
  await other.goto(page.url());
  await expect(button(other,shortLabel)).toBeVisible();
  await importBackup(other,backup([revisedKey(history[0])]),1);
  await button(page,fullLabel).click();
  await expect(page.getByRole('alert')).toContainText('Tekrar listesi güncellendi');
  await expect(page.getByRole('radio')).toHaveCount(0);
  await Promise.all([page,other].map(view=>button(view,fullLabel).evaluate((element:HTMLButtonElement)=>{
   element.click();element.click();
  })));
  for(const view of [page,other])await expect(view.locator('.question-counter')).toContainText('1 / 5');
  await page.clock.runFor(1100);
  await other.clock.runFor(1100);
  for(const view of [page,other])await expect(view.getByRole('alert')).toHaveCount(0);
  await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
  const sessions=(await exportBackup(page)).attempts.filter(a=>a.dailyDay);
  expect(sessions).toHaveLength(1);
  expect(sessions[0].bank.questions.map(q=>q.id)).toEqual(ids.slice(1,6));
 }finally{await other.close()}
});

test('yarım deneme ve bugünün görevi kısa dönüşten önce kalır',async({page})=>{
 await page.clock.install({time:now});
 await enterStudent(page);
 const taskDay='2026-12-16',programId='recovery-plan';
 const pending:Attempt={...history[0],id:'running',start:now-1000,end:now+60_000,finished:undefined,reviewedDay:undefined,index:0,answers:{},flags:{},bank:{...history[0].bank,title:'Yarım denemem'}};
 const programs={drafts:[],activeId:programId,role:'student' as const,completions:[],received:[{
  id:programId,title:'Sentetik plan',coach:'Koç',student:'',version:1,start:taskDay,end:taskDay,
  grade:'',exam:'',createdAt:now,materials:[],tasks:[{id:'reading',kind:'general' as const,date:taskDay,
   order:1,title:'Konuyu oku',subject:'Matematik',topic:'',description:'',target:0,minutes:10}]
 }]};
 await importBackup(page,{...backup([...history,pending]),programs},history.length+1);
 await expect(hero(page)).toContainText('Yarım denemem');
 await expect(button(page,shortLabel)).toHaveCount(0);
 await advance(page,new Date(now+61_000));
 await expect(hero(page)).toContainText('Konuyu oku');
 await expect(button(page,shortLabel)).toHaveCount(0);
 await button(page,'Görevi aç').click();
 await button(page,'Konuyu oku · Tamamla').click();
 await button(page,'Bugün sekmesi').click();
 await expect(button(page,shortLabel)).toBeVisible();
 await expect(button(page,'Kitaplık sekmesi')).toBeVisible();
});

test('tek uygun soru, kota hatasında günlük hakkı tüketmez',async({page})=>{
 await page.clock.install({time:now});
 await enterStudent(page);
 await importBackup(page,backup(history.slice(0,1)),1);
 const single=button(page,'1 soruyla geri dön');
 await expect(single).toBeVisible();
 await expect(page.getByRole('button',{name:/Normal tekrarı başlat/})).toHaveCount(0);
 await page.evaluate(()=>{
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='attempts'){
    IDBObjectStore.prototype.put=put;
    throw new DOMException('Sentetik kota sınırı','QuotaExceededError');
   }
   return put.call(this,value,key);
  };
 });
 await single.click();
 await expect(page.getByRole('alert')).toContainText('Tekrar açılamadı');
 await expect(page.getByRole('radio')).toHaveCount(0);
 expect((await exportBackup(page)).attempts.filter(a=>a.dailyDay)).toHaveLength(0);
 await single.click();
 await expect(page.locator('.question-counter')).toContainText('1 / 1');
 await expect(page.getByRole('alert')).toHaveCount(0);
});
