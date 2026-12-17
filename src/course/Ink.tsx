import React,{useEffect,useRef,useState} from 'react'
import {Pencil,Eraser,Undo2,Redo2,Hand} from 'lucide-react'
import {read,save,type Stroke,type Point} from '../storage'

export function Ink({label,storageKey,children,fail}:{label:string,storageKey:string,children:React.ReactNode,fail:()=>void}){
 const [lines,setLines]=useState<Stroke[]>([])
 const [undo,setUndo]=useState<Stroke[][]>([]),[redo,setRedo]=useState<Stroke[][]>([])
 const [mode,setMode]=useState<'move'|'pen'|'erase'>('pen')
 const draft=useRef<{pointer:number,points:Point[]}|null>(null)
 const [live,setLive]=useState<Point[]>([])
 const [ready,setReady]=useState(false)
 useEffect(()=>{
  let active=true
  read<Stroke[]>(storageKey).then(value=>{if(active&&Array.isArray(value))setLines(value)}).catch(fail).finally(()=>{if(active)setReady(true)})
  return ()=>{active=false}
 },[storageKey])
 function commit(next:Stroke[],way='draw'){
  setUndo(way==='undo'?undo.slice(0,-1):[...undo.slice(-39),lines])
  setRedo(way==='undo'?[...redo,lines]:way==='redo'?redo.slice(0,-1):[])
  setLines(next);void save(storageKey,next).catch(fail)
 }
 function point(e:React.PointerEvent<SVGSVGElement>):Point{
  const r=e.currentTarget.getBoundingClientRect()
  return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]
 }
 function cancel(){draft.current=null;setLive([])}
 function draw(e:React.PointerEvent<SVGSVGElement>){
  const d=draft.current
  if(!d||d.pointer!==e.pointerId)return
  const p=point(e),prev=d.points[d.points.length-1]
  if(Math.hypot(p[0]-prev[0],p[1]-prev[1])>.002)d.points.push(p)
  if(mode==='pen')setLive(d.points.slice())
 }
 return <>
 <div className="tk-head"><strong className="tk-tag">{label}</strong><div className="tk-tools" role="group" aria-label="Soru araçları">
 {([['move','Gezin',Hand],['pen','Kalem',Pencil],['erase','Silgi',Eraser]] as const).map(([tool,name,Icon])=>
 <button key={tool} aria-label={name} title={name} disabled={!ready} aria-pressed={mode===tool} onClick={()=>{cancel();setMode(tool)}}><Icon size={17}/>{tool==='pen'&&<span>{name}</span>}</button>)}
 <button aria-label="Geri al" disabled={!undo.length} onClick={()=>commit(undo.at(-1)!,'undo')}><Undo2 size={17}/></button>
 <button aria-label="Yinele" disabled={!redo.length} onClick={()=>commit(redo.at(-1)!,'redo')}><Redo2 size={17}/></button>
 </div></div>
 <div className="tk-sheet">
 {children}
 <div className="tk-pad">{!lines.length&&!live.length&&(mode==='pen'?'İşlemlerini buraya yazabilirsin':mode==='erase'?'Silmek için çizgiye dokun':'Kalemle çöz')}</div>
 <svg aria-label="Çizim alanı" viewBox="0 0 1000 1000" preserveAspectRatio="none"
 style={{pointerEvents:!ready||mode==='move'?'none':'auto',touchAction:'none'}}
 onPointerDown={e=>{
  if(!e.isPrimary||e.button!==0||draft.current)return
  e.currentTarget.setPointerCapture(e.pointerId)
  draft.current={pointer:e.pointerId,points:[point(e)]}
 }}
 onPointerMove={draw} onPointerCancel={cancel} onLostPointerCapture={cancel}
 onPointerUp={e=>{
  const d=draft.current
  if(!d||d.pointer!==e.pointerId)return
  draw(e)
  if(mode==='pen'){
   // A tap selects a choice. A stroke across choices still draws.
   const [x,y]=d.points[0],r=e.currentTarget.getBoundingClientRect()
   if(d.points.every(([a,b])=>Math.hypot((a-x)*r.width,(b-y)*r.height)<5)){
    const buttons=e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('.tk-choices button')
    const hit=Array.from(buttons??[]).find(button=>{
     const rect=button.getBoundingClientRect()
     return e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom
    })
    if(hit){cancel();hit.click();return}
   }
   if(d.points.length===1)d.points.push([d.points[0][0]+.001,d.points[0][1]])
   commit([...lines,{part:-1,points:d.points}])
  }else if(mode==='erase'){
   const left=lines.filter(l=>!l.points.some(a=>d.points.some(b=>Math.hypot(a[0]-b[0],a[1]-b[1])<.04)))
   if(left.length!==lines.length)commit(left)
  }
  cancel()
 }}>
 {[...lines.map(s=>s.points),live].map((pts,i)=>pts.length>0&&<polyline key={i} points={pts.map(p=>p.map(x=>x*1000).join(',')).join(' ')} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" fill="none" stroke="#2461cf"/>)}
 </svg>
 </div></>
}
