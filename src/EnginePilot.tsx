import {useEffect, useRef, useState} from 'react';
import {cropBatch, openPdf} from './pdf';
import {uid, type Bank, type Region} from './storage';

type Engine = 'rust' | 'go';
type Box = [number, number, number, number];
type Question = {id:string; page:number; number:number; box:Box; labels:string; test?:number; suggested?:string};
type NativePage = {page:number; status:string; key_heading?:boolean;
    questions?:{number:number; lane:number; box:Box; labels:string; review:boolean}[]};
type Cell = {status:string; test:number; number:number; choice:string; question_page:number; question_box:Box};
type Reply = {id:number; status:string; detail?:string; pageCount?:number; exactPrefix?:number;
    pages?:NativePage[]; scan?:{engine:Engine; failed_pages:number; key_pages:number}; rows?:Cell[]};
const root=import.meta.env.BASE_URL+'engine-pilot/';
const workerName={rust:'rust-question-worker.js',go:'question-worker.js'};

function validBox(box:unknown):box is Box {
    return Array.isArray(box)&&box.length===4&&box.every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1)
        &&box[0]<box[2]&&box[1]<box[3];
}
function region(q:Question):Region {
    const [x,y,right,bottom]=q.box;
    return {page:q.page,x,y,w:right-x,h:bottom-y,number:q.number,choiceCount:q.labels.length===4?4:5};
}
function validNumber(n:number) {return Number.isSafeInteger(n)&&n>0&&n<=999;}

function request(worker:Worker, id:number, body:object, transfer:Transferable[], signal:AbortSignal) {
    return new Promise<Reply>((resolve,reject)=>{
        const clean=()=>{
            clearTimeout(timer);
            worker.removeEventListener('message',message);
            worker.removeEventListener('error',error);
            signal.removeEventListener('abort',cancel);
        };
        const fail=(message:string)=>{clean();reject(new Error(message));};
        const cancel=()=>fail('Analiz iptal edildi');
        const error=()=>fail('Motor çalıştırılamadı');
        const message=({data}:MessageEvent<Reply>)=>{
            if(data.id!==id)return;
            clean();
            if(data.status!=='OK')reject(new Error(data.detail||data.status));
            else resolve(data);
        };
        const timer=setTimeout(()=>fail('Analiz süresi doldu'),300_000);
        if(signal.aborted){cancel();return;}
        worker.addEventListener('message',message);
        worker.addEventListener('error',error);
        signal.addEventListener('abort',cancel,{once:true});
        try{worker.postMessage({...body,id},transfer);}catch(e){fail(String(e));}
    });
}
function say(e:unknown){return e instanceof Error?e.message:String(e);}

