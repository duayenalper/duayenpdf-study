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
 await page.getByRole('button',{name:'Ödev',exact:true}).first().click();
 await page.getByLabel('Ders',{exact:true}).fill('Fizik');
 await page.getByLabel('Başlık',{exact:true}).fill('Kinematik');
 await wizard.getByRole('button',{name:'Devam',exact:true}).click();
 await expect(wizard.getByRole('button',{name:/Önizle & paylaş/})).toHaveAttribute('aria-current','step');
 await expect(page.getByRole('button',{name:'Programı indir',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'WhatsApp için indir + metni kopyala'})).toBeVisible();
 await expect(page.getByRole('link',{name:'WhatsApp ile paylaş'})).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'Yeni haftalık program'})).toBeVisible();
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();
 await expect(page.getByLabel('Koç adı')).toHaveValue('Kalıcı Koç');
});

test('Koç programı indirir; öğrenci yükleyince görevler gelir',async({page})=>{
 await page.goto('./');
 await chooseRole(page,'coach');
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();
 await page.getByLabel('Koç adı').fill('Paylaşım Koçu');
 await page.getByLabel('Program adı').fill('İndirme testi');
 await page.getByRole('button',{name:'Devam',exact:true}).click();
 await page.getByRole('button',{name:'Ödev ekle',exact:true}).click();
 await page.getByLabel('Ders',{exact:true}).fill('Matematik');
 await page.getByLabel('Başlık',{exact:true}).fill('Limit özeti');
 await page.getByLabel('Hedef süre (dk)').fill('25');
 await page.getByRole('button',{name:'Video ders ekle',exact:true}).click();
 const videoCard=page.locator('.plan-task').filter({has:page.getByLabel('YouTube bağlantısı')});
 // Only paste URL — no manual ders/başlık/hoca required to download.
 await videoCard.getByLabel('YouTube bağlantısı').fill('https://youtu.be/abcDEF12345');
 await page.getByRole('button',{name:'Devam',exact:true}).click();
 await expect(page.getByRole('button',{name:'Programı indir',exact:true})).toBeEnabled();
 const dl=page.waitForEvent('download');
 await page.getByRole('button',{name:'Programı indir',exact:true}).click();
 const download=await dl;
 expect(download.suggestedFilename()).toMatch(/\.duayenplan$/i);
 const path=await download.path();
 expect(path).toBeTruthy();
 await expect(page.locator('.plan-hint[role="status"]').first()).toContainText(/indirildi/i);

 await chooseRole(page,'student');
 await page.getByRole('button',{name:'Plan sekmesi',exact:true}).click();
 await page.locator('summary').filter({hasText:'Program ekle'}).click();
 await page.getByLabel('Koçumun programını yükle').setInputFiles(path!);
 await page.getByRole('button',{name:'Programı yükle',exact:true}).click();
 await expect(page.getByRole('button',{name:'Programı yükle',exact:true})).toHaveCount(0);
 await expect(page.getByRole('heading',{name:'İndirme testi'})).toBeVisible();
 await expect(page.locator('.task-book summary').filter({hasText:'Limit özeti'})).toBeVisible();
 await page.locator('.task-book summary').filter({hasText:'Video ders'}).click();
 await expect(page.locator('.task-book').getByText(/öğrenci oynatması kapalı/)).toBeVisible();
 await page.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();
 await expect(page.locator('.today-plan')).toContainText('İndirme testi');
 await expect(page.locator('.hero')).toContainText('Limit özeti');
 await expect(page.locator('.today-plan')).not.toContainText('Video ders');
});
