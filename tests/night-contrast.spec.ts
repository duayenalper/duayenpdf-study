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

test('Gece Odak: odak butonları ve nav koyu krom',async({page})=>{
 await enterStudent(page);
 await page.getByRole('button',{name:'Profil sekmesi',exact:true}).click();
 await page.getByRole('button',{name:/Koyu Tema \(Gece Odak\)/}).click();
 await page.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();
 await expect(page.locator('html')).toHaveAttribute('data-visual','night');
 await page.mouse.move(0,0);

 const desk=page.getByLabel('Odak kronometresi');
 const start=desk.getByRole('button',{name:'Başlat'});
 expect(near(await start.evaluate(el=>getComputedStyle(el).backgroundColor),[255,255,255])).toBeTruthy();
 expect(near(await start.evaluate(el=>getComputedStyle(el).color),[11,17,32])).toBeTruthy();
 expect(near(await desk.getByRole('button',{name:'Bitir ve kaydet'}).evaluate(el=>getComputedStyle(el).color),[255,255,255])).toBeTruthy();

 const nav=page.getByRole('navigation',{name:'Öğrenci menüsü'});
 const navBg=await nav.evaluate(el=>getComputedStyle(el).backgroundColor);
 expect(near(navBg,[11,17,32],8)).toBeTruthy();

 const current=nav.getByRole('button',{name:'Bugün sekmesi',exact:true});
 await expect(current).toHaveClass(/is-current/);
 const currentStyles=await current.evaluate(el=>{
  const s=getComputedStyle(el);
  return {bg:s.backgroundColor,color:s.color,fill:s.webkitTextFillColor};
 });
 expect(near(currentStyles.bg,[30,58,95])).toBeTruthy();
 expect(near(currentStyles.fill,[219,234,254])||near(currentStyles.color,[219,234,254])).toBeTruthy();

 await start.click();
 await page.mouse.move(0,0);
 await expect(desk.getByRole('button',{name:'Duraklat'})).toBeVisible();
 const finish=desk.getByRole('button',{name:'Bitir ve kaydet'});
 await expect(finish).toBeEnabled();
 expect(near(await finish.evaluate(el=>getComputedStyle(el).color),[255,255,255])).toBeTruthy();
 await finish.click();
 await expect(desk.getByRole('status')).toBeVisible();
});
