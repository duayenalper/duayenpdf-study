// A local, single-document Worker. Closing the Worker reclaims all engine memory.
let engine;
let busy=false;
const decoder=new TextDecoder();
function read(size) {
    return JSON.parse(decoder.decode(new Uint8Array(engine.memory.buffer,engine.qv4_output(),size)));
}
async function loadEngine(bytes) {
    const module=await WebAssembly.compile(bytes);
    // The reactor receives input through its exported buffer. The host only
    // supplies clock and randomness, with no filesystem or networking handles.
    const wasi={
        clock_time_get(clock,_precision,result){
            const time=clock===0?Date.now():performance.now();
            new DataView(engine.memory.buffer).setBigUint64(result,BigInt(Math.trunc(time*1e6)),true);
            return 0;
        },
        random_get(address,length){
            for(let start=0;start<length;start+=65536)
                crypto.getRandomValues(new Uint8Array(engine.memory.buffer,address+start,Math.min(65536,length-start)));
            return 0;
        },
    };
    for(const item of WebAssembly.Module.imports(module)){
        if(item.module!=='wasi_snapshot_preview1'||item.kind!=='function')throw new Error('UNEXPECTED_WASM_IMPORT');
        if(!Object.hasOwn(wasi,item.name))wasi[item.name]=()=>52; // ENOSYS for any OS operation.
    }
    return (await WebAssembly.instantiate(module,{wasi_snapshot_preview1:wasi})).exports;
}
self.onmessage=async ({data})=>{
    if(busy)return self.postMessage({id:data.id,status:'WORKER_BUSY'});
    busy=true;
    try{
        let result, startupMs=0,openMs=0;
        if(data.bytes){
            if(engine)throw new Error('SOURCE_ALREADY_OPEN');
            const start=performance.now();
            const response=await fetch('./duayen-rust-browser.wasm',{credentials:'same-origin'});
            if(!response.ok)throw new Error('WASM_LOAD_FAILED');
            engine=await loadEngine(await response.arrayBuffer());
            startupMs=performance.now()-start;
            const openAt=performance.now();
            const input=new Uint8Array(data.bytes);
            const address=engine.qv4_reserve(input.length);
            if(!address)throw new Error('SOURCE_SIZE_LIMIT');
            new Uint8Array(engine.memory.buffer,address,input.length).set(input);
            result=read(engine.qv4_open());
            openMs=performance.now()-openAt;
            if(result.status!=='OK'||data.kind==='open'){
                self.postMessage({id:data.id,...result,startupMs,openMs,wasmMemoryBytes:engine.memory.buffer.byteLength});
                return;
            }
        }
        if(!engine)throw new Error('SOURCE_NOT_OPEN');
        if(data.kind==='reverse-answers'){
            const size=engine.qv4_reverse_answers();
            const [scan,...rows]=decoder.decode(new Uint8Array(engine.memory.buffer,engine.qv4_output(),size)).trim().split('\n').map(line=>JSON.parse(line));
            if(scan.status!=='SCAN'){
                self.postMessage({id:data.id,status:scan.status});
                return;
            }
            if(rows.pop()?.status!=='END')throw new Error('INCOMPLETE_REVERSE_AUDIT');
            self.postMessage({id:data.id,status:'OK',scan,rows});
            return;
        }
        if(!Number.isInteger(data.first)||!Number.isInteger(data.end)||data.first<0||data.end>100000)
            throw new Error('INVALID_PAGE_WINDOW');
        const start=performance.now();
        result=read(engine.qv4_analyze(data.first,data.end));
        self.postMessage({id:data.id,...result,startupMs,openMs,analysisMs:performance.now()-start,
            wasmMemoryBytes:engine.memory.buffer.byteLength});
    }catch(error){
        self.postMessage({id:data.id,status:'WORKER_ERROR',detail:String(error)});
    }finally{busy=false;}
};
