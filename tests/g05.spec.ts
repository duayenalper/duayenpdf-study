import {test,expect,type Page} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {PDFDocument} from 'pdf-lib'
import {records} from '../src/learning'
import {requestPool,filterPool,summary,requestMail,requestText} from '../src/examRequest'
import type {Attempt} from '../src/storage'
import {enterStudent} from './helpers'

const img='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII='
function attempt(id:string,days=0,subject='Matematik',answer='B',flag='sure'):Attempt{
 const time=new Date(2026,11,14-days,12).getTime()
 return {id:id+'-'+days,bank:{id:'book-'+id,title:'Özgün '+id,questions:[
  {id,section:subject,objective:'Üslü sayılar',number:1,labels:['A','B'],answer:'A',images:[img]}]},
  answers:{[id]:answer},flags:{[id]:[flag]},times:{},index:0,start:time-5000,end:null,finished:time,
  ink:{[id]:[{part:0,points:[[1,2],[3,4]]}]},reflections:{[id]:{reason:'attention'}}}
}
function fixture(){
 const a=attempt('a',0,'Matematik')
 a.bank.questions[0].images=[img,img]
 return [a,attempt('b',6,'Geometri'),attempt('c',7,'Fizik','','unknown'),
  attempt('d',29,'Matematik','A','guess'),attempt('e',30,'','A','unsure'),
  attempt('f',89,'Fizik'),attempt('g',90,'Fizik')]
}
function pool(attempts:Attempt[],archive:Record<string,string>={}){
 return requestPool(records(attempts,archive),attempts)
}
test('G05 • tarih sınırları, kaynak, ders ve yedi kombinasyon',()=>{
 const all=pool(fixture())
 for(const [days,count] of [[0,7],[7,2],[30,4],[90,6]])
  expect(filterPool(all,[],days,'','2026-12-14')).toHaveLength(count)
 expect(summary(all).counts).toEqual([4,1,2])
 expect(summary(filterPool(all,['Matematik'],0,'','2026-12-14')).counts).toEqual([1,0,1])
 expect(filterPool(all,['Matematik','Fizik'],0,'','2026-12-14')).toHaveLength(5)
 expect(filterPool(all,[],0,'book-a','2026-12-14')).toHaveLength(1)
 expect(all.some(r=>r.subject==='Ders belirtilmemiş')).toBe(true)
 for(const [i,count] of [0,4,1,5,2,6,3,7].entries())
  expect(all.filter(r=>i&(1<<r.group))).toHaveLength(count)
 const text=requestText(all,'10 soru','Karma','Özel & soru?')
 expect(requestMail(text)).toBe('')
 const url=new URL(requestMail(text,'test@example.org'))
 expect(url.searchParams.get('body')).toBe(text)
 expect(url.searchParams.get('subject')).toContain('Özel Deneme Talebi')
})
test('G05 • tüm geçmiş, önceki yanlış, yeniden yanlış, geçersiz ve kapalı kayıtlar',()=>{
 const old=attempt('q',2),correct=attempt('q',1,'Matematik','A'),again=attempt('q')
 again.dailyDay='2026-12-14';again.bank.title='Günün Beşi';again.bank.id='daily'
 expect(filterPool(pool([old,correct]),[],7,'','2026-12-14')).toHaveLength(0)
 const latest=pool([again,old,correct])
 expect(latest).toHaveLength(1)
 expect(latest[0].source).toBe('Özgün q')
 expect(latest[0].sourceId).toBe('book-q')
 expect(latest[0].a.id).toBe(again.id)
 const bad=attempt('bad'),blank=attempt('blank',0,'','','time'),missing=attempt('none')
 bad.bank.questions[0].answer='E'
 delete blank.bank.questions[0].answer
 missing.bank.questions[0].images=[]
 const list:Attempt[]=[bad,blank,missing,attempt('skip',0,'','','skip'),{...attempt('x'),answers:{},flags:{}},
  {...attempt('half'),finished:undefined},{...attempt('arch'),reflections:{arch:{pdfArchived:true}}},
  {...attempt('ok'),reflections:{ok:{understanding:'understood'}}},attempt('hide')]
 expect(pool(list,{hide:'hidden'})).toEqual([])
})
async function snapshot(page:Page){
 return page.evaluate(async()=>new Promise<string>((resolve,reject)=>{
  const req=indexedDB.open('duayenpdf-study')
  req.onsuccess=()=>{
   const db=req.result,keys=Array.from(db.objectStoreNames),tx=db.transaction(keys)
   const data=keys.map(k=>tx.objectStore(k).getAll())
   tx.oncomplete=()=>{db.close();resolve(JSON.stringify(data.map(d=>d.result)))}
   tx.onerror=()=>reject(tx.error)
  }
 }))
}
async function open(page:Page){
 await enterStudent(page)
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 const bad=attempt('bad')
 bad.bank.questions[0].images=['data:image/png;base64,AA==']
 await page.evaluate(a=>new Promise<void>((resolve,reject)=>{
  const r=indexedDB.open('duayenpdf-study')
  r.onsuccess=()=>{const tx=r.result.transaction('data','readwrite')
   tx.objectStore('data').put(a,'attempts')
   tx.oncomplete=()=>{r.result.close();resolve()};tx.onerror=()=>reject(tx.error)}
 }),[...fixture(),bad])
 await page.reload()
 await page.getByLabel('Defterim sekmesi').click()
 await page.getByText('Özel deneme iste',{exact:true}).click()
 await expect(page.locator('.request-summary')).toContainText('4 soru seçildi')
}
async function layout(page:Page){
 for(const theme of ['light','night'])for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:800})
  await page.evaluate(v=>document.documentElement.dataset.visual=v,theme)
  expect(await page.getByRole('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.getBoundingClientRect().right<=innerWidth+1),theme+width).toBe(true)
 }
}
test('G05 • çevrimdışı PDF, metin, seçim ve akademik kayıtların korunması',async({page,context})=>{
 await open(page)
 await context.setOffline(true)
 const before=await snapshot(page)
 const dialog=page.getByRole('dialog')
 const click=async(name:string)=>dialog.getByText(name,{exact:true}).click()
 await layout(page)
 await dialog.locator('summary').filter({hasText:'Tüm dersler'}).click()
 await dialog.getByLabel('Matematik',{exact:true}).check()
 await expect(page.locator('.request-summary')).toContainText('1 soru seçildi')
 await dialog.getByLabel('Geometri',{exact:true}).check()
 await expect(page.locator('.request-summary')).toContainText('2 soru seçildi')
 await dialog.getByLabel('Kaynak').selectOption('book-b')
 await dialog.locator('summary').filter({hasText:'Soruları incele'}).click()
 await dialog.getByLabel('Seçime ekle 1').uncheck()
 await expect(dialog).toContainText('Bu filtrelere uygun soru bulunamadı.')
 await expect(dialog.getByText('PDF’yi önizle')).toBeDisabled()
 await dialog.getByLabel('Seçime ekle 1').check()
 await page.evaluate(()=>{
  const ctx=CanvasRenderingContext2D.prototype,fill=ctx.fillText,draw=ctx.drawImage
  const w=window as any
  w.lines=[];w.bounds=[]
  ctx.fillText=function(...args){if(this.canvas.width===1240)w.lines.push(args[0]);return fill.apply(this,args)}
  ctx.drawImage=function(...args:any[]){if(this.canvas.width===1240&&args.length===5)w.bounds.push(args.slice(1));return (draw as any).apply(this,args)}
  Object.defineProperty(navigator,'canShare',{value:()=>false})
  Object.defineProperty(navigator,'clipboard',{value:{writeText:(s:string)=>{w.copy=s}}})
 })
 async function pdf(){
  await click('PDF’yi önizle')
  await expect(dialog.locator('canvas')).toHaveAttribute('width','1190')
  const download=page.waitForEvent('download')
  await click('PDF’yi indir')
  const d=await download
  expect(d.suggestedFilename()).toMatch(/^Duayen-Study-Deneme-Talebi-\d{4}-\d{2}-\d{2}.pdf$/)
  const doc=await PDFDocument.load(await readFile(await d.path()))
  expect(doc.getTitle()).toContain('Özel Deneme Talebi')
  return doc.getPageCount()
 }
 expect(await pdf()).toBe(1)
 const lines=await page.evaluate(()=>(window as any).lines.join(' '))
 expect(lines).toContain('Üslü sayılar')
 expect(lines).not.toMatch(/Hata nedeni|Cevabım|Cevap anahtarı|Eminim|Dikkat/)
 await click('Seçimi düzenle')
 await dialog.getByLabel('Kaynak').selectOption('')
 await dialog.locator('summary').filter({hasText:'Matematik'}).click()
 await dialog.getByRole('button',{name:'Tüm dersler'}).click()
 for(const name of ['Boşlarım','Şüpheli doğrularım','Sona cevap anahtarı ekle','Hata nedenlerini ekle'])await dialog.getByLabel(name,{exact:true}).check()
 await expect(page.locator('.request-summary')).toContainText('7 soru seçildi')
 expect(await pdf()).toBeGreaterThan(1)
 await dialog.getByLabel('Sonraki sayfa').click()
 const log=await page.evaluate(()=>({lines:(window as any).lines.join(' '),bounds:(window as any).bounds}))
 expect(log.lines).toContain('Hata nedeni: Dikkat')
 expect(log.lines).toContain('Cevap anahtarı')
 expect(log.bounds).toHaveLength(9)
 for(const [x,y,w,h] of log.bounds){expect(x+w).toBeLessThanOrEqual(1240);expect(y+h).toBeLessThanOrEqual(1610);expect(w).toBe(h)}
 await click('Deneme talebi gönder')
 await layout(page)
 await dialog.getByLabel('Soru sayısı').selectOption('20 soru')
 await dialog.getByLabel('Zorluk').selectOption('Karma')
 await dialog.getByLabel('Ek açıklama').fill('Üslü sayılar')
 await expect(dialog.locator('a[href^="mailto:"]')).toHaveCount(0)
 await expect(dialog.getByText('PDF ve metni paylaş')).toHaveCount(0)
 await click('Talep metnini kopyala')
 await expect(dialog).toContainText('Talep metni kopyalandı.')
 const body=await page.evaluate(()=>(window as any).copy)
 expect(body).toContain('Kaynak soru sayısı: 7')
 expect(body).toContain('İstenen soru sayısı: 20 soru')
 expect(body).toContain('Karma')
 expect(body).toContain('Üslü sayılar')
 await dialog.getByLabel('Kapat').click()
 expect(await snapshot(page)).toBe(before)
})
test('G05 • paylaşım desteği, iptal, hata ve doğrulanamayan gönderim',async({page})=>{
 await open(page)
 const before=await snapshot(page)
 await page.evaluate(()=>{
  const events:string[]=[]
  Object.defineProperty(navigator,'canShare',{value:(d:ShareData)=>d.files?.[0].type==='application/pdf'})
  Object.defineProperty(navigator,'share',{value:async(d:ShareData)=>{
   events.push(d.files![0].name)
   if(events.length===1)throw new DOMException('Cancel','AbortError')
   if(events.length===2)throw Error('failed')
  }})
 })
 await page.getByText('PDF’yi önizle').click()
 await page.getByText('Deneme talebi gönder').click()
 for(const notice of ['Paylaşım iptal edildi.','Paylaşım açılamadı.','Paylaşım penceresi kapandı.']){
  await page.getByText('PDF ve metni paylaş').click()
  await expect(page.getByRole('dialog')).toContainText(notice)
 }
 expect(await snapshot(page)).toBe(before)
})

