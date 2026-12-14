import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Bugün hero medya kontrolleri, isteğe bağlı kronometre ve kaydet modalı',async({page})=>{
 await enterStudent(page);
 await expect(page.locator(".focus-hero")).toHaveCount(0);
 await page.getByRole('button',{name:'Odak',exact:true}).click();
 await page.getByLabel('Odak kronometresi').getByRole('button',{name:'Başlat',exact:true}).click();
 const hero=page.getByRole('region',{name:'Bugün odak kartı'});
 await expect(hero).toBeVisible();
 await expect(hero).toHaveClass(/is-media/);
 await expect(hero.getByRole('heading',{level:1})).toContainText(/Odak/i);
 await expect(page.getByText("Örnek soruları dene")).toBeVisible();
 await expect(hero.getByLabel('Bugünkü süre özeti')).toContainText(/dk ·/);
 await expect(hero.getByText(/çalışıldı/)).toHaveCount(0);

 const top=hero.locator('.focus-hero-top');
 await expect(top).toHaveCSS('display','flex');
 const topBox=await top.boundingBox();
 const h1Box=await hero.getByRole('heading',{level:1}).boundingBox();
 const badgeBox=await hero.getByLabel('Bugünkü süre özeti').boundingBox();
 expect(topBox&&h1Box&&badgeBox).toBeTruthy();
 if(topBox&&h1Box&&badgeBox){
  expect(Math.abs(h1Box.y-badgeBox.y)).toBeLessThan(12);
  expect(badgeBox.x).toBeGreaterThan(h1Box.x);
 }

 const desk=page.getByLabel('Odak kronometresi');
 await expect(desk.getByRole('tab',{name:/Kronometre/})).toHaveAttribute('aria-selected','true');
 await expect(desk.getByRole('tab',{name:/Pomodoro/})).toHaveAttribute('aria-selected','false');

 await expect(hero).toHaveClass(/is-running/);
 await expect(desk.getByRole('button',{name:'Duraklat'})).toBeVisible();
 await expect(desk.getByRole('button',{name:'Durdur ve kaydet'})).toBeVisible();
 await expect(desk.locator('.focus-media-controls')).toHaveCSS('flex-wrap','nowrap');
 const stage=desk.locator('.focus-stage');
 await expect(stage).toHaveCSS('flex-wrap','nowrap');
 await expect(stage).toHaveCSS('align-items','center');
 await page.waitForTimeout(1100);
 await desk.getByRole('button',{name:'Durdur ve kaydet'}).click();
 const save=page.getByRole('dialog',{name:'Çalışmayı Kaydet'});
 await expect(save).toBeVisible();
 await save.getByRole('button',{name:'Kaydet',exact:true}).click();
 await expect(desk.getByRole('status')).toContainText(/çalışması kaydedildi/);
 const history=page.getByRole('region',{name:'Çalışma kayıtları'});
 await expect(history).toBeVisible();
 await expect(history.locator('.focus-history-label').first()).toBeVisible();
 await expect(history.locator('.focus-history-meta').first()).toContainText(/Kronometre · \d+ dk/);
});

test('Pomodoro süre chip seçimi hedefi günceller',async({page})=>{
 await enterStudent(page);
 await expect(page.locator(".focus-hero")).toHaveCount(0);
 await page.getByRole('button',{name:'Odak',exact:true}).click();
 await page.getByLabel('Odak kronometresi').getByRole('button',{name:'Başlat',exact:true}).click();
 const desk=page.getByLabel('Odak kronometresi');
 // Running chronometer locks mode until the session is saved.
 await expect(desk.getByRole('button',{name:'Duraklat'})).toBeVisible();
 await page.waitForTimeout(1100);
 await desk.getByRole('button',{name:'Durdur ve kaydet'}).click();
 await page.getByRole('dialog',{name:'Çalışmayı Kaydet'}).getByRole('button',{name:'Kaydet',exact:true}).click();
 await desk.getByRole('tab',{name:/Pomodoro/}).click();
 await desk.getByRole('button',{name:'Pomodoro süresi'}).click();
 await desk.getByRole('button',{name:'50/10',exact:true}).click();
 await expect(desk.locator('.focus-display')).toHaveText('50:00');
});

test('Hero sayaç ve butonlar mobilde tek satırda sığar',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await enterStudent(page);
 await expect(page.locator(".focus-hero")).toHaveCount(0);
 await page.getByRole('button',{name:'Odak',exact:true}).click();
 await page.getByLabel('Odak kronometresi').getByRole('button',{name:'Başlat',exact:true}).click();
 const desk=page.getByLabel('Odak kronometresi');
 const stage=desk.locator('.focus-stage');
 const display=desk.locator('.focus-display');
 const controls=desk.locator('.focus-media-controls');
 const stageBox=await stage.boundingBox();
 const displayBox=await display.boundingBox();
 const controlsBox=await controls.boundingBox();
 expect(stageBox&&displayBox&&controlsBox).toBeTruthy();
 if(stageBox&&displayBox&&controlsBox){
  expect(Math.abs((displayBox.y+displayBox.height/2)-(controlsBox.y+controlsBox.height/2))).toBeLessThan(8);
  expect(displayBox.x+displayBox.width).toBeLessThanOrEqual(controlsBox.x+2);
  expect(controlsBox.x+controlsBox.width).toBeLessThanOrEqual(stageBox.x+stageBox.width+2);
 }
 const btnCount=await controls.locator('.focus-media-btn').count();
 expect(btnCount).toBeGreaterThanOrEqual(2);
 for(const btn of await controls.locator('.focus-media-btn').all()){
  const box=await btn.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(40);
  expect(box?.height).toBeGreaterThanOrEqual(40);
 }
});
