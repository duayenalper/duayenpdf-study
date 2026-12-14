import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Günlük hedefler yalnızca Profil altında',async({page})=>{
 await enterStudent(page);
 await expect(page.locator('.drop-cards,.today-summary,.kpi-row')).toHaveCount(0);
 await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.locator('summary').filter({hasText:'Hedefim'}).click()
 await page.getByRole('button',{name:'40 soru',exact:true}).click();
 await expect(page.locator('.goal-value')).toContainText('0 / 40');
 await page.getByRole('button',{name:'Özel',exact:true}).click();
 await page.getByRole('spinbutton',{name:'Günlük soru hedefi'}).fill('35');
 await page.locator('.goal-custom').getByRole('button',{name:'Kaydet',exact:true}).click();
 await expect(page.locator('.goal-value')).toContainText('0 / 35');
});
