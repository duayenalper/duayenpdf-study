import {test,expect} from '@playwright/test';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {chooseRole} from './helpers';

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
  await page.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
  await page.getByRole('heading',{name:'4 soru bulundu',exact:true}).waitFor({timeout:45000});
  await page.getByRole('button',{name:'Soruları hazırla',exact:true}).click();
  await page.getByRole('button',{name:'Deneme başlat',exact:true}).click({timeout:45000});
  const optical=page.getByRole('radiogroup',{name:'Optik cevap'});
  await expect(optical).toBeVisible({timeout:30000});
  const visible=await page.locator('.questionScroll').evaluate(scroll=>{
   const r=scroll.getBoundingClientRect(),im=scroll.querySelector('img')!.getBoundingClientRect();
   return Math.min(r.bottom,im.bottom)-Math.max(r.top,im.top);
  });
  expect(visible).toBeGreaterThan(80);
  await expect(page.locator('.exam-chrome')).toBeVisible();
  await expect(page.getByRole('button',{name:'Koçuma sor',exact:true})).toHaveCount(0);
  await page.getByRole('radio',{name:'A',exact:true}).click();
  await expect(page.getByRole('dialog')).toContainText('Cevabından ne kadar eminsin');
  await page.getByRole('dialog').getByRole('button',{name:/Eminim/}).click();
  await expect(page.getByRole('button',{name:'← Önceki'})).toBeEnabled();
  await page.getByRole('button',{name:'← Önceki'}).click();
  await expect(page.getByRole('radio',{name:'A',exact:true})).toHaveAttribute('aria-checked','true');
 }finally{await browser.close()}
});
