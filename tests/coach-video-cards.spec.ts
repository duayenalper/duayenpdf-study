import {test,expect} from '@playwright/test';
import {chooseRole} from './helpers';

test('Koç bağlantıyı başlıksız paylaşabilir ve başlığı yalnız açık eylemle getirir',async({page,context,baseURL})=>{
 const external:string[]=[];
 const origin=new URL(baseURL!).origin;
 context.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)external.push(r.url())});
 await context.route(/^https:\/\/(?!127\.0\.0\.1)/,async route=>{
  if(route.request().url().startsWith('https://www.youtube.com/oembed?')){
   await route.fulfill({json:{title:'<b>Fonksiyon videosu</b>',author_name:'Demo Hoca',thumbnail_url:'https://i.ytimg.com/unused.jpg'}});
  }else await route.abort();
 });
 await page.goto('./');
 await chooseRole(page,'coach');
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();
 await page.getByLabel('Koç adı').fill('Deneme Koçu');
 await page.getByRole('button',{name:'Devam',exact:true}).click();
 await page.getByRole('button',{name:'Video ders ekle',exact:true}).click();
 const link=page.getByLabel('YouTube bağlantısı');
 await link.fill('https://youtu.be/abcDEF12345');
 await link.press('Tab');
 await page.getByRole('button',{name:'Devam',exact:true}).click();
 await expect(page.getByRole('button',{name:'Programı indir',exact:true})).toBeEnabled();
 const dl=page.waitForEvent('download');
 await page.getByRole('button',{name:'Programı indir',exact:true}).click();
 expect((await dl).suggestedFilename()).toMatch(/\.duayenplan$/i);
 expect(external).toEqual([]);

 await page.getByRole('button',{name:'Görevlere dön'}).click();
 await page.getByText('İsteğe bağlı alanlar',{exact:true}).click();
 await page.getByLabel('Hoca veya kanal').fill('Elle yazılan hoca');
 await page.getByRole('button',{name:'Başlığı getir',exact:true}).click();
 await expect(page.getByLabel('Başlık',{exact:true})).toHaveValue('<b>Fonksiyon videosu</b>');
 await expect(page.getByLabel('Hoca veya kanal')).toHaveValue('Elle yazılan hoca');
 expect(external).toEqual(['https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DabcDEF12345']);
});

test('Koç önizlemesindeki oynatıcı yalnız tıklanan geçerli kimliği açar ve kapanınca kaldırılır',async({page,context,baseURL})=>{
 const external:string[]=[];
 const origin=new URL(baseURL!).origin;
 context.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==origin)external.push(r.url())});
 await context.route(/^https:\/\/(?!127\.0\.0\.1)/,route=>route.fulfill({status:200,contentType:'text/html',body:'Sentetik oynatıcı'}));
 // This isolated preview mocks both the provider and the network availability signal.
 await page.addInitScript(()=>Object.defineProperty(navigator,'onLine',{configurable:true,value:true}));
 await page.goto('./');
 await chooseRole(page,'coach');
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();
 await page.getByRole('button',{name:'Devam',exact:true}).click();
 await page.getByRole('button',{name:'Video ders ekle',exact:true}).click();
 const link=page.getByLabel('YouTube bağlantısı');
 const play=page.getByRole('button',{name:/İnternetle oynat/});
 await link.fill('https://www.youtube.com/results?search_query=gecersiz');
 await link.press('Tab');
 await expect(play).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Başlığı getir'})).toHaveCount(0);
 expect(external).toEqual([]);
 await link.fill('https://youtu.be/abcDEF12345');
 await expect(play).toBeVisible();
 expect(external).toEqual([]);
 const embed='https://www.youtube-nocookie.com/embed/abcDEF12345?rel=0&modestbranding=1&playsinline=1';
 await Promise.all([context.waitForEvent('request',r=>r.url()===embed),play.click()]);
 await expect(page.locator('.youtube-embed iframe')).toHaveAttribute('src',embed);
 await page.getByRole('button',{name:'Oynatıcıyı kapat'}).press('Enter');
 await expect(page.locator('.youtube-embed iframe')).toHaveCount(0);
 await expect(play).toBeFocused();
 expect(external).toEqual([embed]);
 console.log('Isolated player request:',embed);
});
