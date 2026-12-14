import {test,expect,type Page} from '@playwright/test'
import {dailyQuestions,latestQuestions,dailyBreakdown} from '../src/learning'
import {buildReviewSchedule,dueReviews,dailySession} from '../src/spacedRepetition'
import {makeBackup,parseBackup} from '../src/backup'
import type {Attempt} from '../src/storage'
import {readFile} from 'node:fs/promises'
import {enterStudent} from './helpers'

const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII='
const day='2026-12-14', tomorrow='2026-12-15'
function entry(id:string,answer='B',flag='sure',n=0):Attempt{
 const time=Date.parse(day+'T12:00:00Z')+n
 const q={id,number:1,section:'Matematik',labels:['A','B'],images:[image],answer:'A'}
 return {id:id+n,bank:{id,title:id,questions:[q]},start:time-100,end:null,finished:time,reviewedDay:day,
  index:0,answers:{[id]:answer},flags:{[id]:[flag]},times:{},ink:{}}
}
const set=[entry('z'),entry('b','B','guess'),entry('c','B','unsure'),entry('d','B',''),entry('e','','time'),entry('f','A','guess'),entry('g','A','unsure')]
function select(attempts:Attempt[],date=day,archive:Record<string,string>={}){
 const entries=latestQuestions(attempts)
 const due=dueReviews([...entries,...entries],archive,buildReviewSchedule(attempts),date)
 return dailyQuestions(due,archive)
}
test('G04 • tarih, güven, eşitlik, üst sınır ve yedek dönüşü',()=>{
 for(const n of [0,1,5,7]){
  const attempts=set.slice(0,n).reverse()
  const restored=parseBackup(JSON.stringify(makeBackup({attempts,archive:{},emojiPrompt:false,dailyGoal:null})))
  expect(select(restored.attempts).map(e=>e.q.id)).toEqual(['z','b','c','d','e'].slice(0,n))
 }
 expect(select(set.slice(2)).map(e=>e.q.id)).toEqual(['c','d','e','f','g'])
 expect(dailyBreakdown(select(set.slice(1)))).toBe('5 soru · 3 yanlış · 1 boş · 1 şüpheli doğru')
 expect(select([entry('z'),{...entry('x','A','unsure'),reviewedDay:'2026-12-13'}])[0].q.id).toBe('x')
})
test('G04 • son geçerli girişim, dışlamalar ve tekrar uygunluğu',()=>{
 const wrong=entry('q'),correct=entry('q','A','sure',1),again=entry('q','B','sure',2)
 expect(select([wrong,correct],tomorrow)).toHaveLength(0)
 expect(select([wrong,correct,again])).toHaveLength(0)
 expect(select([wrong,correct,again],tomorrow).map(x=>x.a.id)).toEqual([again.id])
 for(const state of ['hidden','archived'])expect(select([wrong],day,{q:state})).toHaveLength(0)
 for(const patch of [{understanding:'understood' as const},{pdfArchived:true}])
  expect(select([{...wrong,reflections:{q:patch}}])).toHaveLength(0)
 for(const invalid of [{answer:undefined},{answer:'C'},{images:[]},{labels:[]},{id:''}]){
  const a=entry('x','','unknown')
  Object.assign(a.bank.questions[0],invalid)
  expect(select([a])).toHaveLength(0)
 }
 expect(select([{...wrong,finished:undefined},{...correct,answers:{},flags:{}},entry('s','','skip')])).toHaveLength(0)
 expect(select([wrong,{...correct,finished:undefined}])).toHaveLength(1)
 expect(dailySession([{...wrong,dailyDay:day,reviewedDay:tomorrow}],tomorrow)?.id).toBe(wrong.id)
})
async function restore(page:Page,attempts:Attempt[]){
 await enterStudent(page)
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.locator('summary').filter({hasText:'Verilerim'}).click()
 const data=makeBackup({attempts,archive:{},emojiPrompt:false,dailyGoal:null})
 await page.getByLabel('Yedek dosyası seç').setInputFiles({name:'g04.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
 await page.getByText('Geri yükle',{exact:true}).click()
 await expect(page.getByText(/deneme eklendi/)).toBeVisible()
 await page.getByLabel('Bugün sekmesi').click()
}
test('G04 • iki tema, altı genişlik, çevrimdışı gece geçişi ve tek oturum',async({page,context,browser,baseURL})=>{
 await page.clock.install({time:new Date(2026,11,14,15)})
 await restore(page,set)
 const hero=page.locator('.hero')
 await expect(hero).toContainText('Günün Beşi')
 await expect(hero).toContainText('5 soru · 4 yanlış · 1 boş')
 for(const visual of ['light','night'])for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:844})
  await page.evaluate(v=>document.documentElement.dataset.visual=v,visual)
  expect(await hero.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 }
 await context.setOffline(true)
 await page.reload()
 await page.getByRole('button',{name:'Tekrarı başlat'}).click()
 await expect(page.getByRole('radio',{checked:true})).toHaveCount(0)
 await page.getByRole('radio',{name:'A',exact:true}).click()
 await page.getByRole('button',{name:'Sonraki →'}).click()
 await expect(page.locator('.question-counter')).toContainText('2 / 5')
 await page.clock.setSystemTime(new Date(2026,11,15,12))
 await page.reload()
 await page.getByText('Tekrara devam et',{exact:true}).click()
 await expect(page.locator('.question-counter')).toContainText('2 / 5')
 for(let i=2;i<=5;i++){
  await page.getByRole('radio',{name:'B',exact:true}).click()
  if(i<5)await page.getByRole('button',{name:'Sonraki →'}).click()
 }
 await page.getByRole('button',{name:'Denemeyi bitir'}).click()
 await page.getByRole('dialog').getByRole('button',{name:'Sonuçları gör'}).click()
 await expect(page.locator('.paper-report')).toContainText('5 soru cevaplandı · 4 soru tekrar gerektiriyor')
 await page.reload()
 await expect(page.locator('.daily-card')).toContainText('Bugünkü tekrar tamamlandı.')
 await expect(page.getByText('Tekrarı başlat')).toHaveCount(0)
 await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.locator('summary').filter({hasText:'Verilerim'}).click()
 const download=page.waitForEvent('download')
 await page.getByText('Tek tıkla yedekle').click()
 const backup=parseBackup(await readFile(await (await download).path(),'utf8'))
 const sessions=backup.attempts.filter(a=>a.dailyDay)
 expect(sessions).toHaveLength(1)
 expect(sessions[0].bank.questions.map(q=>q.id)).toEqual(['z','b','c','d','e'])
 expect(backup.attempts.find(a=>a.id==='z0')?.answers.z).toBe('B')
 const fresh=await browser.newPage({baseURL})
 try{
  await fresh.clock.install({time:new Date(2026,11,15,14)})
  await restore(fresh,backup.attempts)
  await expect(fresh.locator('.daily-card')).toContainText('Bugünkü tekrar tamamlandı.')
  await expect(fresh.getByText('Tekrarı başlat')).toHaveCount(0)
 }finally{await fresh.close()}
 await page.getByLabel('Bugün sekmesi').click()
 await page.clock.setSystemTime(new Date(2026,11,16,12))
 await page.clock.runFor(1100)
 await expect(page.getByText('Tekrarı başlat')).toHaveCount(1)
})
