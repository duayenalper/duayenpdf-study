import {test,expect,type Page} from '@playwright/test';
import {enterStudent} from './helpers';

async function startExam(page:Page,instantFeedback=false){
 await enterStudent(page);
 await page.getByRole('button',{name:'Çöz sekmesi',exact:true}).click();
 await page.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
 await expect(page.getByRole('heading',{name:'4 soru bulundu'})).toBeVisible();
 if(instantFeedback)await page.getByLabel('Her soru tamamlanınca').check();
 await page.getByRole('button',{name:'Deneme başlat'}).click();
 await expect(page.locator('.exam-chrome')).toBeVisible();
}
async function drag(page:Page,dx:number,dy:number,selector='.optical-row'){
 const r=(await page.locator(selector).boundingBox())!;
 const x=r.x+r.width/2,y=r.y+r.height/2;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+dx/2,y+dy/2,{steps:4});await page.mouse.move(x+dx,y+dy,{steps:4});await page.mouse.up();
}

test('question surface prevents native selection without blocking pen input',async({page})=>{
 await startExam(page);
 const surface=page.locator('.questionScroll');
 await expect(surface).toHaveCSS('user-select','none');
 await expect(surface.locator('img').first()).toHaveAttribute('draggable','false');
 const canvas=surface.locator('svg[aria-label="Çizim alanı"]');
 const box=(await canvas.boundingBox())!;
 await page.mouse.move(box.x+box.width*.25,box.y+box.height*.7);
 await page.mouse.down();
 await page.mouse.move(box.x+box.width*.45,box.y+box.height*.75,{steps:4});
 await page.mouse.up();
 await expect(canvas.locator('polyline')).toHaveCount(1);
});

test('optikten kaydırarak eminlik seçilir, soru değişir; işlem alanı yazısı yok',async({page})=>{
 await startExam(page);
 await expect(page.getByText('İşlem alanı')).toHaveCount(0);
 await expect(page.locator('.swipe-hint')).toHaveCount(0);
 await page.getByRole('radio',{name:'B',exact:true}).click();
 await expect(page.getByRole('dialog')).toHaveCount(0);
 await expect(page.getByRole('group',{name:/ne kadar eminsin/})).toBeVisible();
 await expect(page.locator('.question-counter').first()).toContainText('1 /');
 await drag(page,-120,0,'.optical-row .arrow:last-child');
 await expect(page.locator('.question-counter').first()).toContainText('2 /');
 await page.getByRole('button',{name:'← Önceki'}).click();
 await expect(page.getByRole('radio',{name:'B',exact:true})).toHaveAttribute('aria-checked','true');
 await expect(page.getByRole('button',{name:/Tahmin ettim/})).toHaveAttribute('aria-pressed','true');
});

test('answer tap immediately enables question-surface swiping',async({page})=>{
 await startExam(page);
 await page.getByRole('radio',{name:'B',exact:true}).click();
 await expect(page.locator('.questionScroll')).toHaveClass(/swipe-mode/);
 await drag(page,-120,0,'.questionScroll');
 await expect(page.locator('.question-counter').first()).toContainText('2 /');
});

test('one continuous drag from an answer marks it and slides to the next question',async({page})=>{
 await startExam(page);
 const answer=page.getByRole('radio',{name:'B',exact:true});
 const box=(await answer.boundingBox())!;
 const x=box.x+box.width/2,y=box.y+box.height/2;
 await page.mouse.move(x,y);await page.mouse.down();
 await expect(answer).toHaveAttribute('aria-checked','true');
 await page.mouse.move(x-24,y,{steps:2});
 await expect(page.locator('.question-sheet')).toHaveClass(/is-dragging/);
 await expect(page.locator('.questionScroll')).toHaveCSS('background-image',/data:image/);
 await page.mouse.move(x-120,y,{steps:4});await page.mouse.up();
 await expect(page.locator('.question-counter').first()).toContainText('2 /');
 await page.getByRole('button',{name:'← Önceki'}).click();
 await expect(page.getByRole('radio',{name:'B',exact:true})).toHaveAttribute('aria-checked','true');
 await expect(page.getByRole('button',{name:/Tahmin ettim/})).toHaveAttribute('aria-pressed','true');
});

test('swipe animation also runs before instant-answer feedback',async({page})=>{
 await startExam(page,true);
 await page.getByRole('radio',{name:'B',exact:true}).click();
 await page.getByRole('button',{name:/Eminim: sağa kaydır/}).click();
 const sheet=page.locator('.question-sheet');
 await expect(sheet).toHaveClass(/is-exiting/);
 await expect(page.locator('.questionScroll')).toHaveCSS('background-image',/data:image/);
 await expect(page.getByRole('dialog',{name:'Cevap geri bildirimi'})).toBeVisible();
 await expect(sheet).toHaveClass(/is-exiting/);
 await page.getByRole('button',{name:'Devam et'}).click();
 await expect(page.locator('.question-counter').first()).toContainText('2 /');
 await expect(sheet).not.toHaveClass(/is-exiting/);
});

test('Boş bırak düğmesi çalışır ve yukarı kaydırma kararsız olarak kaydeder',async({page})=>{
 await startExam(page);
 await page.getByRole('button',{name:'Boş bırak'}).click();
 await expect(page.getByText('Boş işaretlendi')).toBeVisible();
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


test('immediate reload after confidence selection commits the next question',async({page})=>{
 await startExam(page);
 await page.getByRole('radio',{name:'B',exact:true}).click();
 await page.getByRole('button',{name:/Eminim: sağa kaydır/}).click();
 // Do not wait for the 240ms animation: pagehide must flush the accepted action.
 await page.reload();
 await page.getByRole('button',{name:/Devam et/}).first().click();
 await expect(page.locator('.question-counter').first()).toContainText('2 /');
 await expect(page.getByRole('radio',{checked:true})).toHaveCount(0);
 await page.getByRole('button',{name:'← Önceki'}).click();
 await expect(page.getByRole('radio',{name:'B',exact:true})).toHaveAttribute('aria-checked','true');
 await expect(page.getByRole('button',{name:/Eminim: sağa kaydır/})).toHaveAttribute('aria-pressed','true');
});
