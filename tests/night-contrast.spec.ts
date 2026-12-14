import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

function rgb(css:string){
 const m=css.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
 return m?[+m[1],+m[2],+m[3]]:[0,0,0];
}
function near(css:string,target:[number,number,number],tol=18){
 const [r,g,b]=rgb(css);
 return Math.abs(r-target[0])<=tol&&Math.abs(g-target[1])<=tol&&Math.abs(b-target[2])<=tol;
}

test('Gece tema: odak medya butonları ve nav koyu krom',async({page})=>{
 await enterStudent(page);
 if(!await page.locator('.profile-list').isVisible())await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.getByText('Görünüm',{exact:true}).click()
 await page.getByRole('button',{name:'Koyu',exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('data-visual','night');
 await page.mouse.move(0,0);

 await page.getByLabel('Bugün sekmesi').click()
 const desk=page.getByLabel('Odak kronometresi');
 await page.getByRole('button',{name:'Odak',exact:true}).click();
 await page.getByLabel('Odak kronometresi').getByRole('button',{name:'Başlat',exact:true}).click();
 await page.mouse.move(0,0);
 const play=desk.getByRole('button',{name:'Duraklat'});
 const playBg=await play.evaluate(el=>getComputedStyle(el).backgroundColor);
 expect(near(playBg,[32,80,188],5)).toBeTruthy();

 const ok=page.locator('.kpi-ok').first();
 if(await ok.count()){
  const bg=await ok.evaluate(el=>getComputedStyle(el).backgroundColor);
  expect(near(bg,[16,185,129],40)||bg.includes('16, 185, 129')||bg.includes('rgba(16, 185, 129')).toBeTruthy();
 }

 const empty=page.locator('.empty-state').first();
 if(await empty.count()){
  const bg=await empty.evaluate(el=>getComputedStyle(el).backgroundColor);
  expect(near(bg,[30,41,59],25)||near(bg,[15,23,42],25)).toBeTruthy();
 }

 const nav=page.getByRole('navigation',{name:'Öğrenci menüsü'});
 const navBg=await nav.evaluate(el=>getComputedStyle(el).backgroundColor);
 expect(near(navBg,[30,41,59],10)||near(navBg,[11,17,32],20)).toBeTruthy();

 await expect(desk.getByRole('button',{name:'Duraklat'})).toBeVisible();
 await page.waitForTimeout(1100);
 await desk.getByRole('button',{name:'Durdur ve kaydet'}).click();
 await expect(page.getByRole('dialog',{name:'Çalışmayı Kaydet'})).toBeVisible();
 await page.getByRole('button',{name:'Kaydet',exact:true}).click();
 await expect(desk.getByRole('status')).toBeVisible();
});
