import {test,expect} from '@playwright/test';
import {chooseRole,enterStudent} from './helpers';
test('short student navigation and coach workspaces remain usable offline',async({page,context})=>{
 await enterStudent(page);
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await context.setOffline(true);
 const tab=(name:string)=>page.getByRole('button',{name:name+' sekmesi',exact:true});
 await expect(tab('Bugün')).toHaveAttribute('aria-current','page');
 const card=await page.locator('.pick-pdf').boundingBox();
 // M3E odak hero + launch sırası PDF kartını aşağı kaydırır; ilk ekranda kalmalı.
 expect(card!.y).toBeGreaterThan(200);
 expect(card!.y+card!.height).toBeLessThan(844);
 const navBox=await page.locator('.workspace-nav').boundingBox();
 expect(navBox).toBeTruthy();
 if(test.info().project.name==='desktop'){
  expect(navBox!.x).toBeLessThan(8);
  expect(navBox!.width).toBe(210);
 }else{
  expect(navBox!.y).toBeGreaterThan(500);
 }
 await expect(page.getByRole('heading',{name:'Öğrenme geçmişim'})).toHaveCount(0);
 await tab('Plan').click();await expect(page.getByLabel('Koçumun programını yükle')).toBeVisible();
 await tab('Gelişim').click();await page.locator('summary').filter({hasText:'Öğrenme geçmişim'}).click();await expect(page.getByRole('heading',{name:'Öğrenme geçmişim'})).toBeVisible();
 await page.getByLabel('Ayarlar',{exact:true}).click();await expect(page.getByRole('button',{name:'Tek tıkla yedekle'})).toBeVisible();
 await chooseRole(page,'coach');
 await expect(page.getByRole('navigation',{name:'Koç menüsü'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Yeni program oluştur'})).toBeVisible();
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();
 await expect(page.getByLabel('Program adı',{exact:true})).toBeVisible();
 await tab('Raporlar').click();await expect(page.getByLabel('Öğrenci raporunu yükle')).toBeVisible();
 await expect(page.getByLabel('Program adı',{exact:true})).toHaveCount(0);
 await tab('Programlar').click();await expect(page.getByLabel('Program adı',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Devam',exact:true}).click();
 await page.getByRole('button',{name:'PDF / ZIP soru materyali hazırla'}).click();
 await expect(page.getByRole('heading',{name:'Programa materyal ekle'})).toBeVisible();
 await expect(page.locator('.goal-card')).toHaveCount(0);
 await page.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
 await page.getByRole('button',{name:'Soruları hazırla'}).click();
 await page.getByRole('button',{name:'Programa materyal olarak kaydet'}).click();
 await expect(page.getByText('metin · 4 soru',{exact:true})).toBeVisible();

 await chooseRole(page,'student');await tab('Çöz').click();
 await expect(page.locator('.pick-pdf')).toBeVisible();
 await page.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
 await expect(page.getByRole('heading',{name:'4 soru bulundu'})).toBeVisible();
 await expect(page.getByRole('navigation',{name:'Öğrenci menüsü'})).toHaveCount(0);
 await page.getByRole('button',{name:'← Ana ekran'}).click();await expect(tab('Çöz')).toHaveAttribute('aria-current','page');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
});

test('desktop uses horizontal navigation',async({page})=>{
 test.skip(test.info().project.name!=='desktop','yalnızca 1280 masaüstü');
 await enterStudent(page);
 const nav=page.locator('.workspace-nav');
 const box=await nav.boundingBox();
 expect(box).toBeTruthy();
 expect(box!.x).toBeLessThan(8);
 expect(box!.width).toBe(210);
 expect(box!.height).toBeGreaterThan(400);
 const pad=await page.evaluate(()=>parseFloat(getComputedStyle(document.body).paddingLeft));
 expect(pad).toBe(210);
});
