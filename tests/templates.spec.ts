import {test,expect} from '@playwright/test';
import {copyProgram,createTemplate,templates,shiftDate} from '../src/templates';
import {taskProgress,validProgram,type Program} from '../src/program';
import type {Attempt} from '../src/storage';
const nextId=()=>{let i=0;return ()=> 'new-'+(++i)};
const material={id:'bank',title:'Matematik',questions:[{id:'q',section:'Matematik',number:1,labels:['A','B'],images:['data:image/png;base64,AA==']}]};
const p:Program={id:'old',version:5,title:'Hafta',coach:'Koç',student:'Ada',start:'2026-12-28',end:'2027-01-03',grade:'8',exam:'LGS',createdAt:1,materials:[material],tasks:[{id:'old-task',date:'2026-12-31',subject:'Matematik',topic:'Konu',title:'Soru',description:'',order:0,kind:'questions',target:1,minutes:30,bankId:'bank',questionIds:['q']}]};
test('copy dates across year, fresh identities and preserve source materials',()=>{
 const copy=copyProgram(p,'2027-01-04',nextId(),2);
 expect(copy.start).toBe('2027-01-04');expect(copy.end).toBe('2027-01-10');expect(copy.tasks[0].date).toBe('2027-01-07');
 expect(copy.id).not.toBe(p.id);expect(copy.tasks[0].id).not.toBe(p.tasks[0].id);expect(copy.version).toBe(1);
 expect(copy.materials).toEqual(p.materials);expect(copy.materials).not.toBe(p.materials);expect(copy.tasks[0].questionIds).toEqual(['q']);expect(validProgram(copy)).toBeTruthy();
 const a:Attempt={id:'a',programId:p.id,taskId:p.tasks[0].id,bank:material,index:0,answers:{q:'A'},flags:{},ink:{},times:{},start:1,end:null};
 expect(taskProgress(copy,copy.tasks[0],[a],[]).count).toBe(0);
 expect(shiftDate('2028-02-28',1)).toBe('2028-02-29');
 expect(()=>copyProgram(p,'2026-02-30',nextId(),2)).toThrow();
 for(const t of templates){const draft=createTemplate(t,'2026-11-30','Koç','Ada',nextId(),3);expect(validProgram(draft)).toBeTruthy();expect(draft.tasks.length).toBeGreaterThan(0);expect(draft.end).toBe('2026-12-06');expect(draft.tasks.every(x=>x.kind==='general')).toBeTruthy();}
});
test('create editable template and copy it offline without modifying source',async({page,context})=>{
 await page.goto('./');await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));await context.setOffline(true);
 await page.getByRole('button',{name:'Eğitim koçu',exact:true}).click();
 await page.getByRole('button',{name:'Hazır programlar',exact:true}).click();
 await page.getByLabel('Program şablonu').selectOption('lgs');
 await page.getByLabel('Şablon koç adı').fill('Koç Ada');
 await page.getByLabel('Yeni program başlangıcı').fill('2026-12-28');
 await page.getByRole('button',{name:'Yeni taslak oluştur'}).click();
 await expect(page.getByLabel('Program adı',{exact:true})).toHaveValue('LGS düzenli çalışma');
 await expect(page.getByLabel('Başlangıç',{exact:true})).toHaveValue('2026-12-28');
 await page.getByRole('button',{name:'Önceki haftayı kopyala'}).click();
 await expect(page.getByLabel('Yeni program başlangıcı')).toHaveValue('2027-01-04');
 await page.getByRole('button',{name:'Yeni taslak oluştur'}).click();
 await expect(page.getByLabel('Program adı',{exact:true})).toHaveValue('LGS düzenli çalışma — Yeni hafta');
 await expect(page.getByLabel('Başlangıç',{exact:true})).toHaveValue('2027-01-04');
 await page.getByLabel('Program adı',{exact:true}).fill('Yeni taslak');
 await page.getByRole('button',{name:'LGS düzenli çalışma · v1 · Düzenle',exact:true}).click();
 await expect(page.getByLabel('Program adı',{exact:true})).toHaveValue('LGS düzenli çalışma');
 await page.reload();
 await expect(page.getByRole('button',{name:/Yeni taslak · v2 · Düzenle/})).toBeVisible();
});
