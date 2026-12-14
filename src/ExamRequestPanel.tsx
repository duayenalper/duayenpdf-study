import {useEffect,useMemo,useRef,useState} from 'react'
import {ChevronLeft,ChevronRight,FileText} from 'lucide-react'
import {Sheet,Images,reasons,type Row} from './Study'
import {download,type Attempt} from './storage'
import {supportsFileShare} from './fileTransfer'
import {readFileBytes} from './fileRead'
import {filterPool,groupNames,requestMail,requestPool,requestRecipient,requestText,requestTitle,summary,type Item} from './examRequest'
import type {ProgramData} from './program'
import type {PDFDocumentProxy} from 'pdfjs-dist'

type Props={rows:Row[];attempts:Attempt[];programs?:ProgramData;day:string}
type Prepared={file:File;items:Item[]}
const toggle=<T,>(list:T[],value:T)=>list.includes(value)?list.filter(x=>x!==value):[...list,value]

export function ExamRequest(props:Props){
 const [open,set]=useState(false)
 return <><button className="ask-exam" onClick={()=>set(true)}><FileText aria-hidden/>Özel deneme iste<ChevronRight aria-hidden/></button>
 {open&&<Selection {...props} close={()=>set(false)}/>}</>
}

export function Selection({rows,attempts,programs,day,close,sample=false}:Props&{sample?:boolean;close:()=>void}){
 const pool=useMemo(()=>requestPool(rows,attempts,programs),[rows,attempts,programs])
 const [verified,verify]=useState<{pool:Item[];items:Item[]}>()
 const [groups,setGroups]=useState(sample?[0,1,2]:[0]),[subjects,setSubjects]=useState<string[]>([])
 const [source,setSource]=useState(''),[days,setDays]=useState(0),[excluded,exclude]=useState<string[]>([])
 const [key,setKey]=useState(sample),[reason,setReason]=useState(false),[busy,wait]=useState(false)
 const [error,fail]=useState(''),[prepared,prepare]=useState<Prepared>()
 const lock=useRef(false)
 useEffect(()=>{
  let cancelled=false
  // Check one fragment at a time. A corrupt part invalidates its whole question.
  async function check(){
   const items:Item[]=[]
   for(const row of pool){
    try{
     for(const src of row.q.images){
      if(cancelled)return
      const img=new Image()
      img.src=src
      await img.decode()
     }
     items.push(row)
    }catch{continue}
   }
   if(!cancelled)verify({pool,items})
  }
  void check()
  return ()=>{cancelled=true}
 },[pool])
 const ready=verified?.pool===pool
 const items=ready?verified.items:[]
 const courses=[...new Set(items.map(r=>r.subject))].sort((a,b)=>a.localeCompare(b,'tr'))
 const sources=new Map(items.filter(r=>r.source&&r.sourceId).map(r=>[r.sourceId,r.source]))
 const names=new Map<string,number>()
 for(const title of sources.values())names.set(title,(names.get(title)??0)+1)
 const filtered=filterPool(items,subjects,days,source,day)
 const counts=summary(filtered).counts
 const choices=filtered.filter(r=>groups.includes(r.group))
 const selected=choices.filter(r=>!excluded.includes(r.q.id))
 const info=summary(selected)
 async function generate(){
  if(!selected.length||lock.current)return
  lock.current=true;wait(true);fail('')
  try{
   const {notebookPdf}=await import('./notebookPdf')
   const details=new Map(selected.map(r=>[r.id,r]))
   const blob=await notebookPdf(selected,false,r=>{
    const why=r.a.reflections?.[r.q.id]?.reason
    return reason&&why?'Hata nedeni: '+reasons[why]:''
   },{day,key,sample,...info,describe:r=>details.get(r.id)!})
   const file=new File([blob],sample?'Duayen-Study-Ornek-Calisma.pdf':'Duayen-Study-Deneme-Talebi-'+day+'.pdf',{type:blob.type})
   prepare({file,items:selected})
  }catch{fail('PDF hazırlanamadı. Seçimini koruduk. Daha az soruyla yeniden deneyebilirsin.')}
  finally{lock.current=false;wait(false)}
 }
 if(prepared&&sample)return <Sheet title="Örnek çalışma" close={close}><div className="exam-request stack">
  <Preview file={prepared.file}/>
  <button className="solid" onClick={()=>download(prepared.file,prepared.file.name)}>PDF’yi indir</button>
  <button onClick={()=>prepare(undefined)}>Seçime dön</button>
 </div></Sheet>
 if(prepared)return <Delivery {...prepared} back={()=>prepare(undefined)} close={close}/>
 return <Sheet title={sample?'Örnek çalışma':'Özel deneme iste'} close={close}>
 <div className="exam-request stack">
 {!sample&&<p>Zorlandığın soruları seç. Bu sorulardan hareketle sana özel bir deneme hazırlanmasını iste.</p>}
 {!ready?<p role="status">Görseller kontrol ediliyor…</p>:<>
 {items.length<pool.length&&<small>Görseli okunamayan {pool.length-items.length} soru çıkarıldı.</small>}
 <fieldset disabled={busy}>
 <legend>Soru türleri</legend>
 {groupNames.map((name,i)=><label key={name}><input type="checkbox" aria-label={name} checked={groups.includes(i)} onChange={()=>setGroups(toggle(groups,i))}/>{name}<b>{counts[i]}</b></label>)}
 <details><summary>{subjects.length?subjects.join(', '):'Tüm dersler'}</summary>
 <button onClick={()=>setSubjects([])} aria-pressed={!subjects.length}>Tüm dersler</button>
 {courses.map(c=><label key={c}><input type="checkbox" checked={subjects.includes(c)} onChange={()=>setSubjects(toggle(subjects,c))}/>{c}</label>)}</details>
 <div className="request-filters"><label>Dönem<select value={days} onChange={e=>setDays(+e.target.value)}>
 {[0,7,30,90].map(d=><option key={d} value={d}>{d?'Son '+d+' gün':'Tüm zamanlar'}</option>)}</select></label>
 {sources.size>0&&<label>Kaynak<select value={source} onChange={e=>setSource(e.target.value)}>
 <option value="">Tüm kaynaklar</option>{[...sources].map(([id,title],i)=><option key={id} value={id}>{title}{names.get(title)!>1?' · '+(i+1):''}</option>)}</select></label>}
 </div>
 <div className="request-summary" role="status">{selected.length?<><strong>{selected.length} soru seçildi</strong><small>{info.groups}</small><small>{info.subjects.join(' · ')}</small></>:'Bu filtrelere uygun soru bulunamadı.'}</div>
 {!!choices.length&&<details><summary>Soruları incele · {selected.length}/{choices.length}</summary>
 {choices.map((r,i)=><article key={r.id}><label><input type="checkbox" aria-label={'Seçime ekle '+(i+1)} checked={!excluded.includes(r.q.id)} onChange={()=>exclude(toggle(excluded,r.q.id))}/>
 {[r.subject,r.source,'Soru '+(r.q.sourceNumber||r.q.number)].filter(Boolean).join(' · ')}</label><Images q={r.q}/></article>)}</details>}
 <label><input type="checkbox" checked={key} onChange={()=>setKey(!key)}/>Sona cevap anahtarı ekle</label>
 <label><input type="checkbox" checked={reason} onChange={()=>setReason(!reason)}/>Hata nedenlerini ekle</label>
 </fieldset>
 {error&&<p role="alert">{error}</p>}
 <div className="request-footer"><button className="solid" disabled={busy||!selected.length} onClick={generate}>{busy?'Hazırlanıyor…':'PDF’yi önizle'}</button></div>
 </>}
 </div></Sheet>
}

