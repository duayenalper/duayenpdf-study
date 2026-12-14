import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';
for(const width of [320,390,1280])test('Logo ve profil tek satır · '+width,async({page})=>{
 await page.setViewportSize({width,height:844})
 await enterStudent(page)
 const header=page.locator('header.top-app-bar')
 await expect(header.getByRole('button')).toHaveCount(1)
 await expect(header.getByLabel('Ayarlar')).toBeVisible()
 const [brand,button]=await Promise.all([header.locator('.brand').boundingBox(),header.getByLabel('Ayarlar').boundingBox()])
 expect(brand!.x+brand!.width).toBeLessThan(button!.x)
 expect(button!.x+button!.width).toBeLessThanOrEqual(width)
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
})
