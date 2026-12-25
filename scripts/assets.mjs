import {cp,mkdir,readdir,readFile,writeFile,stat} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const output=process.env.STUDY_BUILD_DIR||'dist';
const dest=output+'/ocr/v1';await mkdir(dest,{recursive:true});
await cp('node_modules/tesseract.js/dist/worker.min.js',dest+'/worker.min.js');
for(const f of await readdir('node_modules/tesseract.js-core'))if(/\.wasm(\.js)?$/.test(f))await cp('node_modules/tesseract.js-core/'+f,dest+'/'+f);
async function walk(dir){const out=[];for(const f of await readdir(dir)){const p=dir+'/'+f;if((await stat(p)).isDirectory())out.push(...await walk(p));else out.push(p)}return out}
const model=(await walk('node_modules/@tesseract.js-data/tur')).find(f=>f.endsWith('tur.traineddata.gz'));if(!model)throw Error('Türkçe model bulunamadı');
await writeFile(dest+'/tur.traineddata',gunzipSync(await readFile(model)));
const manifest=[];for(const file of await readdir(dest)){const b=await readFile(dest+'/'+file);manifest.push({file,size:b.length,sha256:createHash('sha256').update(b).digest('hex')})}await writeFile(dest+'/manifest.json',JSON.stringify(manifest));
await mkdir(output+'/pdf',{recursive:true});await cp('node_modules/pdfjs-dist/cmaps',output+'/pdf/cmaps',{recursive:true});await cp('node_modules/pdfjs-dist/standard_fonts',output+'/pdf/fonts',{recursive:true});
// Stable release evidence generated from the exact source catalog included in this build.
const courseBooks=[];
for(const id of (await readdir('src/course/books')).filter(s=>/^F\d{2}$/.test(s)).sort()){
 const m=JSON.parse(await readFile('src/course/books/'+id+'/meta.json','utf8'));
 courseBooks.push({id:m.id,title:m.title,lessons:m.expected.lessons,questions:m.expected.practice+m.expected.test_items,...(m.pdfs?{pdfs:m.pdfs}:{})});
}
const assetsHash=createHash('sha256').update(await readFile(output+'/index.html')).digest('hex');
await writeFile(output+'/course-release.json',JSON.stringify({revision:assetsHash,books:courseBooks},null,2)+'\n');
const files=(await walk(output)).map(f=>f.slice(output.length+1)).filter(f=>f!=='sw.js'&&f!=='404.html'&&!f.startsWith('fasikuller/')&&(!f.startsWith('ocr/')||f.endsWith('/manifest.json')));
const worker=`const APP='duayenpdf-study-app-__REV__', OCR='duayenpdf-study-ocr-v1';
const paths=${JSON.stringify(files)};
const scope=self.registration.scope;
const assets=new Set(paths.map(path=>new URL(path,scope).href));
const library=new URL('kitaplik/index.html',scope).href;

self.addEventListener('install',e=>e.waitUntil(
  caches.open(APP).then(c=>c.addAll(['./',...paths])).then(()=>self.skipWaiting())
));
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('duayenpdf-study-app-')&&k!==APP).map(k=>caches.delete(k))))
    .then(()=>self.clients.claim())
));
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(e.request.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith(new URL('fasikuller/',scope).pathname))return;
  const libraryPage=url.origin+url.pathname===library;
  const entry=url.origin+url.pathname===new URL('./',scope).href;
  const release=url.origin+url.pathname===new URL('course-release.json',scope).href;
  e.respondWith((async()=>{
    const o=await caches.open(OCR);
    const a=await caches.open(APP);
    // Refresh the entry/release online, but retain the complete precache offline.
    // Do not clear IndexedDB/localStorage (student writing and progress).
    if((entry&&e.request.mode==='navigate')||release){
      try{const fresh=await fetch(e.request,{cache:'no-cache'});if(fresh.ok)return fresh}catch{}
    }
    // Precached build files have one representation. Preview may add Vary: Origin
    // while a same-origin module request carries a different Origin than precache.
    const hit=await o.match(e.request)||await a.match(e.request,{
      ignoreSearch:libraryPage,ignoreVary:libraryPage||assets.has(url.href)
    });
    if(hit)return hit;
    try{return await fetch(e.request)}
    catch(err){if(e.request.mode==='navigate')return await a.match('./');throw err}
  })());
});
`;
const rev=createHash('sha256').update(await readFile(output+'/index.html')).update(worker).digest('hex').slice(0,12);
await writeFile(output+'/sw.js',worker.replace('__REV__',rev));
await cp(output+'/index.html',output+'/404.html');
