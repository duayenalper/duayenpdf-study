import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';
import type {Attempt,Question} from '../src/storage';

const q=(id:string,answer?:string,objective='Fonksiyon'):Question=>({id,section:'Matematik',number:1,labels:['A','B'],images:['data:image/png;base64,AA=='],answer,objective});
const attempt:Attempt={id:'heat-a',bank:{id:'b',title:'Örnek',questions:[q('wrong','A'),q('guess','A'),q('blank','B')]},index:0,answers:{wrong:'B',guess:'A'},flags:{wrong:['sure'],guess:['guess']},ink:{},times:{},start:1,end:null,finished:2};

test('Konu inceleme yalnızca işaretlenen sorulardan tekrar başlatır',async({page})=>{
 await enterStudent(page);
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await page.evaluate(async(a)=>{await new Promise<void>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study');r.onsuccess=()=>{const d=r.result;const tx=d.transaction('data','readwrite');tx.objectStore('data').put([a],'attempts');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)}})},attempt);
 await page.reload();
 await page.getByRole('button',{name:'Gelişim sekmesi',exact:true}).click();
 await page.getByLabel('Dönem').selectOption('3')
 await page.getByText('Konular',{exact:true}).click()
 const card=page.locator('.g-topic').first()
 await card.locator('button').first().click()
 await expect(card.locator('.g-counts b')).toHaveText(['1','1','0'])
 await expect(card).toContainText('1 emin olduğun yanlış')
 await card.getByText('Bekleyenleri çöz').click()
 await expect(page.locator('.exam-chrome .question-counter')).toContainText('1 / 2')
 await expect(page.getByLabel('Denemeden çık, ilerlemeyi kaydet')).toBeVisible();
 await expect(page.getByRole('button',{name:'Kalem',exact:true})).toBeVisible();
});
