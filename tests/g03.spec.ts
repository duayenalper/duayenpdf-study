import {test,expect,type Page} from '@playwright/test'
import {enterStudent} from './helpers'
import {makeBackup,parseBackup} from '../src/backup'
import {historyIndex} from '../src/questionHistory'
import {checkGroups,learningChecks,verification,reflect,firstMark} from '../src/learningChecks'
import type {Attempt} from '../src/storage'
import {latestQuestions,outcome} from '../src/learning'
import {dueReviews,buildReviewSchedule} from '../src/spacedRepetition'

const time=new Date(2026,10,2,10).getTime()
const q={id:'q',number:8,section:'Matematik',labels:['A','B','C','D'],answer:'D',images:['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=']}
const original:Attempt={id:'wrong',bank:{id:'book',title:'Sayılar',questions:[q]},start:time-5000,finished:time,end:null,index:0,
 answers:{q:'C'},flags:{q:['sure']},times:{q:4000},ink:{q:[{part:0,points:[[0,0],[50,50]]}]},reflections:{q:{reason:'attention'}}}
const marked={...original,reflections:{q:reflect(original.reflections!.q,{understanding:'understood'},time+500)}}
function retry(answer='D',flag='sure',delay=1000):Attempt{
 const start=time+delay
 return {...original,id:'again'+delay,ink:{},start,finished:start+500,answers:{q:answer},flags:{q:[flag]},reflections:{},firstMarks:{q:{answer,at:start+20}}}
}
const status=(...a:Attempt[])=>learningChecks(historyIndex(a))[0]?.state
test('G03 • beyan, ilk yanıt, tarih ve doğrulanamayan kayıtlar',()=>{
 expect(verification({a:original,q})).toBe('İnceleme bekliyor')
 expect(status(marked)).toBe('Kontrol edilmedi')
 expect(status(marked,retry())).toBe('Tekrarda doğru')
 expect(status(marked,retry('D','sure',86400000))).toBe('Gecikmeli tekrarda doğru')
 expect(status(marked,retry('B'))).toBe('Yeniden yanlış')
 expect(status(marked,{...retry(),finished:undefined})).toBe('Kontrol edilmedi')
 for(const attempt of [retry('D','guess'),retry('D','unsure'),retry('D',''),{...retry(),firstMarks:undefined},
  {...retry(),firstMarks:{q:{answer:'A',at:time+1020}}},{...retry(),bank:{...original.bank,questions:[{...q,answer:undefined}]}}]){
  expect(status(marked,attempt)).toBe('Doğrulanamıyor')
 }
 expect(firstMark({...retry(),finished:undefined,answers:{},firstMarks:undefined,checked:{q:true}},'q','D',time+1)).toBeUndefined()
 expect(verification({a:marked,q},{a:marked,q})).toBe('Doğrulanamıyor')
 expect(outcome(marked,q)).toBe('Yanlış')
 expect(dueReviews(latestQuestions([marked]),{},buildReviewSchedule([marked]),'2030-01-01')).toEqual([])
 const archived=reflect({pdfArchived:true,reason:'attention'},{understanding:'understood'},time)
 expect(archived).toEqual({pdfArchived:true,reason:'attention',understanding:'understood',understoodAt:time})
 const legacy:Attempt={...original,reflections:{q:{understanding:'understood'}}}
 expect(reflect(legacy.reflections!.q,{reason:'other'},time).understoodAt).toBeUndefined()
 expect(status(legacy,retry())).toBe('Kontrol edilmedi')
 expect(status(legacy,{...retry(),checkOf:{q:'wrong'}})).toBe('Tekrarda doğru')
 const items=learningChecks(historyIndex([marked,retry(),retry('B','sure',2000)]))
 expect(checkGroups(items).map(g=>g.items.length)).toEqual([1,1,0,1,0,0])
 const bad=makeBackup({attempts:[marked],archive:{},emojiPrompt:true,dailyGoal:null})
 expect(()=>parseBackup(JSON.stringify({...bad,attempts:[{...marked,reflections:{q:{understanding:'understood',understoodAt:'today'}}}]}))).toThrow()
})

