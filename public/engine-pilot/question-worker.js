// Strict local processing. One worker holds one document and accepts bounded windows.
let instance;
let running = false;
async function init() {
    importScripts('./wasm_exec.js');
    const go = new Go();
    const response = await fetch('./duayen-questions.wasm', {credentials:'same-origin'});
    if (!response.ok) throw new Error('WASM_LOAD_FAILED');
    const wasm = await WebAssembly.instantiate(await response.arrayBuffer(),go.importObject);
    instance=wasm.instance;
    go.run(instance).catch(error=>self.postMessage({status:'WASM_RUNTIME_ERROR',detail:String(error)}));
    if (typeof self.duayenOpen !== 'function') throw new Error('WASM_ENTRY_UNAVAILABLE');
}
self.onmessage = async ({data}) => {
    if (running) return self.postMessage({id:data.id,status:'WORKER_BUSY'});
    running=true;
    const started=performance.now();
    try {
        let result, startupMs=0, openMs=0;
        if (data.bytes) {
            if (instance) throw new Error('SOURCE_ALREADY_OPEN');
            await init();
            startupMs=performance.now()-started;
            const openAt=performance.now();
            result=JSON.parse(self.duayenOpen(new Uint8Array(data.bytes)));
            openMs=performance.now()-openAt;
            if (result.status!=='OK'||data.kind==='open') {
                self.postMessage({id:data.id,...result,startupMs,openMs,wasmMemoryBytes:instance.exports.mem.buffer.byteLength});
                return;
            }
        }
        if (!instance) throw new Error('SOURCE_NOT_OPEN');
        if(data.kind==='reverse-answers'){
            const [scan,...rows]=self.duayenReverseAnswers().trim().split('\n').map(line=>JSON.parse(line));
            if(scan.status!=='SCAN'){
                self.postMessage({id:data.id,status:scan.status});
                return;
            }
            if(rows.pop()?.status!=='END')throw new Error('INCOMPLETE_REVERSE_AUDIT');
            self.postMessage({id:data.id,status:'OK',scan,rows});
            return;
        }
        const active=performance.now();
        result=JSON.parse(self.duayenQuestions(data.first,data.end));
        self.postMessage({id:data.id,...result,startupMs,openMs,analysisMs:performance.now()-active,
            wasmMemoryBytes:instance.exports.mem.buffer.byteLength});
    } catch(error) {
        self.postMessage({id:data.id,status:'WORKER_ERROR',detail:String(error)});
    } finally { running=false; }
};
