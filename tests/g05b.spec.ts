import {test,expect,type Page} from '@playwright/test'
import {PDFDocument} from 'pdf-lib'
import {readFile} from 'node:fs/promises'
import {exercises,sampleId,accessibleQuestion} from '../src/sampleMath'
import {enterStudent} from './helpers'
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true})
const click=(p:Page,name:string)=>button(p,name).click({timeout:6000})
const answer=(p:Page,name:string)=>p.getByRole('radio',{name,exact:true}).click({timeout:6000})
async function start(p:Page){
 await click(p,'Örnek soruları dene')
 await expect(p.locator('.sample-bar')).toBeVisible()
 await expect(p.locator('.review-answer')).toHaveCount(0)
}
async function mark(p:Page,value:string,flag='Eminim'){
 if(value==='-')return click(p,'Sonraki →')
 if(value)await answer(p,value)
 else await click(p,'Boş bırak')
 await p.getByRole('button',{name:new RegExp('^'+(value?flag:'Bilmiyorum')+':')}).click({timeout:6000})
}
async function result(p:Page){
 await click(p,'Sonuçları gör')
 await expect(p.locator('.report-head')).toContainText('Örnek çalışma sonucu')
}
async function snapshot(p:Page){
 return p.evaluate(async()=>{
  const data:Record<string,unknown>={}
  for(const info of await indexedDB.databases()){
   const db=await new Promise<IDBDatabase>(resolve=>{const req=indexedDB.open(info.name!);req.onsuccess=()=>resolve(req.result)})
   for(const key of db.objectStoreNames){
    const store=db.transaction(key).objectStore(key)
    data[db.name+'/'+key]=await Promise.all([store.getAllKeys(),store.getAll()].map(r=>new Promise(resolve=>{r.onsuccess=()=>resolve(r.result)})))
   }
   db.close()
  }
  return {data,local:{...localStorage},session:{...sessionStorage}}
 })
}
test('G05-B • beş bağımsız çözüm ve seçenekler',()=>{
 const parity=[[0,1],[1,1]].map(([a,b])=>[a+b,a*b,a*a+b,3*a+b,b+1])
 const even=parity[0].flatMap((_,i)=>parity.every(row=>row[i]%2===0)?[i]:[])
 expect(even).toEqual([4])
 const boxes=Array.from({length:12},(_,n)=>n).filter(n=>7*n+4*(11-n)===62)
 expect(boxes).toEqual([6])
 const left=exercises[3].table!.slice(1).reduce((n,row)=>n-Number(row[1])+Number(row[2]),50)
 const values=[24/(7-3)+2*3,'b + 1',240*75*110/10000,left,boxes[0]]
 expect(exercises).toHaveLength(5)
 expect(new Set(exercises.map((_,i)=>sampleId(i+1))).size).toBe(5)
 exercises.forEach((e,i)=>{
  expect(new Set(e.choices).size).toBe(5)
  expect(e.choices['ABCDE'.indexOf(e.key)]).toBe(String(values[i]))
  expect(e.solution).toContain(String(values[i]))
  expect(accessibleQuestion(i)).toContain(e.ask)
  expect(accessibleQuestion(i)).not.toContain(e.solution)
 })
})
async function tour(p:Page,shots=''){
 const capture=async(name:string)=>{
  if(['02','04','05','11'].includes(name)){
   await expect(p.locator('.is-front img').first()).toHaveJSProperty('naturalWidth',1080)
  }
  if(!shots)return
  await p.screenshot({path:shots+'/'+name+'.png',animations:'disabled'})
  expect(await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth),name).toBeLessThanOrEqual(1)
 }
 const before=await snapshot(p)
 await capture('01')
 await start(p)
 await capture('02')
 await answer(p,'A')
 await capture('03')
 await p.getByRole('button',{name:/^Eminim:/}).click()
 await click(p,'Boş bırak')
 await capture('04')
 await p.getByRole('button',{name:/^Bilmiyorum:/}).click()
 await mark(p,'B','Tahmin ettim')
 await expect(p.locator('.sample-text')).toContainText('bisiklet')
 await capture('05')
 await mark(p,'D','Kararsızım')
 await mark(p,'A')
 await result(p)
 await expect(p.locator('.scores b')).toHaveText(['3','1','1'])
 await capture('06')
 await click(p,'Defterimi gör')
 await expect(p.locator('.record')).toHaveCount(4)
 await capture('07')
 await p.locator('.record').first().click()
 await click(p,'Dikkat')
 await expect(p.getByText('Dikkat',{exact:true})).toHaveAttribute('aria-pressed','true')
 await capture('08')
 await click(p,'Çözümü gör')
 await expect(p.locator('.sample-solution')).toContainText(exercises[0].solution)
 await capture('09')
 await p.keyboard.press('Escape')
 await click(p,'Kapat')
 await click(p,'PDF oluştur')
 await expect(p.getByText('4 soru seçildi')).toBeVisible()
 await p.getByLabel('Şüpheli doğrularım').uncheck()
 await expect(p.getByText('2 soru seçildi')).toBeVisible()
 await expect(p.getByLabel('Sona cevap anahtarı ekle')).toBeChecked()
 await click(p,'PDF’yi önizle')
 await p.locator('canvas[aria-label="PDF sayfası 1"]').waitFor({timeout:9000})
 await p.waitForFunction(()=>document.querySelector('dialog canvas')?.getAttribute('width'))
 await p.waitForFunction(()=>{
  const c=document.querySelector<HTMLCanvasElement>('dialog canvas')!
  return c.getContext('2d')!.getImageData(0,0,1,1).data[3]>0
 })
 await capture('10')
 const [download]=await Promise.all([p.waitForEvent('download'),click(p,'PDF’yi indir')])
 expect(download.suggestedFilename()).toBe('Duayen-Study-Ornek-Calisma.pdf')
 const doc=await PDFDocument.load(await readFile(await download.path()))
 expect(doc.getTitle()).toContain('Örnek çalışma')
 expect(doc.getPageCount()).toBe(2)
 await click(p,'Sonraki sayfa')
 await expect(p.locator('canvas[aria-label="PDF sayfası 2"]')).toBeVisible()
 await click(p,'Kapat')
 await p.locator('.record').first().click()
 await click(p,'Anladım')
 if(await button(p,'Kapat').isVisible())await click(p,'Kapat')
 await expect(p.locator('.record')).toHaveCount(3)
 await click(p,'Geçmiş')
 await expect(p.locator('.record')).toHaveCount(1)
 await click(p,'Özete dön')
 await expect(p.locator('.scores b')).toHaveText(['3','1','1'])
 await click(p,'Defterimi gör')
 await click(p,'Tekrarı dene')
 await expect(p.locator('[role=radio][aria-checked=true],.review-answer')).toHaveCount(0)
 await capture('11')
 await mark(p,'E')
 await mark(p,'A')
 await mark(p,'D')
 await result(p)
 await expect(p.locator('.scores b')).toHaveText(['2','1','0'])
 expect(await snapshot(p)).toEqual(before)
 await click(p,'Kitabımı ekle')
 await p.frameLocator('.study-library').locator('#single').waitFor({state:'attached',timeout:6000})
 await capture('12')
}
test('G05-B • çevrimdışı çözüm, Defterim, PDF, tekrar ve kitap ekleme',async({page,context})=>{
 await enterStudent(page)
 await page.evaluate(async()=>{await navigator.serviceWorker.ready})
 await context.setOffline(true)
 await page.reload()
 await page.locator('.hero').waitFor()
 await tour(page,process.env.SHOTS||'')
 await page.frameLocator('.study-library').locator('#single').setInputFiles('public/examples/metin.pdf')
})

