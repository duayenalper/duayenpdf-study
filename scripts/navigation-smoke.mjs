import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const width of [320,390,1280]){
  const context=await browser.newContext({viewport:{width,height:844}});
  const p=await context.newPage();
  await p.goto('http://127.0.0.1:3000/duayenpdf-study/');
  await p.locator('.role-modal-backdrop').getByRole('button',{name:'Öğrenci',exact:true}).click();
  const skip=p.getByRole('button',{name:'Atla',exact:true});
  if(await skip.isVisible().catch(()=>false))await skip.click();
  await p.locator('.role-modal-backdrop').waitFor({state:'hidden',timeout:15000});
  await p.getByRole('navigation',{name:'Öğrenci menüsü'}).waitFor();
  await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  await context.setOffline(true);
  const tab=name=>p.getByRole('button',{name:name+' sekmesi',exact:true});
  const dimensions=await p.evaluate(()=>{
   const nav=document.querySelector('.workspace-nav')?.getBoundingClientRect();
   return {height:document.documentElement.scrollHeight,pdfY:document.querySelector('.pick-pdf').getBoundingClientRect().top,pdfBottom:document.querySelector('.pick-pdf').getBoundingClientRect().bottom,width:document.documentElement.scrollWidth,navX:nav?.x??-1,navW:nav?.width??0,navH:nav?.height??0,bodyPad:parseFloat(getComputedStyle(document.body).paddingLeft)};
  });
  assert(dimensions.pdfBottom<750);assert(dimensions.width<=width);
  if(width>=768){assert(dimensions.navX<8);assert(dimensions.navW<=210);assert(dimensions.navH>400);assert(dimensions.bodyPad>=72)}
  else{assert(dimensions.navH<120)}
  await tab('Plan').click();await p.getByLabel('Koçumun programını yükle').waitFor();
  await tab('Gelişim').click();await p.locator('summary').filter({hasText:'Öğrenme geçmişim'}).click();await p.getByRole('heading',{name:'Öğrenme geçmişim'}).waitFor();
  await p.getByRole('button',{name:'Ayarlar',exact:true}).click();await p.getByRole('button',{name:'Tek tıkla yedekle'}).waitFor();
  await p.locator('.role-switch').getByRole('button',{name:'Eğitim koçu',exact:true}).click();
  await p.getByRole('button',{name:'Yeni program oluştur'}).click();
  await p.getByLabel('Program adı',{exact:true}).waitFor();
  await tab('Raporlar').click();await p.getByLabel('Öğrenci raporunu yükle').waitFor();
  assert.equal(await p.getByLabel('Program adı',{exact:true}).count(),0);
  await tab('Programlar').click();await p.getByLabel('Program adı',{exact:true}).waitFor();
  await p.getByRole('button',{name:'Devam',exact:true}).click();
  await p.getByRole('button',{name:'PDF / ZIP soru materyali hazırla'}).click();
  await p.getByRole('heading',{name:'Programa materyal ekle'}).waitFor();
  await p.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
  await p.getByRole('button',{name:'Soruları hazırla'}).click();
  await p.getByRole('button',{name:'Programa materyal olarak kaydet'}).click();
  await p.getByText('metin · 4 soru',{exact:true}).waitFor();

  await p.getByRole('button',{name:'Ayarlar',exact:true}).click();await p.locator('.role-switch').getByRole('button',{name:'Öğrenci',exact:true}).click();await tab('Çöz').click();
  await p.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
  await p.getByRole('heading',{name:'4 soru bulundu'}).waitFor();
  assert.equal(await p.locator('.workspace-nav').count(),0);
  await p.getByRole('button',{name:'← Ana ekran'}).click();
  assert.equal(await tab('Çöz').getAttribute('aria-current'),'page');
  await context.close();console.log('PASS navigation',width,JSON.stringify(dimensions));
 }
}finally{await browser.close()}
