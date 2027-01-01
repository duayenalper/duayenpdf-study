import {createHash,randomBytes} from 'node:crypto'

export const nonce=()=>randomBytes(32).toString('base64url')
export const model='openai/gpt-oss-120b:free'
const api='https://openrouter.ai/api/v1/'
export function authorization(origin,flow){
  const url=new URL('https://openrouter.ai/auth')
  url.search=new URLSearchParams({
    callback_url:origin+'/callback/'+flow.state,
    code_challenge:createHash('sha256').update(flow.verifier).digest('base64url'),
    code_challenge_method:'S256',expiration:'1-hour',limit:'0.01'
  })
  return url.href
}
export function openRouter(send=fetch){
  async function post(path,data,key){
    const headers={'Content-Type':'application/json'}
    if(key)headers.Authorization='Bearer '+key
    const res=await send(api+path,{method:'POST',headers,redirect:'error',
      body:JSON.stringify(data),signal:AbortSignal.timeout(25000)})
    if(!res.ok)throw new Error('provider unavailable')
    return res.json()
  }
  return {
    async exchange(code,flow){
      const {key}=await post('auth/keys',{code,code_verifier:flow.verifier,code_challenge_method:'S256'})
      if(typeof key!=='string'||!key.startsWith('sk-or-'))throw new Error('no key')
      return key
    },
    async hint(key,stem){
      const data=await post('chat/completions',{
        model,stream:false,max_tokens:640,provider:{data_collection:'deny',allow_fallbacks:false},
        messages:[
          {role:'system',content:'KPSS matematik öğretmenisin. Cevabı veya sonucu söylemeden ilk adımı iki kısa Türkçe cümleyle açıkla. Yalnız düz metin kullan.'},
          {role:'user',content:stem}
        ]
      },key)
      const text=data?.choices?.[0]?.message?.content
      if(typeof text!=='string'||!text.trim())throw new Error('no hint')
      return text.trim().slice(0,600)
    }
  }
}
