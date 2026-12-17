import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {expect,test,type BrowserContext,type Page} from '@playwright/test';
import {previewOrigin,waitForAppCache} from '../scripts/test-origin.mjs';
import {parseBackup,type PersonalBackup} from '../src/backup';
import {emptyPrograms,type Program} from '../src/program';
import type {Attempt} from '../src/storage';
import {chooseRole} from './helpers';

test.use({timezoneId:'Europe/Istanbul',locale:'tr-TR',reducedMotion:'reduce'});

const stamp=(day:string,time='12:00:00')=>Date.parse(day+'T'+time+'+03:00');
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const nav=(page:Page,name:string)=>page.getByLabel(name+' sekmesi',{exact:true});
const summary=(page:Page,name:string)=>page.locator('summary').filter({hasText:new RegExp('^'+name+'$')});
const report=(page:Page)=>page.locator('.week-report');
const metric=(page:Page,label:string)=>report(page).locator('dl>div').filter({has:page.getByText(label,{exact:true})}).locator('dd');
const mark=(page:Page,answer:string)=>page.getByRole('radio',{name:answer,exact:true}).click();

async function dataPanel(page:Page){
 await button(page,'Ayarlar').click();
 await summary(page,'Verilerim').click();
}

async function exportData(page:Page){
 await dataPanel(page);
 const download=page.waitForEvent('download');
 await button(page,'Tek tıkla yedekle').click();
 const raw=await readFile(await (await download).path());
 await nav(page,'Bugün').click();
 return {raw,data:parseBackup(raw.toString())};
}

async function restore(page:Page,raw:Buffer,added:number){
 await dataPanel(page);
 await page.getByLabel('Yedek dosyası seç').setInputFiles({name:'study-web-kabul.json',mimeType:'application/json',buffer:raw});
 await button(page,'Geri yükle').click();
 await expect(page.getByText(new RegExp('^'+added+' deneme eklendi'))).toBeVisible();
 await nav(page,'Bugün').click();
}

async function showReport(page:Page){
 await nav(page,'Gelişim').click();
 await summary(page,'Kişisel haftalık rapor').click();
}

async function advance(page:Page,time:number){
 await page.clock.setSystemTime(time);
 await page.clock.runFor(1100);
}

async function finish(page:Page){
 await button(page,'Denemeyi bitir').click();
 const end=page.getByRole('dialog').getByRole('button',{name:'Sonuçları gör',exact:true});
 await end.scrollIntoViewIfNeeded();
 await expect(end).toBeInViewport();
 await end.click();
}

function monitor(context:BrowserContext,origin:string){
 const external:{type:string;url:string}[]=[];
 let local=0,workerResponses=0,workerRequests=0;
 const paths=new Set<string>();
 context.on('request',request=>{
  const url=new URL(request.url());
  if(!['http:','https:'].includes(url.protocol))return;
  if(url.origin!==origin){external.push({type:request.resourceType(),url:request.url()});return;}
  local++;
  if(request.serviceWorker())workerRequests++;
  paths.add(url.pathname);
 });
 context.on('response',response=>{
  if(response.fromServiceWorker())workerResponses++;
 });
 return ()=>({external,local,workerResponses,workerRequests,localPathCount:paths.size});
}

async function cached(page:Page){
 const data=await waitForAppCache(page);
 expect(data).toMatchObject({root:true,script:true,worker:true});
 return data;
}

async function noOrigin(origin:Awaited<ReturnType<typeof previewOrigin>>){
 origin.setAvailable(false);
 await expect(fetch(origin.url+'/w08-uncached-source-check')).rejects.toThrow();
 expect(origin.rejected).toBeGreaterThan(0);
}

const proof=(data:PersonalBackup)=>{
 const fingerprint=(value:unknown)=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
 return {attempts:data.attempts.length,finished:data.attempts.filter(a=>a.finished).length,
  daily:data.attempts.filter(a=>a.dailyDay).map(a=>({start:a.dailyDay,end:a.reviewedDay,questions:a.bank.questions.map(q=>q.id)})),
  archive:data.archive,weeklyGoal:data.weeklyGoal,programs:data.programs?.received.map(p=>p.id),completions:data.programs?.completions,
  attemptDigest:fingerprint(data.attempts),dataDigest:fingerprint(data)};
};

