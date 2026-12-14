import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

function practiceFixture(){
 const objects=['','',''];const pages:number[]=[];
 const questionPage=(title:string)=>{const rows=[`BT /F1 12 Tf 45 800 Td (${title}) Tj ET`];
  for(const [n,y] of [[1,730],[2,480]]){
   rows.push(`BT /F1 12 Tf 45 ${y} Td (${n}. Which answer matches this synthetic question?) Tj ET`);
   for(const [i,l] of ['A','B','C','D','E'].entries())rows.push(`BT /F1 10 Tf 65 ${y-35-i*20} Td (${l}\\) option) Tj ET`);
  }return rows.join('\n')};
 const key=['BT /F1 12 Tf 45 800 Td (CEVAP ANAHTARI) Tj ET','BT /F1 12 Tf 45 760 Td (KONU) Tj ET'];
 for(let i=0;i<5;i++)key.push(`BT /F1 11 Tf ${150+i*45} 720 Td (${i+1}) Tj ET`);
 for(const [n,y,letters] of [[1,680,['A','B']],[2,640,['C','D']]] as const){
  key.push(`BT /F1 11 Tf 45 ${y} Td (${n}. TEST) Tj ET`);
  letters.forEach((l,i)=>key.push(`BT /F1 11 Tf ${150+i*45} ${y} Td (${l}) Tj ET`));
 }
 for(const stream of [questionPage('KONU 1. TEST'),questionPage('COZUMLU SORULAR'),key.join('\n')]){
  const id=objects.length;objects.push(`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`);
  pages.push(objects.length);objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /Contents ${id} 0 R >>`);
 }
 objects[1]='<< /Type /Catalog /Pages 2 0 R >>';objects[2]=`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map(p=>p+' 0 R').join(' ')}] >>`;
 let out='%PDF-1.4\n';const offsets=[0];
 for(let i=1;i<objects.length;i++){offsets.push(Buffer.byteLength(out));out+=`${i} 0 obj\n${objects[i]}\nendobj\n`}
 const xref=Buffer.byteLength(out);out+=`xref\n0 ${objects.length}\n0000000000 65535 f \n`+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
 return Buffer.from(out)
}
test('çözümlü örnekler test sayısına karışmaz ve kaynak sayfası incelenebilir',async({page})=>{
 await enterStudent(page);
 await page.locator('input[accept="application/pdf"]').setInputFiles({name:'practice-fixture.pdf',mimeType:'application/pdf',buffer:practiceFixture()});
 await expect(page.getByRole('heading',{name:'2 soru bulundu'})).toBeVisible();
 const panel=page.getByLabel('Çözümlü örnekler',{exact:true});
 await panel.getByText('2 çözümlü örnek ayrı tutuldu').click();
 await panel.getByRole('button',{name:'Çözümlü örnekleri incele'}).click();
 await expect(panel.getByAltText('Çözümlü örnekler · PDF sayfa 2')).toBeVisible();
 await expect(page.getByRole('heading',{name:'2 soru bulundu'})).toBeVisible();
 await panel.getByRole('button',{name:'Kapat'}).click();
 await page.getByRole('button',{name:'Deneme başlat'}).click();
 await expect(page.locator('.exam-chrome')).toBeVisible();
});
