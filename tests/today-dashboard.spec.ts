import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Bugün hedef çipleri, KPI ve tekrar bilgi chip’i',async({page})=>{
 await enterStudent(page);
 await expect(page.locator('.drop-cards .pick-pdf')).toContainText(/sürükle-bırak/i);
 await page.getByRole('button',{name:'Plan sekmesi',exact:true}).click();
 await expect(page.locator('.kpi-row')).toBeVisible();
 await expect(page.locator('.kpi-row')).toContainText(/cevaplama|doğru|yanlış/i);
 await page.getByRole('button',{name:'40 soru',exact:true}).click();
 await expect(page.locator('.goal-value')).toContainText('0 / 40');
 await page.getByRole('button',{name:'Özel',exact:true}).click();
 await page.getByRole('spinbutton',{name:'Günlük soru hedefi'}).fill('35');
 await page.locator('.goal-custom').getByRole('button',{name:'Kaydet',exact:true}).click();
 await expect(page.locator('.goal-value')).toContainText('0 / 35');
 await page.getByText('Tekrar düzeni',{exact:true}).click();
 await page.getByRole('button',{name:'Aralıklı tekrar bilgisi'}).click();
 await expect(page.locator('#review-info')).toContainText(/1, 3, 7/);
 await expect(page.locator('.daily-empty')).toContainText(/akıllı takvim/i);
});
