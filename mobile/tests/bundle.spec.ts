import {expect,test,type Page} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {enterStudent,openPersonalData,singlePdf} from '../../tests/helpers';

const fixture=(file:string)=>fileURLToPath(new URL(`../../public/examples/${file}`,import.meta.url));
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});

async function saveBackup(page:Page){
 await openPersonalData(page);
 const download=page.waitForEvent('download');
 await button(page,'Tek tıkla yedekle').click();
 return (await (await download).path())!;
}

test('paket içi PDF, kalem, Rust sonucu ve iki kez kişisel yedek aktarımı',async({browser,context,page,baseURL})=>{
 const outside:string[]=[];
 await context.route('**/*',route=>{
  const url=new URL(route.request().url());
  if(/^https?:$/.test(url.protocol)&&url.origin!==new URL(baseURL!).origin){outside.push(url.origin);return route.abort()}
  return route.continue();
 });
 await context.addInitScript(()=>{
  const instantiate=WebAssembly.instantiate.bind(WebAssembly);
  // Observe the actual bridge call while keeping its original result.
  WebAssembly.instantiate=(async (bytes:BufferSource, imports?:WebAssembly.Imports)=>{
   const result=await instantiate(bytes,imports);
   const api=result.instance.exports;
   if(typeof api.study_answer_result!=='function')return result;
   const grade=api.study_answer_result;
   const body=document.documentElement;
   return {...result,instance:{exports:{...api,study_answer_result:(...args:number[])=>{
    body.dataset.studyRustCalls=String(Number(body.dataset.studyRustCalls||0)+1);
    return grade(...args);
   }}}};
  }) as typeof WebAssembly.instantiate;
 });
 const rust=page.waitForResponse(r=>r.url().endsWith('/study-core.wasm'));
 const native=page.waitForResponse(r=>r.url().endsWith('/native/grades.json'));
 await enterStudent(page);
 expect((await rust).ok()).toBe(true);
 const nativeResponse=await native;
 if(nativeResponse.ok()){
  const table=await nativeResponse.json();
  expect(table.grades[2][1]).toBe(2);
  expect(table.grades[3][3]).toBe(1);
  expect(table.grades[4][0]).toBe(0);
 }
 expect(await page.evaluate(async()=>!!(await navigator.serviceWorker?.getRegistration()))).toBe(false);
 await singlePdf(page,fixture('metin.pdf'));
 await page.getByText('İsteğe bağlı cevap anahtarı').click();
 await page.getByLabel(/Doğrulanmış cevap anahtarı/).fill('1-A 2-C');
 await button(page,'Deneme başlat').click();
 const ink=page.getByLabel('Çizim alanı');
 const box=(await ink.boundingBox())!;
 await page.mouse.move(box.x+20,box.y+36);
 await page.mouse.down();
 await page.mouse.move(box.x+60,box.y+59,{steps:6});
 await page.mouse.up();
 await expect(ink.locator('polyline')).toHaveCount(1);
 await page.getByRole('radio',{name:'B',exact:true}).click();
 await button(page,'Kararsızım: yukarı kaydır').click();
 await expect(page.locator('.question-counter')).toHaveText('2 / 4');
 await page.reload();
 await button(page,'Bugün sekmesi').click();
 await page.locator('.hero').getByRole('button',{name:/Devam et/}).click();
 await expect(page.locator('.question-counter')).toHaveText('2 / 4');
 await button(page,'← Önceki').click();
 await expect(page.getByRole('radio',{name:'B',exact:true})).toBeChecked();
 await expect(ink.locator('polyline')).toHaveCount(1);
 await button(page,'Sonraki →').click();
 await page.getByRole('radio',{name:'C',exact:true}).click();
 await button(page,'Eminim: sağa kaydır').click();
 await expect(page.locator('.question-counter')).toHaveText('3 / 4');
 await page.getByRole('radio',{name:'D',exact:true}).click();
 await button(page,'Sonraki →').click();
 await button(page,'Sonraki →').click();
 const pre=page.getByRole('dialog',{name:'Deneme kontrolü'});
 await expect(pre.getByRole('group',{name:'Optiğim'}).getByRole('button')).toHaveCount(4);
 await expect(pre.locator('[data-grade]')).toHaveCount(0);
 await button(page,'Sonuçları gör').click();
 const scores=page.locator('.paper-report .scores');
 await expect(scores.locator('[data-grade="Yanlış"]')).toHaveText('1Yanlış');
 await expect(scores.locator('[data-grade="Doğru"]')).toHaveText('1Doğru');
 await expect(scores.locator('[data-grade="Anahtarsız"]')).toHaveText('1Anahtarsız');
 await expect(scores.locator('[data-grade="Boş"]')).toHaveText('1Boş');
 if(nativeResponse.ok())await expect(page.locator('html')).not.toHaveAttribute('data-study-rust-calls',/\d+/);
 else await expect(page.locator('html')).toHaveAttribute('data-study-rust-calls',/^[1-9]\d*$/);
 await button(page,'Denemeden çık, ilerlemeyi kaydet').click();
 await button(page,'Defterim sekmesi').click();
 await expect(page.locator('.groups [data-grade="Yanlış"]')).toHaveText('Yanlış 1');
 const exported=await saveBackup(page);
 const source=JSON.parse(await readFile(exported,'utf8'));
 expect(source.attempts).toHaveLength(1);
 expect(Object.values(source.attempts[0].ink).flat()).toHaveLength(1);
 expect(outside).toEqual([]);

 const restored=await browser.newContext();
 try{
  const target=await restored.newPage();
  await target.goto(baseURL!);
  await openPersonalData(target);
  for(let i=0;i<2;i++){
   await target.getByLabel('Yedek dosyası seç').setInputFiles(exported);
   await button(target,'Geri yükle').click();
   await expect(target.locator('.data-card [role="status"]').last()).toContainText(i===0?'1 deneme':'0 deneme');
  }
  await target.reload();
  const copied=JSON.parse(await readFile(await saveBackup(target),'utf8'));
  expect(copied.attempts).toEqual(source.attempts);
 }finally{await restored.close()}
});

