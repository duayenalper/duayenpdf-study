import {test,expect} from '@playwright/test'
import {enterStudent} from './helpers'
test('Gelişim · tekrar, konu ve geçmiş',async({page},info)=>{
 await enterStudent(page)
 const shot=async(name:string)=>{
  await page.waitForTimeout(250)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
  if(process.env.SHOTS)await page.screenshot({path:'/tmp/'+info.project.name+name+'.png'})
 }
 await page.getByLabel('Gelişim sekmesi').click()
 await shot('empty')
 await page.evaluate(async()=>{
  const img='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII='
  const questions=Array.from({length:12},(_,i)=>({id:'q'+i,number:i+1,section:'Türkçe',objective:i<6?'Paragraf':'Sözcükte anlam',labels:['A','B','C','D'],images:[img],answer:'B'}))
  const a={id:'trial',bank:{id:'bank',title:'Genel Yetenek · Deneme 1',questions},index:0,answers:{} as Record<string,string>,flags:{} as Record<string,string[]>,ink:{},times:{} as Record<string,number>,start:Date.now()-900000,end:null,finished:Date.now()-50000}
  questions.forEach(({id},i)=>{a.answers[id]=['B','D','','B'][i%4];a.flags[id]=[['sure'],['sure'],['time'],['guess']][i%4];a.times[id]=(i+3)*6000})
  const retry={...a,id:'new',bank:{id:'repeat',title:'Defterim',questions:questions.slice(1,2)},answers:{q1:'C'},flags:{q1:['sure']},times:{q1:43000},finished:Date.now()}
  await new Promise<void>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study');r.onsuccess=()=>{const d=r.result;const tx=d.transaction('data','readwrite');tx.objectStore('data').put([retry,a],'attempts');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)}})
 })
 await page.reload()

 await page.getByLabel('Gelişim sekmesi').click()
 await expect(page.locator('.g-overview h2')).toHaveText('12 farklı soru')
 await expect(page.locator('.g-overview b')).toHaveText(['6','3','3'])
 await shot('summary')
 await page.getByText('Konular',{exact:true}).click()
 await page.locator('.g-topic>button').first().click()
 await expect(page.getByText('Bekleyenleri çöz')).toBeVisible()
 await shot('subjects')
 await page.getByText('Geçmiş',{exact:true}).click()
 await shot('history')
 await page.getByLabel('Deneme ara').fill('genel')
 await expect(page.locator('.solve-history-item')).toHaveCount(1)
 await page.locator('.solve-history-item').click()
 await page.getByLabel('Denemeden çık, ilerlemeyi kaydet').click()
 await expect(page.getByLabel('Deneme ara')).toHaveValue('genel')
 await page.getByText('Genel bakış',{exact:true}).click()
 await page.locator('.insight button').click()
 await expect(page.locator('.exam-chrome')).toBeVisible()
})
