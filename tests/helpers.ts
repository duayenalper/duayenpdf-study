import type {Page} from '@playwright/test';

export async function chooseRole(page:Page,role:'student'|'coach'){
 await page.getByRole('navigation').waitFor()
 const nav=page.getByRole('navigation',{name:role==='student'?'Öğrenci menüsü':'Koç menüsü'})
 if(await nav.isVisible())return
 if(!await page.locator('.profile-list').isVisible())await page.getByLabel('Ayarlar',{exact:true}).click()
 await page.getByText('Koç modu',{exact:true}).click()
 await page.locator('.role-switch').getByRole('button',{name:role==='student'?'Öğrenci':'Eğitim koçu',exact:true}).click()
 await nav.waitFor()
}
export async function enterStudent(page:Page){
 await page.goto('./')
 await chooseRole(page,'student')
}

export async function singlePdf(page:Page,path='public/examples/metin.pdf'){
 await page.getByLabel('Kitaplık sekmesi').click()
 const f=page.frameLocator('.study-library')
 await f.getByRole('button',{name:'Kaynak ekle'}).click()
 await f.locator('#single').setInputFiles(path)
}

export async function openPersonalData(page:Page){
 await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
 await page.locator('summary').filter({hasText:/^Verilerim$/}).click()
}
