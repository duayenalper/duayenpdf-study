import {chromium} from 'playwright';
import {performance} from 'node:perf_hooks';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import {chooseRole} from './choose-role.mjs';

// Run against npm run preview; optional PDF path and expected question count.
const file=process.argv[2]??'public/examples/metin.pdf',expected=Number(process.argv[3]??4);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 const p=await b.newPage({viewport:{width:390,height:844},acceptDownloads:true});p.setDefaultTimeout(120000);
 await p.addInitScript(()=>{const put=IDBObjectStore.prototype.put;window.__writes=[];IDBObjectStore.prototype.put=function(v,k){window.__writes.push({store:this.name,key:k,bytes:JSON.stringify(v).length});return put.call(this,v,k)}});
 await p.goto('http://127.0.0.1:3000/duayenpdf-study/');
 await chooseRole(p,'coach');
 await p.getByRole('button',{name:'Programlar sekmesi',exact:true}).click();
 await p.getByRole('button',{name:'Yeni program oluştur'}).click();
 await p.getByRole('button',{name:'Devam',exact:true}).click();
 await p.getByRole('button',{name:'PDF / ZIP soru materyali hazırla'}).click();
 let t=performance.now();await p.locator('input[accept="application/pdf"]').setInputFiles(file);await p.getByRole('heading',{name:expected+' soru bulundu'}).waitFor();console.log('detect_ms',Math.round(performance.now()-t));
 t=performance.now();await p.getByRole('button',{name:'Soruları hazırla'}).click();await p.getByRole('button',{name:'Programa materyal olarak kaydet'}).waitFor();console.log('prepare_ms',Math.round(performance.now()-t));
 const zipDownload=p.waitForEvent('download');await p.getByRole('button',{name:'Öğretmen paketini indir'}).click();const zip=await(await zipDownload).path();
 await chooseRole(p,'student');
 for(let i=0;i<2;i++){
  await p.locator('input[accept*=".zip"]').setInputFiles(zip);
  await p.getByRole('button',{name:'Deneme başlat'}).click();await p.getByRole('radio',{name:'A',exact:true}).waitFor();
  await p.evaluate(()=>{window.__writes=[]});t=performance.now();await p.getByRole('radio',{name:'B',exact:true}).click();await p.waitForFunction(()=>window.__writes.some(w=>w.store==='attempts'));
  const writes=await p.evaluate(()=>window.__writes);assert(!writes.some(w=>w.store==='banks'||w.store==='media'));console.log('answer_write_ms',Math.round(performance.now()-t),'writes',JSON.stringify(writes));
  await p.locator('.swipe-hint').waitFor();
  await p.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click();
 }
 const dl=p.waitForEvent('download');await p.getByRole('button',{name:'Profil sekmesi',exact:true}).click();await p.getByRole('button',{name:'Tek tıkla yedekle'}).click();const data=JSON.parse(await readFile(await(await dl).path(),'utf8'));assert.equal(data.attempts.length,2);
 const physical=await p.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study');r.onsuccess=()=>{const d=r.result,names=['data','attempts','banks','media'],tx=d.transaction(names);const req=names.map(n=>tx.objectStore(n).getAll());tx.oncomplete=()=>{d.close();resolve(Object.fromEntries(names.map((n,i)=>[n,{count:req[i].result.length,bytes:JSON.stringify(req[i].result).length}])))};tx.onerror=()=>reject(tx.error)};r.onerror=()=>reject(r.error)}));
 console.log('logical_attempts_json_bytes',JSON.stringify(data.attempts).length,'physical_json',JSON.stringify(physical));
}catch(e){console.error(e);process.exitCode=1}finally{await b.close()}
