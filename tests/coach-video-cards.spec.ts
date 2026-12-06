import {test,expect} from '@playwright/test';
import {chooseRole} from './helpers';

test('Koç video görevinde sitede oynat önizlemesi görünür',async({page})=>{
 await page.goto('./');
 await chooseRole(page,'coach');
 await page.route('https://www.youtube.com/oembed**',async route=>{
  await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({title:'Otomatik Fonksiyon Videosu',author_name:'Demo Hoca',thumbnail_url:'https://i.ytimg.com/vi/abcDEF12345/hqdefault.jpg'})});
 });
 await page.route('https://i.ytimg.com/**',route=>route.fulfill({status:200,contentType:'image/jpeg',body:Buffer.from([0xff,0xd8,0xff,0xd9])}));
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();
 await page.getByLabel('Koç adı').fill('Deneme Koçu');
 await page.getByRole('button',{name:'Devam',exact:true}).click();
 await page.getByRole('button',{name:'Video ders ekle',exact:true}).click();
 await page.getByLabel('YouTube bağlantısı').fill('https://youtu.be/abcDEF12345');
 await expect(page.getByLabel('Video başlığı').or(page.getByLabel('Başlık',{exact:true}))).toHaveValue(/Otomatik Fonksiyon Videosu|Video ders/);
 await expect(page.getByRole('button',{name:/videosunu sitede oynat/})).toBeVisible();
});
