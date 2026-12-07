import {chromium} from 'playwright';
import {chooseRole} from './choose-role.mjs';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
const c=await b.newContext({viewport:{width:1280,height:900}});const p=await c.newPage();await p.goto('http://127.0.0.1:3000/duayenpdf-study/');await chooseRole(p,'student');await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
await p.getByRole('button',{name:'Ayarlar'}).click();await p.getByRole('button',{name:'Türkçe OCR paketini indir'}).click();await p.getByRole('button',{name:'İptal',exact:true}).click();await p.getByText('bir kez indir (46.7 MB)',{exact:false}).waitFor();if(await p.evaluate(async()=>!!await (await caches.open('duayenpdf-study-ocr-v1')).match(new URL('ocr/v1/complete',location.href))))throw Error('partial marked ready');console.log('PASS interrupted OCR');
await chooseRole(p,'coach');
await p.getByRole('button',{name:'Programlar sekmesi',exact:true}).click();
await p.getByRole('button',{name:'Yeni program oluştur'}).click();
await p.getByRole('button',{name:'Devam',exact:true}).click();
await p.getByRole('button',{name:'PDF / ZIP soru materyali hazırla'}).click();
await p.locator('input[accept="application/pdf"]').setInputFiles('public/examples/tarama.pdf');
await p.getByRole('button',{name:/Öğretmen modu/}).click();await p.getByText('Soru bölgesi çizmek için').waitFor();const svg=p.locator('.paper svg');for(const [a,z] of [[.02,.22],[.45,.65]]){await svg.scrollIntoViewIfNeeded();const r=await svg.boundingBox();await p.mouse.move(r.x+r.width*.05,r.y+r.height*a);await p.mouse.down();await p.mouse.move(r.x+r.width*.9,r.y+r.height*z,{steps:8});await p.mouse.up()}
await p.getByRole('button',{name:'Soruları hazırla'}).click();await p.getByRole('button',{name:'Programa materyal olarak kaydet'}).waitFor();const dl=p.waitForEvent('download');await p.getByRole('button',{name:'Öğretmen paketini indir'}).click();const file=await (await dl).path();console.log('PASS manual without OCR');
const fresh=await b.newContext();const f=await fresh.newPage();await f.goto('http://127.0.0.1:3000/duayenpdf-study/');await chooseRole(f,'student');await f.locator('input[accept*=".zip"]').setInputFiles({name:'teacher.zip',mimeType:'application/zip',buffer:await (await import('node:fs/promises')).readFile(file)});await f.getByRole('button',{name:'Deneme başlat'}).waitFor();await f.getByLabel('Soru başı süre (saniye)').fill('1');await f.getByRole('button',{name:'Deneme başlat'}).click();await f.getByRole('radio',{name:'C',exact:true}).waitFor();await f.close();await new Promise(r=>setTimeout(r,3500));const next=await fresh.newPage();await next.goto('http://127.0.0.1:3000/duayenpdf-study/');await chooseRole(next,'student');await next.getByRole('button',{name:'Çöz sekmesi',exact:true}).click();await next.getByRole('button',{name:/Sonuçları gör/}).click();await next.getByRole('heading',{name:'Deneme özeti'}).waitFor();console.log('PASS clean package and deadline after tab closed');
}finally{await b.close()}
