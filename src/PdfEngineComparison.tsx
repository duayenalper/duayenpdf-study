import {useEffect,useMemo,useRef,useState} from 'react';
import {cropBatch,type Page} from './pdf';
import {
 baselineComparison, comparisonRows, cropRegions, engineNames, nativeComparison, selectedPdfResult,
 type ComparisonEngine, type EngineResult,
} from './pdfComparison';
import {MAX_ENGINE_BYTES,type Engine} from './pdfEngineWorker';
import type {PdfRange,PdfSelection} from './pdfPreparation';
import type {Region} from './storage';
import './pdf-comparison.css';

const engines=['pdfjs','go','rust'] as const;
const nativeEngines=['go','rust'] as const;
const seconds=new Intl.NumberFormat('tr-TR',{minimumFractionDigits:2,maximumFractionDigits:2});
type NativeResults=Partial<Record<Engine,{result:EngineResult}|{error:string}>>;

type Props={
 file:File; pages:Page[]; regions:Region[][]; range?:PdfRange; manualKey:string; choiceCount:number;
 disabled:boolean; action:string; onOpenChange:(open:boolean)=>void; prepare:(selection:PdfSelection)=>void;
};

export default function PdfEngineComparison({file,pages,regions,range,manualKey,choiceCount,disabled,action,onOpenChange,prepare}:Props){
 const [open,setOpen]=useState(false);
 const [results,setResults]=useState<NativeResults>({});
 const [running,setRunning]=useState<Engine>();
 const [selected,setSelected]=useState<ComparisonEngine>('pdfjs');
 const [rowId,setRowId]=useState('');
 const [crops,setCrops]=useState<Partial<Record<ComparisonEngine,string[]>>>({});
 const [previewError,setPreviewError]=useState(false);
 const [confirmed,setConfirmed]=useState<Partial<Record<Engine,Record<string,string>>>>({});
 const controller=useRef<AbortController|null>(null);
 useEffect(()=>()=>controller.current?.abort(),[]);

 const baseline=useMemo(()=>open&&range?baselineComparison(pages,regions,range,manualKey,choiceCount):undefined,
  [open,pages,regions,range?.from,range?.to,manualKey,choiceCount]);
 const columns=useMemo(()=>{
  const data:Partial<Record<ComparisonEngine,EngineResult>>={pdfjs:baseline};
  for(const engine of nativeEngines){
   const entry=results[engine];
   if(entry&&'result' in entry)data[engine]=entry.result;
  }
  return data;
 },[baseline,results]);
 const rows=useMemo(()=>comparisonRows(columns),[columns]);
 const row=rows.find(item=>item.id===rowId)??rows[0];

 useEffect(()=>{
  setCrops({});
  setPreviewError(false);
  if(!open||!row||running)return;
  let current=true;
  const displayed=engines.flatMap(engine=>{
   const question=row.questions[engine];
   return question?[{engine,regions:cropRegions(pages,question)}]:[];
  });
  void cropBatch(pages,displayed.map(item=>item.regions)).then(images=>{
   if(current)setCrops(Object.fromEntries(displayed.map(({engine},i)=>[engine,images[i].filter(Boolean)])));
  }).catch(()=>{if(current)setPreviewError(true);});
  return ()=>{current=false;};
 },[open,row,pages,running]);

 async function compare(){
  if(!range||disabled||controller.current)return;
  const active=new AbortController();
  controller.current=active;
  setOpen(true);
  onOpenChange(true);
  setResults({});
  setConfirmed({});
  setSelected('pdfjs');
  try{
   // Only one engine holds the document at a time.
   for(const engine of nativeEngines){
    if(active.signal.aborted)break;
    setRunning(engine);
    try{
     const result=await nativeComparison(file,pages,range,engine,active.signal);
     if(!active.signal.aborted)setResults(old=>({...old,[engine]:{result}}));
    }catch(e){
     if(!active.signal.aborted)setResults(old=>({...old,[engine]:{error:e instanceof Error?e.message:String(e)}}));
    }
   }
  }finally{
   if(controller.current===active){controller.current=null;setRunning(undefined);}
  }
 }

 function close(){
  controller.current?.abort();
  controller.current=null;
  setOpen(false);
  onOpenChange(false);
  setRunning(undefined);
  setResults({});
  setCrops({});
  setRowId('');
 }
 const result=columns[selected];
 const sizeAllowed=file.size>0&&file.size<=MAX_ENGINE_BYTES;
 return <section className="card pdf-comparison" aria-label="Motor karşılaştırması">
  {!open?<><button type="button" disabled={disabled||!range||!sizeAllowed} onClick={()=>void compare()}>Motorları karşılaştır</button>
   {!sizeAllowed&&<p>Karşılaştırma en fazla 128 MiB PDF’lerde kullanılabilir.</p>}</>:<>
   <div className="pdf-comparison-heading"><h2>Motor karşılaştırması</h2><button type="button" onClick={close}>Kapat</button></div>
   <p>Sayfa {range?.from}–{range?.to}. Anahtarlar belgenin tamamında aranır. Tüm kırpımlar ortak sayfa görüntüsünden hazırlanır.</p>
   <p>Süreye sayfa çizimi, OCR ve motor açılışı dahil değil. PDF.js anahtarı hazır metinden, Go ve Rust PDF’den arar.</p>
   {running&&<p role="status">{engineNames[running]} analiz ediliyor…</p>}
   {row&&<label>Karşılaştırılacak soru
    <select value={row.id} onChange={e=>{setCrops({});setRowId(e.target.value);}}>
     {rows.map(item=><option key={item.id} value={item.id}>
      Sayfa {item.page+1} · {item.number===undefined?'Numarasız soru':`Soru ${item.number}`}{item.occurrence>1?` (${item.occurrence})`:''}
     </option>)}
    </select>
   </label>}
   {previewError&&<p role="status">Bazı kırpımlar gösterilemedi.</p>}
   <div className="pdf-comparison-scroll" role="region" aria-label="Yan yana motor sonuçları" tabIndex={0}>
    <div className="pdf-comparison-grid" role="group" aria-label="Kullanılacak motor sonucu">
     {engines.map(engine=>{
      const column=columns[engine];
      const entry=engine==='pdfjs'?undefined:results[engine];
      const question=row?.questions[engine];
      const match=question&&column?.matches[question.id];
      const baselineQuestion=row?.questions.pdfjs;
      const baselineLetter=baselineQuestion&&baseline?.matches[baselineQuestion.id]?.letter;
      const isNative=engine!=='pdfjs';
      const matchCount=column?.questions.filter(q=>column.matches[q.id]?.letter).length??0;
      const images=crops[engine];
      return <section key={engine} className="pdf-comparison-column" aria-label={engineNames[engine]}>
       <button type="button" aria-pressed={selected===engine}
        disabled={disabled||!!running||!column?.questions.length} onClick={()=>setSelected(engine)}>
        {engineNames[engine]}{engine==='pdfjs'?' · Varsayılan':''}
       </button>
       {column?<><p><strong>{column.questions.length} soru</strong><br/>{matchCount} {isNative?'anahtar önerisi':'anahtar eşleşmesi'}<br/>{seconds.format(column.duration/1000)} sn</p>
        {column.notes.map(note=><p key={note}>{note}</p>)}
        {row&&(question?<><p>{cropRegions(pages,question).length} kırpım</p>
         {images?.map((image,i)=><img key={i} src={image} alt={`${engineNames[engine]} soru kırpımı ${i+1}`}/>)}
         <p>{match?.letter?`${isNative?'Öneri':'Eşleşme'} ${match.letter}`:match?.status==='ambiguous'?'Anahtar belirsiz':'Anahtar yok'}
          {isNative&&match?.letter&&baselineLetter&&match.letter!==baselineLetter?' · PDF.js ile farklı':''}</p>
         {isNative&&<label>Doğrulanmış cevap
          <select aria-label={engineNames[engine]+' doğrulanmış cevap'} value={confirmed[engine]?.[question.id]??''}
           onChange={e=>{const letter=e.target.value;setConfirmed(old=>({...old,[engine]:{...old[engine],[question.id]:letter}}));}}>
           <option value="">Puanlama dışı</option>
           {[...'ABCDE'.slice(0,question.rs[0]?.choiceCount??choiceCount)].map(letter=><option key={letter}>{letter}</option>)}
          </select>
         </label>}
        </>:<p>Bu soru bulunamadı.</p>)}
       </>:<p>{entry&&'error' in entry?entry.error:running===engine?'Analiz ediliyor…':'Bekliyor…'}</p>}
      </section>;
     })}
    </div>
   </div>
   <p>Go ve Rust’ta yalnızca doğruladığın cevaplar puanlanır.</p>
   <button type="button" className="primary" disabled={disabled||!!running||!result?.questions.length} onClick={()=>{
    if(result)prepare(selectedPdfResult(selected,result,selected==='pdfjs'?{}:confirmed[selected]??{}));
   }}>{action} · {engineNames[selected]}</button>
  </>}
 </section>;
}
