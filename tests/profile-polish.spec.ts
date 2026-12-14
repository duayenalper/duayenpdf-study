import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Profil OCR fayda kartı, alan seçimi ve yedek hatırlatıcı',async({page})=>{
 await enterStudent(page);
 await page.getByRole('button',{name:'Ayarlar',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Görsel kimlik'})).toHaveCount(0);
 await page.getByText('Çevrimdışı kullanım',{exact:true}).click();
 await page.getByText('Hedefim',{exact:true}).click();
 await page.locator('summary').filter({hasText:'Verilerim'}).click();
 const ocr=page.getByLabel('Türkçe OCR paketi');
 await expect(ocr).toContainText('PDF’lerdeki metinleri ve konuları otomatik tanımak için bir kez indir (46.7 MB)');
 await expect(page.getByRole('button',{name:'Türkçe OCR paketini indir'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Alan / hedef'})).toBeVisible();
 await expect(page.getByRole('button',{name:'YKS',exact:true})).toBeVisible();
 await expect(page.getByText('Henüz bu cihazda yedek indirmedin.')).toBeVisible();
 const dl=page.waitForEvent('download');
 await page.getByRole('button',{name:'Tek tıkla yedekle'}).click();
 expect((await dl).suggestedFilename()).toBe('kisisel-yedek.json');
 await expect(page.getByText('Son yedek: bugün')).toBeVisible();
});
