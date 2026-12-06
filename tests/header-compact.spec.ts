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

test('header kontrolleri 32px hizalı kaydırmalı tema switch',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await enterStudent(page);
 const header=page.locator('header.top-app-bar');
 const role=header.getByRole('button',{name:/rolünü değiştir/});
 const theme=header.getByRole('button',{name:/temasına geç/});
 const settings=header.getByRole('button',{name:'Ayarlar'});
 const roleBox=await role.boundingBox();
 const themeBox=await theme.boundingBox();
 const settingsBox=await settings.boundingBox();
 expect(roleBox&&themeBox&&settingsBox).toBeTruthy();
 if(roleBox&&themeBox&&settingsBox){
  expect(Math.round(roleBox.height)).toBe(32);
  expect(Math.round(themeBox.height)).toBe(32);
  expect(Math.round(themeBox.width)).toBe(54);
  expect(Math.round(settingsBox.height)).toBe(32);
  expect(Math.round(settingsBox.width)).toBe(32);
  expect(Math.abs(roleBox.y-themeBox.y)).toBeLessThan(3);
  expect(Math.abs(themeBox.y-settingsBox.y)).toBeLessThan(3);
  expect(settingsBox.x+settingsBox.width).toBeLessThanOrEqual((await header.boundingBox())!.x+(await header.boundingBox())!.width+1);
 }
 await expect(theme).toHaveClass(/theme-toggle/);
 await expect(theme).not.toHaveClass(/is-night/);
 await expect(theme.locator('.theme-toggle-thumb')).toBeVisible();
 await expect(theme.locator('svg')).toHaveCount(3);
 await expect(theme).not.toContainText(/☀️|🌙/);
});

test('360px header logo + 3 kontrol taşmadan sığar',async({page})=>{
 await page.setViewportSize({width:360,height:800});
 await enterStudent(page);
 const header=page.locator('header.top-app-bar');
 const brand=header.locator('.brand-lockup');
 const actions=header.locator('.header-actions');
 const h=await header.boundingBox();
 const b=await brand.boundingBox();
 const a=await actions.boundingBox();
 expect(h&&b&&a).toBeTruthy();
 if(h&&b&&a){
  expect(b.x+b.width).toBeLessThanOrEqual(a.x+2);
  expect(a.x+a.width).toBeLessThanOrEqual(h.x+h.width+1);
  expect(h.height).toBeLessThan(56);
 }
});

test('masaüstünde offline rozet görünür',async({page})=>{
 await page.setViewportSize({width:1280,height:900});
 await enterStudent(page);
 await expect(page.locator('header .offline-badge')).toBeVisible();
 const theme=page.locator('header .theme-toggle');
 const box=await theme.boundingBox();
 expect(Math.round(box?.height??0)).toBe(32);
 expect(Math.round(box?.width??0)).toBe(54);
});
