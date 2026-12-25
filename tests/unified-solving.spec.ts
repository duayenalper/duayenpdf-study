import {test,expect,type Page} from '@playwright/test'
import {readFile} from 'node:fs/promises'
import {PDFDocument} from 'pdf-lib'
import {parseBackup} from '../src/backup'
import {enterStudent,singlePdf} from './helpers'

const pdf='public/engine-pilot/demo.pdf'

async function openCourse(page:Page){
 await page.locator('.tk-grid').getByRole('button',{name:'Matematik',exact:true}).click()
 await page.getByRole('button',{name:'TYT Matematik',exact:true}).click()
 await page.getByRole('button',{name:/Sayılar ve Temel Kavramlar/}).click()
}

async function drag(page:Page,area:ReturnType<Page['locator']>,mode:'write'|'swipe'|'up'){
 const box=await area.boundingBox()
 if(!box)throw Error('Çizim alanı bulunamadı.')
 const x=box.x+box.width*(mode==='write'?.2:.75)
 const y=box.y+box.height*.6
 const dx=mode==='up'?0:box.width*(mode==='write'?.2:-.5)
 const dy=mode==='up'?-90:mode==='write'?22:0
 if(mode!=='write'&&page.viewportSize()!.width<=390){
  const cdp=await page.context().newCDPSession(page)
  try{
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]})
   for(let step=1;step<=9;step++){
    await cdp.send('Input.dispatchTouchEvent',{
     type:'touchMove',touchPoints:[{x:x+dx*step/9,y:y+dy*step/9}],
    })
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }finally{await cdp.detach()}
  return
 }
 await page.mouse.move(x,y)
 await page.mouse.down()
 await page.mouse.move(x+dx,y+dy,{steps:9})
 await page.mouse.up()
}

async function expectConfidence(page:Page){
 const strip=page.getByRole('group',{name:/Cevabından ne kadar eminsin/})
 await expect(strip.locator('.swipe-option span')).toHaveText(['🎲','🤔','✅'])
 await expect(strip.getByRole('button',{name:'Kararsızım: yukarı kaydır'})).toBeInViewport()
}

async function shell(page:Page,clock:'Geçen çalışma süresi'|'Kalan sınav süresi'){
 const toolbar=page.getByRole('toolbar',{name:'Deneme araçları'})
 await expect(toolbar).toBeVisible()
 await expect(page.getByLabel(clock,{exact:true})).toHaveText(/\d+:\d\d/)
 await expect(toolbar.getByRole('button',{name:'Kalem',exact:true})).toHaveAttribute('aria-pressed','true')
 await expect(toolbar.getByRole('button',{name:'Kaydır',exact:true})).toBeVisible()
 await expect(page.getByLabel('Çizim alanı')).toBeVisible()
 const viewport=page.viewportSize()!
 const surfaces=await page.locator('.exam-main').evaluate(main=>{
  return [document.documentElement,main,...main.querySelectorAll('.exam-chrome,.questionScroll,.optical,.optical-row')].map(element=>{
   const bounds=element.getBoundingClientRect()
   return {clientWidth:element.clientWidth,scrollWidth:element.scrollWidth,left:bounds.left,right:bounds.right,bottom:bounds.bottom}
  })
 })
 for(const surface of surfaces){
  expect(surface.scrollWidth).toBeLessThanOrEqual(surface.clientWidth+1)
  expect(surface.left).toBeGreaterThanOrEqual(-1)
  expect(surface.right).toBeLessThanOrEqual(viewport.width+1)
  expect(surface.bottom).toBeLessThanOrEqual(viewport.height+1)
 }
 return toolbar
}

