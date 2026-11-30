import {createServer,request} from 'node:http';
import {once} from 'node:events';

// Stop the test origin instead of changing Playwright's network emulation.
// A new request on any socket fails; the browser and local File APIs are real.
export async function testOrigin(handler){
 let available=true;
 let rejected=0;
 const server=createServer((req,res)=>{
  if(!available){rejected++;req.socket.destroy();return}
  handler(req,res);
 });
 server.listen(0,'127.0.0.1');
 await once(server,'listening');
 return {
  url:'http://127.0.0.1:'+server.address().port,
  setAvailable(value){available=value;if(!value)server.closeAllConnections()},
  get rejected(){return rejected},
  async close(){server.close();server.closeAllConnections();await once(server,'close')},
 };
}

export const previewUrl=new URL(process.env.TEST_PREVIEW_URL??'http://127.0.0.1:3000');
export function previewOrigin(){
 return testOrigin((req,res)=>{
  const upstream=request({hostname:previewUrl.hostname,port:previewUrl.port,path:req.url,headers:{...req.headers,host:previewUrl.host}},incoming=>{
   res.writeHead(incoming.statusCode,incoming.headers);
   incoming.pipe(res);
  });
  upstream.on('error',()=>res.destroy());
  res.on('close',()=>upstream.destroy());
  req.pipe(upstream);
 });
}

export async function waitForAppCache(page){
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});
 return page.evaluate(async()=>{
  const names=await caches.keys();
  const name=names.find(name=>name.startsWith('duayenpdf-study-app-'));
  if(!name)return {root:false,script:false,worker:false,entries:0};
  const active=await caches.open(name);
  const urls=(await active.keys()).map(r=>new URL(r.url).pathname);
  return {root:!!await active.match(location.href),script:urls.some(p=>p.endsWith('.js')&&p.includes('/assets/')),
   worker:urls.some(p=>p.includes('/pdf.worker')&&p.endsWith('.mjs')), entries:urls.length};
 });
}
