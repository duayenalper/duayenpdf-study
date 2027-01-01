import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'

test('KPSS pilotu · kaldığın yer, yanlış ve boş tekrarı, ikinci ders',async({page})=>{
 const base='https://study-pilot.test/'
 for(const name of ['index.html','questions.js','study.js']){
  await page.route(base+name,route=>route.fulfill({
   contentType:name.endsWith('js')?'application/javascript':'text/html; charset=utf-8',
   body:readFileSync('pilot/kpss/'+name)
  }))
 }
 await page.goto(base+'index.html')
 const click=async(id:string)=>page.locator('#'+id).click()
 const answer=async(v:string)=>{
  if(v){await page.fill('input',v);await page.getByText('Kontrol et',{exact:true}).click()}
  else await click('skip')
  await click('next')
 }
 await click('start')
 await page.fill('input','20')
 await click('pause')
 await page.reload()
 await click('go')
 await expect(page.locator('input')).toHaveValue('20')
 await page.getByText('Kontrol et',{exact:true}).click()
 await page.reload()
 await click('go')
 await expect(page.locator('#result strong')).toHaveText('Doğru')
 await click('next')
 for(const v of ['0','','15','9'])await answer(v)
 await expect(page.locator('#start')).toContainText('Tekrara başla · 2')
 await click('start')
 await answer('45')
 await answer('9')
 await click('start')
 for(const v of ['0',page.viewportSize()!.width<600?'−2':'-2','5','4','3'])await answer(v)
 await expect(page.locator('h1')).toContainText('İki dersi de tamamladın')
 await expect(page.getByText('5 doğru · 0 yanlış · 0 boş')).toBeVisible()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
 page.once('dialog',d=>d.accept())
 await click('reset')
 await click('start')
 for(const v of ['20','45','9','15','9'])await answer(v)
 await expect(page.locator('h1')).toHaveText('Tam sayılar')
})
