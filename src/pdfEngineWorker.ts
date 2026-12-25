import {readFileBytes} from './fileRead';

export type Engine = 'rust' | 'go';
export type Box = [number, number, number, number];
export type NativePage = {page:number; status:string; key_heading?:boolean;
    questions?:{number:number; lane:number; box:Box; labels:string; review:boolean}[]};
export type Cell = {status:string; test:number; number:number; choice:string; question_page:number; question_box:Box};
export type Reply = {id:number; status:string; detail?:string; pageCount?:number; exactPrefix?:number;
    pages?:NativePage[]; scan?:{engine:Engine; failed_pages:number; key_pages:number}; rows?:Cell[]};
export const engineRoot=import.meta.env.BASE_URL+'engine-pilot/';
const workerName={rust:'rust-question-worker.js',go:'question-worker.js'};

export function validBox(box:unknown):box is Box {
    return Array.isArray(box)&&box.length===4&&box.every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1)
        &&box[0]<box[2]&&box[1]<box[3];
}
export function validNumber(n:number) {return Number.isSafeInteger(n)&&n>0&&n<=999;}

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
            if(data.id!==id){
                if(data.status==='WASM_RUNTIME_ERROR')fail('Motor analizi tamamlayamadı');
                return;
            }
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

export const MAX_ENGINE_BYTES = 128 * 1024 * 1024;
export const ENGINE_WINDOW = 32;

export async function withPdfEngine<T>(file:File,engine:Engine,signal:AbortSignal,
    run:(opened:Reply,send:(body:object)=>Promise<Reply>)=>Promise<T>):Promise<T> {
    const bytes=await readFileBytes(file);
    if(signal.aborted)throw new Error('Analiz iptal edildi');
    const url=new URL(engineRoot+workerName[engine],location.href);
    if(url.origin!==location.origin)throw new Error('Motor adresi geçersiz');
    const worker=new Worker(url);
    let id=0;
    const send=(body:object,transfer:Transferable[]=[])=>request(worker,++id,body,transfer,signal);
    try{
        const opened=await send({kind:'open',bytes},[bytes]);
        return await run(opened,send);
    }finally{
        worker.terminate();
    }
}
