import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('aktif sayaç Çöz sekmesinde yüzer ve sekme başlığına yazılır',async({page})=>{
 await enterStudent(page);
 const console=page.getByLabel('Odak kronometresi');
 await console.getByRole('tab',{name:/Kronometre/}).click();
 await console.getByRole('button',{name:'Başlat'}).click();
 await expect(page.getByRole('region',{name:'Bugün odak kartı'})).toHaveClass(/is-running/);
 await page.waitForTimeout(400);
 await expect.poll(()=>page.title()).toMatch(/^\(\d+:\d{2}\) Duayen pdf$/);
 await page.getByRole('button',{name:'Çöz sekmesi',exact:true}).click();
 await expect(page.getByRole('heading',{level:1,name:'Çöz'})).toBeVisible();
 const pill=page.locator('.focus-float');
 await expect(pill).toBeVisible();
 await expect(pill).toContainText(/⏱/);
 await expect(pill.getByRole('button',{name:'Duraklat'})).toBeVisible();
 await pill.getByRole('button',{name:'Duraklat'}).click();
 await expect(pill.getByRole('button',{name:'Devam Et'})).toBeVisible();
 await expect.poll(()=>page.title()).toMatch(/^\(\d+:\d{2}\) Duayen pdf$/);
 await page.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();
 await expect(page.getByLabel('Odak kronometresi')).toBeVisible();
 await expect(pill).toHaveCount(0);
});
