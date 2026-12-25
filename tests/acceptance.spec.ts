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

test('taranmış PDF serbest pratiğinde optikten kaydırma Kontrol etmeden ilerler',async({page})=>{
 await enterStudent(page);
 await page.getByRole('button',{name:'Ayarlar'}).click();
 await page.getByText('Çevrimdışı kullanım',{exact:true}).click();
 await page.getByRole('button',{name:'Türkçe OCR paketini indir'}).click();
 await expect(page.getByText('OCR paketi hazır',{exact:false})).toBeVisible({timeout:150000});
 await singlePdf(page,'public/examples/tarama.pdf');
 await expect(page.getByRole('heading',{name:'2 soru bulundu'})).toBeVisible({timeout:120000});
 await expect(page.getByLabel('Deneme bitince')).toBeChecked();
 await page.getByLabel('Serbest pratik').check();
 await page.getByRole('button',{name:'Deneme başlat',exact:true}).click();
 await page.getByRole('radio',{name:'B',exact:true}).click();
 const box=(await page.getByRole('button',{name:'Sonraki →',exact:true}).boundingBox())!;
 const x=box.x+box.width/2,y=box.y+box.height/2;
 const cdp=await page.context().newCDPSession(page);
 try{
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
  for(let i=1;i<=8;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x-i*15,y}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 }finally{await cdp.detach();}
 await expect(page.locator('.question-counter')).toHaveText('2 / 2');
 await expect(page.getByRole('region',{name:'Cevap geri bildirimi'})).toHaveCount(0);
 await page.getByRole('button',{name:'← Önceki',exact:true}).click();
 await expect(page.getByRole('radio',{name:'B',exact:true})).toHaveAttribute('aria-checked','true');
 await expect(page.getByRole('button',{name:/Tahmin ettim/})).toHaveAttribute('aria-pressed','true');
});
