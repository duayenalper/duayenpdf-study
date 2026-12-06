import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('açık tema yüklenir ve gece temasına geçilir',async({page})=>{
 await enterStudent(page);
 await expect(page.locator('html')).toHaveAttribute('data-visual','light');
 await expect(page.getByRole('heading',{name:/Bugün netleş/})).toBeVisible();
 await page.getByRole('button',{name:'Gece temasına geç'}).click();
 await expect(page.locator('html')).toHaveAttribute('data-visual','night');
 await page.getByRole('button',{name:'Açık temaya geç'}).click();
 await expect(page.locator('html')).toHaveAttribute('data-visual','light');
 await expect(page.getByRole('heading',{name:/Bugün netleş/})).toBeVisible();
});

test('gece teması koyu zemin uygular',async({page})=>{
 await enterStudent(page);
 await page.getByRole('button',{name:'Gece temasına geç'}).click();
 await expect(page.locator('html')).toHaveAttribute('data-visual','night');
 await expect(page.locator('html')).toHaveCSS('color-scheme','dark');
 const bg=await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--bg').trim());
 expect(bg.toLowerCase()).toBe('#0f172a');
 const surface=await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--surface').trim());
 expect(surface.toLowerCase()).toBe('#1e293b');
 await expect(page.getByRole('heading',{name:/Bugün netleş/})).toBeVisible();
});

test('ilk girişte rol pop-up açılır; Bugün arkada hazırdır',async({page})=>{
 await page.goto('./');
 const dialog=page.getByRole('dialog',{name:'Nasıl kullanacaksın?'});
 await expect(dialog).toBeVisible();
 await expect(page.getByRole('navigation',{name:'Öğrenci menüsü'})).toBeVisible();
 await expect(page.getByRole('heading',{name:/Bugün netleş/})).toBeVisible();
 await dialog.getByRole('button',{name:'Öğrenci',exact:true}).click();
 const track=page.getByRole('dialog',{name:'Neye hazırlanıyorsun?'});
 if(await track.isVisible().catch(()=>false))await track.getByRole('button',{name:'Atla',exact:true}).click();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Öğrenci rolünü değiştir'})).toBeVisible();
 await expect(page.locator('main .role-switch')).toHaveCount(0);
 await page.getByRole('button',{name:'Profil sekmesi',exact:true}).click();
 await expect(page.locator('.role-switch')).toBeVisible();
});

test('Plus Jakarta Sans arayüz fontu yüklenir',async({page})=>{
 await enterStudent(page);
 const family=await page.evaluate(()=>getComputedStyle(document.body).fontFamily);
 expect(family.toLowerCase()).toContain('plus jakarta sans');
});
