import {chromium,webkit,devices} from 'playwright';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const browser=await (engine==='webkit'?webkit:chromium).launch();
const profile=engine==='webkit'?devices['iPhone 13']:{viewport:{width:390,height:844},isMobile:true,hasTouch:true};
const transferDir=await mkdtemp(join(tmpdir(),'duayen-transfer-'));
const url='http://127.0.0.1:3000/duayenpdf-study/';
async function device(){
 const context=await browser.newContext({...profile,acceptDownloads:true});
 const page=await context.newPage();page.setDefaultTimeout(60000);
 await page.addInitScript(()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false})});
 await page.goto(url);await page.getByRole('navigation',{name:'Öğrenci menüsü'}).waitFor();
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 return {context,page};
}
const button=(page,name)=>page.getByRole('button',{name,exact:true});
async function download(page,buttonName){
 const pending=page.waitForEvent('download');await button(page,buttonName).click();
 const file=await pending;const name=file.suggestedFilename();const buffer=await readFile(await file.path());const path=join(transferDir,name);await writeFile(path,buffer);return {name,buffer,path};
}
try{
 const coach=await device(),student=await device(),restored=await device();
 const c=coach.page,s=student.page,r=restored.page;
 const profiles=[coach,student,restored];
 await Promise.all(profiles.map(({context})=>context.setOffline(true)));
 if(engine==='webkit'){
  // WebKit's Linux offline emulation also blocks local File/Blob I/O
  // (NotReadableError in the strict offline transfer run). Exercise offline
  // reload and actual local-file transport separately, without external HTTP.
  for(const {context,page} of profiles){
   await page.reload();await page.getByRole('navigation',{name:'Öğrenci menüsü'}).waitFor();
   await context.setOffline(false);
   await context.route('**/*',route=>{const u=route.request().url();return /^https?:/.test(u)&&!u.startsWith(url)?route.abort():route.continue()});
  }
  console.log('PASS webkit offline cached reload; file transport uses online browser mode with external HTTP blocked');
 }
 await button(c,'Eğitim koçu').click();await button(c,'Yeni program oluştur').click();
 await c.getByLabel('Koç adı').fill('Koç A');await button(c,'Görev ekle').click();
 await c.getByLabel('Ders',{exact:true}).fill('Matematik');await c.getByLabel('Başlık',{exact:true}).fill('Tekrar');
 // Verify native share is only invoked by a second, explicit click after compression.
 await c.evaluate(()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.__shared={name:data.files[0].name,size:data.files[0].size}}})});
 await button(c,'Programı paylaş').click();await button(c,'Hazır programı paylaş').waitFor();
 assert.equal(await c.evaluate(()=>window.__shared),undefined);
 await button(c,'Hazır programı paylaş').click();await c.waitForFunction(()=>window.__shared?.size>0);
 const plan=await download(c,'Hazır programı indir');assert(plan.name.endsWith('.duayenplan'));assert((await JSZip.loadAsync(plan.buffer)).file('manifest.json'));
 await button(s,'Program sekmesi').click();await s.getByLabel('Koçumun programını yükle').setInputFiles(plan.path);
 await button(s,'Programı yükle').click().catch(async e=>{console.error('Import screen:',await s.locator('main').innerText());throw e});await button(s,'Tamamladım').click();
 await s.getByText('1/1 görev tamamlandı').waitFor();
 await s.getByLabel('Koçumun programını yükle').setInputFiles(plan.path);await button(s,'Programı yükle').click();
 await s.getByText('1/1 görev tamamlandı').waitFor();
 await s.getByLabel('Öğrenci adı veya rumuzu').fill('Öğrenci B');
 await button(s,'Rapor oluştur').click();const report=await download(s,'Raporu indir');
 await button(c,'Raporlar sekmesi').click();await c.getByLabel('Öğrenci raporunu yükle').setInputFiles(report.path);
 await button(c,'Raporu kaydet').click();await c.getByRole('heading',{name:'Kayıtlı raporlar (1)'}).waitFor();
 await button(s,'Bugün sekmesi').click();await s.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
 await s.getByRole('heading',{name:'4 soru bulundu'}).waitFor();await button(s,'Soruları hazırla').click();
 const zip=await download(s,'Öğretmen paketini indir');
 await button(s,'Deneme başlat').click();await s.getByRole('radio',{name:'A',exact:true}).click();
 assert(await s.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await button(s,'Denemeden çık, ilerlemeyi kaydet').click();await button(s,'Profil sekmesi').click();
 const backup=await download(s,'Kişisel yedek indir');await button(r,'Profil sekmesi').click();
 await r.getByLabel('Yedek dosyası seç').setInputFiles(backup.path);await button(r,'Geri yükle').click();
 await r.getByText('1 deneme eklendi, 0 mevcut deneme korundu.').waitFor();
 await button(r,'Bugün sekmesi').click();await r.locator('input[accept=".zip"]').setInputFiles(zip.path);
 await button(r,'Deneme başlat').waitFor();
 if(engine==='webkit'){
  await button(r,'← Ana ekran').click();
  for(const {context,page} of profiles){await context.setOffline(true);await page.reload();await page.getByRole('navigation').waitFor()}
  await r.getByRole('button',{name:/Devam et →/}).waitFor();
  await c.getByRole('heading',{name:'Kayıtlı raporlar (1)'}).waitFor();
  console.log('PASS webkit independent profiles, actual file transfer and offline persisted data reload');
 }else console.log('PASS',engine,'independent offline profiles: plan, mocked native share, report, backup, ZIP, PDF, exam');
}finally{await browser.close();await rm(transferDir,{recursive:true,force:true})}
