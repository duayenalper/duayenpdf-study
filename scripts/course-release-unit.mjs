import assert from 'node:assert/strict'
import vm from 'node:vm'
import {readFile} from 'node:fs/promises'
const manifest=JSON.parse(await readFile('dist/course-release.json','utf8'))
assert.equal(new Set(manifest.books.map(b=>b.id)).size,manifest.books.length)
assert.ok(manifest.books.some(b=>b.id==='F14'&&b.title==='Polinomlar'&&b.questions===192))
assert.ok(manifest.books.some(b=>b.id==='F15'&&b.title==='İkinci Dereceden Denklemler'&&b.questions===192))
assert.ok(manifest.books.some(b=>b.id==='F16'&&b.title==='Sayma ve Olasılık'&&b.questions===192))
assert.equal(manifest.books.length,25)
for (const b of manifest.books.filter(b=>Number(b.id.slice(1))>=17)){assert.equal(b.questions,192);assert.equal(b.lessons,30);for(const file of Object.values(b.pdfs)){const pdf=await readFile('dist/'+file);assert.equal(pdf.subarray(0,5).toString(),'%PDF-')}}
const src=await readFile('dist/sw.js','utf8')
const root='https://study.test/'
const callbacks={};let online=true,networkCalls=0
const cached={ok:true,source:'cache'},fresh={ok:true,source:'network'}
const context={URL,location:{origin:'https://study.test'},self:{registration:{scope:root},addEventListener:(n,f)=>callbacks[n]=f},caches:{open:async()=>({match:async()=>cached})},fetch:async()=>{networkCalls++;if(!online)throw Error('offline');return fresh}}
vm.runInNewContext(src,context)
function request(url,mode='navigate'){let response;callbacks.fetch({request:{url,mode,method:'GET'},respondWith:r=>response=r});return response}
assert.equal(await request(root),fresh)
assert.equal(await request(root+'course-release.json','cors'),fresh)
online=false;assert.equal(await request(root),cached)
assert.equal(await request(root+'course-release.json','cors'),cached)
const before=networkCalls;assert.equal(await request(root+'kitaplik/index.html'),cached);assert.equal(networkCalls,before)
console.log('Release manifest, online entry, offline fallback and library cache passed')