function Preview({file}:{file:File}){
 const [doc,setDoc]=useState<PDFDocumentProxy>(),[page,turn]=useState(1),[failed,fail]=useState(false)
 const canvas=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  let cancelled=false,dispose=()=>{}
  async function load(){
   const [{previewDocument},data]=await Promise.all([import('./pdf'),readFileBytes(file)])
   if(cancelled)return
   const task=previewDocument(data)
   dispose=()=>{void task.destroy()}
   const pdf=await task.promise
   if(!cancelled)setDoc(pdf)
  }
  load().catch(()=>{if(!cancelled)fail(true)})
  return ()=>{cancelled=true;dispose()}
 },[file])
 useEffect(()=>{
  if(!doc)return
  let cancelled=false,stop=()=>{}
  doc.getPage(page).then(async p=>{
   if(cancelled)return
   const c=canvas.current!,viewport=p.getViewport({scale:2})
   c.width=viewport.width;c.height=viewport.height
   const task=p.render({canvasContext:c.getContext('2d')!,viewport})
   stop=()=>task.cancel()
   await task.promise
   p.cleanup()
  }).catch(()=>{if(!cancelled)fail(true)})
  return ()=>{cancelled=true;stop()}
 },[page,doc])
 if(failed)return <p role="alert">Önizleme açılamadı. PDF’yi indirerek kontrol edebilirsin.</p>
 return doc?<><canvas ref={canvas} aria-label={'PDF sayfası '+page}/>
 <div className="between"><button aria-label="Önceki sayfa" disabled={page===1} onClick={()=>turn(page-1)}><ChevronLeft/></button>
 {page} / {doc.numPages}<button aria-label="Sonraki sayfa" disabled={page===doc.numPages} onClick={()=>turn(page+1)}><ChevronRight/></button></div></>:<p>Önizleme açılıyor…</p>
}

