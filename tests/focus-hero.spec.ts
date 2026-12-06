import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Bugün hero Pomodoro ve serbest kronometre kaydeder',async({page})=>{
 await enterStudent(page);
 const hero=page.getByRole('region',{name:'Bugün odak kartı'});
 await expect(hero).toBeVisible();
 await expect(hero.getByRole('heading',{level:1})).toContainText(/netleş|adım/i);
 const console=page.getByLabel('Odak kronometresi');
 await expect(console.getByRole('tab',{name:/Pomodoro/})).toHaveAttribute('aria-selected','true');
 await console.getByRole('tab',{name:/Serbest/}).click();
 await console.getByRole('button',{name:'Fizik',exact:true}).click();
 await expect(console.getByRole('button',{name:'Fizik',exact:true})).toHaveAttribute('aria-pressed','true');
 await console.getByRole('button',{name:'Başlat'}).click();
 await expect(hero).toHaveClass(/is-running/);
 await expect(console.getByRole('button',{name:'Duraklat'})).toBeVisible();
 await page.waitForTimeout(1100);
 await console.getByRole('button',{name:'Bitir ve kaydet'}).click();
 await expect(console.getByRole('status')).toContainText(/Fizik çalışması kaydedildi/);
 await expect(page.locator('.goal-card')).toContainText(/odak|etkin çalışma/i);
});

test('Pomodoro süre chip seçimi hedefi günceller',async({page})=>{
 await enterStudent(page);
 const console=page.getByLabel('Odak kronometresi');
 await console.getByRole('button',{name:'Pomodoro süresi'}).click();
 await console.getByRole('button',{name:'50/10',exact:true}).click();
 await expect(console.getByRole('tab',{name:/Pomodoro \(50:00\)/})).toBeVisible();
 await expect(console.locator('.focus-display')).toHaveText('50:00');
});
