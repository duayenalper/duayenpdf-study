import {test,expect,type Page} from '@playwright/test'
import {exportBank,importBank} from '../src/pack'
import {buildReport,validReport} from '../src/report'
import {enterStudent} from './helpers'
import type {Attempt} from '../src/storage'
import {dailyStats,trackQuestion} from '../src/activity'
import {outcome,latestQuestions,localDay,reviewGroup} from '../src/learning'
import {buildReviewSchedule,dueReviews} from '../src/spacedRepetition'
import {buildTopicStats,markQuestion,topicFor} from '../src/insights'
import {makeBackup,parseBackup} from '../src/backup'

const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII='
function exam(at=new Date(2026,11,14,12).getTime()){
 const questions=Array.from({length:20},(_,i)=>({id:'q'+i,number:i+1,section:'Matematik',labels:['A','B','C','D'],images:[image],answer:i===18?undefined:'A'}))
 let a:Attempt={id:'g01',bank:{id:'book',title:'G01',questions},index:0,answers:{},flags:{},times:{},ink:{},start:at-3000,finished:at,end:null}
 for(const [i,q] of questions.entries()){
  if(i===16||i===17)continue
  if(i<15||i===18)a.answers[q.id]=i<9||i===18?'A':i<13?'B':''
  if(i<16)a.flags[q.id]=[i<6?'sure':i<8?'unsure':i===8?'guess':i<11?'sure':i===11?'unsure':i===12?'guess':i===13?'time':i===14?'unknown':'skip']
  a=trackQuestion(a,q.id,at-1,undefined,i===15||i===19?'visit':'answer')
 }
 return a
}
test('20 soru, E F J • girişimler, anahtarsız, koç ve iki kitap',()=>{
 const a=exam(), day=localDay(new Date(a.finished!)),[q]=a.bank.questions
 const results=a.bank.questions.map(x=>outcome(a,x))
 expect(['Doğru','Yanlış','Boş','Atlandı','Kayıt yok','Anahtar yok','Yanıtlanmadı'].map(x=>results.filter(y=>x===y).length)).toEqual([9,4,2,1,2,1,1])
 expect(dailyStats([a],day)).toMatchObject({correct:9,wrong:4,blank:2,unique:14,total:14,unknown:1})
 expect(buildTopicStats([a])[0]).toMatchObject({total:16,correct:9,wrong:4,blank:2,unknown:1,struggling:9})
 const due=dueReviews(latestQuestions([a]),{},buildReviewSchedule([a]),day)
 expect(due).toHaveLength(9)
 expect(due.every(x=>reviewGroup(x.a,x.q)>=0)).toBeTruthy()
 const coach=markQuestion([],a,q,topicFor(a,q),123)
 expect(markQuestion(coach,a,q,topicFor(a,q),124)).toHaveLength(1)
 const b=trackQuestion({...a,id:'retry',bank:{...a.bank,questions:[q]},answers:{q0:'B'},flags:{},activity:{},finished:a.finished!+3},q.id,a.finished!+2,undefined,'answer')
 const both=parseBackup(JSON.stringify(makeBackup({attempts:[a,b],archive:{},dailyGoal:null,emojiPrompt:true}))).attempts
 expect(both.map(x=>x.answers.q0)).toEqual(['A','B'])
 expect(dailyStats(both,day)).toMatchObject({unique:14,total:15,repeated:1})
 const other={...b,id:'other',bank:{id:'book2',title:'Diğer',questions:[{...q,id:'other1'}]},answers:{other1:'A'},activity:{}}
 expect(latestQuestions([...both,other])).toHaveLength(17)
 expect(dailyStats([{...a,finished:undefined}],day,'completed')).toMatchObject({correct:0,wrong:0,blank:0})
 expect(buildTopicStats([{...a,finished:undefined}])).toHaveLength(0)
 expect(latestQuestions([a,{...b,answers:{},flags:{q0:['skip']}}]).find(e=>e.q.id===q.id)?.a.id).toBe(a.id)
})
async function seed(page:Page,a:Attempt){
 await enterStudent(page)
 await page.evaluate(async a=>new Promise<void>((resolve,reject)=>{
  const r=indexedDB.open('duayenpdf-study')
  r.onsuccess=()=>{const tx=r.result.transaction('data','readwrite');tx.objectStore('data').put([a],'attempts')
   tx.oncomplete=()=>{r.result.close();resolve()};tx.onerror=()=>reject(tx.error)}
 }),a)
 await page.reload()
}
async function read(page:Page){
 return page.evaluate(()=>new Promise<Attempt>((resolve,reject)=>{
  const r=indexedDB.open('duayenpdf-study')
  r.onsuccess=()=>{const req=r.result.transaction('attempts').objectStore('attempts').get('g01')
   req.onsuccess=()=>{r.result.close();resolve(req.result)};req.onerror=()=>reject(req.error)}
 }))
}
test('20 soru • Gelişim, özet, A B C D H ve I',async({page,browser,context,baseURL})=>{
 await seed(page,exam(Date.now()))
 await page.getByLabel('Gelişim sekmesi').click()
 await expect(page.locator('.g-overview b')).toHaveText(['9','4','2','1'])
 await page.locator('.solve-history-item').first().click()
 await expect(page.locator('.scores b')).toHaveText(['9','4','2','4','1'])
 await expect(page.locator('.retry-set')).toContainText('9 soru')
 await page.getByLabel('Denemeden çık, ilerlemeyi kaydet').click()
 await page.getByLabel('Defterim sekmesi').click()
 const rows=page.locator('.record'),click=(text:string)=>page.getByText(text,{exact:true}).click()
 await expect(rows).toHaveCount(9)
 await expect(page.locator('.groups b')).toHaveText(['4','2','3'])
 await click('PDF oluştur')
 await page.getByLabel('Boşlarım',{exact:true}).check()
 await page.getByLabel('Emin olmadığım doğrular',{exact:true}).check()
 await expect(page.getByText('PDF indir · 9 soru')).toBeEnabled()
 await page.getByRole('dialog').getByLabel('Kapat').click()
 await rows.first().click()
 await click('Anladım')
 await expect(rows).toHaveCount(8)
 await page.getByRole('dialog').getByLabel('Kapat').click()
 await click('Geçmiş')
 await expect(rows).toHaveCount(1)
 await expect(rows).toContainText('Yanlış · Anladım')
 await click('Güncel')
 await click('Seç')
 await rows.first().click()
 await rows.nth(1).click()
 for(const confirm of [false,true]){
  await click('PDF oluştur')
  const download=page.waitForEvent('download')
  await click('PDF indir · 2 soru')
  await (await download).path()
  if(confirm)await page.getByText(/PDF’yi kaydettim/).click()
  else await click('Değişiklik yapmadan kapat')
  await expect(rows).toHaveCount(confirm?6:8)
 }
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 await context.setOffline(true)
 await page.reload()
 await expect(rows).toHaveCount(6)
 await click('Geçmiş')
 const archived=rows.filter({hasText:'PDF’ye alındı'})
 await expect(archived).toHaveCount(2)
 await archived.first().click()
 await click('Geri al')
 await click('Güncel')
 await expect(rows).toHaveCount(7)
 const saved=await read(page)
 expect(saved.answers).toEqual(exam().answers)
 await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.locator('summary').filter({hasText:'Verilerim'}).click()
 const file=page.waitForEvent('download')
 await click('Tek tıkla yedekle')
 const path=await (await file).path()
 const fresh=await browser.newPage({baseURL})
 try{
  await enterStudent(fresh)
  await fresh.getByLabel('Ayarlar',{exact:true}).click()
  await fresh.locator('summary').filter({hasText:'Verilerim'}).click()
  await fresh.getByLabel('Yedek dosyası seç').setInputFiles(path!)
  await fresh.getByText('Geri yükle',{exact:true}).click()
  await expect(fresh.getByText(/1 deneme eklendi/)).toBeVisible()
  expect(await read(fresh)).toMatchObject({answers:saved.answers,reflections:saved.reflections,activity:saved.activity})
  await fresh.getByLabel('Defterim sekmesi').click()
  await expect(fresh.locator('.record')).toHaveCount(7)
 }finally{await fresh.close()}
})

