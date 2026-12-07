import {chromium} from 'playwright';
import {chooseRole} from './choose-role.mjs';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
for(const width of [320,390,1280]){
 const p=await browser.newPage({viewport:{width,height:844}});
 await p.goto('http://127.0.0.1:3000/duayenpdf-study/');
 await chooseRole(p,'student');
 await p.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
 await p.getByRole('heading',{name:'4 soru bulundu'}).waitFor();
 if(await p.locator('.editor').count())throw Error('manual editor visible');
 await p.getByRole('button',{name:'Soruları hazırla'}).click();
 await p.getByRole('button',{name:'Deneme başlat'}).click();
 await p.locator('.exam-chrome').waitFor();
 if(await p.getByRole('button',{name:'Koçuma sor',exact:true}).count())throw Error('coach ask during exam');
 const radios=p.getByRole('radio');await radios.first().waitFor();if(await radios.count()!==5)throw Error('wrong bubble count');
 const layout=await radios.evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {width:r.width,height:r.height,left:r.left,right:r.right,checked:n.getAttribute('aria-checked'),bg:getComputedStyle(n).backgroundColor}}));
 if(layout.some(r=>r.width<44||r.height<44||r.left<0||r.right>width))throw Error(JSON.stringify(layout));
 await p.getByRole('radio',{name:'B',exact:true}).click();
 await p.getByRole('dialog').waitFor();
 const dialog=p.getByRole('dialog');
 for(const name of ['Eminim','Kararsızım','Tahmin ettim'])if(!await dialog.getByRole('button',{name:new RegExp(name)}).count())throw Error('missing '+name);
 if(await dialog.getByRole('button',{name:/Zaman lazım|Bilmiyorum|Atladım|Soruda kal|Emoji seçmeden/}).count())throw Error('extra confidence actions');
 await dialog.getByRole('button',{name:/Eminim/}).click();
 await p.getByRole('button',{name:'← Önceki'}).click();
 if(await p.getByRole('radio',{name:'B',exact:true}).getAttribute('aria-checked')!=='true')throw Error('answer not kept');
 await p.getByRole('button',{name:'Cevabı temizle'}).click();
 if(await p.getByRole('radio',{checked:true}).count())throw Error('clear failed');
 await p.getByRole('radio',{name:'B',exact:true}).click();
 await dialog.getByRole('button',{name:/Kararsızım/}).click();
 if(await p.locator('.question-flags').count())throw Error('old flags visible');
 if(await p.getByRole('button',{name:'Denemeyi bitir'}).count())throw Error('finish shown early');
 const footer=await p.locator('.optical').boundingBox();const paper=await p.locator('.questionScroll').boundingBox();
 if(!footer||!paper||paper.y+paper.height>footer.y+1||footer.y+footer.height>845)throw Error('optical overlaps worksheet');
 await p.screenshot({path:'/tmp/denemeye-'+width+'.png'});
 for(let i=0;i<3;i++){await p.getByRole('button',{name:'Sonraki →'}).click();await dialog.getByRole('button',{name:/Tahmin ettim/}).click()}
 await dialog.getByRole('button',{name:'Sonuçları gör'}).click();
 await p.getByRole('heading',{name:'Deneme özeti'}).waitFor();
 console.log('PASS automatic four questions and optical',width);
 await p.close();
}
}finally{await browser.close()}
