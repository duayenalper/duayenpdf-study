import {chromium,webkit,devices} from 'playwright';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chooseRole} from './choose-role.mjs';
import {previewOrigin,previewUrl,waitForAppCache} from './test-origin.mjs';
const engine=process.env.BROWSER_ENGINE==='webkit'?'webkit':'chromium';
const browser=await (engine==='webkit'?webkit:chromium).launch();
const profile=engine==='webkit'?devices['iPhone 13']:{viewport:{width:390,height:844},isMobile:true,hasTouch:true};
const transferDir=await mkdtemp(join(tmpdir(),'duayen-transfer-'));
const origin=process.env.TRANSFER_MODE==='origin-outage'?await previewOrigin():null;
const url=(origin?.url??previewUrl.origin)+'/duayenpdf-study/';
async function device(role='student'){
 const context=await browser.newContext({...profile,acceptDownloads:true});
 const page=await context.newPage();page.setDefaultTimeout(60000);
 await page.addInitScript(()=>{
  Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false});
  try{localStorage.setItem('duayen-role-onboarded','1')}catch{}
 });
 await page.goto(url);
 // Pre-seeded onboard flag skips the first-run dialog; still pick the requested role.
 await chooseRole(page,role);
 const gate=page.getByRole('dialog',{name:'Nasıl kullanacaksın?'});
 if(await gate.isVisible().catch(()=>false)){
  await gate.getByRole('button',{name:role==='coach'?'Eğitim koçu':'Öğrenci',exact:true}).click({force:true});
  await gate.waitFor({state:'hidden',timeout:15000});
 }
 assert.equal(await gate.count(),0,'role dialog must not block the workspace');
 const cache=await waitForAppCache(page);assert(cache.root&&cache.script&&cache.worker);
 return {context,page};
}
const button=(page,name)=>page.getByRole('button',{name,exact:true});
async function openProgramImport(page){
 const closed=page.locator('details:not([open]) > summary').filter({hasText:/^Program( ekle|ı değiştir)$/});
 if(await closed.isVisible())await closed.click();
}
async function openZip(page,path){
 await button(page,'Kitaplık sekmesi').click();
 const library=page.frameLocator('.study-library');
 await library.getByRole('button',{name:'Kaynak ekle'}).click();
 await library.locator('#zip').setInputFiles(path);
}

