import {test,expect,type Page} from '@playwright/test';
import {enterStudent} from './helpers';

async function startExam(page:Page){
 await enterStudent(page);
 await page.getByRole('button',{name:'Çöz sekmesi',exact:true}).click();
 await page.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
 await expect(page.getByRole('heading',{name:'4 soru bulundu'})).toBeVisible();
 await page.getByRole('button',{name:'Deneme başlat'}).click();
 await expect(page.locator('.exam-chrome')).toBeVisible();
}
async function drag(page:Page,dx:number,dy:number){
 const r=(await page.locator('.optical-row').boundingBox())!;
 const x=r.x+r.width/2,y=r.y+r.height/2;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx/2,y+dy/2,{steps:4});await page.mouse.move(x+dx,y+dy,{steps:4});await page.mouse.up();
}

test('optikten kaydırarak eminlik seçilir, soru değişir; işlem alanı yazısı yok',async({page})=>{
 await startExam(page);
 await expect(page.getByText('İşlem alanı')).toHaveCount(0);
 await expect(page.locator('.swipe-hint')).toHaveCount(0);
 await page.getByRole('radio',{name:'B',exact:true}).click();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(page.getByRole('group',{name:/ne kadar eminsin/})).toBeVisible();
 await expect(page.locator('.question-counter').first()).toContainText('1 /');
 await drag(page,-120,0);
 await expect(page.locator('.question-counter').first()).toContainText('2 /');
 await page.getByRole('button',{name:'← Önceki'}).click();
 await expect(page.getByRole('radio',{name:'B',exact:true})).toHaveAttribute('aria-checked','true');
 await expect(page.getByRole('button',{name:/Tahmin ettim/})).toHaveAttribute('aria-pressed','true');
});

test('boş soru ileri okuyla işaretlenir ve yukarı kaydırma kararsız olarak kaydeder',async({page})=>{
 await startExam(page);
 await page.getByRole('button',{name:'Sonraki →'}).click();
 await expect(page.getByRole('group',{name:/neden boş/i})).toBeVisible();
 await drag(page,0,-100);
 await expect(page.locator('.question-counter').first()).toContainText('2 /');
 await page.getByRole('button',{name:'← Önceki'}).click();
 await expect(page.getByRole('button',{name:/Kararsızım/})).toHaveAttribute('aria-pressed','true');
});

test('boş soruda bir dakika sonra yön ipuçları görünür',async({page})=>{
 await page.clock.install();
 await startExam(page);
 await page.clock.runFor(60000);
 await expect(page.getByRole('group',{name:/neden boş/i})).toBeVisible();
});