async function finishExam(page:Page,beforeFinish?:()=>Promise<void>){
 await page.getByRole('button',{name:'Sonraki →',exact:true}).click()
 await page.getByRole('radio',{name:'C',exact:true}).click()
 await page.getByRole('button',{name:'Sonraki →',exact:true}).click()
 await expect(page.getByRole('dialog',{name:'Deneme kontrolü'})).toContainText('2 yanıt · 1 boş')
 await beforeFinish?.()
 await page.getByRole('button',{name:'Sonuçları gör',exact:true}).click()
 const result=page.locator('.paper-report')
 await expect(result.locator('.scores [data-grade="Boş"]')).toHaveText('1Boş')
 await expect(result.locator('.answer-sheet [data-grade="Boş"]')).toHaveCount(1)
 await expect(result.getByText(/Yanıtsız|Yanıtlanmadı/)).toHaveCount(0)
}

async function openWrong(page:Page){
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click()
 await page.getByRole('button',{name:'Defterim sekmesi'}).click()
 await expect(page.locator('.groups [data-grade="Yanlış"]')).toHaveText('Yanlış 1')
}
async function startLibraryTest(page:Page){
 await page.getByLabel('Kitaplık sekmesi').click()
 const shelf=page.frameLocator('.study-library')
 const source=await PDFDocument.load(await readFile(pdf))
 const long=await PDFDocument.create()
 const [questions,keys]=await long.copyPages(source,[0,1])
 long.addPage(questions)
 for(let i=0;i<30;i++)long.addPage()
 long.addPage(keys)
 await shelf.locator('.heading input[type=file]').setInputFiles({name:'demo.pdf',mimeType:'application/pdf',buffer:Buffer.from(await long.save())})
 const dialog=shelf.getByRole('dialog',{name:'PDF ekle'})
 await dialog.locator('[name=subject]').fill('Matematik')
 await dialog.getByRole('button',{name:'Kitaplığa ekle'}).click()
 await shelf.getByLabel('demo · Seç').click()
 await shelf.locator('.mode-grid button').filter({hasText:'Test'}).click()
 await expect(shelf.getByRole('checkbox',{name:'Eminliğimi sor',exact:true})).toHaveCount(0)
 // This fixture's first page is the set of three questions. Select it explicitly.
 await shelf.getByLabel('Sayfa 1',{exact:true}).click()
 await shelf.locator('.launch-actions .primary').click()
}

