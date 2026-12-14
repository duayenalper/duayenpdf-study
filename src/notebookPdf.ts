import {PDFDocument} from 'pdf-lib'
import type {Row} from './Study'

// Draw Turkish text and source fragments locally. Keep one canvas in memory.
export async function notebookPdf(rows:Row[],retry:boolean,meta:(r:Row)=>string){
 const doc=await PDFDocument.create()
 const canvas=document.createElement('canvas')
 canvas.width=1240;canvas.height=1754
 const ctx=canvas.getContext('2d')!
 let y=0
 function line(text:string,size=28,color='#192b46',max=1090){
  ctx.font='600 '+size+'px sans-serif';ctx.fillStyle=color
  ctx.fillText(text,75,y,max);y+=size+20
 }
 function begin(){
  ctx.fillStyle='white';ctx.fillRect(0,0,1240,1754);y=96
  line('Duayen Study   /   Soru defterim',36,'#2050bc');y+=35
 }
 async function end(){
  y=1698;line('Duayen Study    ·    '+(doc.getPageCount()+1),22,'#506782')
  const jpg=await doc.embedJpg(canvas.toDataURL('image/jpeg',.92))
  doc.addPage([595,842]).drawImage(jpg,{x:0,y:0,width:595,height:842})
 }
 begin()
 for(const [i,r] of rows.entries()){
  if(y>1150){await end();begin()}
  line((i+1)+'.  '+r.a.bank.title+'   /   Soru '+(r.q.sourceNumber||r.q.number),30)
  line(r.day+'   ·   '+r.q.section+(retry?'':'   ·   '+meta(r)),24,'#475d79')
  if(!r.q.images.length)throw Error('Eksik görsel')
  for(const src of r.q.images){
   const img=new Image();img.src=src;await img.decode()
   const k=Math.min(1090/img.width,1250/img.height)
   if(y+img.height*k>1610){await end();begin();line((i+1)+'. soru · devam')}
   ctx.drawImage(img,75,y,img.width*k,img.height*k);y+=img.height*k+32
  }
  y+=55
 }
 await end();begin();line('Cevap anahtarı',34)
 for(const [i,r] of rows.entries()){
  if(y>1590){await end();begin()}
  line((i+1)+'.   '+(r.q.answer||'Anahtar yok')+(retry?'    /    '+meta(r):''),26)
 }
 await end()
 return new Blob([new Uint8Array(await doc.save())],{type:'application/pdf'})
}
