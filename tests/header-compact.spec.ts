import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('mobil üst çubuk tek satır; offline rozet gizli',async({page})=>{
 await page.setViewportSize({width:375,height:812});
 await enterStudent(page);
 const header=page.locator('header.top-app-bar');
 await expect(header).toBeVisible();
 const wrap=await header.evaluate(el=>getComputedStyle(el).flexWrap);
 expect(wrap).toBe('nowrap');
 const actions=header.locator('.header-actions');
 await expect(actions).toHaveCSS('flex-wrap','nowrap');
 await expect(header.getByRole('status',{name:/Cihazında güvende|Hazırlanıyor/})).toBeHidden();
 await expect(header.getByRole('button',{name:/rolünü değiştir/})).toBeVisible();
 await expect(header.getByRole('button',{name:/temasına geç/})).toBeVisible();
 await expect(header.getByRole('button',{name:'Ayarlar'})).toBeVisible();
 const box=await header.boundingBox();
 expect(box?.height??99).toBeLessThan(64);
});

test('masaüstünde offline rozet görünür',async({page})=>{
 await page.setViewportSize({width:1280,height:900});
 await enterStudent(page);
 await expect(page.locator('header .offline-badge')).toBeVisible();
});
