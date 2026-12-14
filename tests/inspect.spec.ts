import {test,expect} from '@playwright/test'
import {enterStudent} from './helpers'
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
 if(info.project.name==='mobile')for(const [width,height] of [[390,730],[320,568],[667,375],[568,320],[390,844]]){
  await page.setViewportSize({width,height})
  await check()
  if(process.env.SHOTS)await page.screenshot({path:'/tmp/inspect'+width+'.png'})
 }
 await dialog.getByLabel('Soruyu büyüt').click()
 await check()
 await dialog.getByText('Soruya dön').click()
 await dialog.getByText('Çözüm iste').click()
 await expect(dialog.getByText('Soruyu indir',{exact:true})).toBeVisible()
 await dialog.getByLabel('Sonraki soru').click()
 await expect(dialog.getByText('Soru 7',{exact:true})).toBeVisible()
 await dialog.getByText('Çözümü gör').click()
 await check()
 await dialog.getByLabel('Önceki soru').click()
 await expect(dialog.getByText('Dikkat',{exact:true})).toHaveAttribute('aria-pressed','true')
 await dialog.getByText('Anladım').click()
 await expect(page.locator('.record')).toHaveCount(1)
 await page.locator('.record').click()
 await dialog.getByText('Yeniden çöz').click()
 await expect(page.locator('.question-counter')).toContainText('1 / 1')
})
