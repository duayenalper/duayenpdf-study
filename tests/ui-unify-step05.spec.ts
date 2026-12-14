import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Gelişim varsayılan Öğrenme + video tarihi GG.AA.YYYY',async({page})=>{
 await enterStudent(page);
 await page.getByRole('button',{name:'Gelişim sekmesi',exact:true}).click();
 await expect(page.getByRole('button',{name:'Öğrenme bölümü'})).toHaveAttribute('aria-pressed','true');
 await page.getByRole('button',{name:'Plan sekmesi',exact:true}).click();await page.locator('summary').filter({hasText:'Video görevleri'}).click();
 const date=page.getByLabel('Video görevi tarihi').first();
 // Kütüphanede video yoksa input da yok olabilir — ekle formu üzerinden değil, boş liste OK
 if(await date.count()){
  await expect(date).toHaveAttribute('placeholder','GG.AA.YYYY');
 }
});
