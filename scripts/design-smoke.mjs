import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
for(const width of [320,390,1280]){
 const p=await b.newPage({viewport:{width,height:844}});
 await p.goto('http://127.0.0.1:3000/duayenpdf-study/');
 await p.getByRole('button',{name:'Öğrenci',exact:true}).click();
 const skip=p.getByRole('button',{name:'Atla',exact:true});
 if(await skip.isVisible().catch(()=>false))await skip.click();
 await p.locator('.role-modal-backdrop').waitFor({state:'hidden',timeout:15000}).catch(()=>{});
 await p.getByRole('heading',{name:/Bugün netleş/}).waitFor();
 // Student entry auto-starts the chronometer, which prefixes the tab title.
 assert.match(await p.title(),/^(\(\d+:\d{2}\) Duayen Study|Duayen Study — Bugün netleş)$/);
 assert.equal(await p.locator('html').getAttribute('data-visual'),'light');
 const family=await p.evaluate(()=>getComputedStyle(document.body).fontFamily);
 assert(/Plus Jakarta Sans/i.test(family),family);
 const fits=()=>p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
 assert(await fits());await p.screenshot({path:'/tmp/duayen-home-'+width+'.png',fullPage:true});
 await p.locator('input[accept="application/pdf"]').setInputFiles('public/examples/gorselli-iki-test.pdf');
 await p.getByRole('heading',{name:'8 soru bulundu'}).waitFor();assert(await fits());
 await p.getByLabel('Soru başı süre (saniye)').waitFor();
 assert.equal(await p.getByLabel('Soru başı süre (saniye)').inputValue(),'70');
 assert.equal(await p.getByRole('button',{name:'Önerilen cevapları doğrula'}).count(),0);
 assert.equal(await p.getByRole('heading',{name:'Soru önizlemeleri'}).count(),0);
 assert.equal(await p.getByRole('button',{name:/Öğretmen modu/}).count(),0);
 assert(await fits());
 await p.screenshot({path:'/tmp/duayen-setup-'+width+'.png',fullPage:true});
 await p.getByRole('button',{name:'Deneme başlat'}).click();
 await p.getByRole('radio',{name:'C',exact:true}).click();
 await p.locator('.swipe-hint').waitFor();
 assert(await fits());await p.screenshot({path:'/tmp/duayen-exam-'+width+'.png'});
 await p.screenshot({path:'/tmp/duayen-emoji-'+width+'.png'});
 await p.getByRole('button',{name:/Eminim: sağa kaydır/}).click();
 console.log('PASS responsive branded views',width);
 await p.close();
}
}finally{await b.close()}
