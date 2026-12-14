import {test,expect,type Page} from '@playwright/test'
import {enterStudent} from './helpers'
async function swipe(page:Page,selector:string,step:number){
 const box=(await page.locator(selector).first().boundingBox())!
 const x=box.x+box.width/2,y=box.y+Math.min(90,box.height/2)
 const cdp=await page.context().newCDPSession(page)
 for(let i=0;i<=5;i++)await cdp.send('Input.dispatchTouchEvent',{type:i===0?'touchStart':'touchMove',touchPoints:[{x:x+(2-i)*step*26,y}]})
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await cdp.detach()
}
test('İnceleme kontrolleri tek ekranda kalır ve kayıtlar arasında geçilir',async({page},info)=>{
 await enterStudent(page)
 await page.evaluate(async()=>{
  const canvas=document.createElement('canvas')
  canvas.width=750
  canvas.height=520
  const c=canvas.getContext('2d')!
  c.font='26px sans-serif'
  c.fillText('6. Bir sayının üç katına 12 eklenince 60 elde',40,80)
  c.fillText('ediliyor. Bu sayının yarısı kaçtır?',75,128)
  c.fillText('A) 6       B) 8       C) 12       D) 16       E) 24',75,210)
  const src=canvas.toDataURL()
  const questions=['q6','q7'].map((id,i)=>({id,number:i+6,section:'Matematik',labels:['A','B','C','D','E'],images:i?[src,src,src]:[src],answer:'B',solution:i?'Açıklama '.repeat(600):undefined}))
  const a={id:'tyt',bank:{id:'bank',title:'TYT Matematik · Temel Kavramlar · Deneme 1',questions},index:0,answers:{q6:'C',q7:''},flags:{q6:['sure'],q7:['time']},ink:{},times:{q6:43000,q7:2500},start:Date.now()-90000,end:null,finished:Date.now()}
  localStorage.setItem('study-book-q6',JSON.stringify({documentId:'test',page:1}))
  await new Promise<void>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study');r.onsuccess=()=>{const d=r.result,tx=d.transaction('data','readwrite');tx.objectStore('data').put([a],'attempts');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)}})
 })
 await page.reload()
 await page.getByLabel('Defterim sekmesi').click()
 await page.locator('.record').first().click()
 const dialog=page.getByRole('dialog',{name:'Soruyu incele'})
 await expect(dialog).toBeVisible()
 const check=async()=>{
  const result=await dialog.evaluate(d=>{
   const bounds=d.getBoundingClientRect()
   return Array.from(d.querySelectorAll('.inspect-controls button,.inspect-top button,.inspect-stage')).filter(b=>{
    const r=b.getBoundingClientRect()
    return r.top<bounds.top-1||r.bottom>bounds.bottom+1||r.left<bounds.left-1||r.right>bounds.right+1||!r.height
   }).map(b=>b.textContent)
  })
  expect(result).toEqual([])
  expect(await dialog.evaluate(d=>d.scrollHeight-d.clientHeight)).toBeLessThanOrEqual(1)
 }
 await check()
 await dialog.getByText('Dikkat',{exact:true}).click()
 await expect(dialog.getByText('Dikkat',{exact:true})).toHaveAttribute('aria-pressed','true')
 if(info.project.name==='mobile')for(const [width,height] of [[375,667],[430,932],[768,1024],[390,730],[320,568],[667,375],[568,320],[390,844]]){
  await page.setViewportSize({width,height})
  await check()
  if(process.env.SHOTS)await page.screenshot({path:'/tmp/inspect'+width+'.png'})
 }
 await dialog.getByLabel('Soruyu büyüt').click()
 await check()
 await dialog.getByLabel('Soruyu sığdır').click()
 await expect(dialog.locator('.inspect-actions button')).toHaveText(['Koçuma sor','Anladım','Sonraki soru'])
 await expect(dialog.getByText('Çözüm iste')).toHaveCount(0)
 await dialog.getByLabel('Sonraki soru').click()
 await expect(dialog.getByText('Soru 7',{exact:true})).toBeVisible()
 await check()
 await dialog.getByLabel('Önceki soru').click()
 await expect(dialog.getByText('Dikkat',{exact:true})).toHaveAttribute('aria-pressed','true')
 if(info.project.name==='mobile'){
  await swipe(page,'.inspect-image',1)
  await expect(dialog.getByText('Soru 7',{exact:true})).toBeVisible()
  await swipe(page,'.inspect-image',-1)
  await expect(dialog.getByText('Soru 6',{exact:true})).toBeVisible()
 }
 await dialog.getByText('Koçuma sor').click()
 await expect(dialog.getByText('Soru 7',{exact:true})).toBeVisible()
 await dialog.getByLabel('Önceki soru').click()
 await expect(dialog.getByText('Eklendi')).toBeDisabled()
 await dialog.getByText('Anladım').click()
 await expect(page.locator('.record')).toHaveCount(1)
 await expect(dialog.getByText('Soru 7',{exact:true})).toBeVisible()
 await dialog.getByText('Anladım').click()
 await expect(dialog.getByText('Anladım')).toBeDisabled()
 await expect(page.locator('.record')).toHaveCount(0)
 await dialog.getByLabel('Önceki soru').click()
 await expect(dialog.getByText('Soru 6',{exact:true})).toBeVisible()
 await dialog.getByText('Sonraki soru',{exact:true}).click()
 await dialog.getByText('Bitir',{exact:true}).click()
 await page.reload()
 await page.getByLabel('Defterim sekmesi').click()
 await page.getByText('Geçmiş',{exact:true}).click()
 await expect(page.locator('.record')).toHaveCount(2)
 await expect(page.locator('.record').first()).toContainText('Yanlış · Anladım · Dikkat')
 await expect(page.locator('.note-tools').getByText('PDF oluştur')).toBeDisabled()
 await page.getByLabel('Gelişim sekmesi').click()
 await page.locator('.solve-history-item').first().click()
 await expect(page.getByText('PDF oluştur',{exact:true})).toHaveCount(0)
 await expect(page.locator('.scores button').nth(1)).toContainText('1Yanlış')
})

