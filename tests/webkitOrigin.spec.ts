import {test,expect} from '@playwright/test';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {chooseRole,singlePdf} from './helpers';

const run=promisify(execFile);
async function check(script:string, expected:string, args:string[]=[], extra:NodeJS.ProcessEnv={}){
 const {stdout,stderr}=await run(process.execPath,[script,...args],{
  env:{...process.env,BROWSER_ENGINE:'webkit',...extra},timeout:165000,
 });
 console.log(stdout);
 if(stderr)console.log(stderr);
 expect(stdout).toContain(expected);
}

test('WebKit control reads real local files and reloads when the origin disappears',async()=>{
 await check('scripts/webkit-control.mjs','"reload":"Offline control"',['origin-down']);
});

test('WebKit production shell, Turkish OCR and answer survive origin outage',async()=>{
 await check('scripts/origin-outage.mjs','PASS webkit cache');
});

test('WebKit transfers actual files across three profiles while origin is unreachable',async()=>{
 await check('scripts/device-transfer.mjs','(origin unavailable)',[],{TRANSFER_MODE:'origin-outage'});
});

test('short landscape WebKit keeps the question visible above the optical controls',async({baseURL})=>{
 test.setTimeout(120000);
 const {webkit,devices}=await import('playwright');
 const browser=await webkit.launch();
 try{
  const page=await browser.newPage({...devices['iPhone 13'],viewport:{width:844,height:290},screen:{width:844,height:390}});
  await page.goto(baseURL!);
  await chooseRole(page,'student');
  await expect(page.locator('.role-modal-backdrop')).toHaveCount(0);
  await singlePdf(page);
  await page.getByRole('heading',{name:'4 soru bulundu',exact:true}).waitFor({timeout:45000});
  await page.getByRole('button',{name:'Deneme başlat',exact:true}).click({timeout:45000});
  const optical=page.getByRole('radiogroup',{name:'Optik cevap'});
  await expect(optical).toBeVisible({timeout:30000});
  const question=page.locator('.questionScroll img').first();
  await expect(question).toBeVisible();
  // A loaded image must occupy real screen space above the optics, not
  // merely exist in the DOM. Poll for image decoding/layout, not a fixed sleep.
  const visibleQuestion=async()=>page.locator('.questionScroll').evaluate(scroll=>{
   const r=scroll.getBoundingClientRect(),image=scroll.querySelector('img')!;
   const im=image.getBoundingClientRect(),optics=document.querySelector('.optical')!.getBoundingClientRect();
   return image.complete&&image.naturalHeight>0?Math.max(0,Math.min(r.bottom,im.bottom,optics.top,innerHeight)-Math.max(r.top,im.top,0)):0;
  });
  try{
   await expect.poll(visibleQuestion,{message:'Decoded question remains visible above optics in short landscape'}).toBeGreaterThan(80);
  }catch(error){
   console.log('Landscape geometry',await page.evaluate(()=>({innerWidth,innerHeight,scrollY,visualHeight:visualViewport?.height,coarse:matchMedia('(pointer:coarse)').matches,rects:[...document.querySelectorAll('.exam-main,.exam-chrome,.questionScroll,.question-sheet,.paper-continuous,.continuous-stage,.continuous-stage img,.optical,.optical-heading,.optical-row,.swipe-hint')].map(el=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {cls:el.className,top:r.top,bottom:r.bottom,width:r.width,height:r.height,display:s.display,position:s.position,gridRows:s.gridTemplateRows,flex:s.flex}})})));
   throw error;
  }
  await expect(page.locator('.exam-chrome')).toBeVisible();
  await expect(page.getByRole('button',{name:'Koçuma sor',exact:true})).toHaveCount(0);
  await page.getByRole('radio',{name:'A',exact:true}).click();
  await expect(page.getByRole('group',{name:/ne kadar eminsin/})).toBeVisible();
  await page.getByRole('button',{name:/Eminim: sağa kaydır/}).click();
  await expect(page.getByRole('button',{name:'← Önceki'})).toBeEnabled();
  await page.getByRole('button',{name:'← Önceki'}).click();
  await expect(page.getByRole('radio',{name:'A',exact:true})).toHaveAttribute('aria-checked','true');
 }finally{await browser.close()}
});

test('WebKit mobil serbest pratikte yukarı kaydırma Kararsızım olarak ilerler',async({baseURL})=>{
 const {webkit,devices}=await import('playwright');
 const browser=await webkit.launch();
 try{
  const page=await browser.newPage(devices['iPhone 13']);
  await page.goto(baseURL!);
  await chooseRole(page,'student');
  await singlePdf(page);
  await page.getByLabel('Serbest pratik').check();
  await page.getByRole('button',{name:'Deneme başlat',exact:true}).click();
  await page.getByRole('radio',{name:'B',exact:true}).tap();
  await expect(page.getByRole('button',{name:'Kontrol et',exact:true})).toBeVisible();
  const box=(await page.locator('.questionScroll').boundingBox())!;
  const x=box.x+box.width*.75,y=box.y+box.height/2;
  await expect(page.getByRole('button',{name:'Kararsızım: yukarı kaydır'})).toBeInViewport();
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x,y-90,{steps:8});
  await page.mouse.up();
  await expect(page.locator('.question-counter')).toHaveText('2 / 4');
  await expect(page.getByRole('region',{name:'Cevap geri bildirimi'})).toHaveCount(0);
  await expect(page.getByLabel('Geçen çalışma süresi')).toBeVisible();
  await page.getByRole('button',{name:'← Önceki',exact:true}).click();
  await expect(page.getByRole('button',{name:'Kararsızım: yukarı kaydır'})).toHaveAttribute('aria-pressed','true');
 }finally{await browser.close();}
});
