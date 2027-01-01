import {createHash} from 'node:crypto'

export const model='openai/gpt-oss-120b:free'
const api='https://openrouter.ai/api/v1/'
function authorization(origin,flow){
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
    id:'openrouter',name:'OpenRouter',
    policy:{audience:'adult',billing:'free-only',data:'question-stem',capability:'hint-v1'},
    authOrigin:'https://openrouter.ai',manageUrl:'https://openrouter.ai/settings/keys',
    notice:'GPT-OSS 120B’nin ücretsiz sürümünü kullanır. Yetki ekranındaki 1 saat ve 0,01 $ önerilerini kontrol et. Bu tutar harcama sınırıdır. Kayıtlı ipucu her zaman kullanılabilir.',
    authorization,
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
      return data?.choices?.[0]?.message?.content
    }
  }
}
