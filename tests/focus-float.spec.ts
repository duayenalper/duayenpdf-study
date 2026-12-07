import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('aktif sayaç Çöz sekmesinde yüzer ve sekme başlığına yazılır',async({page})=>{
 await enterStudent(page);
 const desk=page.getByLabel('Odak kronometresi');
 // Chronometer already running on entry.
 await expect(page.getByRole('region',{name:'Bugün odak kartı'})).toHaveClass(/is-running/);
 await expect(desk.getByRole('tab',{name:/Kronometre/})).toHaveAttribute('aria-selected','true');
 await page.waitForTimeout(400);
 await expect.poll(()=>page.title()).toMatch(/^\(\d+:\d{2}\) Duayen pdf$/);
 await page.getByRole('button',{name:'Çöz sekmesi',exact:true}).click();
 await expect(page.getByRole('heading',{level:1,name:'Çöz'})).toBeVisible();
 const pill=page.locator('.focus-float');
 await expect(pill).toBeVisible();
 await expect(pill).toHaveClass(/is-running/);
 await expect(pill.locator('.focus-float-time')).toHaveText(/\d+:\d{2}/);
 await expect(pill.locator('.focus-float-time')).not.toContainText('⏱');
 await expect(pill.getByRole('button',{name:'Duraklat'})).toBeVisible();
 await expect(pill.locator('.focus-media-btn')).toHaveCount(2);
 await pill.getByRole('button',{name:'Duraklat'}).click();
 await expect(pill.getByRole('button',{name:'Başlat'})).toBeVisible();
 await expect(pill).not.toHaveClass(/is-running/);
 await expect.poll(()=>page.title()).toMatch(/^\(\d+:\d{2}\) Duayen pdf$/);
 await page.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();
 await expect(page.getByLabel('Odak kronometresi')).toBeVisible();
 await expect(pill).toHaveCount(0);
});

test('odak yüzen pil deneme optiğinin üstünü kapatmaz',async({page})=>{
 await enterStudent(page);
 await expect(page.locator('.focus-float')).toHaveCount(0);
 await page.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
 await page.getByRole('heading',{name:'4 soru bulundu',exact:true}).waitFor({timeout:45000});
 await page.getByRole('button',{name:'Soruları hazırla',exact:true}).click();
 await page.getByRole('button',{name:'Deneme başlat',exact:true}).click({timeout:45000});
 await expect(page.getByRole('radiogroup',{name:'Optik cevap'})).toBeVisible();
 // Timer keeps running in the background, but the float must not cover optical.
 await expect(page.locator('.focus-float')).toHaveCount(0);
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await expect(page.getByRole('radio',{name:'A',exact:true})).toHaveAttribute('aria-checked','true');
});
