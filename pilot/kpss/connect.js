const aiEl=id=>document.getElementById(id)
async function studyCall(path,method='POST'){
  const res=await fetch(path,{method,headers:{'X-Study':'1'},redirect:'error'})
  if(!res.ok)throw new Error('unavailable')
  return res.json()
}
const aiPanel=aiEl('ai')
let activeProvider
function aiProblem(){
  aiPanel.open=true
  aiEl('aiMessage').textContent='Bağlantı kurulamadı veya oturum bitti. Sayfayı yenileyebilirsin. Dersin kayıtlı ipucuyla devam edebilirsin.'
}
aiEl('adult').onchange=()=>{aiEl('connect').disabled=!aiEl('adult').checked}
aiEl('connect').onclick=async()=>{
  if(!aiEl('adult').checked)return
  try{location.assign((await studyCall('/connect/adult-consent/'+activeProvider.id)).url)}catch{aiProblem()}
}
aiEl('disconnect').onclick=async()=>{
  try{await studyCall('/disconnect');location.replace('/')}catch{aiProblem()}
}
function attachHint(){
  const work=aiEl('work'),run=state.active
  if(!work||!run||aiEl('extraHint')||run.checked!==undefined)return
  const question=bank[run.ids[run.results.length]]
  const panel=document.createElement('div')
  panel.id='extraHint'
  panel.innerHTML='<p><small>AI yanılabilir.</small></p><button class="light" type="button">AI ipucu al</button><p role="status"></p>'
  panel.querySelector('small').textContent='Soru metni '+activeProvider.name+' ve model sağlayıcısıyla paylaşılır. AI yanılabilir.'
  const button=panel.querySelector('button'),out=panel.querySelector('[role=status]')
  button.onclick=async()=>{
    button.disabled=true
    out.textContent='İpucu hazırlanıyor…'
    try{out.textContent=(await studyCall('/hint/'+question.id)).hint}
    catch{out.textContent='AI ipucu alınamadı. Kayıtlı ipucu: '+question.hint}
  }
  work.insertBefore(panel,aiEl('result'))
}
if(location.search==='?connection=failed')aiProblem()
studyCall('/status','GET').then(({connected,provider})=>{
  if(!provider)return
  activeProvider=provider
  aiEl('providerNotice').textContent=provider.notice
  aiEl('recipients').textContent=provider.name+' ve model sağlayıcısı'
  aiEl('connect').textContent=provider.name+' ile bağlan ↗'
  aiEl('manageProvider').href=provider.manageUrl
  aiPanel.hidden=false
  if(!connected)return
  aiEl('aiTitle').textContent=provider.name+' bağlı · 18+'
  aiEl('consent').hidden=true
  aiEl('linked').hidden=false
  new MutationObserver(attachHint).observe(aiEl('app'),{childList:true,subtree:true})
  attachHint()
}).catch(aiProblem)
