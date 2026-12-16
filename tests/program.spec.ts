import {test,expect} from '@playwright/test';
import {chooseRole} from './helpers';
import {emptyPrograms,normalizeProgram,receive,taskProgress,validProgram,type Program} from '../src/program';
import {makeBackup,parseBackup,mergeBackup} from '../src/backup';
import type {Attempt} from '../src/storage';
const bank={id:'b',title:'Matematik',questions:[{id:'q',section:'Matematik',number:1,labels:['A','B'],images:['data:image/png;base64,AA==']}]};
const plan:Program={id:'p',version:1,title:'Haftalık',coach:'Koç',student:'',grade:'',exam:'',start:'2026-11-30',end:'2026-12-06',createdAt:1,materials:[bank],tasks:[{id:'t',date:'2026-11-30',subject:'Matematik',topic:'Fonksiyon',title:'Soru çöz',description:'',order:0,kind:'questions',target:1,minutes:10,bankId:'b',questionIds:['q']}]};
test('plan validation, stable revisions, distinct task answers and backup',()=>{
 expect(validProgram(plan)).toBeTruthy();
 expect(validProgram({...plan,materials:[]})).toBeFalsy();
 const videoOnly:Program={
  id:'pv',version:1,title:'Video haftası',coach:'Koç',student:'',grade:'',exam:'',
  start:'2026-11-30',end:'2026-12-06',createdAt:1,materials:[],
  tasks:[{id:'v',date:'2026-11-30',subject:'',topic:'',title:'Video ders',description:'',order:0,kind:'video',target:0,minutes:20,teacher:'',url:'https://youtu.be/abcDEF12345'}],
 };
 expect(validProgram(videoOnly)).toBeTruthy();
 expect(normalizeProgram(videoOnly).tasks[0].subject).toBe('Video');
 const state=receive(emptyPrograms(),plan);
 expect(receive(state,plan).received).toHaveLength(1);
 const revised=receive(state,{...plan,version:2});
 expect(receive(revised,plan).received[0].version).toBe(2);
 const a:Attempt={id:'a',programId:'p',taskId:'t',bank,index:0,answers:{q:'A'},flags:{},ink:{},times:{},start:1,end:null};
 expect(taskProgress(plan,plan.tasks[0],[a,{...a,id:'a2'}],[])).toEqual({count:1,done:true,started:true});
 expect(taskProgress(plan,plan.tasks[0],[{...a,taskId:'other'}],[]).count).toBe(0);
 const data={attempts:[a],archive:{},emojiPrompt:true,dailyGoal:10,programs:state};
 const restored=parseBackup(JSON.stringify(makeBackup(data)));
 expect(mergeBackup(data,restored).data.programs.received).toHaveLength(1);
});
test('coach creates and exports general task, student imports and completes offline',async({page,context})=>{
 await page.goto('./');
 await chooseRole(page,'coach');
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();
 await expect(page.getByLabel('Program sihirbazı')).toBeVisible();
 await page.getByLabel('Koç adı').fill('Deneme Koçu');
 await page.getByRole('button',{name:'Devam',exact:true}).click();
 await page.getByRole('button',{name:'Ödev ekle',exact:true}).click();
 await page.getByLabel('Ders',{exact:true}).fill('Matematik');
 await page.getByLabel('Başlık',{exact:true}).fill('Konu tekrarı');
 await page.getByRole('button',{name:'Devam',exact:true}).click();
 const download=page.waitForEvent('download');
 await page.getByRole('button',{name:'Programı indir',exact:true}).click();
 const file=await (await download).path();
 await chooseRole(page,'student');
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await context.setOffline(true);
 await page.getByRole('button',{name:'Plan sekmesi',exact:true}).click();
 await page.locator('summary').filter({hasText:'Program ekle'}).click();
 await page.getByLabel('Koçumun programını yükle').setInputFiles(file!);
 await page.getByRole('button',{name:'Programı yükle',exact:true}).click();
 await page.getByRole('button',{name:'Konu tekrarı · Tamamla'}).click();
 await expect(page.locator('.agenda-total').getByText(/1\/1 görev/)).toBeVisible();
 await page.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();
 await expect(page.locator('.today-plan')).toContainText(/1\/1.*tamamlandı/);
 await page.getByRole('button',{name:'Programı aç'}).click();
 await page.locator('summary').filter({hasText:'Programı değiştir'}).click();
 await page.getByLabel('Koçumun programını yükle').setInputFiles(file!);
 await page.getByRole('button',{name:'Programı yükle',exact:true}).click();
 await expect(page.locator('.agenda-total').getByText(/1\/1 görev/)).toBeVisible();
 await page.reload();
 await expect(page.locator('.agenda-total').getByText(/1\/1 görev/)).toBeVisible();
});
