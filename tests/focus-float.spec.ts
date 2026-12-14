import {test,expect} from '@playwright/test';
import {singlePdf,enterStudent} from './helpers';

test('aktif sayaç Defterim açıkken arka planda kalır ve sekme başlığına yazılır',async({page})=>{
 await enterStudent(page);
 await expect(page.locator(".focus-hero")).toHaveCount(0);
 await page.getByRole('button',{name:'Odak',exact:true}).click();
 await page.getByLabel('Odak kronometresi').getByRole('button',{name:'Başlat',exact:true}).click();
 const desk=page.getByLabel('Odak kronometresi');

 await expect(page.getByRole('region',{name:'Bugün odak kartı'})).toHaveClass(/is-running/);
 await expect(desk.getByRole('tab',{name:/Kronometre/})).toHaveAttribute('aria-selected','true');
 await page.waitForTimeout(400);
 await expect.poll(()=>page.title()).toMatch(/^\(\d+:\d{2}\) Duayen Study$/);
 await page.getByRole('button',{name:'Defterim sekmesi',exact:true}).click();
 await expect(page.getByRole('heading',{level:1,name:'Defterim'})).toBeVisible();
 const trigger=page.getByRole('button',{name:'Odak',exact:true});
 await expect(page.locator('.focus-float')).toHaveCount(0);
 await expect(trigger).toBeHidden();await page.getByLabel('Bugün sekmesi').click();
 await expect(trigger).toHaveText(/\d+:\d{2}/);
 await trigger.click();
 await desk.getByRole('button',{name:'Duraklat'}).click();
 await expect(desk.getByRole('button',{name:'Başlat'})).toBeVisible();
 await page.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();
 await expect(desk).toHaveCount(0);
 await trigger.click();
 await expect(desk.getByRole('button',{name:'Başlat'})).toBeVisible();
});

test('odak yüzen pil deneme optiğinin üstünü kapatmaz',async({page})=>{
 await enterStudent(page);
 await expect(page.locator(".focus-hero")).toHaveCount(0);
 await page.getByRole('button',{name:'Odak',exact:true}).click();
 await page.getByLabel('Odak kronometresi').getByRole('button',{name:'Başlat',exact:true}).click();
 await expect(page.locator('.focus-float')).toHaveCount(0);
 await page.getByText('Küçült',{exact:true}).click();
 await singlePdf(page);
 await page.getByRole('heading',{name:'4 soru bulundu',exact:true}).waitFor({timeout:45000});
 await page.getByRole('button',{name:'Deneme başlat',exact:true}).click({timeout:45000});
 await expect(page.getByRole('radiogroup',{name:'Optik cevap'})).toBeVisible();
 // Timer keeps running in the background, but the float must not cover optical.
 await expect(page.locator('.focus-float')).toHaveCount(0);
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await expect(page.getByRole('radio',{name:'A',exact:true})).toHaveAttribute('aria-checked','true');
});