test('kitabın içinden seçilen PDF sayfaları dar ekranda ortak çözücüde kalır',async({page})=>{
 await page.setViewportSize({width:320,height:640})
 // An iframe still open on the previous release can send its old launch preference.
 await page.addInitScript(()=>window.addEventListener('message',event=>{
  if(event.origin===location.origin&&event.data?.type==='library.start')event.data.request.confidence=false
 },true))
 await enterStudent(page)
 await startLibraryTest(page)
 const toolbar=await shell(page,'Geçen çalışma süresi')
 await expect(toolbar.locator('.question-counter')).toHaveText('1 / 3')
 const first=page.locator('.question-sheet.is-front')
 await drag(page,first.locator('svg[aria-label="Çizim alanı"]'),'write')
 await expect(first.locator('polyline')).toHaveCount(1)
 await toolbar.getByRole('button',{name:'Kaydır'}).click()
 await drag(page,page.locator('.questionScroll'),'swipe')
 await expect(toolbar.locator('.question-counter')).toHaveText('2 / 3')
 await page.getByRole('button',{name:'← Önceki'}).click()
 await expect(first.locator('polyline')).toHaveCount(1)
 await page.getByRole('radio',{name:'B',exact:true}).click()
 await expect(page.getByRole('button',{name:'Kontrol et',exact:true})).toHaveCount(0)
 await expectConfidence(page)
 await drag(page,page.locator('.questionScroll'),'up')
 await expect(page.getByLabel('Cevap geri bildirimi')).toHaveCount(0)
 await expect(page.getByLabel('Geçen çalışma süresi')).toBeVisible()
 await expect(toolbar.locator('.question-counter')).toHaveText('2 / 3')
 await page.getByRole('button',{name:'← Önceki'}).click()
 await expect(page.getByRole('button',{name:'Kararsızım: yukarı kaydır'})).toHaveAttribute('aria-pressed','true')
 await page.getByRole('button',{name:'Sonraki →'}).click()
 await finishExam(page,async()=>{
  const optic=page.getByRole('dialog',{name:'Deneme kontrolü'}).getByRole('group',{name:'Optiğim'})
  const first=optic.getByRole('button',{name:'1. soru · Cevabım B · Kararsızım',exact:true})
  await expect(optic.getByRole('button')).toHaveCount(3)
  await expect(optic.getByRole('button',{name:/^2\. soru · Boş/})).toBeVisible()
  await expect(first.locator('[data-marked=true]')).toHaveText('B')
  await expect(first.locator('.mini-optic-mood')).toHaveText('🤔')
  await expect(optic.locator('[data-grade],.mini-optic-key')).toHaveCount(0)
  for(const element of [optic,first]){
   const box=(await element.boundingBox())!
   expect(box.x).toBeGreaterThanOrEqual(0)
   expect(box.x+box.width).toBeLessThanOrEqual(320)
  }
  await first.focus()
  await first.press('Enter')
  await expect(toolbar.locator('.question-counter')).toBeFocused()
  await expect(toolbar.locator('.question-counter')).toHaveText('1 / 3')
  await expect(page.getByRole('radio',{name:'B',exact:true})).toBeChecked()
  for(let i=0;i<3;i++)await page.getByRole('button',{name:'Sonraki →',exact:true}).click()
 })
 const result=page.locator('.paper-report')
 const optic=result.getByRole('group',{name:'Optiğim'})
 const row=optic.getByRole('button',{name:/^1\. soru · Cevabım B · Kararsızım · Yanlış · Anahtar A/})
 await expect(row.locator('.mini-optic-mood')).toHaveText('🤔')
 await expect(row.locator('.mini-optic-key')).toHaveText('A')
 await result.locator('.scores [data-grade="Yanlış"]').click()
 await expect(optic.getByRole('button')).toHaveCount(1)
 await row.click()
 await expect(toolbar.locator('.question-counter')).toHaveText('1 / 3')
 await page.getByRole('button',{name:'Özete dön'}).click()
 await openWrong(page)
})

test('doğrudan PDF denemesi aynı araçlarla ve geri sayımla açılır',async({page})=>{
 await enterStudent(page)
 await singlePdf(page,pdf)
 await page.getByLabel('Soru başı süre (saniye)').fill('40')
 await page.getByRole('button',{name:'Deneme başlat',exact:true}).click()
 const toolbar=await shell(page,'Kalan sınav süresi')
 await expect(toolbar.locator('.question-counter')).toHaveText('1 / 3')
 await toolbar.getByRole('button',{name:'Kaydır'}).click()
 await drag(page,page.locator('.questionScroll'),'swipe')
 await expect(toolbar.locator('.question-counter')).toHaveText('2 / 3')
 await page.getByRole('button',{name:'← Önceki'}).click()
 await page.getByRole('radio',{name:'B',exact:true}).click()
 await expectConfidence(page)
 await toolbar.getByRole('button',{name:'Deneme ayarları'}).click()
 await page.locator('.exam-preferences input').uncheck()
 await page.locator('.exam-preferences').getByRole('button',{name:'Kapat'}).click()
 await expect(page.locator('.optical .swipe-slot')).toHaveCount(0)
 await drag(page,page.locator('.questionScroll'),'swipe')
 await expect(toolbar.locator('.question-counter')).toHaveText('2 / 3')
 await finishExam(page)
 await openWrong(page)
})

