import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {enterStudent} from './helpers';
import {makeBackup,mergeBackup,parseBackup} from '../src/backup';
import {goalAt,setWeeklyGoal,shiftCalendarDay,studyCalendar,weekDays,weekStart,weeklyProgressText,weeklyStreak} from '../src/studyCalendar';
import {localDay} from '../src/learning';
import {emptyPrograms,type Program} from '../src/program';
import type {Attempt} from '../src/storage';

const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=';
function attempt(id:string,finished:number,patch:Partial<Attempt>={}):Attempt{
 return {
  id,bank:{id,title:'Sentetik çalışma '+id,questions:[{id:'q',number:1,section:'Matematik',labels:['A','B'],images:[image]}]},
  answers:{q:'A'},flags:{},times:{},ink:{},start:finished-120000,end:null,index:0,finished,
  reviewedDay:localDay(new Date(finished)),...patch,
 };
}
const sunday=Date.parse('2026-12-13T23:59:00+03:00');
const monday=Date.parse('2026-12-14T00:01:00+03:00');

test('yerel hafta, bitiş günü ve açık haftaya taşınan tamamlanmış hedef dizisi',()=>{
 const sun=new Date(2026,11,13,23,59).getTime();
 const mon=new Date(2026,11,14,0,1).getTime();
 const records=[
  attempt('sun',sun),attempt('same-day',sun+1000),attempt('overnight',mon,{start:sun}),
  attempt('blank',mon,{reviewedDay:'2026-12-15',answers:{q:''}}),
  attempt('skip',mon,{reviewedDay:'2026-12-16',flags:{q:['skip']}}),
  attempt('unanswered',mon,{reviewedDay:'2026-12-17',answers:{}}),
  attempt('invalid',mon,{reviewedDay:'2026-12-18',answers:{q:'C'}}),
  attempt('incomplete',mon,{reviewedDay:'2026-12-19',finished:undefined}),
  attempt('unknown-day',mon,{reviewedDay:undefined}),
 ];
 const calendar=studyCalendar(records);
 expect([...calendar.studied]).toEqual(['2026-12-13','2026-12-14']);
 expect(calendar.dates.get('2026-12-13')).toHaveLength(2);
 expect(calendar.undated).toBe(true);
 expect(weekStart('2026-12-13')).toBe('2026-12-07');
 expect(weekStart('2026-12-14')).toBe('2026-12-14');
 expect(weekDays('2027-01-01')).toEqual(['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
 expect(shiftCalendarDay('2026-03-28',1)).toBe('2026-03-29');
 expect(shiftCalendarDay('2026-03-29',1)).toBe('2026-03-30');
 expect(shiftCalendarDay('2026-10-24',1)).toBe('2026-10-25');

 expect(weeklyProgressText(calendar.studied,undefined,'2026-12-13')).toBe('Bu hafta 1 gün soru çözdün.');
 const first=setWeeklyGoal(undefined,'2026-12-13',1);
 expect(weeklyStreak(calendar.studied,first,'2026-12-14')).toBe(2);
 const changed=setWeeklyGoal(first,'2026-12-13',5);
 expect(weeklyStreak(calendar.studied,changed,'2026-12-14')).toBe(1);
 const updated=setWeeklyGoal(changed,'2026-12-13',3);
 expect(updated?.changes).toEqual([{week:'2026-12-07',days:1},{week:'2026-12-14',days:3}]);
 expect(goalAt(updated,'2026-11-30')).toBeNull();
 const cancelled=setWeeklyGoal(updated,'2026-12-13',null);
 expect(weeklyStreak(calendar.studied,cancelled,'2026-12-14')).toBe(0);
 const restarted=setWeeklyGoal(cancelled,'2026-12-14',1);
 const again=new Set([...calendar.studied,'2026-12-21']);
 expect(weeklyStreak(again,restarted,'2026-12-21')).toBe(1);
 expect(weeklyStreak(again,restarted,'2026-12-29')).toBe(1);
 expect(weeklyStreak(again,restarted,'2027-01-04')).toBe(0);
});

test('sürümlü tercih, eski yedek ve yerel hafta çakışması',()=>{
 const base={attempts:[],archive:{},dailyGoal:20,emojiPrompt:false};
 const historical=setWeeklyGoal(undefined,'2026-12-01',3);
 const local=setWeeklyGoal(historical,'2026-12-12',null);
 const incoming=setWeeklyGoal(historical,'2026-12-12',6);
 const packed=parseBackup(JSON.stringify(makeBackup({...base,weeklyGoal:incoming})));
 const merged=mergeBackup({...base,weeklyGoal:local},packed);
 expect(merged.data.weeklyGoal).toEqual(local);
 expect(mergeBackup(merged.data,packed).data).toEqual(merged.data);
 expect(parseBackup(JSON.stringify({version:2,attempts:[],archive:{},emojiPrompt:false})).weeklyGoal).toBeUndefined();
 const invalid=[
  [{week:'2026-12-13',days:3}],
  [{week:'2026-12-14',days:8}],
  [{week:'2026-12-14',days:1},{week:'2026-12-14',days:2}],
  [{week:'2026-02-30',days:3}],
 ];
 for(const changes of invalid)expect(()=>parseBackup(JSON.stringify({...packed,weeklyGoal:{version:1,changes}}))).toThrow();
});

const nav=(page:Page,tab:string)=>page.getByLabel(tab+' sekmesi');
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const goals=(page:Page)=>page.getByRole('region',{name:'Haftalık soru çalışma hedefi'});
async function profile(page:Page){
 await page.getByLabel('Ayarlar',{exact:true}).click();
}
async function openDetails(page:Page,name:string){
 await page.locator('summary').filter({hasText:new RegExp('^'+name+'$')}).click();
}
async function restore(page:Page,value:unknown){
 await page.getByLabel('Yedek dosyası seç').setInputFiles({name:'w02.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});
 await button(page,'Geri yükle').click();
 await expect(page.getByText(/deneme eklendi/)).toBeVisible();
}

test.describe('İstanbul takvimi',()=>{
 test.use({timezoneId:'Europe/Istanbul'});
 test('hafta sınırı, ay detayı, çevrimdışı yenileme ve başka saat dilimine yedek',async({page,context,browser})=>{
  await page.clock.install({time:sunday});
  await enterStudent(page);
  const stamp=Date.parse('2026-12-13T02:15:00+03:00');
  const plan:Program={id:'p',version:1,title:'Sentetik plan',coach:'Koç',student:'Öğrenci',start:'2026-12-13',end:'2026-12-20',
   grade:'',exam:'',createdAt:sunday,materials:[],tasks:[{id:'homework',date:'2026-12-14',subject:'Genel',topic:'',title:'Ödev',description:'',order:0,kind:'general',target:0,minutes:5}]};
  const programs={...emptyPrograms(),received:[plan],activeId:plan.id,completions:[{programId:plan.id,taskId:'homework',at:monday,day:'2026-12-14',source:'student' as const}]};
  const source=makeBackup({dailyGoal:20,archive:{},emojiPrompt:true,programs,attempts:[
   attempt('Pazar',stamp,{reviewedDay:'2026-12-13'}),attempt('Aynı gün',stamp+300,{reviewedDay:'2026-12-13'}),
   attempt('Cumartesi',stamp-86400000,{reviewedDay:'2026-12-12'}),
   attempt('Cuma',stamp-172800000,{reviewedDay:'2026-12-11'}),
   attempt('Boş',stamp-259200000,{reviewedDay:'2026-12-10',answers:{q:''}}),
   attempt('Eski',stamp-345600000,{reviewedDay:undefined}),
  ]});
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await profile(page);
  await openDetails(page,'Verilerim');
  await restore(page,source);
  await nav(page,'Bugün').click();
  await expect(page.locator('.weekly-progress')).toHaveText('Bu hafta 3 gün soru çözdün.');
  await profile(page);
  await openDetails(page,'Hedefim');
  await expect(page.getByRole('button',{name:'20 soru',exact:true})).toHaveAttribute('aria-pressed','true');
  await goals(page).getByRole('button',{name:'3 gün',exact:true}).click();
  await expect(goals(page).getByRole('status')).toContainText('Bu haftaki hedefin 3 gün.');
  await goals(page).getByRole('button',{name:'6 gün',exact:true}).click();
  await expect(goals(page).getByRole('status')).toContainText('14 Aralık 2026 Pazartesi haftasından itibaren 6 gün.');
  await nav(page,'Gelişim').click();
  const options=goals(page).getByLabel('Haftalık hedef gün sayısı');
  await expect(options.getByRole('option')).toHaveText(['Seç','1 gün','2 gün','3 gün','4 gün','5 gün','6 gün','7 gün']);
  await options.selectOption('7');
  await expect(goals(page).getByRole('status')).toContainText('14 Aralık 2026 Pazartesi haftasından itibaren 7 gün.');
  await options.selectOption('5');
  await expect(goals(page).getByRole('status')).toContainText('14 Aralık 2026 Pazartesi haftasından itibaren 5 gün.');
  await expect(page.getByText('Bir haftalık hedefini tamamladın.')).toBeVisible();
  await page.clock.setSystemTime(monday);
  await page.clock.runFor(1000);
  await expect(goals(page).getByRole('status')).toHaveText('Bu haftaki hedefin 5 gün.');
  await expect(page.getByText('Bir haftalık hedefini tamamladın.')).toBeVisible();
  await nav(page,'Bugün').click();
  await expect(page.locator('.weekly-progress')).toHaveText('Bu hafta 0/5 gün soru çözdün.');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.weekly-progress')).toHaveText('Bu hafta 0/5 gün soru çözdün.');
  await nav(page,'Gelişim').click();
  const calendar=page.getByRole('region',{name:'Soru çalışma takvimi'});
  await calendar.getByRole('button',{name:'Ay',exact:true}).click();
  await calendar.getByRole('button',{name:'13 Aralık 2026 Pazar · Soru çözüldü',exact:true}).click();
  await expect(calendar.locator('.calendar-day .solve-history-item')).toHaveCount(2);
  await expect(calendar.getByText(/Bitiş günü bilinmeyen/)).toBeVisible();
  const originalViewport=page.viewportSize()!;
  for(const theme of ['light','night'])for(const width of [320,375,390,430,768,1280]){
   await page.setViewportSize({width,height:844});
   await page.evaluate(value=>{document.documentElement.dataset.visual=value},theme);
   expect(await calendar.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  }
  await page.setViewportSize(originalViewport);
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  const remove=button(page,'Haftalık hedefi kaldır');
  if(originalViewport.width<768){
   const nav=await page.getByRole('navigation',{name:'Öğrenci menüsü'}).boundingBox();
   const action=await remove.boundingBox();
   expect(action!.y+action!.height).toBeLessThan(nav!.y);
  }
  await remove.click();
  await expect(goals(page).getByRole('status')).toHaveText(/Bu haftaki hedefin 5 gün\. 21 Aralık 2026 Pazartesi haftasından itibaren hedef yok\./);
  await profile(page);
  await openDetails(page,'Verilerim');
  const downloaded=page.waitForEvent('download');
  await button(page,'Tek tıkla yedekle').click();
  const file=await (await downloaded).path();
  const saved=parseBackup(await readFile(file!,'utf8'));
  expect(saved.weeklyGoal?.changes).toEqual([
   {week:'2026-12-07',days:3},{week:'2026-12-14',days:5},{week:'2026-12-21',days:null},
  ]);
  expect(saved.dailyGoal).toBe(20);

  const west=await browser.newContext({timezoneId:'America/Los_Angeles'});
  try{
   const restored=await west.newPage();
   await restored.clock.install({time:Date.parse('2026-12-14T18:00:00Z')});
   await restored.goto(new URL('./',page.url()).href);
   await profile(restored);
   await openDetails(restored,'Verilerim');
   await restore(restored,saved);
   await restore(restored,saved);
   await expect(restored.getByText('0 deneme eklendi, 6 mevcut deneme korundu.')).toBeVisible();
   await restored.getByLabel('Yedek dosyası seç').setInputFiles({name:'bozuk.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...saved,weeklyGoal:{version:1,changes:[{week:'2026-12-14',days:0}]}}))});
   await expect(restored.getByRole('alert')).toContainText('Geçersiz');
   await expect(button(restored,'Geri yükle')).toHaveCount(0);
   await nav(restored,'Gelişim').click();
   await expect(goals(restored).getByRole('status')).toContainText('Bu haftaki hedefin 5 gün.');
   await button(restored,'Ay').click();
   await button(restored,'13 Aralık 2026 Pazar · Soru çözüldü').click();
   await expect(restored.locator('.calendar-day .solve-history-item')).toHaveCount(2);
   await expect(restored.locator('.calendar-day .solve-history-item small')).toHaveCount(0);
   await restored.clock.setSystemTime(Date.parse('2026-12-14T21:00:00Z'));
   await restored.clock.runFor(1000);
   await expect(goals(restored).getByRole('status')).toContainText('Bu haftaki hedefin 5 gün.');
  }finally{await west.close()}
 });

 test('örnek ölçü dışında, çakışan sekme ve kota hatası hedefi ezmez',async({page,context})=>{
  await page.clock.install({time:monday});
  await enterStudent(page);
  await button(page,'Örnek soruları dene').click();
  await page.getByRole('radio',{name:'C',exact:true}).click();
  await page.getByRole('button',{name:/Eminim: sağa kaydır/}).click();
  await button(page,'Denemeyi bitir').click();
  await button(page,'Sonuçları gör').click();
  await expect(page.getByText(/örnek/i).first()).toBeVisible();
  await page.reload();
  await expect(page.locator('.weekly-progress')).toHaveText('Bu hafta 0 gün soru çözdün.');
  const other=await context.newPage();
  try{
   await other.clock.install({time:monday});
   await other.goto(page.url());
   for(const tab of [page,other])await nav(tab,'Gelişim').click();
   await goals(page).getByRole('button',{name:'3 gün',exact:true}).click();
   await expect(goals(page).getByRole('status')).toHaveText('Bu haftaki hedefin 3 gün.');
   await goals(other).getByRole('button',{name:'6 gün',exact:true}).click();
   await expect(other.getByRole('alert')).toContainText('başka bir sekmede değiştirildi');
   await expect(goals(other).getByRole('status')).toHaveText('Bu haftaki hedefin 3 gün.');
   await goals(other).getByRole('button',{name:'6 gün',exact:true}).click();
   await expect(goals(other).getByRole('status')).toContainText('21 Aralık 2026 Pazartesi haftasından itibaren 6 gün.');
   await other.evaluate(()=>{
    const put=IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put=function(value,key){
     if(key==='weeklyGoal')throw new DOMException('Sentetik kota sınırı','QuotaExceededError');
     return put.call(this,value,key);
    };
   });
   await goals(other).getByRole('button',{name:'5 gün',exact:true}).click();
   await expect(other.getByRole('alert')).toContainText('Haftalık hedef kaydedilemedi');
   await expect(goals(other).getByRole('status')).toContainText('21 Aralık 2026 Pazartesi haftasından itibaren 6 gün.');
   await other.reload();
   await expect(goals(other).getByRole('status')).toContainText('21 Aralık 2026 Pazartesi haftasından itibaren 6 gün.');
  }finally{await other.close()}
 });
});