export default function EnginePilot({prepare}:{prepare:(bank:Bank)=>void}) {
    const [engine,setEngine]=useState<Engine>('rust');
    const [mode,setMode]=useState<'window'|'reverse'>('window');
    const [file,setFile]=useState<File|null>(null);
    const [from,setFrom]=useState(1),[to,setTo]=useState(8);
    const [test,setTest]=useState('');
    const [questions,setQuestions]=useState<Question[]>([]);
    const [selected,setSelected]=useState('');
    const [image,setImage]=useState('');
    const [answers,setAnswers]=useState<Record<string,string>>({});
    const [busy,setBusy]=useState(false),[note,setNote]=useState('');
    const control=useRef<AbortController|null>(null);
    useEffect(()=>()=>control.current?.abort(),[]);
    const filtered=questions.filter(q=>!test||String(q.test)===test);
    const current=filtered.find(q=>q.id===selected);
    const tests=[...new Set(questions.flatMap(q=>q.test?[q.test]:[]))].sort((a,b)=>a-b);
    function reset(){setQuestions([]);setSelected('');setTest('');setImage('');setAnswers({});setNote('');}

    async function analyze(){
        if(!file||busy)return;
        if(file.size===0||file.size>128*1024*1024){setNote('PDF en fazla 128 MiB olabilir.');return;}
        if(mode==='window'&&(!Number.isSafeInteger(from)||!Number.isSafeInteger(to)||from<1||to<from||to-from>=32)){
            setNote('En fazla 32 sayfalık geçerli bir aralık seç.');return;
        }
        reset();setBusy(true);setNote('PDF cihazında açılıyor…');
        const controller=new AbortController();
        control.current=controller;
        let worker:Worker|undefined;
        try{
            const bytes=await file.arrayBuffer();
            if(controller.signal.aborted)throw new Error('Analiz iptal edildi');
            const url=new URL(root+workerName[engine],location.href);
            if(url.origin!==location.origin)throw new Error('Motor adresi geçersiz');
            worker=new Worker(url);
            const send=(id:number,body:object,transfer:Transferable[]=[])=>request(worker!,id,body,transfer,controller.signal);
            const opened=await send(1,{kind:'open',bytes},[bytes]);
            const end=Math.min(to,opened.exactPrefix??0);
            if(mode==='window'&&end<from)throw new Error('Seçilen sayfalar okunamadı');
            setNote(mode==='reverse'?'Cevap anahtarları ve sorular sondan başa taranıyor…':'Sorular aranıyor…');
            const result=await send(2,mode==='reverse'?{kind:'reverse-answers'}:{kind:'analyze',first:from-1,end});
            let found:Question[], summary:string;
            if(mode==='reverse'){
                if(!Array.isArray(result.rows)||result.scan?.engine!==engine)throw new Error('Motor kayıtları eksik');
                found=result.rows.flatMap(r=>r.status==='MATCH_CANDIDATE'&&validNumber(r.test)&&validNumber(r.number)
                    &&Number.isSafeInteger(r.question_page)&&r.question_page>=0&&r.question_page<(opened.pageCount??0)
                    &&validBox(r.question_box)&&/^[A-E]$/.test(r.choice)?[{
                        id:`t${r.test}-n${r.number}`,page:r.question_page,number:r.number,labels:'ABCDE',
                        box:r.question_box,test:r.test,suggested:r.choice}]:[]);
                summary=`${result.scan.key_pages} anahtar sayfası · ${result.rows.length} cevap hücresi · ${result.rows.length-found.length} bağlantı bekliyor`;
                if(result.scan.failed_pages)summary+=` · ${result.scan.failed_pages} sayfa okunamadı`;
            }else{
                if(!Array.isArray(result.pages))throw new Error('Motor sayfa kayıtları eksik');
                found=result.pages.flatMap(p=>p.status==='OK'&&!p.key_heading&&p.page>=from-1&&p.page<end
                    ?(p.questions??[]).flatMap((q,i)=>!q.review&&validNumber(q.number)&&validBox(q.box)&&/^(ABCD|ABCDE)$/.test(q.labels)
                        ?[{id:`p${p.page}-q${i}`,page:p.page,number:q.number,box:q.box,labels:q.labels}]:[]):[]);
                summary=`Sayfa ${from}–${end} · aralıktaki okunamayan sayfa ${result.pages.filter(p=>p.status!=='OK').length}`;
                if(end<to)summary+=' · aralık erişilebilir sayfalara kısaltıldı';
            }
            found.sort((a,b)=>a.page-b.page||a.number-b.number);
            setQuestions(found);setSelected(found[0]?.id??'');
            setNote(`${found.length} soru adayı · ${summary}`);
        }catch(e){setNote(say(e));}
        finally{worker?.terminate();control.current=null;setBusy(false);}
    }
    async function preview(){
        if(!file||!current||busy)return;
        setBusy(true);setImage('');
        try{
            const page=current.page+1;
            const pages=await openPdf(file,undefined,{from:page,to:page});
            const [[crop]]=await cropBatch(pages,[[region(current)]]);
            if(!crop)throw new Error('Seçilen bölge kırpılamadı');
            setImage(crop);
        }catch(e){setNote(say(e));}finally{setBusy(false);}
    }
    async function proceed(){
        if(!file||!current||busy)return;
        const batch=filtered.slice(filtered.indexOf(current)).filter(q=>q.page-current.page<32).slice(0,24);
        setBusy(true);
        try{
            const parts=batch.map(q=>[region(q)]);
            const pages=await openPdf(file,undefined,{from:current.page+1,to:batch[batch.length-1].page+1});
            const images=await cropBatch(pages,parts);
            if(images.some(parts=>!parts[0]))throw new Error('Bazı soru bölgeleri kırpılamadı');
            prepare({id:uid(),title:file.name.replace(/\.pdf$/i,'')+' · '+engine.toUpperCase(),
                questions:batch.map((q,i)=>({id:uid(),section:'PDF',number:i+1,sourceNumber:q.number,
                    ...(q.test?{sourceTest:'test-'+q.test}:{}),labels:[...q.labels],images:images[i],regions:parts[i],
                    ...(answers[q.id]?{answer:answers[q.id]}:{})}))});
        }catch(e){setNote(say(e));}finally{setBusy(false);}
    }
    return <details className="card" onToggle={e=>{if(!e.currentTarget.open)control.current?.abort();}}>
        <summary>Güncel PDF motorunu dene</summary>
        <p>PDF cihazında işlenir. Bu paneli kapatıp alıştığın PDF akışını kullanabilirsin. <a href={root+'demo.pdf'} download>Örnek PDF indir</a></p>
        <fieldset disabled={busy}>
            <label>Motor <select aria-label="Motor" value={engine} onChange={e=>{setEngine(e.target.value as Engine);reset();}}>
                <option value="rust">Rust</option><option value="go">Go</option>
            </select></label>
            <label>İşlem <select aria-label="İşlem" value={mode} onChange={e=>{setMode(e.target.value as typeof mode);reset();}}>
                <option value="window">Sayfa aralığından soru bul</option>
                <option value="reverse">Belgeyi sondan tara · cevap anahtarı</option>
            </select></label>
            <label>Pilot için PDF seç <input aria-label="Pilot için PDF seç" type="file" accept=".pdf,application/pdf"
                onChange={e=>{setFile(e.currentTarget.files?.[0]??null);reset();}}/></label>
            {mode==='window'?<div className="fields">
                <label>İlk sayfa <input type="number" min={1} value={from} onChange={e=>{setFrom(Number(e.target.value));reset();}}/></label>
                <label>Son sayfa <input type="number" min={1} value={to} onChange={e=>{setTo(Number(e.target.value));reset();}}/></label>
            </div>:<p>Otomatik soru bağlantısı pilotta numaralı İngilizce YDT denemelerinde çalışır. Diğer belgelerde anahtar sayfaları ve bekleyen hücre sayısı görünür.</p>}
            <button disabled={!file} onClick={()=>void analyze()}>Motorla analiz et</button>
        </fieldset>
        {busy&&control.current&&<button onClick={()=>control.current?.abort()}>Analizi iptal et</button>}
        <p role="status">{note}</p>
        {!!questions.length&&<fieldset disabled={busy}>
            {!!tests.length&&<label>Test <select aria-label="Test" value={test} onChange={e=>{
                const value=e.target.value;
                setTest(value);setImage('');setSelected(questions.find(q=>!value||String(q.test)===value)?.id??'');
            }}><option value="">Hepsi</option>{tests.map(n=><option key={n} value={n}>{n}. Deneme</option>)}</select></label>}
            <label>Soru <select aria-label="Soru" value={selected} onChange={e=>{setSelected(e.target.value);setImage('');}}>
                {filtered.map(q=><option key={q.id} value={q.id}>Sayfa {q.page+1} · Soru {q.number}</option>)}
            </select></label>
            <button disabled={!current} onClick={()=>void preview()}>Kırpımı önizle</button>
            {image&&<img className="preview" src={image} alt="Motorun kırptığı soru"/>}
            {current?.suggested&&<p>Motorun cevap önerisi {current.suggested}. Kaynakla karşılaştırıp doğrulayabilirsin.</p>}
            {current&&image&&<label>Doğrulanmış cevap <select aria-label="Doğrulanmış cevap" value={answers[current.id]??''}
                onChange={e=>setAnswers({...answers,[current.id]:e.target.value})}>
                <option value="">Puanlama dışı</option>{[...current.labels].map(c=><option key={c}>{c}</option>)}
            </select></label>}
            <button disabled={!current} onClick={()=>void proceed()}>Soruları Study’de aç</button>
        </fieldset>}
    </details>;
}
