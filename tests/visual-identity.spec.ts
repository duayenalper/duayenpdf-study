import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Atelier kimliği yüklenir ve Klasik’e geri alınabilir',async({page})=>{
 await enterStudent(page);
 await expect(page.locator('html')).toHaveAttribute('data-visual','atelier');
 await expect(page.getByText('Sade. Yerel. Net.')).toBeVisible();
 await expect(page.getByRole('heading',{name:/Bugün netleş/})).toBeVisible();
 await page.getByRole('button',{name:'Profil sekmesi',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Görsel kimlik'})).toBeVisible();
 await page.getByRole('button',{name:/Klasik/}).click();
 await page.getByRole('navigation',{name:'Öğrenci menüsü'}).waitFor();
 await expect(page.locator('html')).toHaveAttribute('data-visual','legacy');
 await expect(page.getByText('Öğrenmenin yeni nesli')).toBeVisible();
 await page.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();
 await expect(page.getByRole('heading',{name:/adım ileri/})).toBeVisible();
});

test('ilk girişte rol sorulur ve ana ekranda rol anahtarı yoktur',async({page})=>{
 await page.goto('./');
 await expect(page.getByRole('heading',{name:'Nasıl kullanacaksın?'})).toBeVisible();
 await expect(page.getByRole('navigation',{name:'Öğrenci menüsü'})).toHaveCount(0);
 await page.getByRole('button',{name:'Öğrenci',exact:true}).click();
 await expect(page.getByRole('navigation',{name:'Öğrenci menüsü'})).toBeVisible();
 await expect(page.getByRole('heading',{name:/Bugün netleş/})).toBeVisible();
 await expect(page.locator('.role-switch')).toHaveCount(0);
 await page.getByRole('button',{name:'Profil sekmesi',exact:true}).click();
 await expect(page.locator('.role-switch')).toBeVisible();
});
