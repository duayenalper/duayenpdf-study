import {test,expect,type Page} from '@playwright/test'
import {historyIndex,describeAttempt,historySummary} from '../src/questionHistory'
import {makeBackup} from '../src/backup'
import type {Attempt} from '../src/storage'
import {enterStudent} from './helpers'

const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII='
function attempt(day:number,answer:string,flag:string,seconds?:number,id='q',key='D'):Attempt{
 const finished=Date.UTC(2026,11,day,12)
 const q={id,number:1,sourceNumber:12,section:'Matematik',labels:['A','B','C','D'],images:[image],answer:key}
 return {id:id+day,bank:{id:'book'+id,title:day===4?'Matematik '+id:'Defterim',questions:[q]},
  start:finished-200000,finished,end:null,index:0,ink:{},flags:{[id]:[flag]},answers:{[id]:answer},
  times:seconds===undefined?{}:{[id]:seconds*1000}}
}
const first=attempt(4,'B','sure',134)
first.reflections={q:{reason:'attention',understanding:'understood'}}
const attempts=[attempt(10,'D','unsure',88),first,attempt(14,'D','sure',52),attempt(7,'C','unsure',114),
 attempt(4,'A','sure',35,'other'),{...attempt(15,'A','guess'),finished:undefined},
 attempt(12,'','time',undefined,'mixed'),attempt(11,'D','guess',10,'mixed',''),
 attempt(8,'','skip')]
test('G02 • ayrı kimlikler, son gerçek sonuç ve eksik süre',()=>{
 const index=historyIndex(attempts)
 const rows=index.get('q')!
 expect(rows.map(x=>x.a.id)).toEqual(['q14','q10','q7','q4'])
 expect(rows[3].q).toBe(first.bank.questions[0])
 const history=rows.map(describeAttempt)
 expect(historySummary(history)).toMatchObject({count:4,wrong:2,last:'Doğru',firstTime:134000,lastTime:52000})
 expect(index.get('other')).toHaveLength(1)
 const mixed=index.get('mixed')!.map(describeAttempt)
 expect(mixed[0]).toMatchObject({result:'Boş',blankReason:'Süre yetmedi',duration:undefined})
 expect(mixed[1]).toMatchObject({result:'Anahtar yok',confidence:'Tahmin ettim'})
 expect(historySummary(mixed).count).toBe(1)
 expect(JSON.stringify(history)).not.toContain('data:image')
})
async function restore(page:Page,file:string|{name:string;mimeType:string;buffer:Buffer}){
 await enterStudent(page)
 await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.locator('summary').filter({hasText:'Verilerim'}).click()
 await page.getByLabel('Yedek dosyası seç').setInputFiles(file)
 await page.getByText('Geri yükle',{exact:true}).click()
 await expect(page.getByText(/9 deneme eklendi/)).toBeVisible()
}
async function open(page:Page){
 await page.getByLabel('Defterim sekmesi').click()
 await page.getByText('Geçmiş',{exact:true}).click()
 await page.locator('.record').filter({hasText:'Anladım'}).click()
 await page.getByLabel('Soru geçmişi · 4 girişim').click()
 const panel=page.getByRole('dialog',{name:'Soru geçmişi',exact:true})
 await expect(panel.locator('summary b')).toHaveText(['D','D','C','B'])
 await expect(panel.locator('summary strong')).toHaveText(['Doğru','Doğru','Yanlış','Yanlış'])
 await expect(panel).toContainText('4 cevap · 2 yanlış')
 await expect(panel).toContainText('2:14 → 0:52')
 return panel
}
test('G02 • dört oturum, aynı soruya dönüş, dar ekran, çevrimdışı ve yedek',async({page,context,browser,baseURL},info)=>{
 const data=makeBackup({attempts,archive:{},emojiPrompt:true,dailyGoal:null})
 await restore(page,{name:'g02.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
 const download=page.waitForEvent('download')
 await page.getByText('Tek tıkla yedekle').click()
 const file=await (await download).path()
 const panel=await open(page)
 await panel.locator('summary').last().click()
 await expect(panel).toContainText('İlk girişim')
 await expect(panel).toContainText('Matematik q')
 await expect(panel).toContainText('Dikkat')
 if(info.project.name==='mobile')for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:width===320?568:844})
  await page.evaluate(w=>document.documentElement.dataset.visual=w===375?'night':'light',width)
  expect(await panel.evaluate(d=>d.scrollWidth-d.clientWidth)).toBeLessThanOrEqual(1)
  if(process.env.SHOTS&&width<=390)await page.screenshot({path:'/tmp/g02-'+width+'.png'})
 }
 await page.keyboard.press('Escape')
 await expect(panel).toHaveCount(0)
 await expect(page.getByLabel('Soruyu incele').locator('.inspect-top strong')).toHaveText('Soru 12')
 await expect(page.getByText('Dikkat',{exact:true})).toHaveAttribute('aria-pressed','true')
 await page.getByLabel('Soruyu büyüt').click()
 await page.locator('.history-trigger').click()
 await panel.getByLabel('Kapat').click()
 await expect(page.getByLabel('Soruyu sığdır')).toBeVisible()
 await page.getByLabel('Soruyu sığdır').click()
 await page.locator('.inspect-top').getByLabel('Kapat').click()
 await page.getByText('Güncel',{exact:true}).click()
 await page.locator('.record[data-grade="Boş"]').click()
 await page.getByLabel('Soru geçmişi · 2 girişim').click()
 await expect(panel.locator('summary strong')).toHaveText(['Boş','Anahtar yok'])
 await expect(panel.locator('summary').first()).toContainText('Süre yetmedi')
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 await context.setOffline(true)
 await page.reload()
 await open(page)
 const fresh=await browser.newPage({baseURL})
 try{await restore(fresh,file!);await open(fresh)}finally{await fresh.close()}
})

test('G02 • Defterim üzerinden üç tekrar aynı kimliği korur',async({page})=>{
 const seed=attempt(4,'B','sure',134)
 seed.start=1000
 seed.finished=2000
 const data=makeBackup({attempts:[seed],archive:{},emojiPrompt:false,dailyGoal:null})
 await enterStudent(page)
 await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.locator('summary').filter({hasText:'Verilerim'}).click()
 await page.getByLabel('Yedek dosyası seç').setInputFiles({name:'ilk.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})
 await page.getByText('Geri yükle',{exact:true}).click()
 await expect(page.getByText(/1 deneme eklendi/)).toBeVisible()
 await page.getByLabel('Defterim sekmesi').click()
 for(const answer of ['A','C','B']){
  await page.locator('.go-again').click()
  await page.getByRole('radio',{name:answer,exact:true}).click()
  await page.getByLabel('Denemeyi bitir').click()
  await page.getByText('Sonuçları gör').click()
  await expect(page.locator('.paper-report')).toBeVisible()
  await page.getByLabel('Denemeden çık, ilerlemeyi kaydet').click()
 }
 await expect(page.locator('.record')).toHaveCount(1)
 await page.locator('.record').click()
 await page.getByLabel('Soru geçmişi · 4 girişim').click()
 await expect(page.locator('.question-history summary b')).toHaveText(['B','C','A','B'])
 await page.locator('.question-history summary').first().click()
 await expect(page.locator('.question-history details[open]')).toContainText('Matematik q')
})