test('taranmış PDF yerel Türkçe OCR ile çalışır',async({page})=>{
 await enterStudent(page);
 await singlePdf(page,fixture('tarama.pdf'));
 await expect(page.getByRole('heading',{name:'2 soru bulundu'})).toBeVisible({timeout:90000});
});

test('Flutter sekme köprüsü aynı Study çalışma alanına gider',async({page})=>{
 await page.addInitScript(()=>{
  Reflect.set(window,'StudyNavigation',{postMessage(message:string){document.documentElement.dataset.workspace=message}});
 });
 await page.goto('./');
 await expect(page.locator('html')).toHaveAttribute('data-workspace',/"tab":"today".*"visible":true/);
 await expect(page.locator('.workspace-nav')).toHaveCount(0);
 await page.evaluate(()=>document.dispatchEvent(new CustomEvent('study:navigate',{detail:'library'})));
 await expect(page.frameLocator('.study-library').getByRole('button',{name:'Kaynak ekle'})).toBeVisible();
 await expect(page.locator('html')).toHaveAttribute('data-workspace',/"tab":"library"/);
 await page.evaluate(()=>document.dispatchEvent(new CustomEvent('study:navigate',{detail:'progress'})));
 await expect(page.getByText('Genel bakış',{exact:true})).toBeVisible();
 await expect(page.locator('html')).toHaveAttribute('data-workspace',/"tab":"progress"/);
});

test('Android indirme köprüsü Blob’u parçalara ayırarak Dosyalar akışına gönderir',async({page})=>{
 await page.addInitScript(()=>{
  const state={written:0,chunks:0};
  Reflect.set(window,'StudyAndroidFiles',{
   begin(name:string,mime:string,size:number){document.documentElement.dataset.exportFile=`${name}/${mime}/${size}`;return 'token'},
   append(id:string,chunk:string){if(id!=='token')return false;const bytes=atob(chunk);state.written+=bytes.length;state.chunks++;return bytes.split('').every(b=>b==='x')},
   finish(id:string){if(id!=='token')return false;document.documentElement.dataset.exportResult=`${state.written}/${state.chunks}`;return true},
   cancel(){document.documentElement.dataset.exportResult='cancelled'},
  });
 });
 await page.goto('./');
 await page.evaluate(()=>{
  const a=document.createElement('a');
  a.download='Çalışmam.json';
  a.href=URL.createObjectURL(new Blob(['x'.repeat(262145)],{type:'application/json'}));
  a.click();
 });
 await expect(page.locator('html')).toHaveAttribute('data-export-file','Çalışmam.json/application/json/262145');
 await expect(page.locator('html')).toHaveAttribute('data-export-result','262145/3');
});