test('PDF, Kitaplık ve fasikül aynı çözücü ve yanlış havuzunu kullanır',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('duayen-study-track','yks'))
 await enterStudent(page)
 await singlePdf(page)
 await page.getByText('İsteğe bağlı cevap anahtarı').click()
 await page.getByLabel(/Doğrulanmış cevap anahtarı/).fill('1-A')
 await page.getByRole('button',{name:'Deneme başlat',exact:true}).click()
 await page.getByRole('radio',{name:'B',exact:true}).click()
 const next=page.getByRole('button',{name:'Sonraki →',exact:true})
 for(let question=0;question<4;question++)await next.click()
 await expect(page.getByRole('dialog',{name:'Deneme kontrolü'})).toContainText('1 yanıt · 3 boş')
 await page.getByRole('button',{name:'Sonuçları gör',exact:true}).click()
 await expect(page.locator('.paper-report .scores [data-grade="Boş"]')).toHaveText('3Boş')
 await openWrong(page)

 await startLibraryTest(page)
 await page.getByRole('radio',{name:'B',exact:true}).click()
 await page.getByRole('button',{name:'Sonraki →',exact:true}).click()
 await finishExam(page)
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click()
 await page.getByRole('button',{name:'Bugün sekmesi'}).click()
 await openCourse(page)
 await page.getByRole('button',{name:/Başlamadan önce/}).click()
 const toolbar=await shell(page,'Geçen çalışma süresi')
 await expect(page.getByRole('radiogroup',{name:'Optik cevap'})).toHaveCount(0)
 await drag(page,page.locator('svg[aria-label="Çizim alanı"]'),'write')
 await expect(page.getByLabel('Çizim alanı').locator('polyline')).toHaveCount(1)
 await toolbar.getByRole('button',{name:'Kaydır'}).click()
 await drag(page,page.locator('.questionScroll'),'swipe')
 await expect(toolbar.locator('.question-counter')).toHaveText(/^2 \/ /)
 await page.getByRole('button',{name:'← Önceki'}).click()
 await expect(page.getByLabel('Çizim alanı').locator('polyline')).toHaveCount(1)
 await toolbar.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click()

 await page.getByRole('button',{name:/Test 1 ·/}).click()
 await expect(page.getByRole('toolbar',{name:'Deneme araçları'})).toBeVisible()
 await expect(page.getByRole('radiogroup',{name:'Optik cevap'})).toBeVisible()
 await expect(page.getByLabel(/^(Çözümü gör|İpucu)$/)).toHaveCount(0)
 await page.getByRole('radio',{name:'A',exact:true}).click()
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click()
 await page.getByRole('button',{name:/Test 1 ·/}).click()
 await expect(page.getByRole('radio',{name:'A',exact:true})).toHaveAttribute('aria-checked','true')
 const rows=await page.evaluate(async()=>{
  return await new Promise<number>((resolve,reject)=>{
   const r=indexedDB.open('duayenpdf-study')
   r.onsuccess=()=>{const db=r.result, count=db.transaction('attempts').objectStore('attempts').count()
    count.onsuccess=()=>{db.close();resolve(count.result)}
    count.onerror=()=>{db.close();reject(count.error)}
   }
   r.onerror=()=>reject(r.error)
  })
 })
 expect(rows).toBe(2)
 for(let i=0;i<12;i++)await page.getByRole('button',{name:'Sonraki →',exact:true}).click()
 await page.getByRole('button',{name:'Sonuçları gör',exact:true}).click()
 const result=page.locator('.paper-report')
 await expect(result.getByRole('heading',{name:'Deneme özeti'})).toBeVisible()
 await expect(result.locator('.scores [data-grade="Boş"]')).toHaveText('11Boş')
 await result.locator('.answer-sheet [data-grade="Boş"]').first().click()
 await expect(page.locator('.review-answer')).toContainText('Boş')
 await page.getByRole('button',{name:'Özete dön'}).click()
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click()
 await page.getByRole('button',{name:/Test 1 ·/}).click()
 await expect(result.locator('.scores [data-grade="Yanlış"]')).toHaveText('1Yanlış')
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click()
 await page.getByRole('button',{name:'Çalışmadan çık'}).click()
 await page.getByRole('button',{name:'Defterim sekmesi'}).click()
 await expect(page.locator('.groups [data-grade="Yanlış"]')).toHaveText('Yanlış 3')
 await expect(page.locator('.groups [data-grade="Boş"]')).toHaveText('Boş 0')
 await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
 await page.locator('summary').filter({hasText:/^Verilerim$/}).click()
 const downloaded=page.waitForEvent('download')
 await page.getByRole('button',{name:'Tek tıkla yedekle'}).click()
 const backup=parseBackup(await readFile((await (await downloaded).path())!,'utf8'))
 expect(backup.attempts).toHaveLength(3)
 const course=backup.attempts.find(a=>a.bank.questions[0]?.sourceTest==='T1')!
 const question=course.bank.questions[0]
 expect(question.answer).toBe('B')
 expect(question.images[0]).toMatch(/^data:image\/png;base64,/)
 expect(course.answers[question.id]).toBe('A')
 expect(Object.keys(course.answers)).toEqual([question.id])
 expect(course.flags[course.bank.questions[1].id]).toEqual(['skip'])
})

