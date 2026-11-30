import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {devices,webkit} from 'playwright';
import {testOrigin} from './test-origin.mjs';

const origin=await testOrigin((req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.url==='/sw.js'){
  res.setHeader('Content-Type','text/javascript');
  return res.end(`self.addEventListener('install',e=>e.waitUntil(caches.open('control').then(c=>c.add('/')).then(()=>self.skipWaiting())));
  self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
  self.addEventListener('fetch',e=>{if(new URL(e.request.url).pathname==='/')e.respondWith(caches.match('/'))});`);
 }
 if(req.url!=='/'){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type','text/html');
 res.end('<title>Offline control</title><input type="file"><script>navigator.serviceWorker.register("/sw.js")</script>');
});
const browser=await webkit.launch();
const path='public/examples/metin.pdf';
const bytes=(await readFile(path)).length;
async function fileReads(page){
 await page.locator('input').setInputFiles(path);
 return page.locator('input').evaluate(async input=>{
  const file=input.files[0];
  const result={};
  try{result.blob=(await file.arrayBuffer()).byteLength}catch(error){result.blob=error.name}
  try{result.reader=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.byteLength);r.onerror=()=>reject(r.error);r.readAsArrayBuffer(file)})}catch(error){result.reader=error.name}
  return result;
 });
}
try{
 const modeFilter=process.argv[2];
 for(const mode of ['origin-down','playwright-offline'].filter(m=>!modeFilter||m===modeFilter)){
  const context=await browser.newContext(devices['iPhone 13']);
  const page=await context.newPage();
  await page.goto(origin.url);
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  assert(await page.evaluate(async()=>!!await caches.match('/')));
  assert.deepEqual(await fileReads(page),{blob:bytes,reader:bytes});
  if(mode==='origin-down'){
   origin.setAvailable(false);
   await assert.rejects(fetch(origin.url+'/uncached'));
  }else await context.setOffline(true);
  let files,error,reload;
  try{files=await fileReads(page)}catch(e){error=e.message.split('\n')[0]}
  try{await page.reload({timeout:15000});reload=await page.title()}catch(e){reload=e.message.split('\n')[0]}
  console.log(JSON.stringify({platform:process.platform,mode,files,error,reload}));
  await context.close();
  origin.setAvailable(true);
  assert.deepEqual(files,{blob:bytes,reader:bytes},mode+' file read');
  assert.equal(reload,'Offline control',mode+' navigation');
 }
}finally{await browser.close();await origin.close()}