function Delivery({file,items,back,close}:Prepared&{back:()=>void;close:()=>void}){
 const [length,setLength]=useState('Hazırlayan belirlesin'),[level,setLevel]=useState('Hazırlayan belirlesin')
 const [note,setNote]=useState(''),[status,tell]=useState(''),[busy,wait]=useState(false)
 const body=requestText(items,length,level,note),mail=requestMail(body),share=supportsFileShare(file)
 const save=()=>{download(file,file.name);tell('İndirme başlatıldı.')}
 async function send(){
  wait(true);tell('')
  try{
   await navigator.share({files:[file],title:requestTitle,text:body})
   tell('Paylaşım penceresi kapandı. Gönderimi seçtiğin uygulamada kontrol et.')
  }catch(e){
   tell(e instanceof Error&&e.name==='AbortError'?'Paylaşım iptal edildi.':'Paylaşım açılamadı. PDF’yi indirip talep metnini kopyalayabilirsin.')
  }finally{wait(false)}
 }
 async function copy(){
  try{await navigator.clipboard.writeText(body);tell('Talep metni kopyalandı.')}
  catch{tell('Metni aşağıdaki alandan seçip kopyalayabilirsin.')}
 }
 return <Sheet title="Talep önizlemesi" close={close}><div className="exam-request stack">
 <button onClick={back}>Seçimi düzenle</button>
 <Preview file={file}/>
 <button onClick={save}>PDF’yi indir</button>
 {!mail&&<small>Duayen için talep adresi henüz tanımlanmadı. Dosyayı ve metni kendi eğitmeninle paylaşabilirsin.</small>}
 <details><summary>Deneme talebi gönder</summary>
 <label>Soru sayısı<select value={length} onChange={e=>setLength(e.target.value)}>{['Hazırlayan belirlesin','10 soru','20 soru','40 soru'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Zorluk<select value={level} onChange={e=>setLevel(e.target.value)}>{['Hazırlayan belirlesin','Kolay','Orta','Zor','Karma'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label>Ek açıklama<textarea maxLength={500} value={note} onChange={e=>setNote(e.target.value)}/></label>
 <p>Yalnızca paylaşma hakkına sahip olduğun içerikleri ilet. PDF'ni göndermeden önce kontrol edebilirsin.</p>
 {mail&&<p>Talep adresi: {requestRecipient}</p>}
 <small>{file.name}</small>
 <textarea aria-label="Talep metni" readOnly rows={10} value={body} onFocus={e=>e.target.select()}/>
 <button onClick={copy}>Talep metnini kopyala</button>
 {share&&<button className="solid" disabled={busy} onClick={send}>PDF ve metni paylaş</button>}
 {!share&&<small>PDF’yi indir ve iletine dosya olarak ekle.</small>}
 {mail&&<><p>E-posta taslağına indirdiğin PDF’yi kendin ekle.</p><a href={mail} onClick={save}>PDF’yi indir ve e-posta taslağını aç</a></>}
 </details><p role="status">{status}</p>
 </div></Sheet>
}
