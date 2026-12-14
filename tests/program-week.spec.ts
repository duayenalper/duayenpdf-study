import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Plan sekmesi haftalık şerit ve kendi plan şablonu',async({page})=>{
 await enterStudent(page);
 await page.getByRole('button',{name:'Plan sekmesi',exact:true}).click();
 await page.getByText('Program ekle',{exact:true}).click();
 await expect(page.getByLabel('Koçumun programını yükle')).toBeVisible();
 await expect(page.locator('.plan-drop')).toContainText(/Dosya seç veya buraya sürükle/i);
 await page.getByRole('button',{name:'Kendi haftalık planını oluştur'}).click();
 await page.getByLabel('Program şablonu').selectOption('lgs');
 await page.getByRole('button',{name:'Planı oluştur'}).click();
 await expect(page.getByRole('tablist',{name:'Haftalık görünüm'})).toBeVisible();
 await expect(page.getByRole('tab',{name:/Pzt/})).toBeVisible();
 await expect(page.getByRole('heading',{name:'LGS düzenli çalışma'})).toBeVisible();
 const tabs=page.getByRole('tablist',{name:'Haftalık görünüm'}).getByRole('tab');
 await expect(tabs).toHaveCount(7);
 await tabs.nth(2).click();
 await expect(tabs.nth(2)).toHaveAttribute('aria-selected','true');
 await page.getByLabel('Görev görünümü').selectOption('week');
 await expect(page.getByRole('heading',{name:'Bu haftanın görevleri'})).toBeVisible();
});
