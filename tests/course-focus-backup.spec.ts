import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {makeBackup,mergeBackup,parseBackup} from '../src/backup';
import {courseProgressKey,courseInkKey,type CourseProgress} from '../src/course/progress';
import {enterStudent,singlePdf} from './helpers';

const book=courseProgressKey('F01');
const introInk=courseInkKey(book,'intro-0');
const testInk=courseInkKey(book,'F01-Q122');
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true});

async function focus(p:Page){
 await button(p,'Odak').click();
 const desk=p.getByLabel('Odak kronometresi');
 await desk.getByRole('button',{name:'Başlat',exact:true}).click();
 const stop=desk.getByRole('button',{name:'Durdur ve kaydet',exact:true});
 await expect(stop).toBeEnabled();
 await stop.click();
 await p.getByRole('dialog',{name:'Çalışmayı Kaydet'}).getByRole('button',{name:'Kaydet',exact:true}).click();
 await expect(desk.getByRole('status')).toContainText('kaydedildi');
}

async function course(p:Page){
 await p.getByLabel('Bugün sekmesi').click();
 await p.locator('.tk-grid').getByRole('button',{name:'Matematik',exact:true}).click();
 await button(p,'TYT Matematik').click();
 await p.getByRole('button',{name:/Sayılar ve Temel Kavramlar/}).click();
}

async function draw(p:Page){
 await button(p,'Kalem').click();
 const surface=p.getByLabel('Çizim alanı');
 const box=(await surface.boundingBox())!;
 await p.mouse.move(box.x+20,box.y+box.height*.65);
 await p.mouse.down();
 await p.mouse.move(box.x+86,box.y+box.height*.65+18,{steps:7});
 await p.mouse.up();
 await expect(surface.locator('polyline')).toHaveCount(1);
 return surface.locator('polyline').getAttribute('points');
}

async function settings(p:Page){
 if(!await p.getByRole('button',{name:'Tek tıkla yedekle',exact:true}).isVisible()){
  await p.getByLabel('Ayarlar',{exact:true}).click();
  await p.locator('summary').filter({hasText:/^Verilerim$/}).click();
 }
}

async function exportBackup(p:Page){
 await settings(p);
 const event=p.waitForEvent('download');
 await button(p,'Tek tıkla yedekle').click();
 const path=(await (await event).path())!;
 return {path,backup:parseBackup(await readFile(path,'utf8'))};
}

async function restore(p:Page,path:string){
 await settings(p);
 await p.getByLabel('Yedek dosyası seç').setInputFiles(path);
 await expect(p.getByRole('heading',{name:'Yedek önizleme'})).toBeVisible();
 await button(p,'Geri yükle').click();
 await expect(p.getByRole('heading',{name:'Yedek önizleme'})).toHaveCount(0);
}

