import '@fontsource-variable/plus-jakarta-sans'
import './vendor/index-BJLTs9k-.css'
import './vendor/Reader-YIKLbvp0.css'
import './host.css'
import './vendor/index-CK7PpER1.js'

// Shared Study chrome stays outside the document. Give the reader and dialogs
// the entire viewport, including the space normally reserved for navigation.
const send=(type,detail={})=>parent.postMessage({type,...detail},location.origin)
let expanded=false,ready=false
function sync(){
 const shell=document.querySelector('.shell')
 if(!shell)return
 if(!ready){
  ready=true
  send('library.ready')
  if(location.hash==='#add')shell.querySelector('.heading button.primary')?.click()
 }
 if(location.hash==='#transfer'&&shell.querySelector('#transfer-books')){
  history.replaceState(null,'',location.pathname+location.search)
  shell.querySelector('#transfer-books').click()
 }
 const modal=!!document.querySelector('dialog[open]')
 if(expanded!==modal){expanded=modal;send('library.overlay',{expanded})}
}
new MutationObserver(sync).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
sync()

const single=document.querySelector('#single')
document.querySelector('#once').onclick=()=>single.click()
single.onchange=()=>{
 if(!single.files?.length)return
 document.querySelector('#sources').close()
 send('library.single',{file:single.files[0]})
 single.value=''
}
const zip=document.querySelector('#zip')
document.querySelector('#pick').onclick=()=>document.querySelector('.heading input[type=file]').click()
document.querySelector('#bank').onclick=()=>zip.click()
zip.onchange=()=>{
 if(!zip.files?.length)return
 document.querySelector('#sources').close()
 send('library.zip',{file:zip.files[0]})
 zip.value=''
}
