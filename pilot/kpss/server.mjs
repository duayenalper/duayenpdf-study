// Single-machine adult pilot. Do not expose this HTTP listener to a public network.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {randomBytes} from 'node:crypto'
import {configuredProvider,describe,authorizationUrl,requestHint} from './providers.mjs'
const nonce=()=>randomBytes(32).toString('base64url')

const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const questions=JSON.parse(read('questions.js').trim().replace(/^const bank = /,'').replace(/;$/,''))
const assets=new Map(['questions.js','study.js','connect.js'].map(p=>['/'+p,read(p)]))
const html=read('index.html').replace('</header>','</header>'+read('connect.html'))
  .replace('</html>','<script src="/connect.js"></script></html>')

export function pilot(provider=configuredProvider(),now=Date.now){
  const metadata=describe(provider)
  const sessions=new Map()
  function prune(){for(const [id,s] of sessions)if(s.until<=now())sessions.delete(id)}
  const timer=setInterval(prune,30000).unref()
  const server=createServer(async(req,res)=>{
    const host='localhost:'+server.address().port
    const origin='http://'+host
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; connect-src 'self'; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
    function done(status,value={},type='application/json'){
      res.writeHead(status,{'Content-Type':type+'; charset=utf-8'})
      res.end(typeof value==='string'?value:JSON.stringify(value))
    }
    try{
      if(req.headers.host!==host||!req.url.startsWith('/')||req.url.startsWith('//'))return done(403)
      const url=new URL(req.url,origin), path=url.pathname
      const get=req.method==='GET'
      if(get&&assets.has(path))return done(200,assets.get(path),'text/javascript')
      prune()
      let id=req.headers.cookie?.match(/(?:^|; *)study_pilot=([\w-]+)/)?.[1]
      let s=sessions.get(id)
      if(get&&path==='/'){
        if(!s){
          if(sessions.size>=64)return done(429)
          id=nonce()
          sessions.set(id,{until:now()+3600000,count:0})
          res.setHeader('Set-Cookie','study_pilot='+id+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=3600')
        }
        return done(200,html,'text/html')
      }
      if(!s)return done(401)
      if(get&&path==='/status')return done(200,{connected:!!s.credential,provider:metadata})
      if(!provider)return done(404)
      if(get&&path.startsWith('/callback/')){
        const flow=s.flow
        if(!flow||path!=='/callback/'+flow.state||now()>=flow.until)return done(403)
        delete s.flow
        const code=url.searchParams.get('code')
        let ok=false
        if(code){
          try{
            const credential=await provider.exchange(code,flow)
            if(!credential)throw new Error("Empty credential")
            if(sessions.get(id)===s&&s.until>now()&&s.version===flow.state){s.credential=credential;ok=true}
          }catch{}
        }
        res.setHeader('Location',ok?'/':'/?connection=failed')
        return done(303)
      }
      if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-study']!=='1')return done(403)
      if(path==='/connect/adult-consent/'+metadata.id){
        if(s.credential)return done(409)
        s.flow={state:nonce(),verifier:nonce(),until:now()+300000}
        s.version=s.flow.state
        return done(200,{url:authorizationUrl(provider,origin,s.flow)})
      }
      if(path==='/disconnect'){
        sessions.delete(id)
        res.setHeader('Set-Cookie','study_pilot=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0')
        return done(200)
      }
      const q=questions.find(item=>path==='/hint/'+item.id)
      if(!q)return done(404)
      if(!s.credential)return done(401)
      if(s.busy||s.count>=10)return done(429)
      s.busy=true;s.count++
      try{
        const hint=await requestHint(provider,s.credential,q.stem)
        if(sessions.get(id)!==s||s.until<=now())return done(401)
        return done(200,{hint})
      }finally{s.busy=false}
    }catch{return done(503)}
  })
  server.on('close',()=>{clearInterval(timer);sessions.clear()})
  return server
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
  pilot().listen(8091,'127.0.0.1',()=>console.log('Study · http://localhost:8091'))
