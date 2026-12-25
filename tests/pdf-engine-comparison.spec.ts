import {test,expect,type Page} from '@playwright/test';
import {chooseRole,singlePdf} from './helpers';
import type {Attempt,Bank} from '../src/storage';
import {previewOrigin,waitForAppCache} from '../scripts/test-origin.mjs';

const demo='public/engine-pilot/demo.pdf';

async function snapshot(page:Page){
 return page.evaluate(async()=>{
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
   const request=indexedDB.open('duayenpdf-study');
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error);
  });
  try{
   const tx=db.transaction(['attempts','banks','media']);
   function records<T>(name:string){
    return new Promise<T[]>((resolve,reject)=>{
     const request=tx.objectStore(name).getAll();
     request.onsuccess=()=>resolve(request.result as T[]);
     request.onerror=()=>reject(request.error);
    });
   }
   return await Promise.all([records<Attempt>('attempts'),records<Bank>('banks'),records<string>('media')]);
  }finally{db.close();}
 });
}

test('same PDF pages, three motor results, and only the selected result is persisted',async({page})=>{
 await page.goto('./');
 await chooseRole(page,'student');
 await singlePdf(page,demo);
 const open=page.getByRole('button',{name:'Motorları karşılaştır'});
 await expect(open).toBeEnabled();
 const before=await snapshot(page);
 const range=page.getByLabel('Sayfa aralığı');
 await range.fill('1-1');
 await open.click();
 const panel=page.getByRole('region',{name:'Motor karşılaştırması',exact:true});
 const column=(name:string)=>panel.getByRole('region',{name,exact:true});
 await expect(panel).toContainText('Sayfa 1–1.');
 await expect(page.getByLabel('Deneme başlat',{exact:true})).toHaveCount(0);
 for(const motor of ['PDF.js','Go','Rust']){
  await expect(column(motor)).toContainText(/\d+ soru/);
  await expect(column(motor)).toContainText(/\d+,\d{2} sn/);
  await expect(column(motor).getByRole('img').first()).toHaveAttribute('src',/^data:image\/png;base64,/);
 }
 await expect(column('PDF.js').getByRole('button')).toHaveAttribute('aria-pressed','true');
 await expect(column('Go')).toContainText('3 anahtar önerisi');
 await expect(column('Rust')).toContainText('3 anahtar önerisi');
 expect(await snapshot(page)).toEqual(before);
 await column('Go').getByLabel('Go doğrulanmış cevap').selectOption('B');
 await column('Rust').getByLabel('Rust doğrulanmış cevap').selectOption('A');
 await column('Rust').getByRole('button',{name:'Rust',exact:true}).click();
 const img=await column('Rust').getByRole('img').first().getAttribute('src');
 const amount=Number((await column('Rust').locator('strong').innerText()).split(' ')[0]);
 await panel.getByRole('button',{name:'Seçilen sonuçla başlat · Rust'}).click();
 await expect(page.locator('.question-counter')).toContainText('1 / '+amount);
 await expect(page.locator('.question-sheet img').first()).toHaveAttribute('src',img!);
 await expect.poll(async()=>{const [attempts,banks,media]=await snapshot(page);return [attempts.length,banks.length,media.length]}).toEqual([1,1,amount]);
 const [,banks]=await snapshot(page);
 expect(banks[0].questions).toHaveLength(amount);
 expect(banks[0].questions.every(q=>q.regions?.every(r=>r.page===0))).toBe(true);
 expect(banks[0].questions.map(q=>q.answer).filter(Boolean)).toEqual(['A']);
});

test('changing the range clears the comparison and leaves PDF.js available',async({page})=>{
 await page.goto('./');
 await chooseRole(page,'student');
 await singlePdf(page,demo);
 const panel=page.getByRole('region',{name:'Motor karşılaştırması',exact:true});
 await panel.getByRole('button',{name:'Motorları karşılaştır'}).click();
 await expect(panel.getByRole('button',{name:'Seçilen sonuçla başlat · PDF.js'})).toBeEnabled();
 await page.getByLabel('Sayfa aralığı').fill('2-1');
 await expect(panel.getByRole('button',{name:'Motorları karşılaştır'})).toBeDisabled();
 await expect(panel.getByRole('button',{name:/Seçilen sonuçla başlat/})).toHaveCount(0);
 await page.getByLabel('Sayfa aralığı').fill('1-1');
 await expect(page.getByLabel('Deneme başlat',{exact:true})).toBeEnabled();
 expect((await snapshot(page)).map(rows=>rows.length)).toEqual([0,0,0]);
});

test('cached production build compares real WASM engines after the origin is cut',async({page,context})=>{
 const origin=await previewOrigin();
 if(page.viewportSize()?.width===390)await page.setViewportSize({width:320,height:844});
 const url=origin.url+'/duayenpdf-study/';
 const foreign:string[]=[];
 const writes:string[]=[];
 context.on('request',request=>{
  if(!request.url().startsWith(origin.url+'/')&&!request.url().startsWith('data:')&&!request.url().startsWith('blob:'))foreign.push(request.url());
  if(!['GET','HEAD'].includes(request.method()))writes.push(request.url());
 });
 try{
  await page.goto(url);
  await chooseRole(page,'student');
  await waitForAppCache(page);
  origin.setAvailable(false);
  await expect(fetch(url+'uncached-comparison-origin-proof')).rejects.toThrow();
  expect(origin.rejected).toBeGreaterThan(0);
  const response=await page.reload();
  expect(response?.fromServiceWorker()).toBe(true);
  await singlePdf(page,demo);
  const panel=page.getByRole('region',{name:'Motor karşılaştırması',exact:true});
  await panel.getByRole('button',{name:'Motorları karşılaştır'}).click();
  for(const motor of ['Go','Rust']){
   const result=panel.getByRole('region',{name:motor,exact:true});
   await expect(result).toContainText('3 soru');
   await expect(result.getByRole('img').first()).toHaveAttribute('src',/^data:image\/png;base64,/);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  await panel.getByRole('button',{name:'Kapat'}).click();
  expect((await snapshot(page)).map(rows=>rows.length)).toEqual([0,0,0]);
  expect(foreign).toEqual([]);
  expect(writes).toEqual([]);
 }finally{await origin.close();}
});

test.describe('motor unavailable',()=>{
 test.use({serviceWorkers:'block'});
 test('a failed Go worker leaves both PDF.js and Rust selectable',async({page,context})=>{
  await context.route('**/engine-pilot/question-worker.js',route=>route.abort());
  await page.goto('./');
  await chooseRole(page,'student');
  await singlePdf(page,demo);
  const panel=page.getByRole('region',{name:'Motor karşılaştırması',exact:true});
  await panel.getByRole('button',{name:'Motorları karşılaştır'}).click();
  const go=panel.getByRole('region',{name:'Go',exact:true});
  await expect(go).toContainText('Motor çalıştırılamadı');
  await expect(go.getByRole('button')).toBeDisabled();
  await expect(panel.getByRole('button',{name:'Rust',exact:true})).toBeEnabled();
  await expect(panel.getByRole('button',{name:'Seçilen sonuçla başlat · PDF.js'})).toBeEnabled();
  expect((await snapshot(page)).map(rows=>rows.length)).toEqual([0,0,0]);
 });
});
