import {flushSync} from 'react-dom'
import {createRoot} from 'react-dom/client'
import {Visual} from './MathContent'
import type {CourseItem} from './solve'

export function plainMath(text:string){
 return text.replace(/F\{([^{}]+)\}\{([^{}]+)\}/g,'($1)/($2)')
  .replace(/P\{([^{}]+)\}\{([^{}]+)\}/g,'$1^($2)')
  .replace(/B\{([^{}]+)\}/g,(_,digits:string)=>[...digits].map(digit=>digit+'\u0305').join(''))
  .replace(/~/g,'\n')
}

async function diagram(code:string){
 const host=document.createElement('div'),root=createRoot(host)
 let xml:string,width:number,height:number,description:string
 try{
  flushSync(()=>root.render(<Visual code={code}/>))
  const svg=host.querySelector('svg')
  if(!svg)throw Error('Fasikül soru şekli oluşturulamadı.')
  const box=svg.viewBox.baseVal
  width=box.width;height=box.height
  description=svg.getAttribute('aria-label')??''
  svg.setAttribute('width',String(width*2))
  svg.setAttribute('height',String(height*2))
  xml=new XMLSerializer().serializeToString(svg)
 }finally{root.unmount()}
 const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}))
 const image=new Image()
 try{
  image.src=url
  await image.decode()
  return {image,description}
 }finally{URL.revokeObjectURL(url)}
}

type Piece={height:number;draw:(context:CanvasRenderingContext2D,y:number)=>void}
const width=800,padding=28,usable=width-padding*2
const font='28px system-ui, sans-serif'
function textLines(context:CanvasRenderingContext2D,text:string,maxWidth=usable){
 return plainMath(text).split('\n').flatMap(paragraph=>{
  const lines:string[]=[]
  let line=''
  for(const word of paragraph.split(/\s+/)){
   const candidate=line?line+' '+word:word
   if(line&&context.measureText(candidate).width>maxWidth){lines.push(line);line=word}
   else line=candidate
  }
  return [...lines,line]
 })
}

export async function courseQuestionImage(item:CourseItem){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 if(!ctx)throw Error('Fasikül soru görseli hazırlanamadı.')
 ctx.font=font
 const pieces:Piece[]=[]
 const accessible=[plainMath(item.stem)]
 function textBlock(text:string){
  const lines=textLines(ctx!,text)
  pieces.push({height:34*lines.length,draw:(context,y)=>lines.forEach((line,i)=>context.fillText(line,padding,y+i*34,usable))})
 }
 textBlock(item.stem)
 if(item.visual){
  if(/^(VIS:|AX:|TREE:)/.test(item.visual)){
   const {image,description}=await diagram(item.visual)
   if(description)accessible.push(description)
   const scale=Math.min(usable/image.width,330/image.height)
   const w=image.width*scale,h=image.height*scale
   pieces.push({height:h+20,draw:(context,y)=>context.drawImage(image,(width-w)/2,y+8,w,h)})
  }else{
   const rows=item.visual.replace(/^T:/,'').split('~').map(row=>row.split('/'))
   const columns=Math.max(...rows.map(row=>row.length)),cellWidth=usable/columns
   rows.forEach((row,at)=>{
    accessible.push(row.map(plainMath).join(', '))
    const cells=row.map(cell=>textLines(ctx,cell,cellWidth-12))
    const height=Math.max(...cells.map(cell=>cell.length))*34+12
    pieces.push({height,draw:(context,y)=>{
     for(let i=0;i<columns;i++){
      const x=padding+i*cellWidth
      if(at===0){context.fillStyle='#f1edf8';context.fillRect(x,y,cellWidth,height)}
      context.strokeStyle='#a396b8';context.strokeRect(x,y,cellWidth,height)
      context.fillStyle='#121826'
      cells[i]?.forEach((line,j)=>context.fillText(line,x+6,y+6+j*34,cellWidth-12))
     }
    }})
   })
   pieces.push({height:12,draw:()=>{}})
  }
 }
 for(const option of item.options??[]){
  const text=option.letter+') '+option.value
  textBlock(text);accessible.push(plainMath(text))
 }
 canvas.width=width
 canvas.height=Math.ceil(pieces.reduce((sum,piece)=>sum+piece.height,padding*2))
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.font=font;ctx.fillStyle='#121826';ctx.textBaseline='top'
 let y=padding
 for(const piece of pieces){piece.draw(ctx,y);y+=piece.height}
 return {image:canvas.toDataURL('image/png'),accessibleText:accessible.join(' ')}
}
