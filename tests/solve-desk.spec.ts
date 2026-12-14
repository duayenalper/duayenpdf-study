import {test,expect} from '@playwright/test'
import {enterStudent,singlePdf} from './helpers'
test('Geçici PDF → yarım çalışma → Bugün → devam',async({page})=>{
 await enterStudent(page)
 await singlePdf(page)
 await expect(page.getByRole('heading',{name:'4 soru bulundu'})).toBeVisible()
 await page.getByRole('button',{name:'Deneme başlat'}).click()
 await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click()
 await expect(page.getByLabel('Kitaplık sekmesi')).toHaveAttribute('aria-current','page')
 await page.getByLabel('Bugün sekmesi').click()
 await page.locator('.hero').getByRole('button',{name:/metin.*Devam et/}).click()
 await expect(page.locator('.question-counter')).toContainText('1 / 4')
})