async function settings(p:Page){
 await p.getByLabel('Ayarlar',{exact:true}).click()
 await p.locator('summary').filter({hasText:'Verilerim'}).click()
}
async function load(p:Page,file?:string){
 await enterStudent(p)
 await settings(p)
 const data=makeBackup({attempts:[original],archive:{},emojiPrompt:false,dailyGoal:null})
 await p.getByLabel('Yedek dosyası seç').setInputFiles(file??{name:'wrong.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
 await p.getByText('Geri yükle',{exact:true}).click()
 await expect(p.getByText(/deneme eklendi/)).toBeVisible()
}
for(const [answer,confidence,label] of [['D','Eminim','Yardımsız doğru'],['D','Tahmin ettim','Doğrulanamıyor'],['B','Eminim','Yeniden yanlış']]){
 test('G03 • kontrol, geçmiş ve gelişim · '+label,async({page,context,browser,baseURL},info)=>{
  await load(page)
  const tab=(name:string)=>page.getByLabel(name+' sekmesi').click()
  await tab('Defterim')
  await page.locator('.record').click()
  await page.getByRole('dialog').getByText('Anladım',{exact:true}).click()
  await expect(page.locator('.record')).toHaveCount(0)
  await page.locator('.inspect-top').getByLabel('Kapat').click()
  await tab('Bugün')
  await expect(page.getByText('Tekrarı başlat',{exact:true})).toHaveCount(0)
  await tab('Gelişim')
  await expect(page.locator('.repeat-count').filter({hasText:'Kontrol bekleyen'}).locator('b')).toHaveText('1')
  await tab('Defterim')
  await page.getByText('Geçmiş',{exact:true}).click()
  await expect(page.locator('.record')).toContainText('Yanlış · Anladım · Dikkat')
  await expect(page.locator('.record > span').nth(1)).toHaveText('—')
  await expect(page.locator('.record > span').nth(2)).toHaveText('—')
  await expect(page.getByText('PDF oluştur',{exact:true})).toBeDisabled()
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
  await context.setOffline(true)
  await page.getByRole('button',{name:/Öğrendim mi/}).click()
  await expect(page.locator('.question-counter')).toContainText('1 / 1')
  await expect(page.locator('.review-answer')).toHaveCount(0)
  await expect(page.getByRole('radio',{checked:true})).toHaveCount(0)
  await page.getByRole('radio',{name:answer,exact:true}).click()
  await page.getByRole('button',{name:new RegExp(confidence+':')}).click()
  await page.getByText('Sonuçları gör').click()
  await expect(page.locator('.paper-report')).toBeVisible()
  await page.getByLabel('Denemeden çık, ilerlemeyi kaydet').click()
  await page.reload()
  await tab('Defterim')
  await expect(page.locator('.record')).toHaveCount(label==='Yardımsız doğru'?0:1)
  await page.getByText('Geçmiş',{exact:true}).click()
  await expect(page.locator('.record').filter({hasText:'Anladım'})).toContainText('Yanlış · Anladım · Dikkat')
  await tab('Gelişim')
  const metric=page.locator('.repeat-count').filter({hasText:label})
  await expect(metric.locator('b')).toHaveText('1')
  await metric.click()
  const panel=page.getByRole('dialog',{name:label})
  await panel.locator('summary').click()
  await expect(panel).toContainText('Sayılar · Soru 8')
  await panel.getByLabel('Kapat').click()
  if(label!=='Yardımsız doğru')return
  if(info.project.name==='mobile')for(const width of [320,375,390,430,768,1280]){
   await page.setViewportSize({width,height:844})
   await page.evaluate(w=>document.documentElement.dataset.visual=w===375?'night':'light',width)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
   if(process.env.SHOTS&&width===390)await page.screenshot({path:'/tmp/g03.png'})
  }
  await settings(page)
  const download=page.waitForEvent('download')
  await page.getByText('Tek tıkla yedekle').click()
  const path=await (await download).path()
  const backup=parseBackup(await (await import('node:fs/promises')).readFile(path!,'utf8'))
  const old=backup.attempts.find(a=>a.id==='wrong')!
  expect(old.reflections?.q.understoodAt).toBeGreaterThan(time)
  expect(old.answers.q).toBe('C')
  expect(old.ink).toEqual(original.ink)
  expect(backup.attempts.find(a=>a.checkOf)?.ink).toEqual({})
  const fresh=await browser.newPage({baseURL})
  try{
   await load(fresh,path!)
   await fresh.getByLabel('Gelişim sekmesi').click()
   await expect(fresh.locator('.repeat-count').filter({hasText:label}).locator('b')).toHaveText('1')
  }finally{await fresh.close()}
 })
}

test('G03 • geçmiş ve gelişim dar ekranlarda taşmaz',async({page})=>{
 await load(page)
 await page.getByLabel('Defterim sekmesi').click()
 await page.locator('.record').click()
 await page.getByRole('dialog').getByText('Anladım',{exact:true}).click()
 await expect(page.locator('.record')).toHaveCount(0)
 await page.locator('.inspect-top').getByLabel('Kapat').click()
 await page.getByText('Geçmiş',{exact:true}).click()
 for(const selector of ['.go-again','.repeat-report']){
  if(selector==='.repeat-report')await page.getByLabel('Gelişim sekmesi').click()
  const element=page.locator(selector)
  await expect(element).toBeVisible()
  for(const width of [320,375,390,430,768,1280]){
   await page.setViewportSize({width,height:800})
   expect(await element.evaluate(e=>e.getBoundingClientRect().right<=innerWidth&&e.scrollWidth<=e.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth)).toBe(true)
  }
 }
})
