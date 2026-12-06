import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Top App Bar shows icon-only settings; offline status in Profil on mobile',async({page})=>{
 await enterStudent(page);
 await expect(page.getByRole('button',{name:'Ayarlar'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Ayarlar'})).not.toContainText('Ayarlar');
 // Mobilde rozet header'da yok; Profil > Çevrimdışı kullanım'da durum var
 await page.getByRole('button',{name:'Ayarlar'}).click();
 await expect(page.getByRole('button',{name:'Profil sekmesi',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.getByRole('heading',{name:'Profil'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Çevrimdışı kullanım'})).toBeVisible();
 await expect(page.getByText(/Uygulama çevrimdışı hazır|Uygulama hazırlanıyor/)).toBeVisible();
});
