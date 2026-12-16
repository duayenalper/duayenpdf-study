import {test,expect} from '@playwright/test';
import {singlePdf,enterStudent,chooseRole} from './helpers';
test('otomatik çevrimdışı OCR, kalem, optik, devam',async({page,context})=>{
 const requests:string[]=[];page.on('request',r=>requests.push(r.url()));
 await enterStudent(page);await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 expect(requests.some(x=>x.includes('traineddata'))).toBeFalsy();
 await page.getByRole('button',{name:'Ayarlar'}).click();
 await page.getByText('Çevrimdışı kullanım',{exact:true}).click();
 await page.getByRole('button',{name:'Türkçe OCR paketini indir'}).click();
 await expect(page.getByText('OCR paketi hazır',{exact:false})).toBeVisible({timeout:150000});
 await page.close();await context.setOffline(true);
 const p=await context.newPage();await p.goto('http://127.0.0.1:3000/duayenpdf-study/');
 // Same origin keeps role-onboarded; don't wait for a gate that will never appear.
 await chooseRole(p,'student');
 await singlePdf(p,'public/examples/tarama.pdf');
 await expect(p.getByRole('heading',{name:'2 soru bulundu'})).toBeVisible({timeout:120000});
 await expect(p.locator('.editor')).toHaveCount(0);
 await expect(p.getByRole('button',{name:/Öğretmen modu/})).toHaveCount(0);
 await expect(p.getByLabel('Soru başı süre (saniye)')).toHaveValue('70');
 await p.getByRole('button',{name:'Deneme başlat'}).click();
 await expect(p.locator('.exam-chrome')).toBeVisible();
 await expect(p.getByRole('button',{name:'Koçuma sor',exact:true})).toHaveCount(0);
 const svg=p.locator('.paper svg').first();await svg.scrollIntoViewIfNeeded();const r=await svg.boundingBox();await p.mouse.move(r!.x+20,r!.y+20);await p.mouse.down();await p.mouse.move(r!.x+80,r!.y+Math.min(30,r!.height/2),{steps:5});await p.mouse.up();
 await p.getByRole('radio',{name:'B',exact:true}).click();
 await p.getByRole('button',{name:/Eminim: sağa kaydır/}).click();
 await p.reload();await p.getByLabel('Bugün sekmesi').click();await p.getByRole('button',{name:/Devam et/}).click();await expect(p.getByRole('radio',{checked:true})).toHaveCount(0);await p.getByRole('button',{name:'← Önceki'}).click();
 await expect(p.getByRole('radio',{name:'B',exact:true})).toHaveAttribute('aria-checked','true');await expect(p.locator('polyline')).toHaveCount(1);
});