test('yarım PDF, fasikül, çizimler ve odak geçmişi temiz profilde kayıpsız ve tekil döner',async({page,browser})=>{
 await page.addInitScript(()=>localStorage.setItem('duayen-study-track','yks'));
 await enterStudent(page);
 await focus(page);
 await course(page);
 await page.getByRole('button',{name:/Başlamadan önce/}).click();
 const lessonLine=await draw(page);
 await button(page,'Sonraki →').click();
 await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
 await page.getByRole('button',{name:/Test 1 ·/}).click();
 await page.getByRole('radio',{name:'B',exact:true}).click();
 await button(page,'Sonraki →').click();
 await page.getByRole('radio',{name:'C',exact:true}).click();
 const testLine=await draw(page);
 await button(page,'Sonraki →').click();
 await button(page,'Boş bırak').click();
 await button(page,'← Önceki').click();
 await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
 await button(page,'Çalışmadan çık').click();

 await singlePdf(page);
 await page.getByText('İsteğe bağlı cevap anahtarı').click();
 await page.getByLabel(/Doğrulanmış cevap anahtarı/).fill('1-A');
 await button(page,'Deneme başlat').click();
 await page.getByRole('radio',{name:'B',exact:true}).click();
 const pdfLine=await draw(page);
 await button(page,'Sonraki →').click();
 await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
 const {path,backup}=await exportBackup(page);
 expect(backup.focusSessions).toHaveLength(1);
 expect(backup.attempts).toHaveLength(1);
 const [pdf]=backup.attempts;
 const first=pdf.bank.questions[0];
 expect(pdf).toMatchObject({index:1,answers:{[first.id]:'B'}});
 expect(pdf.finished).toBeUndefined();
 expect(first.answer).toBe('A');
 expect(pdf.ink[first.id]).toHaveLength(1);
 expect(backup.course?.[book]).toMatchObject({step:'intro-1',seen:['intro-0'],marks:{'F01-Q121':'B','F01-Q122':'C','F01-Q123':''},blanked:['F01-Q123'],testPositions:{T1:'F01-Q122'}});
 expect(backup.course?.[introInk]).toHaveLength(1);
 expect(backup.course?.[testInk]).toHaveLength(1);

 const context=await browser.newContext({timezoneId:'Pacific/Honolulu',viewport:page.viewportSize()!});
 try{
  const target=await context.newPage();
  await target.addInitScript(()=>localStorage.setItem('duayen-study-track','yks'));
  await enterStudent(target);
  await restore(target,path);
  await expect(target.getByText(/1 odak oturumu eklendi.*3 fasikül kaydı/)).toBeVisible();
  expect((await exportBackup(target)).backup).toEqual(backup);
  await restore(target,path);
  await expect(target.getByText(/0 odak oturumu eklendi.*0 fasikül kaydı/)).toBeVisible();
  await target.reload();
  expect((await exportBackup(target)).backup).toEqual(backup);
  await target.getByLabel('Yedek dosyası seç').setInputFiles({
   name:'bozuk.json',mimeType:'application/json',
   buffer:Buffer.from(JSON.stringify({...backup,attempts:[{...pdf,index:999}]})),
  });
  await expect(target.getByRole('alert')).toContainText('Geçersiz veya desteklenmeyen kişisel yedek');
  await expect(button(target,'Geri yükle')).toHaveCount(0);
  expect((await exportBackup(target)).backup).toEqual(backup);

  await target.getByLabel('Bugün sekmesi').click();
  await target.locator('.hero').getByRole('button',{name:/Devam et/}).click();
  await expect(target.locator('.question-counter')).toHaveText('2 / 4');
  await button(target,'← Önceki').click();
  await expect(target.getByRole('radio',{name:'B',exact:true})).toHaveAttribute('aria-checked','true');
  await expect(target.getByLabel('Çizim alanı').locator('polyline')).toHaveAttribute('points',pdfLine!);
  await button(target,'Sonraki →').click();
  await button(target,'Sonraki →').click();
  await button(target,'Sonraki →').click();
  await button(target,'Denemeyi bitir').click();
  await button(target,'Sonuçları gör').click();
  await expect(target.locator('.scores [data-grade="Yanlış"]')).toHaveText('1Yanlış');
  await expect(target.locator('.scores [data-grade="Boş"]')).toHaveText('3Boş');
  await button(target,'Denemeden çık, ilerlemeyi kaydet').click();
  await target.getByLabel('Defterim sekmesi').click();
  await expect(target.locator('.groups [data-grade="Yanlış"]')).toHaveText('Yanlış 1');

  await target.getByLabel('Bugün sekmesi').click();
  await button(target,'Odak').click();
  await expect(target.getByRole('region',{name:'Çalışma kayıtları'}).locator('.focus-history-label')).toHaveCount(1);
  await course(target);
  await target.getByRole('button',{name:/Kaldığın yerden devam et/}).click();
  await expect(target.locator('.question-sheet.is-front')).toHaveAttribute('data-card-id','intro-1');
  await target.getByRole('toolbar',{name:'Deneme araçları'}).getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click();
  await target.getByRole('button',{name:/Başlamadan önce/}).click();
  await expect(target.getByLabel('Çizim alanı').locator('polyline')).toHaveAttribute('points',lessonLine!);
  await button(target,'Denemeden çık, ilerlemeyi kaydet').click();
  await target.getByRole('button',{name:/Test 1 ·/}).click();
  await expect(target.locator('.question-counter')).toHaveText('2 / 12');
  await expect(target.getByRole('radio',{name:'C',exact:true})).toHaveAttribute('aria-checked','true');
  await expect(target.getByLabel('Çizim alanı').locator('polyline')).toHaveAttribute('points',testLine!);
  await button(target,'← Önceki').click();
  await expect(target.getByRole('radio',{name:'B',exact:true})).toHaveAttribute('aria-checked','true');
  await button(target,'Sonraki →').click();
  await button(target,'Sonraki →').click();
  await expect(target.locator('.answer-status')).toHaveText('Boş işaretlendi');

 }finally{await context.close();}
});

