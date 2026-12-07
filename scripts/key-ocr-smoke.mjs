import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {chooseRole} from './choose-role.mjs';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
const ctx=await b.newContext({viewport:{width:390,height:844}});let p=await ctx.newPage();
await p.goto('http://127.0.0.1:3000/duayenpdf-study/');await chooseRole(p,'student');await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
await p.getByRole('button',{name:'Ayarlar'}).click();await p.getByRole('button',{name:'Türkçe OCR paketini indir'}).click();
await p.getByText('OCR paketi hazır',{exact:false}).waitFor({timeout:120000});
await p.close();await ctx.setOffline(true);p=await ctx.newPage();await p.goto('http://127.0.0.1:3000/duayenpdf-study/');await chooseRole(p,'student');
await p.locator('input[accept="application/pdf"]').setInputFiles('public/examples/gorselli-tarama-anahtar.pdf');
await p.getByRole('button',{name:'Deneme başlat'}).waitFor();await p.waitForFunction(()=>!document.querySelector('button.primary[disabled]'),{},{timeout:120000});
await p.getByLabel('Her soru tamamlanınca').check();
assert.equal(await p.getByRole('heading',{name:'Cevap anahtarı eşleştirmesi'}).count(),0);
await p.getByRole('button',{name:'Deneme başlat'}).click();
await p.getByRole('radio',{name:'A',exact:true}).waitFor();
const expected=['C','D','D','B','C','B','E','B'];
for(let i=0;i<expected.length;i++){
 await p.getByRole('radio',{name:'A',exact:true}).click();
 await p.getByRole('dialog').getByRole('button',{name:/Eminim/}).click();
 await p.getByRole('dialog').getByText('Doğru cevap: '+expected[i]).waitFor();
 if(i<expected.length-1)await p.getByRole('dialog').getByRole('button',{name:'Devam et'}).click();
}
console.log('PASS real offline OCR key on mixed PDF');
}finally{await b.close()}
