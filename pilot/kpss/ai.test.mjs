import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {pilot} from './server.mjs'
import {openRouter} from './openrouter.mjs'

async function setup(t){
 let time=1000,fail=false
 const calls=[]
 const fake=async(url,init)=>{
  calls.push({url,body:JSON.parse(init.body),headers:init.headers})
  if(fail)return new Response('sk-or-test-only',{status:429})
  return Response.json(url.endsWith('/keys')?{key:'sk-or-test-only'}:{choices:[{message:{content:'Önce çarp.'}}]})
 }
 const server=pilot(openRouter(fake),()=>time).listen(0,'127.0.0.1')
 await once(server,'listening')
 t.after(()=>server.close())
 const origin='http://localhost:'+server.address().port
 let cookie=''
 async function request(path,post=false,options={}){
  const headers=post?{'X-Study':'1',origin,cookie}:{cookie}
  const res=await fetch(origin+path,{headers:{...headers,...options},method:post?'POST':'GET',redirect:'manual'})
  const text=await res.text()
  assert(!text.includes('sk-or-test-only'))
  return {status:res.status,headers:res.headers,value:path==='/'||path.endsWith('.js')?text:JSON.parse(text)}
 }
 const index=await request('/')
 assert.match(index.value,/connect.js/)
 cookie=index.headers.get('set-cookie').split(';')[0]
 async function start(){
  const r=await request('/connect/adult-consent',true)
  const url=new URL(r.value.url)
  assert.equal(url.origin,'https://openrouter.ai')
  assert.equal(url.searchParams.get('code_challenge_method'),'S256')
  const back=new URL(url.searchParams.get('callback_url'))
  assert.equal(back.origin,origin)
  return {back:back.pathname+'?code=example',challenge:url.searchParams.get('code_challenge')}
 }
 return {request,start,calls,expire:()=>time+=3600001,fail:()=>fail=true}
}
test('session isolation, PKCE, one-time callback, disconnect',async t=>{
 const {request,start,calls}=await setup(t)
 assert.equal((await request('/hint/F01-Q009',true)).status,401)
 assert.equal((await request('/connect/adult-consent',true,{origin:'https://example.org'})).status,403)
 const {back,challenge}=await start()
 assert.equal((await request(back,false,{cookie:''})).status,401)
 assert.equal((await request('/callback/fake?code=a')).status,403)
 assert.equal(calls.length,0)
 assert.equal((await request(back)).headers.get('location'),'/')
 assert.equal(createHash('sha256').update(calls[0].body.code_verifier).digest('base64url'),challenge)
 assert.equal((await request(back)).status,403)
 assert.deepEqual((await request('/status')).value,{connected:true})
 await request('/disconnect',true)
 assert.equal((await request('/hint/F01-Q009',true)).status,401)
})
test('question allowlist, free-only, no history, no retries',async t=>{
 const {request,start,calls,fail}=await setup(t)
 await request((await start()).back)
 assert.equal((await request('/hint/unknown',true)).status,404)
 assert.deepEqual((await request('/hint/F01-Q009',true)).value,{hint:'Önce çarp.'})
 const {body,headers}=calls[1]
 assert.equal(body.model,'openai/gpt-oss-120b:free')
 assert.equal(body.provider.allow_fallbacks,false)
 assert.equal(body.provider.data_collection,'deny')
 assert.equal(headers.Authorization,'Bearer sk-or-test-only')
 assert.deepEqual(body.messages.slice(1),[{role:'user',content:'7 + 3 × 5 − 2 işleminin sonucu nedir?'}])
 fail()
 assert.equal((await request('/hint/F01-Q009',true)).status,503)
 assert.equal(calls.length,3)
 assert.match((await request('/study.js')).value,/q.hint/)
})
test('expiry, local request budget',async t=>{
 const {request,start,calls,expire}=await setup(t)
 await request((await start()).back)
 for(let i=0;i<10;i++)assert.equal((await request('/hint/F01-Q010',true)).status,200)
 assert.equal((await request('/hint/F01-Q010',true)).status,429)
 expire()
 assert.equal((await request('/hint/F01-Q010',true)).status,401)
 assert.equal(calls.length,11)
})
test('cancelled and failed connections stay offline',async t=>{
 const {request,start,fail}=await setup(t)
 assert.equal((await request((await start()).back.split('?')[0])).headers.get('location'),'/?connection=failed')
 fail()
 assert.equal((await request((await start()).back)).headers.get('location'),'/?connection=failed')
 assert.deepEqual((await request('/status')).value,{connected:false})
})
