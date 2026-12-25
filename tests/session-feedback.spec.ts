import {expect,test,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {makeBackup,parseBackup} from '../src/backup';
import {feedbackMode,sessionSummary} from '../src/sessionFeedback';
import type {Attempt,Bank} from '../src/storage';
import {enterStudent,singlePdf} from './helpers';

const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=';
const answer={id:'keyed',section:'Matematik',number:1,labels:['A','B'],images:[image],answer:'A',solution:'Yerel çözüm metni'};
const noKey={...answer,id:'unkeyed',number:2,answer:undefined,solution:'Anahtarsız çözüm gösterilmemeli'};
const bank:Bank={id:'w05',title:'Sentetik çalışma',questions:[answer,noKey]};
const now=new Date(2026,11,16,12).getTime();
const attempt:Attempt={id:'practice',bank,index:0,start:now-3000,end:null,feedback:'instant',answers:{},flags:{},ink:{},times:{},prompt:false};
const past:Attempt={...attempt,id:'past',bank:{...bank,title:'Eski çalışma'},start:now-7000,finished:now-5000,answers:{keyed:'B'}};
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const status=(page:Page)=>page.getByRole('region',{name:'Cevap geri bildirimi'});
async function data(page:Page){
 await button(page,'Ayarlar').click();
 await page.locator('summary').filter({hasText:/^Verilerim$/}).click();
}
async function restore(page:Page,attempts:Attempt[]){
 await data(page);
 await page.getByLabel('Yedek dosyası seç').setInputFiles({name:'w05.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(makeBackup({attempts,archive:{},emojiPrompt:false,dailyGoal:null})))});
 await button(page,'Geri yükle').click();await expect(page.getByText(/deneme eklendi/)).toBeVisible();
 await button(page,'Bugün sekmesi').click();
}
async function exportBackup(page:Page){
 await data(page);
 const event=page.waitForEvent('download');
 await button(page,'Tek tıkla yedekle').click();
 const result=parseBackup(await readFile(await (await event).path(),'utf8'));
 await button(page,'Bugün sekmesi').click();
 return result;
}
async function resume(page:Page){await page.locator('.hero').getByRole('button',{name:/Devam et|Tekrara devam et/}).click()}

test('geri bildirim kipi ve sonuç kanıtı · ilk işaret, son cevap, eski yanlış ve tekrar beyanı',()=>{
 expect(feedbackMode(attempt)).toBe('instant');
 for(const patch of [{end:now},{feedback:undefined},{programId:'p',taskId:'t'},{dailyDay:'2026-12-16'},{checkOf:{keyed:'past'}}])
  expect(feedbackMode({...attempt,...patch})).toBe('end');
 const finished={...attempt,finished:now,answers:{keyed:'A',unkeyed:'B'},firstMarks:{keyed:{answer:'A',at:now-500}},reflections:{unkeyed:{understanding:'review' as const}}};
 expect(sessionSummary(finished,[past],{})).toMatchObject({recovered:1,answered:2,requested:1});
 expect(sessionSummary({...finished,firstMarks:{keyed:{answer:'B',at:now-500}}},[past],{}).recovered).toBe(0);
 expect(sessionSummary({...finished,firstMarks:undefined},[past],{}).recovered).toBe(0);
 expect(sessionSummary(finished,[past],{unkeyed:'archived'}).practice).toHaveLength(0);
 expect(sessionSummary(finished,[{...past,finished:now+1}],{}).recovered).toBe(0);
});

test('çevrimdışı serbest pratikte açık kontrol, ilk işaret, anahtarsız durum ve sonuç tekrar açılışı',async({page,context})=>{
 await page.clock.install({time:now});
 await page.emulateMedia({reducedMotion:'reduce'});
 await enterStudent(page);await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await restore(page,[past,attempt]);
 await context.setOffline(true);await page.reload();await resume(page);
 await page.getByRole('radio',{name:'B',exact:true}).focus();await page.keyboard.press('Space');
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await expect(status(page)).toHaveCount(0);
 await expect(page.getByText('Doğru cevap: A',{exact:true})).toHaveCount(0);
 await button(page,'Kontrol et').focus();await page.keyboard.press('Enter');
 await expect(status(page).getByRole('heading',{name:'Doğru cevap',exact:true})).toBeFocused();
 await expect(status(page)).toContainText('Doğru cevap: A');
 await expect(status(page)).toHaveCSS('animation-name','none');
 await status(page).getByRole('button',{name:/Çözümü incele/}).click();
 await expect(status(page)).toContainText(answer.solution);
 for(const theme of ['light','night'])for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:844});
  await page.evaluate(value=>{document.documentElement.dataset.visual=value},theme);
  await expect(status(page).getByRole('button',{name:'Devam et',exact:true})).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await button(page,'Denemeden çık, ilerlemeyi kaydet').click();await page.reload();await resume(page);
 await expect(status(page)).toHaveCount(0);
 await button(page,'Kontrolü aç').click();
 await status(page).getByRole('button',{name:'Devam et',exact:true}).click();
 await expect(page.locator('.question-counter')).toBeFocused();
 await page.getByRole('radio',{name:'B',exact:true}).click();
 await button(page,'Kontrol et').click();
 await expect(status(page).getByRole('heading',{name:'Kontrol edilemiyor'})).toBeVisible();
 await expect(status(page).getByText(noKey.solution)).toHaveCount(0);
 await status(page).getByRole('button',{name:'Devam et',exact:true}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Sonuçları gör'}).click();
 await expect(page.locator('.paper-report')).toContainText('Çalışma tamamlandı · 2 soru cevaplandı');
 await expect(page.getByText(/önceki yanlışını/)).toHaveCount(0);
 await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
 const before=await exportBackup(page);
 expect(before.attempts).toHaveLength(2);
 expect(before.attempts.find(a=>a.id===attempt.id)).toMatchObject({answers:{keyed:'A',unkeyed:'B'},firstMarks:{keyed:{answer:'B'}},checked:{keyed:true}});
 await button(page,'Gelişim sekmesi').click();
 await button(page,'Geçmiş').click();
 await page.getByRole('button',{name:/Sentetik çalışma/}).first().click();
 await expect(page.getByRole('heading',{name:'Deneme özeti'})).toBeVisible();
 await page.locator('.paper-report .answer-sheet .record').first().click();
 await expect(page.getByText('İlk işaretin B · Son cevabın A',{exact:true})).toBeVisible();
 await button(page,'Özete dön').click();
 await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
 expect((await exportBackup(page)).attempts).toEqual(before.attempts);
});

for(const [label,patch] of [
 ['süreli', {end:now+120000}], ['koç görevi',{programId:'p',taskId:'t'}],
 ['Günün Beşi',{dailyDay:'2026-12-16'}], ['belirsiz eski kip',{feedback:undefined}]
] as const)test(label+' yarım oturumda eski kontrol işareti anahtarı açmaz',async({page})=>{
 await page.clock.install({time:now});await enterStudent(page);
 await restore(page,[{...attempt,...patch,checked:{keyed:true},answers:{keyed:'B'}}]);
 await resume(page);
 await expect(button(page,'Kontrol et')).toHaveCount(0);
 await expect(button(page,'Kontrolü aç')).toHaveCount(0);
 await expect(page.getByText(/Doğru cevap:/)).toHaveCount(0);
 await page.getByRole('radio',{name:'A',exact:true}).focus();await page.keyboard.press('Space');
 await expect(page.getByRole('radio',{name:'A',exact:true})).toHaveAttribute('aria-checked','true');
 await button(page,'Sonraki →').click();await button(page,'← Önceki').click();
 await expect(page.getByText(/Doğru cevap:/)).toHaveCount(0);
});

test('serbest pratik seçimi ardından süre verilince PDF süreli ve sonuçlar kapalı başlar',async({page})=>{
 await enterStudent(page);await singlePdf(page);
 await page.getByLabel('Serbest pratik').check();
 await expect(page.getByLabel('Soru başı süre (saniye)')).toHaveValue('0');
 await page.getByLabel('Soru başı süre (saniye)').fill('70');
 await expect(page.getByLabel('Deneme bitince')).toBeChecked();
 await button(page,'Deneme başlat').click();
 await expect(page.getByLabel('Kalan sınav süresi')).toBeVisible();
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await expect(button(page,'Kontrol et')).toHaveCount(0);
 await expect(status(page)).toHaveCount(0);
});

test('kontrol kaydedilemezse cevap anahtarı açılmaz',async({page})=>{
 await page.clock.install({time:now});await enterStudent(page);
 await restore(page,[{...attempt,answers:{keyed:'B'}}]);await resume(page);
 await page.evaluate(()=>{
  const put=IDBObjectStore.prototype.put;
  IDBObjectStore.prototype.put=function(value,key){
   if(this.name==='attempts'&&value?.checked?.keyed)throw new DOMException('Sentetik kota sınırı','QuotaExceededError');
   return put.call(this,value,key);
  };
 });
 await button(page,'Kontrol et').click();
 await expect(page.getByRole('alert')).toContainText('Sentetik kota sınırı');
 await expect(status(page)).toHaveCount(0);
 await expect(page.getByText(/Doğru cevap:/)).toHaveCount(0);
});

test('yedekten dönen eski serbest pratikte eminlik kapalıyken kaydırma ilerler',async({page})=>{
 await page.clock.install({time:now});
 await page.emulateMedia({reducedMotion:'reduce'});
 await enterStudent(page);
 await restore(page,[{...attempt,answers:{keyed:'B'},flags:{keyed:['sure']}}]);
 await resume(page);
 await expect(button(page,'Kontrol et')).toBeVisible();
 const area=(await page.locator('.questionScroll').boundingBox())!;
 const y=area.y+area.height/2;
 await page.mouse.move(area.x+area.width*.75,y);
 await page.mouse.down();
 await page.mouse.move(area.x+area.width*.25,y,{steps:8});
 await page.mouse.up();
 await expect(page.locator('.question-counter')).toHaveText('2 / 2');
 await expect(status(page)).toHaveCount(0);
 await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
 await page.reload();await resume(page);
 await expect(page.locator('.question-counter')).toHaveText('2 / 2');
 await button(page,'← Önceki').click();
 await expect(page.getByRole('radio',{name:'B',exact:true})).toHaveAttribute('aria-checked','true');
 await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
 const restored=(await exportBackup(page)).attempts.find(a=>a.id===attempt.id);
 expect(restored).toMatchObject({answers:{keyed:'B'},flags:{keyed:['sure']}});
 expect(restored?.checked?.keyed).toBeUndefined();
});
