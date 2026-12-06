import {test,expect} from '@playwright/test';
import {chooseRole} from './helpers';

test('Koç program sihirbazı 3 adım ve hatırlanan koç adı',async({page})=>{
 await page.goto('./');
 await chooseRole(page,'coach');
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();
 const wizard=page.getByLabel('Program sihirbazı');
 await expect(wizard).toBeVisible();
 await expect(wizard.getByRole('button',{name:/Öğrenci & tarih/})).toHaveAttribute('aria-current','step');
 await page.getByLabel('Koç adı').fill('Kalıcı Koç');
 await page.getByLabel('Öğrenci adı').fill('Ada');
 await wizard.getByRole('button',{name:'Devam',exact:true}).click();
 await expect(wizard.getByRole('button',{name:/Görevler & materyaller/})).toHaveAttribute('aria-current','step');
 await expect(page.locator('.wizard-day-card')).toHaveCount(7);
 await page.getByRole('button',{name:'Bu güne görev ekle'}).first().click();
 await page.getByLabel('Ders',{exact:true}).fill('Fizik');
 await page.getByLabel('Başlık',{exact:true}).fill('Kinematik');
 await wizard.getByRole('button',{name:'Devam',exact:true}).click();
 await expect(wizard.getByRole('button',{name:/Önizle & paylaş/})).toHaveAttribute('aria-current','step');
 await expect(page.getByRole('link',{name:'WhatsApp ile paylaş'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Yeni haftalık program'})).toBeVisible();
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();
 await expect(page.getByLabel('Koç adı')).toHaveValue('Kalıcı Koç');
});