async function download(page,buttonName){
 const pending=page.waitForEvent('download');await button(page,buttonName).click();
 const file=await pending;const name=file.suggestedFilename();const buffer=await readFile(await file.path());const path=join(transferDir,name);await writeFile(path,buffer);return {name,buffer,path};
}
try{
 const coach=await device('coach'),student=await device('student'),restored=await device('student');
 const c=coach.page,s=student.page,r=restored.page;
 const profiles=[coach,student,restored];
 if(origin){
  origin.setAvailable(false);
  await assert.rejects(fetch(url+'uncached-origin-proof'));
 }else if(engine==='webkit'){
  // Linux WebKit offline emulation failed at both local File I/O and reload.
  // Keep actual transport test strict and network-local; independently record
  // the unresolved offline browser emulation test in webkit-offline.mjs.
  for(const {context} of profiles)await context.route('**/*',route=>{const u=route.request().url();return /^https?:/.test(u)&&!u.startsWith(url)?route.abort():route.continue()});
 }else await Promise.all(profiles.map(({context})=>context.setOffline(true)));
 await button(c,'Yeni program oluştur').click();
 await c.getByLabel('Koç adı').fill('Koç A');await button(c,'Devam').click();await c.getByRole('button',{name:'Ödev ekle',exact:true}).click();
 await c.getByLabel('Ders',{exact:true}).fill('Matematik');await c.getByLabel('Başlık',{exact:true}).fill('Tekrar');
 // Ensure "Cihazda paylaş" is offered before step 3 renders.
 await c.evaluate(()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{}})});
 await button(c,'Devam').click();
 await c.evaluate(()=>{Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>true});Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.__shared={name:data.files[0].name,size:data.files[0].size}}})});
 await button(c,'Cihazda paylaş').click();await c.waitForFunction(()=>window.__shared?.size>0);
 let unwantedDownload=false;
 const capture=()=>{unwantedDownload=true};
 c.on('download',capture);
 await c.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{window.__shareCancelled=true;throw new DOMException('Cancelled','AbortError')}}));
 await button(c,'Cihazda paylaş').click();
 await c.waitForFunction(()=>window.__shareCancelled);
 await button(c,'Cihazda paylaş').waitFor();
 c.off('download',capture);
 assert.equal(unwantedDownload,false,'an explicit share cancellation must not download');
 const plan=await download(c,'Programı indir');assert(plan.name.endsWith('.duayenplan'));assert((await JSZip.loadAsync(plan.buffer)).file('manifest.json'));
 await button(s,'Plan sekmesi').click();await openProgramImport(s);await s.getByLabel('Koçumun programını yükle').setInputFiles(plan.path);
 await button(s,'Programı yükle').click().catch(async e=>{console.error('Import screen:',await s.locator('main').innerText());throw e});await button(s,'Tekrar · Tamamla').click();
 await s.locator('.agenda-total').getByText(/1\/1 görev/).waitFor();
 await openProgramImport(s);await s.getByLabel('Koçumun programını yükle').setInputFiles(plan.path);await button(s,'Programı yükle').click();
 await s.locator('.agenda-total').getByText(/1\/1 görev/).waitFor();
 const previousArchive=await JSZip.loadAsync(plan.buffer);
 const previousManifest=JSON.parse(await previousArchive.file('manifest.json').async('string'));
 assert(previousManifest.program.version>1);
 previousManifest.program.version--;
 previousArchive.file('manifest.json',JSON.stringify(previousManifest));
 const oldPath=join(transferDir,'old.duayenplan');
 await writeFile(oldPath,await previousArchive.generateAsync({type:'nodebuffer'}));
 await openProgramImport(s);await s.getByLabel('Koçumun programını yükle').setInputFiles(oldPath);
 await button(s,'Programı yükle').click();
 await s.locator('.agenda-total').getByText(/1\/1 görev/).waitFor();
 const invalidPath=join(transferDir,'invalid.duayenplan');
 await writeFile(invalidPath,'not a valid Duayen plan');
 await openProgramImport(s);await s.getByLabel('Koçumun programını yükle').setInputFiles(invalidPath);
 await s.getByRole('alert').waitFor();
 await s.locator('.agenda-total').getByText(/1\/1 görev/).waitFor();
 await button(s,'Gelişim sekmesi').click();
 await s.locator('summary').filter({hasText:/^Koç programı raporu$/}).click();
 await s.getByLabel('Öğrenci adı veya rumuzu').fill('Öğrenci B');
 await button(s,'Rapor oluştur').click();const report=await download(s,'Raporu indir');
 await button(c,'Raporlar sekmesi').click();await c.getByLabel('Öğrenci raporunu yükle').setInputFiles(report.path);
 await button(c,'Raporu kaydet').click();await c.getByRole('heading',{name:'Kayıtlı raporlar (1)'}).waitFor();
 await button(c,'Programlar sekmesi').click();
 await c.getByRole('button',{name:/Düzenle/}).first().click();
 const backToTasks=c.getByRole('button',{name:'Görevlere dön',exact:true});
 if(await backToTasks.isVisible().catch(()=>false))await backToTasks.click();
 else await c.getByRole('button',{name:'Görevler & materyaller'}).click();
 await button(c,'PDF / ZIP soru materyali hazırla').click();
 await c.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
 await c.getByRole('heading',{name:'4 soru bulundu'}).waitFor();
 await button(c,'Soruları hazırla').click();
 const zip=await download(c,'Öğretmen paketini indir');
 await button(c,'Programa materyal olarak kaydet').click();
 await button(c,'Raporlar sekmesi').click();
 await c.getByRole('heading',{name:'Kayıtlı raporlar (1)'}).waitFor();
 await openZip(s,zip.path);
 await button(s,'Deneme başlat').click();await s.getByRole('radio',{name:'A',exact:true}).click();
 assert(await s.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await s.locator('.swipe-hint').waitFor();
 await button(s,'Denemeden çık, ilerlemeyi kaydet').click();await button(s,'Ayarlar').click();
 await s.locator('summary').filter({hasText:'Verilerim'}).click();
 const backup=await download(s,'Tek tıkla yedekle');await button(r,'Ayarlar').click();
 await r.locator('summary').filter({hasText:'Verilerim'}).click();
 await r.getByLabel('Yedek dosyası seç').setInputFiles(backup.path);await button(r,'Geri yükle').click();
 await r.getByText('1 deneme eklendi, 0 mevcut deneme korundu.').waitFor();
 await openZip(r,zip.path);
 await button(r,'Deneme başlat').waitFor();
 if(engine==='webkit'||origin){
  await button(r,'← Ana ekran').click();
  for(const {page} of profiles){await page.reload();await page.getByRole('navigation').waitFor()}
  await button(r,'Bugün sekmesi').click();
  await r.locator('.hero').getByRole('button',{name:/Devam et/}).waitFor();
  await button(c,'Raporlar sekmesi').click();
  await c.getByRole('heading',{name:'Kayıtlı raporlar (1)'}).waitFor();
  console.log('PASS',engine,'independent profiles, actual file transfer, old/invalid plan, mocked share cancellation and persisted data reload',origin?'(origin unavailable)':'(external HTTP blocked)');
 }else console.log('PASS',engine,'independent offline profiles: plan, mocked native share, report, backup, ZIP, PDF, exam');
}finally{await browser.close();await origin?.close();await rm(transferDir,{recursive:true,force:true})}
