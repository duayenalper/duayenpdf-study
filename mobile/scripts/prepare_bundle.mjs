import {execFileSync} from 'node:child_process';
import {cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises';
import {extname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const app=join(root,'mobile');
const rust=join(app,'rust');
const build=join(app,'.study-build');
const assets=join(app,'assets');
const packed=join(assets,'study');
const ignored=new Set(['404.html','sw.js','CNAME','.nojekyll']);
const mimeTypes={
 '.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8',
 '.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
 '.json':'application/json','.webmanifest':'application/manifest+json',
 '.wasm':'application/wasm','.pdf':'application/pdf','.png':'image/png',
 '.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp',
 '.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf','.otf':'font/otf',
 '.ico':'image/x-icon','.txt':'text/plain; charset=utf-8',
};

async function filesIn(directory){
 const result=[];
 for(const entry of (await readdir(directory,{withFileTypes:true})).sort((a,b)=>a.name.localeCompare(b.name,'en'))){
  const path=join(directory,entry.name);
  if(entry.isDirectory())result.push(...await filesIn(path));
  else if(entry.isFile())result.push(path);
 }
 return result;
}

execFileSync('cargo',['build','--locked','--release','--target','wasm32-unknown-unknown','--target-dir',join(rust,'target')],{cwd:rust,stdio:'inherit'});
execFileSync('npm',['run','build'],{cwd:root,stdio:'inherit',env:{...process.env,STUDY_BUILD_DIR:build,VITE_DEPLOY_ROOT:'1',VITE_STUDY_MOBILE:'1'}});
await cp(join(rust,'target/wasm32-unknown-unknown/release/duayen_study_core.wasm'),join(build,'study-core.wasm'));
await cp(join(app,'scripts/android_files.js'),join(build,'study-android-files.js'));
for(const page of ['index.html','kitaplik/index.html']){
 const path=join(build,page);
 const html=await readFile(path,'utf8');
 await writeFile(path,html.replace('</head>','<script type="module" src="/study-android-files.js"></script></head>'));
}


await mkdir(assets,{recursive:true});
const stage=await mkdtemp(join(assets,'.study-'));
try{
 await mkdir(join(stage,'files'));
 const entries={};
 for(const source of await filesIn(build)){
  const path=relative(build,source);
  if(ignored.has(path))continue;
  const suffix=extname(path);
  const file=String(Object.keys(entries).length)+suffix;
  await cp(source,join(stage,'files',file));
  entries[path]={file,mime:mimeTypes[suffix]||'application/octet-stream'};
 }
 for(const path of ['index.html','kitaplik/index.html','ocr/v1/manifest.json','ocr/v1/tur.traineddata','study-core.wasm']){
  if(!entries[path])throw new Error(`Eksik mobil varlık: ${path}`);
 }
 await writeFile(join(stage,'manifest.json'),JSON.stringify(entries));
 await rm(packed,{recursive:true,force:true});
 await rename(stage,packed);
 console.log(`Duayen Study mobil: ${Object.keys(entries).length} paket içi varlık.`);
}finally{await rm(stage,{recursive:true,force:true});}
