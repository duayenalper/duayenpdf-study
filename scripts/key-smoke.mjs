import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {chooseRole} from './choose-role.mjs';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
for(const [file,range,expected] of [['gorselli-iki-test.pdf','1-4',['C','D','D','B','C','B','E','B']],['gorselli-iki-test.pdf','3-4',['C','B','E','B']],['gorselli-tablo-anahtar.pdf','1-4',['C','D','D','B','C','B','E','B']]]){
 const p=await b.newPage({viewport:{width:390,height:844}});
 await p.goto('http://127.0.0.1:3000/duayenpdf-study/');
 await chooseRole(p,'student');
 await p.locator('input[accept="application/pdf"]').setInputFiles('public/examples/'+file);
 await p.getByRole('heading',{name:'8 soru bulundu'}).waitFor();
 assert.equal(await p.getByLabel('Soru başı süre (saniye)').inputValue(),'70');
 await p.getByLabel('Sayfa aralığı').fill(range);
 assert.equal(await p.getByRole('heading',{name:'Cevap anahtarı eşleştirmesi'}).count(),0);
 assert.equal(await p.getByRole('heading',{name:'Soru önizlemeleri'}).count(),0);
 assert.equal(await p.getByRole('button',{name:'Önerilen cevapları doğrula'}).count(),0);
 assert.equal(await p.getByRole('button',{name:/Öğretmen modu/}).count(),0);
 if(range!=='3-4')await p.getByLabel('Her soru tamamlanınca').check();
 await p.getByRole('button',{name:'Deneme başlat'}).click();
 await p.getByRole('radio',{name:'C',exact:true}).waitFor();
 if(range==='3-4'){
  await p.getByRole('radio',{name:'C',exact:true}).click();
  await p.getByRole('dialog').getByRole('button',{name:/Eminim/}).click();
  assert.equal(await p.getByText('Doğru cevap: C',{exact:true}).count(),0);
  for(let i=0;i<2;i++){await p.getByRole('button',{name:'Sonraki →'}).click();await p.getByRole('dialog').getByRole('button',{name:/Tahmin ettim/}).click()}
  await p.getByRole('button',{name:'Sonraki →'}).click();await p.getByRole('dialog').getByRole('button',{name:/Tahmin ettim/}).click();
  await p.getByRole('dialog').getByRole('button',{name:'Sonuçları gör'}).click();
  await p.getByRole('heading',{name:'Deneme özeti'}).waitFor();await p.getByText(/4 puanlanan soru · 1 doğru/).waitFor();
 }else{
  for(let i=0;i<expected.length;i++){
   const letter=expected[i];
   await p.getByRole('radio',{name:'A',exact:true}).click();
   await p.getByRole('dialog').getByRole('button',{name:/Eminim/}).click();
   await p.getByRole('dialog').getByText('Doğru cevap: '+letter).waitFor();
   if(i<expected.length-1)await p.getByRole('dialog').getByRole('button',{name:'Devam et'}).click();
  }
 }
 console.log('PASS scoped key and instant feedback',range,expected);
 await p.close();
}
}finally{await b.close()}