test('geometri fasikülündeki kaynak şekil ortak soru yüzeyinde açılır',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('duayen-study-track','yks'))
 await enterStudent(page)
 await page.locator('.tk-grid').getByRole('button',{name:'Matematik',exact:true}).click()
 await page.getByRole('button',{name:'TYT Matematik',exact:true}).click()
 await page.getByRole('button',{name:/Dik Üçgen ve Trigonometri/}).click()
 await page.getByRole('button',{name:/Test 1 ·/}).click()
 const toolbar=await shell(page,'Geçen çalışma süresi')
 await expect(toolbar.locator('.question-counter')).toHaveText('1 / 12')
 await expect(page.locator('.question-sheet.is-front img')).toHaveAttribute('src',/^data:image\/png;base64,/)
})

test('eski fasikül sonucu ortak özette açılır ve kişisel havuza yeni kayıt yazmaz',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('duayen-study-track','yks'))
 await enterStudent(page)
 // Older backups can contain submitted course progress without a Study attempt.
 await page.evaluate(async()=>new Promise<void>((resolve,reject)=>{
  const request=indexedDB.open('duayenpdf-study')
  request.onerror=()=>reject(request.error)
  request.onsuccess=()=>{
   const db=request.result,tx=db.transaction('data','readwrite')
   tx.objectStore('data').put({
    step:'formulas',seen:[],marks:{'F01-Q121':'A'},submitted:['T1'],
   },'course:yks:tyt:math:F01:v2')
   tx.oncomplete=()=>{db.close();resolve()}
   tx.onabort=()=>{db.close();reject(tx.error)}
  }
 }))
 await openCourse(page)
 await page.getByRole('button',{name:/Test 1 ·.*Sonucu gör/}).click()
 const report=page.locator('.paper-report')
 await expect(report.getByRole('heading',{name:'Deneme özeti'})).toBeVisible()
 await expect(report.locator('.scores [data-grade="Yanlış"]')).toHaveText('1Yanlış')
 await expect(report.locator('.scores [data-grade="Boş"]')).toHaveText('11Boş')
 await expect(report.getByRole('button',{name:/Tekrar çöz|PDF oluştur/})).toHaveCount(0)
 await report.locator('.answer-sheet [data-grade="Yanlış"]').click()
 await expect(page.locator('.review-answer')).toContainText('Yanlış · Doğru cevap: B')
 await expect(page.getByRole('button',{name:'Anladım',exact:true})).toHaveCount(0)
 await page.getByRole('button',{name:'Özete dön'}).click()
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click()
 await page.getByRole('button',{name:'Çalışmadan çık'}).click()
 await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
 await page.locator('summary').filter({hasText:/^Verilerim$/}).click()
 const downloaded=page.waitForEvent('download')
 await page.getByRole('button',{name:'Tek tıkla yedekle'}).click()
 const backup=parseBackup(await readFile((await (await downloaded).path())!,'utf8'))
 expect(backup.attempts).toHaveLength(0)
 expect(backup.course?.['course:yks:tyt:math:F01:v2']).toMatchObject({marks:{'F01-Q121':'A'},submitted:['T1']})
})