if(process.env.MATRIX)for(const theme of ['light','night'])for(const width of [320,375,390,430,768,1280]){
 test('G05-B • görünüm '+theme+' '+width,async({page})=>{
  await page.setViewportSize({width,height:width===320?640:844})
  await enterStudent(page)
  await page.evaluate(v=>document.documentElement.dataset.visual=v,theme)
  await tour(page,process.env.MATRIX+'/'+theme+width)
 })
}

test('G05-B • tamamı doğru, şüpheli, yanlış, boş, atlama ve hiç işlem yapmadan bitirme',async({page:p})=>{
 await enterStudent(p)
 const before=await snapshot(p)
 await start(p)
 const keys=exercises.map(e=>e.key).join('')
 for(const [sequence,score,count] of [
  [keys,'500',0],['guess','500',5],['AAAAE','050',5],['_____','005',5],['-----','0005',0],['','0005',0]
 ] as const){
  if(!sequence)await click(p,'Denemeyi bitir')
  else for(const [i,x] of [...sequence].entries()){
   if(sequence==='guess')await mark(p,keys[i],'Tahmin ettim')
   else await mark(p,x==='_'?'':x)
  }
  await result(p)
  await expect(p.locator('.scores b')).toHaveText([...score])
  if(count){
   await click(p,'Defterimi gör')
   await expect(p.locator('.record')).toHaveCount(count)
   await expect(button(p,'PDF oluştur')).toBeEnabled()
   await click(p,'Özete dön')
  }else await expect(p.getByText(/Defterimi gör|PDF oluştur|Tekrarı dene/)).toHaveCount(0)
  await click(p,'Yeniden dene')
  await expect(p.locator('button[role=radio][aria-checked=true]')).toHaveCount(0)
 }
 await click(p,'Örnekten çık')
 expect(await snapshot(p)).toEqual(before)
})
async function store(p:Page,items:Record<string,unknown>){
 await p.evaluate(items=>new Promise<void>((resolve,reject)=>{
  const r=indexedDB.open('duayenpdf-study')
  r.onsuccess=()=>{
   const tx=r.result.transaction('data','readwrite')
   for(const [key,value] of Object.entries(items))tx.objectStore('data').put(value,key)
   tx.oncomplete=()=>{r.result.close();resolve()}
   tx.onerror=()=>reject(tx.error)
  }
 }),items)
}
async function fixture(p:Page,kind:string){
 await enterStudent(p)
 if(kind==='plan'){
  await click(p,'Plan sekmesi')
  await p.getByText('Program ekle',{exact:true}).click()
  await click(p,'Kendi haftalık planını oluştur')
  await click(p,'Planı oluştur')
  await expect(p.locator('.plan-area')).not.toContainText('Haftanı planla')
 }else if(kind!=='temiz'){
  const q={id:'mine',section:'Matematik',number:1,labels:['A','B'],answer:'A',images:['data:image/png;base64,AA==']}
  const a={id:'personal',bank:{id:'real',title:'Kişisel kaynak',questions:[q,{...q,id:'q2',number:2}]},index:0,
   start:Date.now()-20000,end:null,answers:{mine:'B',q2:'B'},times:{mine:2500},flags:{mine:['sure']},ink:{},
   finished:['yarım','günlük'].includes(kind)?undefined:Date.now(),
   dailyDay:kind==='günlük'?'2026-01-01':undefined,
   reflections:kind==='arşiv'?{mine:{understanding:'understood'},q2:{pdfArchived:true}}:{}}
  await store(p,{attempts:[a],emojiPrompt:false,dailyGoal:30,archive:{old:'hidden'}})
  await p.reload()
 }
 if(kind!=='temiz'){
  await click(p,'Ayarlar')
  await p.getByText('Yardım',{exact:true}).click()
 }
 await expect(button(p,'Örnek soruları dene')).toBeVisible()
}
for(const kind of ['temiz','geçmiş','yarım','günlük','arşiv','plan']){
 test('G05-B • kalıcı veri izolasyonu '+kind,async({page:p})=>{
  await fixture(p,kind)
  const before=await snapshot(p)
  await start(p)
  await click(p,'Deneme ayarları')
  await p.locator('.exam-preferences input').uncheck()
  await click(p,'Kapat')
  await answer(p,'E')
  await answer(p,'C')
  await click(p,'Cevabı temizle')
  await expect(p.locator('[role=radio][aria-checked=true]')).toHaveCount(0)
  await answer(p,'A')
  await click(p,'Sonraki →')
  await click(p,'← Önceki')
  await expect(p.getByRole('radio',{name:'A',exact:true})).toBeChecked()
  await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pagehide'))})
  expect(await snapshot(p)).toEqual(before)
  await click(p,'Denemeyi bitir')
  await result(p)
  await click(p,'Defterimi gör')
  await p.locator('.record').click()
  await click(p,'İşlem')
  await click(p,'Anladım')
  await click(p,'Kapat')
  expect(await snapshot(p)).toEqual(before)
  await p.reload()
  await p.getByRole('navigation').waitFor()
  expect(await snapshot(p)).toEqual(before)
 })
}
test('G05-B • çizim, silgi, sekmeler, sayfa yenileme ve yarım bırakma',async({page:p,context})=>{
 await enterStudent(p)
 const other=await context.newPage()
 await enterStudent(other)
 await start(p)
 const svg=p.locator('.is-front .continuous-stage svg')
 const box=(await svg.boundingBox())!
 const stroke=async()=>{
  await p.mouse.move(box.x+30,box.y+50);await p.mouse.down()
  await p.mouse.move(box.x+100,box.y+80,{steps:8});await p.mouse.up()
  await expect(svg.locator('polyline')).toHaveCount(1)
 }
 await stroke()
 await click(p,'Silgi')
 await p.mouse.click(box.x+30,box.y+50)
 await expect(svg.locator('polyline')).toHaveCount(0)
 await click(p,'Kalem')
 await stroke()
 await store(other,{emojiPrompt:false,dailyGoal:45})
 const before=await snapshot(p)
 await answer(p,'C')
 await p.reload()
 await p.locator('.hero').waitFor()
 expect(await snapshot(p)).toEqual(before)
 await start(p)
 await expect(svg.locator('polyline')).toHaveCount(0)
 await click(p,'Örnekten çık')
 expect(await snapshot(p)).toEqual(before)
})

test('G05-B • çözüm yalnız incelemede, PDF açıkken sekmeyi kapatma',async({page:p,context})=>{
 await fixture(p,'geçmiş')
 const before=await snapshot(p)
 await start(p)
 await expect(button(p,'Çözümü gör')).toHaveCount(0)
 await answer(p,'A')
 await click(p,'Denemeyi bitir')
 await result(p)
 await p.locator('.record').first().click()
 await click(p,'Çözümü gör')
 await expect(p.getByRole('dialog')).toContainText(exercises[0].solution)
 await click(p,'Kapat')
 await click(p,'Özete dön')
 await click(p,'Defterimi gör')
 await click(p,'PDF oluştur')
 await p.getByLabel('Sona cevap anahtarı ekle').uncheck()
 await click(p,'PDF’yi önizle')
 await expect(p.locator('dialog canvas')).toBeVisible()
 await expect(button(p,'Sonraki sayfa')).toBeDisabled()
 await expect(p.getByText(/Kişisel kaynak|talebi gönder|Koçuma sor/)).toHaveCount(0)
 expect(await snapshot(p)).toEqual(before)
 const next=await context.newPage()
 await p.close()
 await enterStudent(next)
 expect((await snapshot(next)).data).toEqual(before.data)
})
