import {test,expect} from '@playwright/test'
import {readFileSync} from 'node:fs'
import {enterStudent} from './helpers'
import type {Part} from '../src/course/model'

test('Temel Kavramlar kaynağı tam ve sıralı',()=>{
 const parts:Part[]=JSON.parse(readFileSync(new URL('../src/course/parts.json',import.meta.url),'utf8'))
 expect(parts).toHaveLength(60)
 const steps=parts.flatMap(p=>p.steps)
 const numbered=steps.filter(s=>'number' in s)
 expect(numbered.map(s=>s.number)).toEqual(Array.from({length:179},(_,i)=>i+1))
 expect(numbered.every(s=>s.answer?.text.length)).toBeTruthy()
 const ids=steps.flatMap(s=>[s.figure,s.answer?.figure]).filter(Boolean)
 expect(new Set(ids).size).toBe(62)
})

test('Bugün dersleri, çalışma, çizim ve kalınan adım çevrimdışı kullanılabilir',async({page,context})=>{
 await page.addInitScript(()=>localStorage.setItem('duayen-study-track','yks'))
 await enterStudent(page)
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
 const by=(name:string)=>page.getByRole('button',{name,exact:true})
 const open=async()=>{
  await page.locator('.tk-grid').getByRole('button',{name:'Matematik'}).click()
  await expect(page.locator('#tk-levels button').last()).toBeDisabled()
  await by('TYT Matematik').click()
  await expect(page.getByRole('heading',{name:'1.1 Temel Kavramlar'})).toBeVisible()
  await page.locator('.tk-banner button').click()
 }
 await expect(page.locator('.tk-grid button:disabled')).toHaveCount(9)
 await context.setOffline(true)
 await open()
 const forward=()=>page.locator('.tk-bottom .tk-primary').click()
 await forward()
 await expect(page.locator('.tk-lesson figure')).toBeVisible()
 await forward();await forward()
 await expect(page.locator('.tk-answer')).toHaveCount(0)
 await by('Cevabı gör').click()
 await expect(page.locator('.tk-answer')).toContainText('paydası 1')
 await forward()
 await expect(page.locator('.tk-tag')).toHaveText('ÖRNEK 1')
 await expect(page.locator('.tk-answer')).toHaveCount(0)
 await expect(by('Kalem')).toHaveAttribute('aria-pressed','true')
 await expect(by('Kalem')).toBeEnabled()
 const ink=page.locator('.tk-sheet svg')
 const r=(await ink.boundingBox())!
 const footer=(await page.locator('.tk-bottom').boundingBox())!
 expect(footer.y-r.y-r.height).toBeLessThan(40)
 expect(r.y+r.height).toBeLessThanOrEqual(footer.y)
 await page.mouse.move(r.x+15,r.y+r.height-55)
 await page.mouse.down();await page.mouse.move(r.x+90,r.y+r.height-8,{steps:15});await page.mouse.up()
 await expect(ink.locator('polyline')).toHaveCount(1)
 await by('Geri al').click();await expect(ink.locator('polyline')).toHaveCount(0)
 await by('Yinele').click()
 await by('Çalışmadan çık').click()
 await page.reload()
 await open()
 await expect(ink.locator('polyline')).toHaveCount(1)
 await by('Cevabı gör').click()
 expect((await ink.boundingBox())!.height).toBeCloseTo(r.height,0)
 await forward()
 await expect(page.locator('.tk-lesson h1')).toHaveText('Bir sayıyı sınıflandırmak')
 await by('Konu yolu').click()
 await expect(page.locator('.tk-banner')).toContainText('1 / 60')
 await by('Bugün').click()
 await expect(page.locator('.tk')).not.toBeVisible()
})

test('YKS dışındaki hedeflerde TYT dersi gösterilmez',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('duayen-study-track','lgs'))
 await enterStudent(page)
 await expect(page.locator('.study-day')).toBeVisible()
 await expect(page.locator('.tk-shelf')).toHaveCount(0)
})

test('dar YKS ekranında kitap ve örnek ilk ekranda kalır',async({page})=>{
 await page.setViewportSize({width:320,height:640})
 await page.addInitScript(()=>localStorage.setItem('duayen-study-track','yks'))
 await enterStudent(page)
 const actions=page.getByRole('button',{name:/^(Kitabını ekle|Örnek soruları dene)$/})
 await expect(actions).toHaveCount(2)
 await expect(page.getByRole('region',{name:'Dersler',exact:true})).toBeVisible()
 const navigation=page.getByRole('navigation',{name:'Öğrenci menüsü'})
 const navTop=(await navigation.boundingBox())!.y
 for(const action of await actions.all()){
  const box=(await action.boundingBox())!
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.y+box.height).toBeLessThanOrEqual(navTop)
 }
})