async function visualCheck(page:Page,name:string){
 const original=page.viewportSize()!;
 for(const theme of ['light','night'])for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:width===320?640:844});
  await page.evaluate(value=>{document.documentElement.dataset.visual=value},theme);
  await expect(nav(page,'Bugün')).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  const contrast=await report(page).locator('.week-accuracy>summary').first().evaluate((text)=>{
   function luminance(color:string){
    const channels=color.match(/\d+(?:\.\d+)?/g)!.slice(0,3).map(channel=>Number(channel)/255);
    const linear=channels.map(channel=>channel<=0.04045?channel/12.92:((channel+0.055)/1.055)**2.4);
    return linear[0]*0.2126+linear[1]*0.7152+linear[2]*0.0722;
   }
   const foreground=luminance(getComputedStyle(text).color);
   const background=luminance(getComputedStyle(text.parentElement!).backgroundColor);
   return (Math.max(foreground,background)+0.05)/(Math.min(foreground,background)+0.05);
  });
  expect(contrast).toBeGreaterThanOrEqual(4.5);
  if(theme==='night')await expect(report(page).getByLabel('Hafta seç')).toHaveCSS('color-scheme','dark');
  if(process.env.W08_EVIDENCE&&[320,390].includes(width))await page.screenshot({path:`${process.env.W08_EVIDENCE}/${name}-${test.info().project.name}-${theme}-${width}.png`});
 }
 await page.setViewportSize(original);
}

test('W08 A · örnekten kişisel PDF ve çevrimdışı tekrara, temiz profile geri yükleme',async({page,context,browser})=>{
 const origin=await previewOrigin();
 const url=origin.url+'/duayenpdf-study/';
 const events=monitor(context,origin.url);
 try{
  await page.clock.install({time:stamp('2026-12-15')});
  await page.goto(url);
  await chooseRole(page,'student');
  const cache=await cached(page);
  await button(page,'Örnek soruları dene').click();
  await mark(page,'A');
  await finish(page);
  await button(page,'Bugüne dön').click();
  await showReport(page);
  await expect(metric(page,'İşaretli yanıt')).toHaveText('0');
  await expect(report(page).getByText('Yanıt doğruluğu · Veri yok').first()).toBeVisible();
  expect((await exportData(page)).data.attempts).toEqual([]);

  await nav(page,'Kitaplık').click();
  const library=page.frameLocator('.study-library');
  await library.getByRole('button',{name:'Kaynak ekle'}).click();
  await library.locator('#single').setInputFiles('public/examples/metin.pdf');
  await expect(page.getByRole('heading',{name:'4 soru bulundu'})).toBeVisible();
  await page.getByText('İsteğe bağlı cevap anahtarı').click();
  await page.getByLabel(/Doğrulanmış cevap anahtarı/).fill('1-B 2-D 3-C 4-A');
  await button(page,'Deneme başlat').click();
  await expect(page.getByRole('button',{name:'Kontrol et',exact:true})).toHaveCount(0);
  await mark(page,'C');
  await page.getByRole('button',{name:/Eminim: sağa kaydır/}).click();
  await expect(page.locator('.question-counter').first()).toContainText('2 / 4');
  await button(page,'Boş bırak').click();
  await page.getByRole('button',{name:/^Bilmiyorum:/}).click();
  await expect(page.locator('.question-counter').first()).toContainText('3 / 4');
  await mark(page,'C');
  await page.getByRole('button',{name:/Kararsızım: yukarı kaydır/}).click();
  await expect(page.locator('.question-counter').first()).toContainText('4 / 4');
  await expect(page.getByText(/Doğru cevap:/)).toHaveCount(0);
  await finish(page);
  await button(page,'Denemeden çık, ilerlemeyi kaydet').click();

  await nav(page,'Defterim').click();
  await expect(page.locator('.groups')).toContainText('Şüpheli doğru');
  await expect(page.locator('.groups button')).toHaveText(['Yanlış 1','Boş 1','Şüpheli doğru 1']);
  await nav(page,'Bugün').click();
  await advance(page,stamp('2026-12-16'));
  await button(page,'Tekrarı başlat').click();
  await expect(page.locator('.question-counter').first()).toContainText('1 / 3');
  await expect(page.getByRole('radio',{checked:true})).toHaveCount(0);
  await mark(page,'B');
  await button(page,'Sonraki →').click();
  await noOrigin(origin);
  await page.reload();
  await button(page,'Tekrara devam et').click();
  await expect(page.locator('.question-counter').first()).toContainText('2 / 3');
  await expect(page.getByRole('radio',{checked:true})).toHaveCount(0);
  await expect(page.getByText(/Doğru cevap:/)).toHaveCount(0);
  await mark(page,'D');
  await button(page,'Sonraki →').click();
  await expect(page.locator('.question-counter').first()).toContainText('3 / 3');
  await mark(page,'C');
  await finish(page);
  await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
  await showReport(page);
  await expect(metric(page,'İşaretli yanıt')).toHaveText('5');
  await expect(metric(page,'Farklı yanıtlanmış soru')).toHaveText('3');
  await expect(metric(page,'Açık boş')).toHaveText('1');
  await expect(metric(page,'Şüpheli doğru')).toHaveText('1');
  await report(page).getByText(/Yanıt doğruluğu · %80/).click();
  await expect(report(page).getByText('4 doğru / 5 anahtarlı yanıt')).toBeVisible();
  await visualCheck(page,'a-rapor');
  const saved=await exportData(page);
  expect(saved.data.attempts).toHaveLength(2);
  const fresh=await browser.newContext({locale:'tr-TR',timezoneId:'Europe/Istanbul',viewport:{width:390,height:844}});
  const freshEvents=monitor(fresh,origin.url);
  try{
   origin.setAvailable(true);
   const restored=await fresh.newPage();
   await restored.clock.install({time:stamp('2026-12-16','13:00:00')});
   await restored.goto(url);
   await chooseRole(restored,'student');
   await restore(restored,saved.raw,2);
   const imported=await exportData(restored);
   expect(imported.data).toEqual(saved.data);
   expect(freshEvents().external).toEqual([]);
   console.log('W08 A',JSON.stringify({cache,rejectedSockets:origin.rejected,network:events(),freshNetwork:freshEvents(),before:proof(saved.data),restored:proof(imported.data),dataDiff:[]}));
  }finally{await fresh.close();}
  expect(events().external).toEqual([]);
 }finally{await origin.close();}
});

