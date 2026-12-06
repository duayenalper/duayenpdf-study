import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

function rgb(css:string){
 const m=css.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
 return m?[+m[1],+m[2],+m[3]]:[0,0,0];
}
function near(css:string,target:[number,number,number],tol=10){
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
 expect(near(await start.evaluate(el=>getComputedStyle(el).backgroundColor),[255,255,255])).toBeTruthy();

 const nav=page.getByRole('navigation',{name:'Öğrenci menüsü'});
 const navBg=await nav.evaluate(el=>getComputedStyle(el).backgroundColor);
 expect(near(navBg,[15,23,42],20)||near(navBg,[11,17,32],20)).toBeTruthy();

 const current=nav.getByRole('button',{name:'Bugün sekmesi',exact:true});
 await expect(current).toHaveClass(/is-current/);
 await start.click();
 await page.mouse.move(0,0);
 await expect(desk.getByRole('button',{name:'Duraklat'})).toBeVisible();
 const finish=desk.getByRole('button',{name:'✓'});
 await expect(finish).toBeEnabled();
 await finish.click();
 await expect(desk.getByRole('status')).toBeVisible();
});
