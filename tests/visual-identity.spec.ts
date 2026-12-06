import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Atelier kimliği yüklenir ve Klasik’e geri alınabilir',async({page})=>{
 await enterStudent(page);
 await expect(page.locator('html')).toHaveAttribute('data-visual','atelier');
 await expect(page.getByRole('heading',{name:/Bugün netleş/})).toBeVisible();
 await page.getByRole('button',{name:'Profil sekmesi',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Görsel kimlik'})).toBeVisible();
 await page.getByRole('button',{name:/Klasik/}).click();
 await page.getByRole('navigation',{name:'Öğrenci menüsü'}).waitFor();
 await expect(page.locator('html')).toHaveAttribute('data-visual','legacy');
 await page.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();
 await expect(page.getByRole('heading',{name:/adım ileri/})).toBeVisible();
});

test('ilk girişte rol pop-up açılır; Bugün arkada hazırdır',async({page})=>{
 await page.goto('./');
 const dialog=page.getByRole('dialog',{name:'Nasıl kullanacaksın?'});
 await expect(dialog).toBeVisible();
 await expect(page.getByRole('navigation',{name:'Öğrenci menüsü'})).toBeVisible();
 await expect(page.getByRole('heading',{name:/Bugün netleş/})).toBeVisible();
 await dialog.getByRole('button',{name:'Öğrenci',exact:true}).click();
 await expect(dialog).toHaveCount(0);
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