test('eski yedek uyumu, kimlikle birleştirme ve bozuk ek alanları reddetme',()=>{
 const base=makeBackup({attempts:[],archive:{},emojiPrompt:true,dailyGoal:null});
 expect(parseBackup(JSON.stringify(base))).not.toHaveProperty('course');
 const local={step:'intro-1',seen:['intro-0'],marks:{'F01-Q121':''},submitted:['T1']} satisfies CourseProgress;
 const source={step:'formulas',seen:['formulas'],marks:{'F01-Q121':'A','F01-Q122':'B'},submitted:['T2']} satisfies CourseProgress;
 const focus={id:'same',label:'Kayıt',mode:'free' as const,startedAt:0,endedAt:1000,milliseconds:1000,day:'2026-01-01'};
 const a={...base,course:{[book]:local,[introInk]:[]},focusSessions:[focus]};
 const b=makeBackup({...base,course:{[book]:source,[introInk]:[{part:-1,points:[[0,0],[1,1]]}]},focusSessions:[{...focus,label:'Eski kopya'},{...focus,id:'new'}]});
 const merged=mergeBackup(a,parseBackup(JSON.stringify(b))).data;
 expect(merged.course?.[book]).toEqual({step:'intro-1',seen:['intro-0','formulas'],marks:{'F01-Q121':'','F01-Q122':'B'},submitted:['T1','T2']});
 expect(merged.course?.[introInk]).toEqual([]);
 expect(merged.focusSessions).toEqual([focus,{...focus,id:'new'}]);
 expect(mergeBackup(merged,b).data).toEqual(merged);
 expect(()=>parseBackup(JSON.stringify({...b,focusSessions:[focus,focus]}))).toThrow();
 expect(()=>parseBackup(JSON.stringify({...b,course:{[introInk]:[{part:-1,points:[[1,null]]}]}}))).toThrow();
 expect(()=>parseBackup(JSON.stringify({...b,course:{programs:source}}))).toThrow();
});