test('G K L • devam, çizim, arka plan ve süre sonu',async({page})=>{
 const a=exam(Date.now())
 const ink={q0:[{part:0,points:[[12,15],[21,20]] as [number,number][]}]}
 await page.clock.install()
 await seed(page,{...a,finished:undefined,activity:{},ink,times:{q0:2000},answers:{q0:'A'},flags:{},end:Date.now()+60000})
 const resume=()=>page.locator('.hero button').first().click()
 await resume()
 await expect(page.getByRole('radio',{checked:true})).toHaveText('A')
 await page.clock.runFor(1100)
 await page.getByLabel('Denemeden çık, ilerlemeyi kaydet').click()
 await page.reload()
 await resume()
 await expect(page.getByRole('radio',{checked:true})).toHaveText('A')
 expect((await read(page)).ink).toEqual(ink)
 const visible=(value:string)=>page.evaluate(v=>{
  Object.defineProperty(document,'visibilityState',{value:v,configurable:true})
  document.dispatchEvent(new Event('visibilitychange'))
 },value)
 await visible('hidden')
 const before=(await read(page)).times.q0
 expect(before).toBeGreaterThanOrEqual(3000)
 await page.clock.runFor(8000)
 await visible('visible')
 expect((await read(page)).times.q0).toBe(before)
 await page.getByLabel('Sonraki →').click()
 await page.getByLabel('Sonraki →').click()
 await page.clock.fastForward(61000)
 await expect(page.locator('.scores b')).toHaveText(['1','0','0','19'])
 await expect(page.locator('[data-grade="Atlandı"].record')).toHaveCount(1)
 await expect(page.locator('[data-grade="Yanıtlanmadı"].record')).toHaveCount(1)
 await expect(page.locator('[data-grade="Kayıt yok"].record')).toHaveCount(17)
})
test('M • örnek bitince kişisel geçmiş boş',async({page})=>{
 await page.goto('./#demo')
 const f=page.frameLocator('.study-library')
 await f.getByRole('button',{name:'TYT Matematik · Seç'}).click()
 await f.locator('.mode-grid button').filter({hasText:'Deneme'}).click()
 await f.getByLabel('Sayfa 2',{exact:true}).click()
 await f.locator('.launch-actions .primary').click()
 await page.getByRole('radio',{name:'A',exact:true}).click()
 await page.getByLabel('Denemeyi bitir').click()
 await page.getByText('Sonuçları gör').click()
 await expect(page.locator('.paper-report')).toBeVisible()
 await page.getByLabel('Denemeden çık, ilerlemeyi kaydet').click()
 await page.getByLabel('Gelişim sekmesi').click()
 await expect(page.locator('.solve-history-item')).toHaveCount(0)
 expect(await page.evaluate(()=>new Promise<number>(resolve=>{
  const r=indexedDB.open('duayenpdf-study')
  r.onsuccess=()=>{const count=r.result.transaction('attempts').objectStore('attempts').count()
   count.onsuccess=()=>resolve(count.result)}
 }))).toBe(0)
})
test('N • iki sekmede çakışan hata nedeni sessizce ezilmez',async({page,context})=>{
 await seed(page,exam())
 const second=await context.newPage()
 await enterStudent(second)
 for(const tab of [page,second]){
  await tab.getByLabel('Defterim sekmesi').click()
  await tab.locator('.record').first().click()
 }
 const first=page.getByRole('dialog').getByText('Dikkat',{exact:true})
 await first.click()
 await expect(first).toHaveAttribute('aria-pressed','true')
 await second.getByRole('dialog').getByText('İşlem',{exact:true}).click()
 await expect(second.getByRole('dialog').getByRole('alert')).toBeVisible()
 expect((await read(second)).reflections?.q9.reason).toBe('attention')
})

