import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

test('Gelişim öğrenme filtreleri sonuç ve akıllı satırlara ayrılır',async({page})=>{
 await enterStudent(page);
 await page.getByRole('button',{name:'Gelişim sekmesi',exact:true}).click();
 await page.locator('summary').filter({hasText:'Öğrenme geçmişim'}).click();await expect(page.getByRole('heading',{name:'Öğrenme geçmişim'})).toBeVisible();
 const results=page.getByRole('group',{name:'Sonuç durumu'});
 const smart=page.getByRole('group',{name:'Akıllı filtreler'});
 await expect(results).toBeVisible();
 await expect(smart).toBeVisible();
 await expect(results.getByRole('button',{name:'Tümü',exact:true})).toHaveAttribute('aria-pressed','true');
 await expect(results.getByRole('button',{name:'Yanlış',exact:true})).toBeVisible();
 await expect(results.getByRole('button',{name:'Doğru',exact:true})).toBeVisible();
 await expect(smart.getByRole('button',{name:/Eminim ama yanlış/})).toBeVisible();
 await expect(smart.getByRole('button',{name:/Tahmin ettim ama doğru/})).toBeVisible();
 await results.getByRole('button',{name:'Boş',exact:true}).click();
 await expect(results.getByRole('button',{name:'Boş',exact:true})).toHaveAttribute('aria-pressed','true');
 const stack=page.locator('.learning-filter-stack');
 const box=await stack.boundingBox();
 expect(box).toBeTruthy();
 const resultBox=await results.boundingBox();
 const smartBox=await smart.boundingBox();
 expect(smartBox!.y).toBeGreaterThan(resultBox!.y+resultBox!.height-4);
});