test('Kitaplık arşivi özgün PDF’yi, okuma konumunu, yer imini ve çizimi bir kez taşır',async({page,browser})=>{
 const fixture='public/examples/metin.pdf';
 const original=await readFile(fixture);
 await enterStudent(page);
 await page.getByRole('button',{name:'Kitaplık sekmesi'}).click();
 const library=page.frameLocator('.study-library');
 await library.locator('.heading input[type=file]').setInputFiles(fixture);
 const add=library.getByRole('dialog',{name:'PDF ekle'});
 await add.locator('[name=subject]').fill('Matematik');
 await add.getByRole('button',{name:'Kitaplığa ekle'}).click();
 await expect(library.getByRole('button',{name:'metin · Seç'})).toHaveCount(1);
 await library.getByRole('button',{name:'metin · Seç'}).click();
 await library.getByText('PDF’yi aç',{exact:true}).click();
 const reader=library.getByRole('dialog',{name:'metin',exact:true});
 await expect(reader.locator('.rd-paper')).toHaveAttribute('data-page','1');
 await reader.getByLabel('Sonraki sayfa').click();
 await expect(reader.locator('.rd-paper')).toHaveAttribute('data-page','2');
 await reader.getByLabel('Yer imi',{exact:true}).click();
 await expect(reader.getByLabel('Yer imi',{exact:true})).toHaveAttribute('aria-pressed','true');
 await reader.getByRole('button',{name:'Kalem',exact:true}).click();
 const ink=reader.getByLabel('Sayfa çizimleri');
 await expect(page.locator('.study-library')).toHaveClass(/expanded/);
 await expect(ink).toHaveAttribute('data-mode','pen');
 await expect(ink).toHaveAttribute('data-loaded','true');
 const area=(await ink.boundingBox())!;
 await page.mouse.move(area.x+40,area.y+60);
 await page.mouse.down();
 await page.mouse.move(area.x+110,area.y+85,{steps:6});
 await page.mouse.up();
 await expect(ink.locator('polyline')).toHaveCount(1);
 await expect(reader.getByRole('button',{name:'Geri al',exact:true})).toBeEnabled();
 await reader.getByRole('button',{name:'‹ Dersler',exact:true}).click();
 await settings(page);
 await button(page,'Kitaplığı taşı').click();
 const download=page.waitForEvent('download');
 await library.getByRole('button',{name:'Arşivi indir',exact:true}).click();
 const archive=await download;
 expect(archive.suggestedFilename()).toMatch(/\.duayenlib$/);
 const path=(await archive.path())!;

 const targetContext=await browser.newContext({viewport:page.viewportSize()!});
 try{
  const target=await targetContext.newPage();
  await enterStudent(target);
  await settings(target);
  await button(target,'Kitaplığı taşı').click();
  const shelf=target.frameLocator('.study-library');
  const transfer=shelf.getByRole('dialog',{name:'Kitaplığı taşı',exact:true});
  const input=transfer.locator('input[type=file]');
  await input.setInputFiles(path);
  await expect(transfer.getByRole('status')).toContainText('Doğrulandı');
  await expect(transfer.getByText('1 kitap · 1 işaretleme · 0 kart')).toBeVisible();
  await transfer.getByRole('button',{name:'Geri yükle',exact:true}).click();
  await expect(shelf.getByRole('button',{name:'metin · Seç'})).toHaveCount(1);
  await settings(target);
  await button(target,'Kitaplığı taşı').click();
  await input.setInputFiles(path);
  await expect(transfer.getByRole('status')).toContainText('Bu arşiv daha önce yüklendi');
  await expect(transfer.getByRole('button',{name:'Geri yükle',exact:true})).toHaveCount(0);
  await transfer.getByRole('button',{name:'İptal',exact:true}).click();
  await expect(shelf.getByRole('button',{name:'metin · Seç'})).toHaveCount(1);
  await shelf.getByRole('button',{name:'metin · Seç'}).click();
  const restoredDownload=target.waitForEvent('download');
  await shelf.getByRole('button',{name:'Özgün PDF’yi indir'}).click();
  expect(await readFile((await (await restoredDownload).path())!)).toEqual(original);
  await shelf.getByText('PDF’yi aç',{exact:true}).click();
  const restoredReader=shelf.getByRole('dialog',{name:'metin',exact:true});
  await expect(restoredReader.locator('.rd-paper')).toHaveAttribute('data-page','2');
  await expect(restoredReader.getByLabel('Yer imi',{exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(restoredReader.getByLabel('Yer imlerine git').locator('option').filter({hasText:'s. 2'})).toHaveCount(1);
  await expect(restoredReader.getByLabel('Sayfa çizimleri').locator('polyline')).toHaveCount(1);
 }finally{await targetContext.close();}
});
