import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Bugün hero kompakt Pomodoro ve kronometre kaydeder',async({page})=>{
 await enterStudent(page);
 const hero=page.getByRole('region',{name:'Bugün odak kartı'});
 await expect(hero).toBeVisible();
 await expect(hero).toHaveClass(/is-compact/);
 await expect(hero.getByRole('heading',{level:1})).toContainText(/netleş|adım/i);
 const console=page.getByLabel('Odak kronometresi');
 await expect(console.getByRole('tab',{name:/Pomodoro/})).toHaveAttribute('aria-selected','true');
 await console.getByRole('tab',{name:/Kronometre/}).click();
 await console.getByRole('button',{name:/Etiket|Konu|Soru|Deneme|Tekrar/}).first().click();
 const option=page.getByRole('option').first();
 if(await option.isVisible().catch(()=>false))await option.click();
 await console.getByRole('button',{name:'Başlat'}).click();
 await expect(hero).toHaveClass(/is-running/);
 await expect(console.getByRole('button',{name:'Duraklat'})).toBeVisible();
 await page.waitForTimeout(1100);
 await console.getByRole('button',{name:'✓'}).click();
 await expect(console.getByRole('status')).toContainText(/çalışması kaydedildi/);
 await expect(page.locator('.goal-card')).toContainText(/odak|etkin çalışma|çalışma/i);
});

test('Pomodoro süre chip seçimi hedefi günceller',async({page})=>{
 await enterStudent(page);
 const console=page.getByLabel('Odak kronometresi');
 await console.getByRole('button',{name:'Pomodoro süresi'}).click();
 await console.getByRole('button',{name:'50/10',exact:true}).click();
 await expect(console.locator('.focus-display')).toHaveText('50:00');
});
