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
 const modal=!!document.querySelector('dialog[open]')
 if(expanded!==modal){expanded=modal;send('library.overlay',{expanded})}
}
new MutationObserver(sync).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
sync()
