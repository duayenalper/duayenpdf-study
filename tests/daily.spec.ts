import {test,expect} from '@playwright/test';

test('daily review from independent completed attempts survives offline reload',async({page,context})=>{
 await page.goto('./');
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await page.evaluate(async()=>{
  const img='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=';
  const q=(id:string,answer?:string)=>({id,number:1,section:'Matematik',labels:['A','B','C','D'],images:[img],answer});
  const a=(id:string,questions:ReturnType<typeof q>[],answers:Record<string,string>,flags:Record<string,string[]>)=>({id,bank:{id,title:id,questions},index:0,answers,flags,ink:{},times:{},start:1,end:null,finished:2});
  const attempts=[a('first',[q('wrong','A'),q('guess','A'),q('unknown')],{wrong:'B',guess:'A',unknown:'B'},{wrong:['sure'],guess:['guess'],unknown:['sure']}),a('second',[q('blank','B')],{}, {blank:['time']})];
  await new Promise<void>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study');r.onsuccess=()=>{const d=r.result;const tx=d.transaction('data','readwrite');tx.objectStore('data').put(attempts,'attempts');tx.objectStore('data').put(false,'emojiPrompt');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)}});
 });
 await page.reload();
 await page.getByRole('button',{name:'Gelişim sekmesi',exact:true}).click();await page.locator('summary').filter({hasText:'Öğrenme geçmişim'}).click();await expect(page.getByRole('button',{name:'Eminim ama yanlış · 1'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Tahmin ettim ama doğru · 1'})).toBeVisible();
 await page.getByRole('button',{name:'Eminim ama yanlış · 1'}).click();
 await expect(page.locator('.learning-item')).toHaveCount(1);
 await page.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();await expect(page.locator('.hero')).toContainText('3 soru');
 await context.setOffline(true);
 await page.getByRole('button',{name:'Tekrarı başlat'}).click();
 await expect(page.locator('.question-counter')).toContainText('1 / 3');
 await expect(page.getByRole('radio',{checked:true})).toHaveCount(0);
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await page.getByRole('button',{name:'Sonraki →'}).click();
 await page.reload();
 await page.locator('.hero').getByRole('button',{name:'Devam et'}).click();
 await expect(page.locator('.question-counter')).toContainText('2 / 3');
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await page.getByRole('button',{name:'Sonraki →'}).click();
 await page.getByRole('radio',{name:'B',exact:true}).click();
 await page.getByRole('button',{name:'Denemeyi bitir'}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Sonuçları gör'}).click();
 await expect(page.getByRole('heading',{name:'Bugünün tekrar özeti'})).toBeVisible();
 await expect(page.getByText('1 önceki yanlışını bu kez doğru cevapladın.')).toBeVisible();
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click();
 await expect(page.locator('.daily-card')).toContainText('Bugünkü tekrar tamamlandı.');
 await page.reload();
 await expect(page.locator('.daily-card')).toContainText('Bugünkü tekrar tamamlandı.');
});
