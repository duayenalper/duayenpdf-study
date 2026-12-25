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

async function drag(page:Page,area:ReturnType<Page['locator']>,mode:'write'|'swipe'){
 const box=await area.boundingBox()
 if(!box)throw Error('Çizim alanı bulunamadı.')
 const centerY=box.y+box.height*.6
 if(mode==='swipe'&&page.viewportSize()!.width<=390){
  const cdp=await page.context().newCDPSession(page)
  try{
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width*.75,y:centerY}]})
   for(let i=1;i<=9;i++)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.x+box.width*(.75-i/18),y:centerY}]})
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
  }finally{await cdp.detach()}
  return
 }
 await page.mouse.move(box.x+box.width*(mode==='write'?.2:.75),centerY)
 await page.mouse.down()
 await page.mouse.move(box.x+box.width*(mode==='write'?.4:.25),centerY+(mode==='write'?22:0),{steps:9})
 await page.mouse.up()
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

async function finishExam(page:Page){
 await page.getByRole('button',{name:'Sonraki →',exact:true}).click()
 await page.getByRole('radio',{name:'C',exact:true}).click()
 await page.getByRole('button',{name:'Sonraki →',exact:true}).click()
 await page.getByRole('button',{name:'Sonuçları gör',exact:true}).click()
}
async function openWrong(page:Page){
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click()
 await page.getByRole('button',{name:'Defterim sekmesi'}).click()
 await expect(page.locator('.groups [data-grade="Yanlış"]')).toHaveText('Yanlış 1')
}
test('kitabın içinden seçilen PDF sayfaları dar ekranda ortak çözücüde kalır',async({page})=>{
 await page.setViewportSize({width:320,height:640})
 await enterStudent(page)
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
 // This fixture's first page is the set of three questions. Select it explicitly.
 await shelf.getByLabel('Sayfa 1',{exact:true}).click()
 await shelf.locator('.launch-actions .primary').click()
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
 await drag(page,page.locator('.questionScroll'),'swipe')
 await expect(page.getByLabel('Cevap geri bildirimi')).toHaveCount(0)
 await expect(page.getByLabel('Geçen çalışma süresi')).toBeVisible()
 await expect(toolbar.locator('.question-counter')).toHaveText('2 / 3')
 await finishExam(page)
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
 await page.getByRole('button',{name:'Sonraki →',exact:true}).click()
 await finishExam(page)
 await openWrong(page)
})

test('fasikül açık uçlu sorusu ve karma testi aynı çözüm ekranını kullanır',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('duayen-study-track','yks'))
 await enterStudent(page)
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
 expect(rows).toBe(0)
 for(let i=0;i<12;i++)await page.getByRole('button',{name:'Sonraki →',exact:true}).click()
 await page.getByRole('button',{name:'Sonuçları gör',exact:true}).click()
 await expect(page.getByRole('heading',{name:'Test sonucu'})).toBeVisible()
 await page.getByRole('button',{name:'Çalışmadan çık'}).click()
 await page.getByRole('button',{name:'Defterim sekmesi'}).click()
 await expect(page.locator('.groups [data-grade="Yanlış"]')).toHaveText('Yanlış 1')
 await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
 await page.locator('summary').filter({hasText:/^Verilerim$/}).click()
 const downloaded=page.waitForEvent('download')
 await page.getByRole('button',{name:'Tek tıkla yedekle'}).click()
 const backup=parseBackup(await readFile((await (await downloaded).path())!,'utf8'))
 expect(backup.attempts).toHaveLength(1)
 const question=backup.attempts[0].bank.questions[0]
 expect(question.answer).toBe('B')
 expect(question.images[0]).toMatch(/^data:image\/png;base64,/)
 expect(backup.attempts[0].answers[question.id]).toBe('A')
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
