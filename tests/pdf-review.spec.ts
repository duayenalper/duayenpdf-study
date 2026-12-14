import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';

/** Entirely synthetic PDF: middle question has drawn, not text, choices. */
function reviewFixture(){
 const objects=['','',''];
 const lines=['BT /F1 12 Tf 45 800 Td (TYT TARAMA TESTI-1) Tj ET'];
 for(const [n,y] of [[1,730],[2,480],[3,230]]){
  lines.push(`BT /F1 12 Tf 45 ${y} Td (${n}. Which answer matches this synthetic question?) Tj ET`);
  if(n===2){
   for(let i=0;i<5;i++)lines.push(`q 0 g ${65+i*60} ${y-100} 30 25 re f Q`);
  }else for(const [i,l] of ['A','B','C','D','E'].entries())lines.push(`BT /F1 10 Tf 65 ${y-35-i*20} Td (${l}\\) option) Tj ET`);
 }
 const key=['BT /F1 12 Tf 45 800 Td (CEVAP ANAHTARI) Tj ET','BT /F1 12 Tf 45 760 Td (TYT TARAMA TESTI-1) Tj ET','BT /F1 12 Tf 45 720 Td (1-A 2-B 3-C) Tj ET'];
 const pages:number[]=[];
 for(const stream of [lines.join('\n'),key.join('\n')]){
  const sid=objects.length;objects.push(`<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`);
  pages.push(objects.length);objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> >> >> /Contents ${sid} 0 R >>`);
 }
 objects[1]='<< /Type /Catalog /Pages 2 0 R >>';objects[2]=`<< /Type /Pages /Count 2 /Kids [${pages.map(p=>p+' 0 R').join(' ')}] >>`;
 let out='%PDF-1.4\n';const offsets=[0];
 for(let i=1;i<objects.length;i++){offsets.push(Buffer.byteLength(out));out+=`${i} 0 obj\n${objects[i]}\nendobj\n`}
 const xref=Buffer.byteLength(out);
 out+=`xref\n0 ${objects.length}\n0000000000 65535 f \n`+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
 return Buffer.from(out)
}

test('eksik soru önerisi öğrenci onayı olmadan eklenmez; onayla sıraya katılır',async({page})=>{
 await enterStudent(page);
 await page.locator('input[accept="application/pdf"]').setInputFiles({name:'review-fixture.pdf',mimeType:'application/pdf',buffer:reviewFixture()});
 await expect(page.getByRole('heading',{name:'2 soru bulundu'})).toBeVisible();
 const panel=page.getByLabel('Eksik soruları kontrol et');
 await panel.getByText('1 eksik soru için kontrol önerisi').click();
 await panel.getByRole('button',{name:'Eksik soruyu incele'}).click();
 await expect(panel.getByRole('heading',{name:'2. soru · PDF sayfa 1'})).toBeVisible();
 await expect(page.getByRole('heading',{name:'2 soru bulundu'})).toBeVisible();
 const svg=panel.locator('svg[aria-label="Soru kutusu çiz"]');await svg.scrollIntoViewIfNeeded();const box=await svg.boundingBox();
 await page.mouse.move(box!.x+box!.width*.06,box!.y+box!.height*.40);await page.mouse.down();
 await page.mouse.move(box!.x+box!.width*.88,box!.y+box!.height*.63,{steps:5});await page.mouse.up();
 await panel.getByRole('button',{name:'Bu soruyu ekle'}).click();
 await expect(page.getByRole('heading',{name:'3 soru bulundu'})).toBeVisible();
 await expect(panel).toHaveCount(0);
 await page.getByRole('button',{name:'Deneme başlat'}).click();
 await expect(page.locator('.exam-chrome')).toBeVisible();
});