test('G05 • çıktı hatası seçimi korur, ikinci tık dosyayı çoğaltmaz',async({page})=>{
 await open(page)
 const d=page.getByRole('dialog')
 await d.getByLabel('Boşlarım').check()
 await d.getByLabel('Hata nedenlerini ekle').check()
 await page.evaluate(()=>{
  const saved=HTMLCanvasElement.prototype.toDataURL
  HTMLCanvasElement.prototype.toDataURL=function(...args){
   if(this.width===1240){
    HTMLCanvasElement.prototype.toDataURL=saved
    throw Error('Sınama')
   }
   return saved.apply(this,args)
  }
 })
 await d.getByText('PDF’yi önizle').click()
 await expect(d.getByRole('alert')).toContainText('PDF hazırlanamadı')
 await expect(d.getByLabel('Hata nedenlerini ekle')).toBeChecked()
 await expect(d.locator('.request-summary')).toContainText('5 soru seçildi')
 await d.getByText('PDF’yi önizle').evaluate(el=>{(el as HTMLButtonElement).click();(el as HTMLButtonElement).click()})
 await expect(d.locator('canvas')).toHaveCount(1)
 await d.getByText('Deneme talebi gönder').click()
 await d.getByLabel('Ek açıklama').fill('x'.repeat(510))
 await expect(d.getByLabel('Ek açıklama')).toHaveValue('x'.repeat(500))
})
