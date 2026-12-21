import React from 'react'
import geometry from './geometry.json'
// The publisher's F{numerator}{denominator}, P{base}{power}, B{digits} notation.
export function MathText({text}:{text:string}){
 const chunks=text.split(/(F\{[^{}]+\}\{[^{}]+\}|P\{[^{}]+\}\{[^{}]+\}|B\{[^{}]+\}|[−-]?\d+[⁄/][−-]?\d+|~)/g)
 return <>{chunks.map((s,i)=>{
  const f=s.match(/^F\{([^{}]+)\}\{([^{}]+)\}$/)||s.match(/^([−-]?\d+)[⁄\/]([−-]?\d+)$/)
  const p=s.match(/^P\{([^{}]+)\}\{([^{}]+)\}$/),b=s.match(/^B\{([^{}]+)\}$/)
  return f?<span key={i} className="du-frac" aria-label={f[1]+' bölü '+f[2]}><span>{f[1]}</span><span>{f[2]}</span></span>:p?<span key={i}>{p[1]}<sup>{p[2]}</sup></span>:b?<span key={i} className="du-overline">{b[1]}</span>:s==='~'?<br key={i}/>:<React.Fragment key={i}>{s}</React.Fragment>
 })}</>
}
const blue='#6950a3',lav='#c7b8e8',ink='#48356a'
export function Visual({code}:{code?:string|null}){
 if(!code)return null
 if(!/^(VIS:|AX:|TREE:)/.test(code)){
  const rows=code.replace(/^T:/,'').split('~').map(r=>r.split('/'))
  return <div className="du-table"><table><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=>i===0?<th scope="col" key={j}><MathText text={v}/></th>:<td key={j}><MathText text={v}/></td>)}</tr>)}</tbody></table></div>
 }
 const parts=code.split(':'),kind=parts[0]==='VIS'?parts[1]:parts[0],a=parts.slice(parts[0]==='VIS'?2:1)
 const n=a.map(Number)
 const label=(x:number,y:number,s:string,k?:string|number)=><text key={k} x={x} y={y} textAnchor="middle" fontSize="13" fill={ink}>{s}</text>
 const line=(x1:number,y1:number,x2:number,y2:number,k?:string|number)=><line key={k} {...{x1,y1,x2,y2}} stroke={blue} strokeWidth="1.5"/>
 const dot=(x:number,y:number,open=false)=><circle cx={x} cy={y} r="4" fill={open?'white':blue} stroke={blue}/>
 let h=80,body:React.ReactNode
 if(kind==='GEO'){
  const fig=geometry[a[0] as keyof typeof geometry]
  if(!fig)return <p role="alert">Geometri şekli bulunamadı.</p>
  h=176
  const scale=1.5,at=(x:number,y:number)=>[20+x*scale,8+y*scale]
  const seg=(coord:number[],i:number,dashed=false)=>{const [x1,y1]=at(coord[0],coord[1]),[x2,y2]=at(coord[2],coord[3]);return <line key={i} {...{x1,y1,x2,y2}} stroke={blue} strokeWidth="1.7" strokeDasharray={dashed?'4 3':undefined}/>}
  body=<>{fig.lines.map((p,i)=>seg(p,i))}{fig.dash.map((p,i)=>seg(p,100+i,true))}{fig.circles.map(([x,y,r],i)=><circle key={i} cx={at(x,y)[0]} cy={at(x,y)[1]} r={r*scale} stroke={blue} strokeWidth="1.6" fill="none"/>)}{fig.labels.map(([x,y,t],i)=>label(at(Number(x),Number(y))[0],at(Number(x),Number(y))[1],String(t),i))}{label(170,172,'Şematik çizim')}</>
 }else if(kind==='FUNC'){
  h=200
  const pts=a[0].split(';').map(p=>p.split(',').map(Number))
  const lo=Math.min(-1,...pts.map(p=>p[0])),hi=Math.max(1,...pts.map(p=>p[0])),low=Math.min(-1,...pts.map(p=>p[1])),high=Math.max(1,...pts.map(p=>p[1]))
  const scale=Math.min(245/(hi-lo),155/(high-low)),at=(u:number,v:number)=>[170+(u-(lo+hi)/2)*scale,16+(high-v)*scale]
  const seg=(u:number[],v:number[],key:string,color=blue,width=1.5)=>{const [x1,y1]=at(u[0],u[1]),[x2,y2]=at(v[0],v[1]);return <line key={key} {...{x1,y1,x2,y2}} stroke={color} strokeWidth={width}/>}
  body=<>{Array.from({length:hi-lo+1},(_,i)=>lo+i).map(i=>seg([i,low],[i,high],'v'+i,lav,.6))}{Array.from({length:high-low+1},(_,i)=>low+i).map(i=>seg([lo,i],[hi,i],'h'+i,lav,.6))}{seg([lo,0],[hi,0],'x',ink)}{seg([0,low],[0,high],'y',ink)}{pts.slice(1).map((p,i)=>seg(pts[i],p,'f'+i,blue,2.4))}{pts.map(([u,v],i)=><g key={'p'+i}>{dot(at(u,v)[0],at(u,v)[1])}{label(at(u,low)[0],at(u,low)[1]+17,String(u))}</g>)}{Array.from({length:high-low+1},(_,i)=>low+i).map(v=>label(at(lo,v)[0]-13,at(lo,v)[1]+4,String(v),'yl'+v))}{label(at(hi,0)[0]+12,at(hi,0)[1]+4,'x')}{label(at(0,high)[0]-8,at(0,high)[1]-5,'y')}</>
 }else if(kind==='VENN3'){
  h=160
  const positions=[[270,137],[115,48],[225,48],[170,34],[170,127],[140,91],[200,91],[170,69]]
  body=<><rect x={60} y={4} width={220} height={151} rx={4} fill="none" stroke={ink}/>{[[142,49],[198,49],[170,96]].map(([x,y],i)=><circle key={i} cx={x} cy={y} r={47} fill={lav} fillOpacity=".15" stroke={blue} strokeWidth="1.5"/>)}{label(72,20,'E')}{label(103,18,'A')}{label(237,18,'B')}{label(230,145,'C')}{positions.map(([x,y],i)=>label(x,y,String(n[i]),i))}</>
 }else if(kind==='VENN'){
  const [left,common,right,outside]=n;h=124
  body=<><rect x={65} y={6} width={210} height={110} rx={4} fill="none" stroke={ink}/><circle cx={142} cy={61} r={43} fill={lav} fillOpacity=".2" stroke={blue} strokeWidth="1.5"/><circle cx={198} cy={61} r={43} fill={lav} fillOpacity=".2" stroke={blue} strokeWidth="1.5"/>{label(80,23,'E')}{label(120,29,'A')}{label(220,29,'B')}{label(130,66,String(left))}{label(170,66,String(common))}{label(210,66,String(right))}{label(260,107,String(outside))}</>
 }else if(['BOUND','PAIR','RAY'].includes(kind)){
  const parts=kind==='PAIR'?[n.slice(0,4),n.slice(4,8)]:[n]
  if(kind==='RAY'){
   const [v,dir,cl]=n,ex=dir===1?310:30;h=72
   body=<>{line(20,28,320,28)}<line x1={170} y1={28} x2={ex} y2={28} stroke={blue} strokeWidth={3}/>{line(ex,28,ex-8*dir,22)}{line(ex,28,ex-8*dir,34)}{dot(170,28,!cl)}{label(170,51,String(v))}</>
  }else{
   const lo=Math.min(...parts.map(p=>p[0]))-1,hi=Math.max(...parts.map(p=>p[1]))+1,at=(x:number)=>30+280*(x-lo)/(hi-lo)
   h=parts.length*57+8
   body=parts.map(([l,r,cl,cr],i)=>{const y=22+i*57;return <g key={i}>{line(20,y,320,y)}<line x1={at(l)} y1={y} x2={at(r)} y2={y} stroke={blue} strokeWidth={3}/>{dot(at(l),y,!cl)}{dot(at(r),y,!cr)}{label(at(l),y+22,String(l))}{label(at(r),y+22,String(r))}{parts.length>1&&label(20,y-8,'AB'[i])}</g>})
  }
 }else if(kind==='V'){
  const [c,k]=n,lo=Math.min(-1,c-3),hi=Math.max(1,c+3),low=Math.min(0,k)-1,high=Math.max(0,k+3)+1
  const scale=Math.min(230/(hi-lo),170/(high-low)),at=(u:number,v:number)=>[170-(hi-lo)*scale/2+(u-lo)*scale,12+(high-v)*scale]
  const seg=(u:number[],v:number[],key:string,color=blue,width=1.5)=>{const [x1,y1]=at(u[0],u[1]),[x2,y2]=at(v[0],v[1]);return <line key={key} {...{x1,y1,x2,y2}} stroke={color} strokeWidth={width}/>}
  h=210
  body=<>{Array.from({length:hi-lo+1},(_,i)=>lo+i).map(i=>seg([i,low],[i,high],'v'+i,lav,.6))}{Array.from({length:high-low+1},(_,i)=>low+i).map(i=>seg([lo,i],[hi,i],'h'+i,lav,.6))}{seg([lo,0],[hi,0],'x',ink)}{seg([0,low],[0,high],'y',ink)}{seg([c-3,k+3],[c,k],'vl')}{seg([c,k],[c+3,k+3],'vr')}{dot(at(c,k)[0],at(c,k)[1])}{[...new Set([0,c])].map(i=>label(at(i,low)[0],at(i,low)[1]+15,String(i),'xl'+i))}{[...new Set([k,k+2])].filter(i=>i!==0).map(i=>label(at(lo,i)[0]-12,at(lo,i)[1]+4,String(i),'yl'+i))}{label(at(hi,0)[0]+10,at(hi,0)[1]+4,'x')}{label(at(0,high)[0]-9,at(0,high)[1],'y')}</>
 }else if(kind==='PLANE'){
  // Clip the shaded polygon against the actual inequalities, not a guessed triangle.
  const [aa,bb,cc]=n,mode=a[3],lo=-1,hi=5
  const at=(x:number,y:number)=>[94+(x-lo)*29,12+(hi-y)*29]
  const clip=(poly:number[][],A:number,B:number,C:number)=>poly.flatMap((p,i)=>{
   const q=poly[(i+1)%poly.length],f=A*p[0]+B*p[1]-C,g=A*q[0]+B*q[1]-C
   const out:number[][]=f<=0?[p]:[];if((f<=0)!==(g<=0)){const t=f/(f-g);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])}return out
  })
  let poly=clip([[lo,lo],[hi,lo],[hi,hi],[lo,hi]],aa,bb,cc)
  if(mode==='quad')poly=clip(clip(poly,-1,0,0),0,-1,0)
  const ends:number[][]=[]
  for(const x of [lo,hi]){const y=(cc-aa*x)/bb;if(y>=lo&&y<=hi)ends.push([x,y])}
  for(const y of [lo,hi]){const x=(cc-bb*y)/aa;if(x>=lo&&x<=hi&&!ends.some(p=>p[0]===x&&p[1]===y))ends.push([x,y])}
  const seg=(u:number[],v:number[],k:string|number,stroke=blue,dash?:string)=>{const [x1,y1]=at(u[0],u[1]),[x2,y2]=at(v[0],v[1]);return <line key={k} {...{x1,y1,x2,y2}} stroke={stroke} strokeWidth={stroke===lav?.7:1.6} strokeDasharray={dash}/>}
  const op=mode==='eq'?'=':mode==='lt'?'<':'≤';h=228
  body=<>{mode!=='eq'&&<polygon points={poly.map(p=>at(p[0],p[1]).join(',')).join(' ')} fill={lav} opacity=".7"/>}{Array.from({length:7},(_,i)=>i+lo).flatMap(i=>[seg([i,lo],[i,hi],'x'+i,lav),seg([lo,i],[hi,i],'y'+i,lav)])}{seg([lo,0],[hi,0],'xaxis',ink)}{seg([0,lo],[0,hi],'yaxis',ink)}{ends.length>=2&&seg(ends[0],ends[1],'boundary',blue,mode==='lt'?'6 4':undefined)}{[0,1,2,3,4].map(i=>label(at(i,0)[0],at(i,0)[1]+14,String(i),'xl'+i))}{[1,2,3,4].map(i=>label(at(0,i)[0]-11,at(0,i)[1]+4,String(i),'yl'+i))}{label(280,at(hi,0)[1],'x')}{label(at(0,hi)[0],10,'y')}{a[4]!=='hide'&&label(170,209,aa+'x+'+bb+'y'+op+cc)}{mode==='quad'&&a[4]!=='hide'&&label(170,225,'x≥0, y≥0')}</>
 }else if(['X','COL','WHOLE','XX'].includes(kind)){
  const total=n[0],w=Math.min(25,300/total)
  function strip(row:number,c1:number,c2=0,name=''){return <g key={row}>{name&&label(16,21+row*25,name)}{Array.from({length:total},(_,j)=><rect key={j} x={28+j*w} y={6+row*25} width={w-.8} height={19} stroke={ink} strokeWidth=".7" fill={j<c1?blue:j<c1+c2?lav:'white'}/>)}</g>}
  const count=kind==='WHOLE'?n[1]+1:kind==='XX'?2:1;h=count*25+8
  body=kind==='WHOLE'?Array.from({length:count},(_,i)=>strip(i,i<count-1?total:n[2])):kind==='XX'?[strip(0,n[1],0,'A'),strip(1,n[2],0,'B')]:strip(0,n[1],kind==='COL'?n[2]:0)
 }else if(kind==='GFR'){
  const [cols,marked,rows,markedRows]=n,w=Math.min(24,310/cols);h=rows*15+10
  body=Array.from({length:rows},(_,r)=>Array.from({length:cols},(_,c)=><rect key={r+'-'+c} x={18+c*w} y={5+r*15} width={w-1} height={14} stroke={ink} strokeWidth=".6" fill={c<marked&&r<markedRows?blue:c<marked||r<markedRows?lav:'white'}/>))
 }else if(['NFR','N2FR','ABFR','MFR','AX','LINE','INT'].includes(kind)){
  h=76;let lo:string,hi:string,ticks:number,points:Record<number,string>={}
  if(kind==='NFR'){[lo,hi]=a;ticks=n[2];points[n[3]]='P'}
  else if(kind==='N2FR'){lo='0';hi='1';ticks=n[0];points[n[1]]='A';points[n[2]]='B'}
  else if(kind==='ABFR'||kind==='MFR'){[lo,hi]=a;ticks=2;points={0:'A',2:'B'};if(kind==='MFR')points[1]='P'}
  else if(kind==='AX'){[lo,hi]=a;ticks=n[1]-n[0];for(const v of a[2].split(',').map(Number))points[v-n[0]]=String(v)}
  else{lo=a[0];hi=a.at(-1)!;ticks=n.at(-1)!-n[0];for(const v of n)points[v-n[0]]=String(v)}
  const at=(i:number)=>30+280*i/Math.max(ticks,1)
  const allTicks=['NFR','N2FR','AX'].includes(kind)
  const positions=allTicks?Array.from({length:ticks+1},(_,i)=>i):Object.keys(points).map(Number)
  body=<>{line(19,31,321,31)}{kind==='INT'&&<line x1={30} y1={31} x2={310} y2={31} stroke={blue} strokeWidth={3}/>}
    {positions.map(i=><g key={i}>{allTicks&&line(at(i),27,at(i),35)}{points[i]!==undefined&&<>{dot(at(i),31,kind==='INT'&&i===ticks)}{kind!=='AX'&&label(at(i),20,points[i])}</>}{kind==='AX'&&label(at(i),53,String(n[0]+i).replace('-','−'))}</g>)}
    {kind!=='AX'&&kind!=='LINE'&&kind!=='INT'&&<>{label(30,53,lo)}{label(310,53,hi)}</>}</>
 }else if(kind==='STAT'){
  const [chart,unit,raw]=a;const pairs=raw.split(',').map(z=>{const [k,v]=z.split('=');return {k,v:Number(v)}})
  h=150
  if(chart==='pie'){
   let theta=-Math.PI/2;const colors=['#603ca3','#b7a5db','#dbd3ec','#8170a3']
   body=<>{pairs.map(({k,v},i)=>{const start=theta;theta+=v*Math.PI/180;const x=(t:number)=>88+59*Math.cos(t),y=(t:number)=>75+59*Math.sin(t);return <g key={k}><path d={`M 88 75 L ${x(start)} ${y(start)} A 59 59 0 ${v>180?1:0} 1 ${x(theta)} ${y(theta)} Z`} fill={colors[i%colors.length]} stroke="white"/><rect x={193} y={22+i*29} width={13} height={13} fill={colors[i%colors.length]}/><text x={215} y={33+i*29} fill={ink} fontSize={12}>{k} · {v}°</text></g>})}</>
  }else{
   const left=38,right=328,bottom=118,top=10*Math.ceil(Math.max(...pairs.map(p=>p.v))/10),step=(right-left)/pairs.length;const y=(v:number)=>bottom-88*v/top,x=(i:number)=>left+(i+.5)*step
   body=<>{[0,top/2,top].map(v=><g key={v}><line x1={left} y1={y(v)} x2={right} y2={y(v)} stroke="#d3cce2"/><text x={left-5} y={y(v)+4} textAnchor="end" fontSize={10} fill={ink}>{v}</text></g>)}<text x={left} y={13} fontSize={11} fill={ink}>{unit}</text>{pairs.map(({k,v},i)=><g key={k}>{chart==='line'?<>{i>0&&line(x(i-1),y(pairs[i-1].v),x(i),y(v))}{dot(x(i),y(v))}</>:<rect x={x(i)-(chart==='hist'?step:step*.52)/2} y={y(v)} width={chart==='hist'?step:step*.52} height={bottom-y(v)} fill={lav} stroke={blue} strokeWidth={chart==='hist'?1:0}/>} {label(x(i),y(v)-7,String(v))}{label(x(i),bottom+16,k)}</g>)}{line(left,bottom,right,bottom)}</>
  }
 }else if(kind==='FLOW'){
  const w=300/a.length;h=55;body=a.map((v,i)=><g key={i}><rect x={20+i*w} y={8} width={w-5} height={35} rx={4} fill={lav}/>{label(20+i*w+(w-5)/2,29,v)}{i<a.length-1&&line(20+(i+1)*w-5,25,20+(i+1)*w,25)}</g>)
 }else if(kind==='RECT'){
  h=78;body=<><rect x="108" y="22" width="124" height="38" fill={lav} stroke={blue}/>{label(170,16,a[1]+(a[1]==='?'?'':' cm'))}{label(78,44,a[0]+(a[0]==='?'?'':' cm'))}{a[2]&&label(170,44,a[2]+' cm²')}</>
 }else if(kind==='CYCLE'){
  h=110;body=<><circle cx="170" cy="55" r="36" fill="none" stroke={blue}/>{a.map((v,i)=>{const angle=2*Math.PI*i/a.length,x=170+36*Math.sin(angle),y=55-36*Math.cos(angle);return <g key={i}><circle cx={x} cy={y} r="12" fill={lav}/>{label(x,y+4,v)}</g>})}</>
 }else if(kind==='TREE'){
  h=105;const vals=parts[0]==='TREE'?a[0].split('/'):a
  const nodes=parts[0]==='TREE'?[[170,16,vals[0]],[100,64,vals[1]],[240,64,vals[2]]]:[[170,13,'?'],[100,43,'?'],[240,43,'?'],...vals.map((v,i)=>[40+i*85,84,v])]
  body=<>{line(170,20,100,45)}{line(170,20,240,45)}{parts[0]!=='TREE'&&[40,125,210,295].map((x,i)=>line(i<2?100:240,47,x,84,i))}{nodes.map(([x,y,v],i)=><g key={i}><rect x={Number(x)-18} y={Number(y)-12} width="36" height="23" rx="4" fill={lav}/>{label(Number(x),Number(y)+4,String(v))}</g>)}</>
 }else return <p role="alert">Görsel biçimi desteklenmiyor.</p>
 return <svg role="img" aria-label={kind==='FUNC'?'Fonksiyon grafiği, soldan sağa birleşen noktalar: '+a[0]:kind==='STAT'?a[0]+' grafiği: '+a[2]:kind==='VENN3'?'Üç kümeli Venn şeması: hiçbiri '+n[0]+', yalnız A '+n[1]+', yalnız B '+n[2]+', yalnız A ve B '+n[3]+', yalnız C '+n[4]+', yalnız A ve C '+n[5]+', yalnız B ve C '+n[6]+', üçü de '+n[7]:kind==='VENN'?'Venn şeması: yalnız A '+n[0]+', her ikisi '+n[1]+', yalnız B '+n[2]+', hiçbiri '+n[3]:'Sorudaki matematiksel şekil'} className="du-visual" viewBox={'0 0 340 '+h}>{body}</svg>
}
