import {PDFDocument} from 'pdf-lib'
import type {Row} from './Study'

type RequestOptions={
 sample?:boolean
 day:string;groups:string;subjects:string[];key:boolean
 describe:(r:Row)=>{source:string;subject:string;topic:string}
}

// Draw Turkish text and source fragments locally. Keep one canvas in memory.
export async function notebookPdf(rows:Row[],retry:boolean,meta:(r:Row)=>string,request?:RequestOptions){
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
  line(request?.sample?'Duayen Study   /   Örnek çalışma':request?'Duayen Study   /   Özel Deneme Talebi':'Duayen Study   /   Soru defterim',36,'#2050bc');y+=35
 }
 async function end(){
  y=1698;line('Duayen Study    ·    '+(doc.getPageCount()+1),22,'#506782')
  const jpg=await doc.embedJpg(canvas.toDataURL('image/jpeg',.92))
  doc.addPage([595,842]).drawImage(jpg,{x:0,y:0,width:595,height:842})
 }
 begin()
 if(request){
  doc.setTitle(request.sample?'Duayen Study – Örnek çalışma':'Duayen Study – Özel Deneme Talebi')
  line(request.day+'   ·   '+rows.length+' soru   ·   '+request.groups,27)
  let names=''
  for(const entry of request.subjects){
   if(names&&(names.length+entry.length)>64){
    line(names,24,'#475d79');names=''
    if(y>1550){await end();begin()}
   }
   names+=(names?'   ·   ':'')+entry
  }
  line(names,24,'#475d79');y+=20
 }
 async function decode(src:string){
  const img=new Image()
  img.src=src
  await img.decode()
  return img
 }
 for(const [i,r] of rows.entries()){
  if(!r.q.images.length)throw Error('Eksik görsel')
  const first=await decode(r.q.images[0])
  const height=Math.min(1090*first.height/first.width,1250)
  // Keep the label with the first image. Move it before shrinking a tall question.
  if(y>1150||(request&&y+94+height>1610&&y>350)){await end();begin()}
  const detail=request?.describe(r)
  if(detail){
   line((i+1)+'.  '+[detail.source,'Soru '+(r.q.sourceNumber||r.q.number)].filter(Boolean).join('   /   '),30)
   line([detail.subject,detail.topic,meta(r)].filter(Boolean).join('   ·   '),24,'#475d79')
  }else{
   line((i+1)+'.  '+r.a.bank.title+'   /   Soru '+(r.q.sourceNumber||r.q.number),30)
   line(r.day+'   ·   '+r.q.section+(retry?'':'   ·   '+meta(r)),24,'#475d79')
  }
  for(const [part,src] of r.q.images.entries()){
   const img=part===0?first:await decode(src)
   const maxHeight=request&&part===0?Math.min(1250,1610-y):1250
   const k=Math.min(1090/img.width,maxHeight/img.height)
   if(y+img.height*k>1610.001){await end();begin();line((i+1)+'. soru · devam')}
   ctx.drawImage(img,75,y,img.width*k,img.height*k);y+=img.height*k+32
  }
  y+=55
 }
 if(!request||request.key){
  await end();begin();line('Cevap anahtarı',34)
  for(const [i,r] of rows.entries()){
   if(y>1590){await end();begin()}
   line((i+1)+'.   '+(r.q.answer||'Anahtar yok')+(retry&&!request?'    /    '+meta(r):''),26)
  }
 }
 await end()
 return new Blob([new Uint8Array(await doc.save())],{type:'application/pdf'})
}