const date='2026-12-13';
const oldDay='2026-12-10';
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=';
const questions=Array.from({length:6},(_,i)=>({id:'w08-q'+i,section:'Matematik',number:i+1,labels:['A','B'],images:[image],answer:'A'}));
const history:Attempt={id:'w08-dec10',bank:{id:'mine',title:'Kendi kitabım',questions},index:0,start:stamp(oldDay)-60000,end:null,
 finished:stamp(oldDay),reviewedDay:oldDay,answers:Object.fromEntries(questions.map(q=>[q.id,'B'])),flags:{},times:{},ink:{}};
const unfinished:Attempt={...history,id:'w08-yarim',bank:{id:'pending',title:'Yarım denemem',questions:[{...questions[0],id:'pending-q'}]},
 start:stamp(date)-1000,end:stamp(date)+300000,finished:undefined,reviewedDay:undefined,answers:{}};
const plan:Program={id:'w08-plan',version:1,title:'Sentetik hafta planı',coach:'Koç',student:'',grade:'',exam:'',start:date,end:date,createdAt:stamp(oldDay),materials:[],
 tasks:[
  {id:'video',title:'Atanan video',kind:'video',date,order:1,subject:'Matematik',topic:'',description:'',target:0,minutes:5,url:'https://youtu.be/abcDEF12345'},
  {id:'homework',title:'Konuyu oku',kind:'general',date,order:2,subject:'Matematik',topic:'',description:'',target:0,minutes:5}
 ]};
const oldFile=Buffer.from(JSON.stringify({version:4,kind:'duayen-personal-backup',attempts:[history,unfinished],
 archive:{'w08-q5':'archived'},emojiPrompt:false,dailyGoal:null,programs:{...emptyPrograms(),received:[plan],activeId:plan.id}}));

