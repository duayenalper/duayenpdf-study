import type {Page} from '@playwright/test';

/** Complete first-run role gate, or switch role from Profil when already onboarded. */
export async function chooseRole(page:Page,role:'student'|'coach'){
 const label=role==='student'?'Öğrenci':'Eğitim koçu';
 const targetNav=page.getByRole('navigation',{name:role==='student'?'Öğrenci menüsü':'Koç menüsü'});
 const gate=page.getByRole('heading',{name:'Nasıl kullanacaksın?'});
 await Promise.race([
  gate.waitFor({state:'visible',timeout:60000}),
  targetNav.waitFor({state:'visible',timeout:60000}),
  page.getByRole('navigation').waitFor({state:'visible',timeout:60000}),
 ]).catch(()=>{});
 if(await gate.isVisible().catch(()=>false)){
  await page.getByRole('button',{name:label,exact:true}).click();
  await targetNav.waitFor();
  return;
 }
 if(await targetNav.isVisible().catch(()=>false))return;
 await page.getByRole('button',{name:'Profil sekmesi',exact:true}).click();
 await page.getByRole('button',{name:label,exact:true}).click();
 await targetNav.waitFor();
}

export async function enterStudent(page:Page){
 await page.goto('./');
 await chooseRole(page,'student');
}
