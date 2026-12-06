import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const width of [320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:844}});
  const p=await context.newPage();
  await p.goto('http://127.0.0.1:3000/duayenpdf-study/');
  await p.getByRole('button',{name:'Öğrenci',exact:true}).click();
  await p.getByRole('navigation',{name:'Öğrenci menüsü'}).waitFor();
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await context.setOffline(true);
  const tab=name=>p.getByRole('button',{name:name+' sekmesi',exact:true});
  const dimensions=await p.evaluate(()=>({height:document.documentElement.scrollHeight,pdfY:document.querySelector('.pick-pdf').getBoundingClientRect().top,pdfBottom:document.querySelector('.pick-pdf').getBoundingClientRect().bottom,width:document.documentElement.scrollWidth}));
  assert(dimensions.pdfBottom<750);assert(dimensions.width<=width);
  await tab('Program').click();await p.getByLabel('Koçumun programını yükle').waitFor();
  await tab('Gelişim').click();await p.getByRole('heading',{name:'Öğrenme geçmişim'}).waitFor();
  await tab('Profil').click();await p.getByRole('button',{name:'Kişisel yedek indir'}).waitFor();
  await p.getByRole('button',{name:'Eğitim koçu',exact:true}).click();
  await p.getByRole('button',{name:'Yeni program oluştur'}).click();
  await p.getByLabel('Program adı',{exact:true}).waitFor();
  await tab('Raporlar').click();await p.getByLabel('Öğrenci raporunu yükle').waitFor();
  assert.equal(await p.getByLabel('Program adı',{exact:true}).count(),0);
  await tab('Programlar').click();await p.getByLabel('Program adı',{exact:true}).waitFor();
  await p.getByRole('button',{name:'PDF / ZIP soru materyali hazırla'}).click();
  await p.getByRole('heading',{name:'Programa materyal ekle'}).waitFor();
  await p.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
  await p.getByRole('button',{name:'Soruları hazırla'}).click();
  await p.getByRole('button',{name:'Programa materyal olarak kaydet'}).click();
  await p.getByText('metin · 4 soru',{exact:true}).waitFor();

  await tab('Profil').click();await p.getByRole('button',{name:'Öğrenci',exact:true}).click();await tab('Çöz').click();
  await p.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
  await p.getByRole('heading',{name:'4 soru bulundu'}).waitFor();
  assert.equal(await p.locator('.workspace-nav').count(),0);
  await p.getByRole('button',{name:'← Ana ekran'}).click();
  assert.equal(await tab('Çöz').getAttribute('aria-current'),'page');
  await context.close();console.log('PASS navigation',width,JSON.stringify(dimensions));
 }
}finally{await browser.close()}
