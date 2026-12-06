import {test,expect} from '@playwright/test';
import {chooseRole,enterStudent} from './helpers';
import {splitTime,trackQuestion,dailyStats} from '../src/activity';
import {makeBackup,parseBackup,mergeBackup} from '../src/backup';
import type {Attempt} from '../src/storage';

const fixture:Attempt={id:'original',bank:{id:'bank',title:'Örnek',questions:[{id:'q1',section:'Matematik',number:1,labels:['A','B','C','D'],images:['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII='],answer:'A'}]},index:0,answers:{q1:'B'},flags:{q1:['sure']},ink:{},times:{q1:7000},start:1,end:null,finished:2};
test('local day split, distinct counts and backup validation/merge',()=>{
 const before=new Date(2026,10,30,23,59,59).getTime(),after=before+2000;
 expect(splitTime(before,after)).toEqual({'2026-11-30':1000,'2026-12-01':1000});
 const first=trackQuestion(fixture,'q1',before,undefined,true);
 const changed=trackQuestion({...first,answers:{q1:'A'}},'q1',before+100,undefined,true);
 const second=trackQuestion({...fixture,id:'repeat',start:3},'q1',before,[before,after],true);
 expect(dailyStats([changed,second],'2026-11-30')).toMatchObject({unique:1,total:2,repeated:1,correct:1,wrong:1,milliseconds:1000});
 expect(dailyStats([changed,second],'2026-12-01')).toMatchObject({unique:0,total:0,milliseconds:1000});
 expect(dailyStats([fixture],'2026-11-30').milliseconds).toBe(0);
 const local={attempts:[changed],archive:{},emojiPrompt:true,dailyGoal:20};
 const incoming=parseBackup(JSON.stringify(makeBackup({...local,attempts:[first,second]})));
 const merged=mergeBackup(local,incoming);
 expect(merged.added).toBe(1);
 expect(merged.data.attempts[0].answers.q1).toBe('A');
 expect(mergeBackup(merged.data,incoming).added).toBe(0);
 expect(()=>parseBackup(JSON.stringify({...incoming,attempts:[{...fixture,bank:null}]}))).toThrow();
});

test('legacy backup and goal work offline, duplicate import preserves data',async({page,context,browser})=>{
 await enterStudent(page);await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await page.getByRole('button',{name:'20 soru',exact:true}).click();
 await expect(page.locator('.goal-value')).toContainText('0 / 20');
 await expect(page.getByRole('button',{name:'20 soru',exact:true})).toHaveAttribute('aria-pressed','true');
 await context.setOffline(true);
 await page.getByRole('button',{name:'Ayarlar'}).click();
 const legacy=JSON.stringify({version:2,attempts:[fixture],archive:{},emojiPrompt:false});
 const input=page.getByLabel('Yedek dosyası seç');
 await input.setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(legacy)});
 await expect(page.getByRole('heading',{name:'Yedek önizleme'})).toBeVisible();
 await page.getByRole('button',{name:'Geri yükle'}).click();
 await expect(page.getByText('1 deneme eklendi, 0 mevcut deneme korundu.')).toBeVisible();
 await input.setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(legacy)});
 await page.getByRole('button',{name:'Geri yükle'}).click();
 await expect(page.getByText('0 deneme eklendi, 1 mevcut deneme korundu.')).toBeVisible();
 await input.setInputFiles({name:'broken.json',mimeType:'application/json',buffer:Buffer.from('{}')});
 await expect(page.getByRole('alert')).toContainText('Geçersiz');
 await page.reload();await page.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();
 await expect(page.locator('.goal-value')).toContainText('0 / 20');
 await page.getByRole('button',{name:'Tekrarı başlat'}).click();
 await page.getByRole('radio',{name:'B',exact:true}).click();
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click();
 await expect(page.locator('.goal-value')).toContainText('1 / 20');
 await expect(page.locator('.kpi').filter({hasText:'cevaplama'})).toContainText('1');
 const downloadPromise=page.waitForEvent('download');
 await page.getByRole('button',{name:'Profil sekmesi',exact:true}).click();await page.getByRole('button',{name:'Kişisel yedek indir'}).click();
 const download=await downloadPromise;
 const path=await download.path();
 const other=await browser.newContext();
 try{
  const p=await other.newPage();await p.goto(page.url());
  await chooseRole(p,'student');
  await p.getByRole('button',{name:'Profil sekmesi',exact:true}).click();
  await p.getByLabel('Yedek dosyası seç').setInputFiles(path!);
  await p.getByRole('button',{name:'Geri yükle'}).click();
  await p.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();await expect(p.locator('.goal-value')).toContainText('1 / 20');
 }finally{await other.close()}
});

test('midnight and hidden time do not inflate the daily goal',async({page})=>{
 await page.clock.install({time:new Date(2026,10,30,23,59,40)});
 await enterStudent(page);
 await page.getByRole('button',{name:'Ayarlar'}).click();
 await page.getByLabel('Yedek dosyası seç').setInputFiles({name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({version:2,attempts:[fixture],archive:{},emojiPrompt:false}))});
 await page.getByRole('button',{name:'Geri yükle'}).click();
 await page.getByRole('button',{name:'Ayarlar'}).click();
 await page.clock.setSystemTime(new Date(2026,10,30,23,59,55));
 await page.getByRole('button',{name:'Tekrarı başlat'}).click();
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await page.clock.runFor(6000);
 await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'hidden'});document.dispatchEvent(new Event('visibilitychange'))});
 await page.clock.runFor(20000);
 await page.evaluate(()=>{Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});document.dispatchEvent(new Event('visibilitychange'))});
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click();
 await expect(page.locator('.goal-value')).toContainText('0 farklı soru');
 const records=await page.evaluate(async()=>new Promise<any[]>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study');r.onsuccess=()=>{const d=r.result;const req=d.transaction('attempts').objectStore('attempts').getAll();req.onsuccess=()=>{d.close();resolve(req.result)};req.onerror=()=>reject(req.error)}}));
 const activity=records.find(a=>a.dailyDay)?.activity.q1;
 expect(activity.answerDay).toBe('2026-11-30');
 expect(activity.milliseconds['2026-11-30']).toBeGreaterThan(0);
 expect(activity.milliseconds['2026-12-01']).toBeGreaterThan(0);
 expect(Object.values<number>(activity.milliseconds).reduce((a,b)=>a+b,0)).toBeLessThan(10000);
});