test('ZIP • 20 kimlik ve anahtar korunur, geçersiz anahtar reddedilir',async()=>{
 const {bank}=exam()
 const pack=async()=>new File([await exportBank(bank)],'test.zip')
 expect(await importBank(await pack())).toEqual(bank)
 bank.questions[0].answer='Z'
 await expect(importBank(await pack())).rejects.toThrow(/cevap anahtarı/)
})

test('Rapor • hedefteki açılmamış sorular ve yarım deneme başarıyı etkilemez',()=>{
 const a={...exam(),programId:'p',taskId:'t'},day=localDay(new Date(a.finished!))
 const plan={id:'p',version:1,title:'Plan',coach:'Koç',student:'S',start:day,end:day,grade:'',exam:'',createdAt:1,materials:[a.bank],
  tasks:[{id:'t',date:day,subject:'Matematik',topic:'Sayılar',title:'Test',description:'',order:0,kind:'questions' as const,target:20,minutes:20,bankId:a.bank.id,questionIds:a.bank.questions.map(q=>q.id)}]}
 const report=buildReport(plan,[a,{...a,id:'partial',finished:undefined}],[],'S','R',a.finished!)
 expect(validReport(report)).toBeTruthy()
 expect(report.metrics).toMatchObject({answered:14,correct:9,wrong:4,blank:2,unknown:1})
 expect(report.analysis?.topTopics).toEqual([{subject:'Matematik',topic:'Sayılar',eligible:15,struggling:9}])
})
