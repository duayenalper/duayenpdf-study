import {chromium} from 'playwright';
import {chooseRole} from './choose-role.mjs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{for(const viewport of [{width:1280,height:900},{width:390,height:844}]){
const context=await browser.newContext({viewport});let p=await context.newPage();p.on('pageerror',e=>console.log('page error',e.message));const req=[];p.on('request',r=>req.push(r.url()));
await p.goto('http://127.0.0.1:3000/duayenpdf-study/');await chooseRole(p,'student');await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));if(req.some(x=>x.includes('traineddata')))throw Error('early OCR download');
await p.getByRole('button',{name:'Ayarlar'}).click();await p.getByText('Çevrimdışı kullanım',{exact:true}).click();await p.getByRole('button',{name:'Türkçe OCR paketini indir'}).click();await p.getByText('OCR paketi hazır',{exact:false}).waitFor({timeout:120000});console.log('OCR ready',viewport.width);
await p.close();await context.setOffline(true);p=await context.newPage();p.on('pageerror',e=>console.log('page error',e.message));await p.goto('http://127.0.0.1:3000/duayenpdf-study/');await chooseRole(p,'student');await p.getByRole('button',{name:'Kitaplık sekmesi',exact:true}).click();
const library=p.frameLocator('.study-library');await library.getByRole('button',{name:'Kaynak ekle'}).click();await library.locator('#single').setInputFiles('public/examples/tarama.pdf');
await p.getByRole('heading',{name:'2 soru bulundu'}).waitFor({timeout:120000});console.log('offline OCR detected 2 questions');
if(await p.locator('.editor').count())throw Error('teacher editor visible');
if(await p.getByRole('button',{name:/Öğretmen modu/}).count())throw Error('teacher mode visible to student');
await p.getByRole('button',{name:'Deneme başlat'}).click();
if(await p.getByRole('button',{name:'Koçuma sor',exact:true}).count())throw Error('coach ask during exam');
const s=p.locator('.paper svg').first();await s.scrollIntoViewIfNeeded();const r=await s.boundingBox();await p.mouse.move(r.x+20,r.y+20);await p.mouse.down();await p.mouse.move(r.x+60,r.y+Math.min(30,r.height/2),{steps:5});await p.mouse.up();await p.getByRole('radio',{name:'B',exact:true}).click();await p.getByRole('button',{name:/Eminim: sağa kaydır/}).click();await p.reload();await p.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();await p.locator('.hero').getByRole('button',{name:/Devam et/}).click();if(await p.getByRole('radio',{checked:true}).count())throw Error('second not blank');await p.getByRole('button',{name:'← Önceki'}).click();if(await p.getByRole('radio',{name:'B',exact:true}).getAttribute('aria-checked')!=='true'||await p.locator('polyline').count()!==1)throw Error('not persisted');console.log('PASS',viewport);await context.close();
}}finally{await browser.close()}
