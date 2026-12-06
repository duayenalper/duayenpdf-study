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
 await expect(console.getByRole('button',{name:/Etiket|▾/})).toHaveCount(0);
 await console.getByRole('tab',{name:/Kronometre/}).click();
 await console.getByRole('button',{name:'Başlat'}).click();
 await expect(hero).toHaveClass(/is-running/);
 await expect(console.getByRole('button',{name:'Duraklat'})).toBeVisible();
 await expect(console.getByRole('button',{name:'Bitir'})).toBeVisible();
 const actions=console.locator('.focus-run-actions');
 await expect(actions).toHaveCSS('flex-wrap','nowrap');
 await page.waitForTimeout(1100);
 await console.getByRole('button',{name:'Bitir'}).click();
 const save=page.getByRole('dialog',{name:'Çalışmayı Kaydet'});
 await expect(save).toBeVisible();
 await expect(save).toContainText(/çalıştın/i);
 await save.getByRole('button',{name:'Kaydet',exact:true}).click();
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