test('W08 B · eski yedek, kapalı video, kısa dönüş ve pazar/pazartesi',async({page,context})=>{
 const origin=await previewOrigin();
 const url=origin.url+'/duayenpdf-study/';
 const events=monitor(context,origin.url);
 try{
  await page.clock.install({time:stamp(date)});
  await page.goto(url);
  await chooseRole(page,'student');
  const cache=await cached(page);
  await restore(page,oldFile,2);
  await nav(page,'Plan').click();
  await page.locator('#task-video summary').click();
  const video=page.locator('#task-video');
  await expect(video).toContainText('Atanan video');
  await expect(video.locator('.video-local-cover')).toBeVisible();
  await expect(video.locator('iframe,img,a[href],link[rel="preconnect"]')).toHaveCount(0);
  await expect(video.getByRole('button',{name:'İnternetle oynat',exact:true})).toHaveCount(0);
  expect(events().external).toEqual([]);
  await nav(page,'Bugün').click();

  await noOrigin(origin);
  await page.reload();
  await expect(page.locator('.hero')).toContainText('Yarım denemem');
  await expect(button(page,'3 soruyla geri dön')).toHaveCount(0);
  const resume=page.locator('.hero').getByRole('button',{name:/^Yarım denemem ·.*Devam et$/});
  await expect(resume).toBeVisible();
  await resume.click();
  await expect(page.getByText(/Doğru cevap:/)).toHaveCount(0);
  await finish(page);
  await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
  await expect(page.locator('.hero')).toContainText('Konuyu oku');
  await button(page,'Görevi aç').click();
  await button(page,'Konuyu oku · Tamamla').click();
  await expect(button(page,'Konuyu oku · Geri al')).toHaveAttribute('aria-pressed','true');
  await expect(button(page,'Atanan video · Tamamla')).toHaveAttribute('aria-pressed','false');
  await nav(page,'Bugün').click();

  await expect(page.locator('.hero')).toContainText('Tekrar zamanı geldi · 3 soru · 3 yanlış');
  await expect(button(page,'Normal tekrarı başlat · 5 soru')).toBeVisible();
  await button(page,'3 soruyla geri dön').click();
  for(let i=1;i<=3;i++){
   await expect(page.locator('.question-counter').first()).toContainText(i+' / 3');
   await expect(page.getByRole('radio',{checked:true})).toHaveCount(0);
   await mark(page,'A');
   if(i<3)await button(page,'Sonraki →').click();
  }
  await finish(page);
  await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
  await expect(page.locator('.daily-card')).toContainText('Bugünkü tekrar tamamlandı.');
  await button(page,'Ayarlar').click();
  await summary(page,'Hedefim').click();
  const goals=page.getByRole('region',{name:'Haftalık soru çalışma hedefi'});
  await goals.getByRole('button',{name:'3 gün',exact:true}).click();
  await expect(goals.getByRole('status')).toHaveText('Bu haftaki hedefin 3 gün.');
  await goals.getByRole('button',{name:'5 gün',exact:true}).click();
  await expect(goals.getByRole('status')).toContainText('14 Aralık 2026 Pazartesi haftasından itibaren 5 gün.');
  await advance(page,stamp(date,'23:59:00'));
  await showReport(page);
  await expect(metric(page,'Soru çalışılan gün')).toHaveText('2 / 3 hedef');
  await expect(metric(page,'İşaretli yanıt')).toHaveText('9');
  await expect(metric(page,'Farklı yanıtlanmış soru')).toHaveText('6');

  await advance(page,stamp('2026-12-14','00:01:00'));
  await expect(metric(page,'Soru çalışılan gün')).toHaveText('0 / 5 hedef');
  await expect(metric(page,'İşaretli yanıt')).toHaveText('0');
  await report(page).getByLabel('Hafta seç').fill(date);
  await expect(metric(page,'İşaretli yanıt')).toHaveText('9');
  await visualCheck(page,'b-rapor');
  const before=await exportData(page);
  await restore(page,oldFile,0);
  const after=await exportData(page);
  expect(after.data).toEqual(before.data);
  expect(after.data.archive).toEqual({'w08-q5':'archived'});
  expect(after.data.attempts).toHaveLength(3);
  const daily=after.data.attempts.find(a=>a.dailyDay);
  expect(daily?.bank.questions.map(q=>q.id)).toEqual(questions.slice(0,3).map(q=>q.id));
  expect(after.data.programs?.completions.map(task=>task.taskId)).toEqual(['homework']);
  await showReport(page);
  await report(page).getByLabel('Hafta seç').fill(date);
  await expect(metric(page,'İşaretli yanıt')).toHaveText('9');
  await expect(metric(page,'Farklı yanıtlanmış soru')).toHaveText('6');
  expect(events().external).toEqual([]);
  console.log('W08 B',JSON.stringify({cache,rejectedSockets:origin.rejected,network:events(),before:proof(before.data),after:proof(after.data),dataDiff:[]}));
 }finally{await origin.close();}
});
