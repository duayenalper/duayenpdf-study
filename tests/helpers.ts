import type {Page} from '@playwright/test';

/** Complete first-run role pop-up, or switch role from header pill / Profil. */
export async function chooseRole(page:Page,role:'student'|'coach'){
 const label=role==='student'?'Öğrenci':'Eğitim koçu';
 const targetNav=page.getByRole('navigation',{name:role==='student'?'Öğrenci menüsü':'Koç menüsü'});
 // Backdrop stays mounted across role→track steps (h1 / accessible name changes).
 const backdrop=page.locator('.role-modal-backdrop');
 await Promise.race([
  backdrop.waitFor({state:'visible',timeout:60000}),
  page.getByRole('navigation').waitFor({state:'visible',timeout:60000}),
 ]).catch(()=>{});
 async function finishGate(){
  await backdrop.getByRole('button',{name:label,exact:true}).click();
  // Öğrenci → alan seçimi: Atla (başlık değişince dialog name değişir; backdrop altında ara)
  if(role==='student'){
   const skip=backdrop.getByRole('button',{name:'Atla',exact:true});
   await skip.waitFor({state:'visible',timeout:8000});
   await skip.click();
  }
  await backdrop.waitFor({state:'hidden',timeout:15000});
  await targetNav.waitFor();
 }
 // Content sits behind the dialog — never treat target nav as done while the gate blocks clicks.
 if(await backdrop.isVisible().catch(()=>false)){
  await finishGate();
  return;
 }
 if(await targetNav.isVisible().catch(()=>false))return;
 const pill=page.locator('.role-pill');
 if(await pill.isVisible().catch(()=>false)){
  await pill.click();
  await backdrop.waitFor({state:'visible'});
  await finishGate();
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
