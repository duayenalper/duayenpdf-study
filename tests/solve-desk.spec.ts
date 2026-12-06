import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Çöz sekmesi çalışma masası: üst çubuk, yarıda kalanlar, arşiv filtre',async({page})=>{
 await enterStudent(page);
 await page.getByRole('button',{name:'Çöz sekmesi',exact:true}).click();
 await expect(page.getByRole('heading',{level:1,name:/Çöz|Soru çöz/})).toBeVisible();
 await expect(page.getByLabel('Yeni deneme')).toBeVisible();
 await expect(page.locator('.solve-start.pick-pdf')).toContainText(/PDF/i);
 await expect(page.getByLabel('Yarıda kalanlar')).toBeVisible();
 await expect(page.getByLabel('Deneme geçmişi')).toBeVisible();
 await expect(page.getByLabel('Deneme ara')).toBeVisible();
 await page.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
 await expect(page.getByRole('heading',{name:'4 soru bulundu'})).toBeVisible();
 await page.getByRole('button',{name:'Soruları hazırla'}).click();
 await page.getByRole('button',{name:'Deneme başlat'}).click();
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click();
 await expect(page.getByRole('button',{name:'Çöz sekmesi',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.getByLabel('Yarıda kalanlar')).toContainText(/metin|Devam et/i);
 await expect(page.locator('.solve-ongoing-item')).toBeVisible();
});
