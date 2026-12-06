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

test('Gece tema: odak butonları ve nav koyu krom',async({page})=>{
 await enterStudent(page);
 await page.getByRole('button',{name:'Gece temasına geç'}).click();
 await expect(page.locator('html')).toHaveAttribute('data-visual','night');
 await page.mouse.move(0,0);

 const desk=page.getByLabel('Odak kronometresi');
 const start=desk.getByRole('button',{name:'Başlat'});
 // Dengeli mavi vurgu (#2563EB), cırtlak beyaz değil
 expect(near(await start.evaluate(el=>getComputedStyle(el).backgroundColor),[37,99,235])).toBeTruthy();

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
 expect(near(navBg,[15,23,42],20)||near(navBg,[11,17,32],20)).toBeTruthy();

 const current=nav.getByRole('button',{name:'Bugün sekmesi',exact:true});
 await expect(current).toHaveClass(/is-current/);
 await start.click();
 await page.mouse.move(0,0);
 await expect(desk.getByRole('button',{name:'Duraklat'})).toBeVisible();
 const finish=desk.getByRole('button',{name:'Bitir'});
 await expect(finish).toBeEnabled();
 await page.waitForTimeout(1100);
 await finish.click();
 await expect(page.getByRole('dialog',{name:'Çalışmayı Kaydet'})).toBeVisible();
 await page.getByRole('button',{name:'Kaydet',exact:true}).click();
 await expect(desk.getByRole('status')).toBeVisible();
});
