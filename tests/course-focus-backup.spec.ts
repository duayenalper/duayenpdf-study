import {test,expect,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {makeBackup,mergeBackup,parseBackup} from '../src/backup';
import {courseProgressKey,courseInkKey,type CourseProgress} from '../src/course/progress';
import {enterStudent} from './helpers';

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

test('yarım fasikül, işaretler, iki çizim ve odak geçmişi temiz profilde kayıpsız ve tekil döner',async({page,browser})=>{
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
 const {path,backup}=await exportBackup(page);
 expect(backup.focusSessions).toHaveLength(1);
 expect(backup.attempts).toHaveLength(0);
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
