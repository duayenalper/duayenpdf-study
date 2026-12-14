import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('açık tema yüklenir ve gece temasına geçilir',async({page})=>{
 await enterStudent(page);
 await expect(page.locator('html')).toHaveAttribute('data-visual','light');
 await page.getByLabel('Bugün sekmesi').click()
 await expect(page.getByRole('heading',{name:/^Bugün$/})).toBeVisible();
 if(!await page.locator('.profile-list').isVisible())await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.getByText('Görünüm',{exact:true}).click()
 await page.getByRole('button',{name:'Koyu',exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('data-visual','night');
 if(!await page.locator('.profile-list').isVisible())await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.getByText('Görünüm',{exact:true}).click()
 await page.getByRole('button',{name:'Açık',exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('data-visual','light');
 await page.getByLabel('Bugün sekmesi').click()
 await expect(page.getByRole('heading',{name:/^Bugün$/})).toBeVisible();
});

test('gece teması koyu zemin uygular',async({page})=>{
 await enterStudent(page);
 if(!await page.locator('.profile-list').isVisible())await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.getByText('Görünüm',{exact:true}).click()
 await page.getByRole('button',{name:'Koyu',exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('data-visual','night');
 await expect(page.locator('html')).toHaveCSS('color-scheme','dark');
 const bg=await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
 expect(bg.toLowerCase()).toBe('#0f172a');
 const surface=await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--surface').trim());
 expect(surface.toLowerCase()).toBe('#1e293b');
 await page.getByLabel('Bugün sekmesi').click()
 await expect(page.getByRole('heading',{name:/^Bugün$/})).toBeVisible();
});

test('ilk girişte doğrudan Bugün açılır, rol Profil içindedir',async({page})=>{
 await enterStudent(page)
 await expect(page.getByRole('dialog')).toHaveCount(0)
 await expect(page.getByRole('heading',{name:'Bugün'})).toBeVisible()
 await expect(page.locator('.role-switch')).toHaveCount(0)
 await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.getByText('Koç modu',{exact:true}).click()
 await expect(page.locator('.role-switch')).toBeVisible()
})

test('Plus Jakarta Sans arayüz fontu yüklenir',async({page})=>{
 await enterStudent(page);
 const family=await page.evaluate(()=>getComputedStyle(document.body).fontFamily);
 expect(family.toLowerCase()).toContain('plus jakarta sans');
});
