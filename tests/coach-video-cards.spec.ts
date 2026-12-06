import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Video bağlantısı önizleme kartı ve görev tarihi kart içinde',async({page})=>{
 await enterStudent(page);
 await page.route('https://www.youtube.com/oembed**',async route=>{
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({title:'Otomatik Fonksiyon Videosu',author_name:'Demo Hoca',thumbnail_url:'https://i.ytimg.com/vi/abcDEF12345/hqdefault.jpg'})});
 });
 await page.route('https://i.ytimg.com/**',route=>route.fulfill({status:200,contentType:'image/jpeg',body:Buffer.from([0xff,0xd8,0xff,0xd9])}));
 await page.getByRole('button',{name:'Gelişim sekmesi',exact:true}).click();
 await page.getByRole('button',{name:'Videolar bölümü',exact:true}).click();
 await page.getByRole('button',{name:'Video bağlantısı ekle'}).click();
 await page.getByLabel('Video dersi').fill('Matematik');
 await page.getByLabel('Video konusu').fill('Fonksiyonlar');
 await page.getByLabel('YouTube video bağlantısı').fill('https://youtu.be/abcDEF12345');
 await expect(page.locator('.video-preview-card')).toBeVisible();
 await expect(page.getByLabel('Video başlığı')).toHaveValue('Otomatik Fonksiyon Videosu');
 await expect(page.getByLabel('Hoca veya kanal')).toHaveValue('Demo Hoca');
 await page.getByRole('button',{name:'Video kaydet'}).click();
 const card=page.locator('.video-result-card').first();
 await expect(card.getByRole('heading',{name:'Otomatik Fonksiyon Videosu'})).toBeVisible();
 await expect(card.getByLabel('Video görevi tarihi')).toBeVisible();
 await expect(page.locator('.video-panel > label',{hasText:'Video görevi tarihi'})).toHaveCount(0);
});
