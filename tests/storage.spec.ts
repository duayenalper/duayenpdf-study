import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';
import {fingerprint,equal,sameAttempt} from '../src/storageCodec';
import type {Attempt,Bank} from '../src/storage';
import {emptyPrograms,type Program} from '../src/program';
import {parseBackup} from '../src/backup';
import {readFile} from 'node:fs/promises';
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=';
const bank:Bank={id:'b',title:'Eski materyal',questions:[{id:'q',section:'Matematik',number:1,labels:['A','B'],images:[image],answer:'A'}]};
const a:Attempt={id:'a',bank,index:0,answers:{q:'B'},flags:{},ink:{},times:{},start:1,end:null};
const p:Program={id:'p',version:1,title:'Eski program',coach:'Koç',student:'',start:'2026-11-30',end:'2026-12-06',grade:'',exam:'',createdAt:1,tasks:[{id:'t',date:'2026-11-30',subject:'Matematik',topic:'Konu',title:'Soru çöz',description:'',order:0,kind:'questions',target:1,minutes:5,bankId:'b',questionIds:['q']}],materials:[bank]};
test('content locator deterministic, equality ignores order and optional undefined',()=>{
 expect(fingerprint(image)).toBe(fingerprint(image));expect(fingerprint(image)).not.toBe(fingerprint(image+'a'));
 expect(equal({a:1,b:[2]}, {b:[2],a:1,c:undefined})).toBeTruthy();
 expect(sameAttempt(a,{...a,bank:{...bank}})).toBeTruthy();
 expect(sameAttempt(a,{...a,answers:{q:'A'}})).toBeFalsy();
});
test('real v1 migration deduplicates shared material and preserves portable backups',async({page,browser})=>{
 await page.goto('icon.svg');
 await page.evaluate(async({attempts,programs})=>{await new Promise<void>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study',1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>{const d=r.result,tx=d.transaction('data','readwrite'),s=tx.objectStore('data');s.put(attempts,'attempts');s.put(programs,'programs');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)};r.onerror=()=>reject(r.error)})},{attempts:[a,{...a,id:'a2'}],programs:{...emptyPrograms(),drafts:[p],received:[p],activeId:p.id}});
 await page.goto('./');await expect(page.getByRole('button',{name:/Eski materyal · .*Devam et/})).toHaveCount(2);
 const counts=await page.evaluate(()=>new Promise<any>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study');r.onsuccess=()=>{const d=r.result,tx=d.transaction(['data','attempts','banks','media']);const requests=[tx.objectStore('data').get('attempts'),tx.objectStore('data').get('programs'),tx.objectStore('attempts').getAll(),tx.objectStore('banks').count(),tx.objectStore('media').count()];tx.oncomplete=()=>{d.close();resolve({legacy:requests[0].result,legacyPrograms:requests[1].result,rows:requests[2].result,banks:requests[3].result,media:requests[4].result,version:d.version})};tx.onerror=()=>reject(tx.error)};r.onerror=()=>reject(r.error)}));
 expect(counts.version).toBe(2);expect(counts.legacy).toBeUndefined();expect(counts.legacyPrograms).toBeUndefined();expect(counts.rows).toHaveLength(2);expect(counts.banks).toBe(1);expect(counts.media).toBe(1);expect(counts.rows.every((r:any)=>typeof r.bankRef==='string'&&!r.bank)).toBeTruthy();
 const dl=page.waitForEvent('download');await page.getByRole('button',{name:'Profil sekmesi',exact:true}).click();await page.getByRole('button',{name:'Kişisel yedek indir'}).click();const path=await(await dl).path();const data=parseBackup(await readFile(path!,'utf8'));
 expect(data.attempts).toHaveLength(2);expect(data.attempts[0].bank.questions[0].images).toEqual([image]);expect(data.programs?.drafts[0].materials[0].questions[0].images).toEqual([image]);
 const fresh=await browser.newContext();try{const other=await fresh.newPage();await other.goto(page.url());await other.getByRole('button',{name:'Öğrenci',exact:true}).click();await other.getByRole('button',{name:'Profil sekmesi',exact:true}).click();await other.getByLabel('Yedek dosyası seç').setInputFiles(path!);await other.getByRole('button',{name:'Geri yükle'}).click();await other.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();await expect(other.getByRole('button',{name:/Eski materyal · .*Devam et/})).toHaveCount(2)}finally{await fresh.close()}
});
test('answer writes touch one attempt and index, not shared images or other attempts',async({page})=>{
 await page.addInitScript(()=>{const put=IDBObjectStore.prototype.put;(window as any).__writes=[];IDBObjectStore.prototype.put=function(value:any,key?:any){(window as any).__writes.push({store:this.name,key,bytes:JSON.stringify(value).length});return put.call(this,value,key)}});
 await enterStudent(page);await page.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');await page.getByRole('button',{name:'Soruları hazırla'}).click();await page.getByRole('button',{name:'Deneme başlat'}).click();
 await page.getByRole('radio',{name:'B',exact:true}).waitFor();await page.evaluate(()=>{(window as any).__writes=[]});
 await page.getByRole('radio',{name:'B',exact:true}).click();
 await expect.poll(()=>page.evaluate(()=>(window as any).__writes.filter((w:any)=>w.store==='attempts').length)).toBeGreaterThan(0);
 const writes=await page.evaluate(()=>(window as any).__writes as {store:string;key:string;bytes:number}[]);
 expect(writes.some(w=>w.store==='banks'||w.store==='media')).toBeFalsy();
 expect(writes.filter(w=>w.store==='attempts').every(w=>w.bytes<10000)).toBeTruthy();
 expect(new Set(writes.filter(w=>w.store==='attempts').map(w=>w.key)).size).toBe(1);
});
test('blocked old-tab upgrade keeps source data until old connection closes',async({page,context})=>{
 await page.goto('icon.svg');
 await page.evaluate(async(a)=>{await new Promise<void>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study',1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>{const d=r.result;(window as any).__oldDb=d;const tx=d.transaction('data','readwrite');tx.objectStore('data').put([a],'attempts');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)};r.onerror=()=>reject(r.error)})},a);
 const next=await context.newPage();await next.goto('./');await expect(next.getByRole('alert')).toContainText('eski sekmelerini kapatıp yeniden açın');
 await page.evaluate(()=>{(window as any).__oldDb.close()});await page.close();await next.reload();
 await expect(next.getByRole('button',{name:/Eski materyal · .*Devam et/})).toBeVisible();
});
