import type {Page} from '@playwright/test';

/** Complete first-run role pop-up, or switch role from header pill / Profil. */
export async function chooseRole(page:Page,role:'student'|'coach'){
 const label=role==='student'?'Öğrenci':'Eğitim koçu';
 const targetNav=page.getByRole('navigation',{name:role==='student'?'Öğrenci menüsü':'Koç menüsü'});
 const gate=page.getByRole('dialog',{name:'Nasıl kullanacaksın?'});
 await Promise.race([
  gate.waitFor({state:'visible',timeout:60000}),
  page.getByRole('navigation').waitFor({state:'visible',timeout:60000}),
 ]).catch(()=>{});
 // Content sits behind the dialog — never treat target nav as done while the gate blocks clicks.
 if(await gate.isVisible().catch(()=>false)){
  await gate.getByRole('button',{name:label,exact:true}).click();
  await gate.waitFor({state:'hidden',timeout:15000});
  await targetNav.waitFor();
  return;
 }
 if(await targetNav.isVisible().catch(()=>false))return;
 const pill=page.locator('.role-pill');
 if(await pill.isVisible().catch(()=>false)){
  await pill.click();
  await gate.waitFor({state:'visible'});
  await gate.getByRole('button',{name:label,exact:true}).click();
  await gate.waitFor({state:'hidden',timeout:15000});
  await targetNav.waitFor();
  return;
 }
 await page.getByRole('button',{name:'Profil sekmesi',exact:true}).click();
 await page.locator('.role-switch').getByRole('button',{name:label,exact:true}).click();
 await targetNav.waitFor();
}

export async function enterStudent(page:Page){
 await page.goto('./');
 await chooseRole(page,'student');
}