test('Deneme özeti tüm tekrarları tek oturumda ve soru sırasıyla açar',async({page},info)=>{
 await enterStudent(page)
 await page.evaluate(async()=>{
  const canvas=document.createElement('canvas')
  canvas.width=600;canvas.height=300
  const ctx=canvas.getContext('2d')!
  ctx.font='32px sans-serif'
  ctx.fillText('2x + 3 = 11 ise x kaçtır?',20,90)
  ctx.fillText('A) 3     B) 4     C) 5     D) 6',20,170)
  const img=canvas.toDataURL()
  const questions=Array.from({length:8},(_,i)=>({id:'q'+i,number:i+1,images:[img],labels:['A','B','C','D'],section:'Matematik',answer:i===7?undefined:'B'}))
  const a={id:'exam',bank:{id:'bank',title:'Deneme 1',questions},index:0,answers:{q0:'C',q1:'',q2:'B',q3:'B',q4:'B',q6:'',q7:'A'},flags:{q0:['sure'],q1:['time'],q2:['guess'],q3:['unsure'],q4:['sure'],q6:['skip']},times:{},ink:{},start:Date.now()-50000,finished:Date.now(),end:null}
  await new Promise<void>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study');r.onsuccess=()=>{const tx=r.result.transaction('data','readwrite');tx.objectStore('data').put([a],'attempts');tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)}})
 })
 await page.reload()
 await page.getByLabel('Gelişim sekmesi').click()
 await page.locator('.solve-history-item').first().click()
 await page.locator('.record').first().click()
 await expect(page.getByText('Soru detayı ve paylaşım')).toHaveCount(0)
 const row=page.locator('.optical .inspect-actions button')
 await expect(row).toHaveText(['Koçuma sor','Anladım','Sonraki soru'])
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:568})
 expect(await row.evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().top===bs[0].getBoundingClientRect().top&&b.getBoundingClientRect().bottom<=innerHeight&&b.scrollWidth<=b.clientWidth))).toBeTruthy()
 if(process.env.SHOTS)await page.screenshot({path:'/tmp/'+info.project.name+'review11.png'})
 await row.nth(0).click()
 await expect(page.locator('.question-counter')).toContainText('2 / 8')
 if(info.project.name==='mobile'){
  await swipe(page,'.questionScroll',-1)
  await expect(row.nth(0)).toBeDisabled()
  await swipe(page,'.questionScroll',1)
  await expect(page.locator('.question-counter')).toContainText('2 / 8')
 }
 await row.nth(1).click()
 await expect(page.locator('.question-counter')).toContainText('3 / 8')
 await row.nth(2).click()
 await expect(page.locator('.question-counter')).toContainText('4 / 8')
 await page.getByLabel('Özete dön').click()
 await page.locator('.scores button').nth(1).click()
 await page.getByText('Tekrar çöz · 4 soru').click()
 await expect(page.locator('.question-counter')).toContainText('1 / 4')
 const ids=await page.evaluate(()=>new Promise<string[]>((resolve,reject)=>{
  const r=indexedDB.open('duayenpdf-study')
  r.onsuccess=()=>{
   const tx=r.result.transaction(['attempts','banks'])
   const req=tx.objectStore('attempts').getAll()
   req.onsuccess=()=>{
    const trial=req.result.find(a=>a.id==='exam')
    if(trial.reflections?.q1?.understanding!=='understood')return reject(Error('Anladım kaydı eksik'))
    const bank=tx.objectStore('banks').get(req.result.find(a=>!a.finished).bankRef)
    bank.onsuccess=()=>resolve(bank.result.questions.map((q:{id:string})=>q.id))
   }
   tx.onerror=()=>reject(tx.error)
  }
 }))
 expect(ids).toEqual(['q0','q1','q2','q3'])
})
