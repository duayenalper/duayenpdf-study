import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Top App Bar shows offline badge and icon-only settings',async({page})=>{
 await enterStudent(page);
 await expect(page.getByRole('status',{name:/Cihazında güvende|Hazırlanıyor/})).toBeVisible();
 await expect(page.getByRole('button',{name:'Ayarlar'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Ayarlar'})).not.toContainText('Ayarlar');
 await page.getByRole('button',{name:'Ayarlar'}).click();
 await expect(page.getByRole('button',{name:'Profil sekmesi',exact:true})).toHaveAttribute('aria-current','page');
 await expect(page.getByRole('heading',{name:'Profil'})).toBeVisible();
});
