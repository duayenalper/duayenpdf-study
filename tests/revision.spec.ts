import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';
import JSZip from 'jszip';
import {emptyPrograms,receive,taskProgress,mergePrograms,type Program,type Task} from '../src/program';
import {previewRevision} from '../src/revision';
import {makeBackup,mergeBackup} from '../src/backup';
import type {Attempt} from '../src/storage';
const bank={id:'bank',title:'Matematik',questions:[1,2].map(n=>({id:'q'+n,section:'Matematik',number:n,labels:['A','B'],images:['data:image/png;base64,AA=='],answer:'A'}))};
function fixture(day:string):Program{
 const general:Task={id:'remove',date:day,subject:'Matematik',topic:'',title:'Eski görev',description:'',order:1,kind:'general',target:0,minutes:5};
 return {id:'p',title:'Hafta',version:1,coach:'Koç',student:'Ada',start:day,end:day,grade:'',exam:'',createdAt:1,materials:[bank],tasks:[{id:'t',date:day,subject:'Matematik',topic:'Fonksiyon',title:'İlk soru',description:'',order:0,kind:'questions',target:1,minutes:5,bankId:'bank',questionIds:['q1']},general]};
}
function updated(p:Program):Program{return {...p,version:2,tasks:[{...p.tasks[0],target:2,questionIds:['q1','q2'],title:'İki soru'},{...p.tasks[1],id:'added',title:'Yeni görev'}]}}
test('revision comparison and identity conflicts preserve historical data',()=>{
 const p=fixture('2026-11-30'),next=updated(p);
 const r=previewRevision(p,next);
 expect(r.status).toBe('update');expect(r.added.map(c=>c.after?.id)).toEqual(['added']);expect(r.removed.map(c=>c.before?.id)).toEqual(['remove']);expect(r.changed.map(c=>c.before?.id)).toEqual(['t']);
 const a:Attempt={id:'attempt',bank,programId:'p',taskId:'t',index:0,answers:{q1:'A'},flags:{},ink:{},times:{},start:1,end:null};
 const state={...receive(emptyPrograms(),p),completions:[{programId:'p',taskId:'remove',at:1,source:'student' as const}]};
 const revised=receive(state,next);
 expect(taskProgress(next,next.tasks[0],[a],revised.completions)).toEqual({count:1,done:false,started:true});
 expect(revised.completions).toEqual(state.completions);expect(receive(revised,p)).toBe(revised);expect(receive(revised,next)).toBe(revised);
 const conflict={...next,title:'Farklı'};
 expect(()=>receive(revised,conflict)).toThrow('Aynı sürüm');
 expect(mergePrograms(revised,{...emptyPrograms(),received:[conflict]}).received[0]).toEqual(next);
 const local={attempts:[a],archive:{},emojiPrompt:true,dailyGoal:null,programs:revised};
 expect(()=>mergeBackup(local,makeBackup({...local,programs:{...emptyPrograms(),received:[conflict]}}))).toThrow('Yedek program çakışması');
 const bad={...next,version:3,materials:[{...bank,questions:bank.questions.map(q=>({...q,images:['data:image/png;base64,AQ==']}))}]};
 expect(()=>receive(revised,bad)).toThrow('soru kimliği');
 expect(previewRevision(next,{...next,version:3,tasks:[{...next.tasks[0],kind:'general'},next.tasks[1]]}).status).toBe('conflict');
});
async function packed(p:Program){const zip=new JSZip();zip.file('manifest.json',JSON.stringify({kind:'duayenplan',schema:1,program:p}));return {name:'plan.duayenplan',mimeType:'application/zip',buffer:await zip.generateAsync({type:'nodebuffer'})}}
test('offline revision preview, apply, reject conflict and retain progress',async({page,context})=>{
 await enterStudent(page);await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 const day=await page.evaluate(()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')});
 const p=fixture(day),next=updated(p);
 await context.setOffline(true);
 await page.getByRole('button',{name:'Program sekmesi',exact:true}).click();const input=page.getByLabel('Koçumun programını yükle');
 await input.setInputFiles(await packed(p));await page.getByRole('button',{name:'Programı yükle',exact:true}).click();
 await page.getByRole('button',{name:'Soruları çöz'}).click();await page.getByRole('radio',{name:'A',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:/Eminim/}).click();await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click();
 await page.getByRole('button',{name:'Ödevi tamamladım',exact:true}).click();
 await input.setInputFiles(await packed(next));await expect(page.getByRole('heading',{name:'Program güncellemesi'})).toBeVisible();await expect(page.locator('.revision-preview')).toContainText('1/1 → 1/2 soru');await expect(page.locator('.revision-preview')).toContainText('Eski görev');
 await page.getByRole('button',{name:'Programı yükle',exact:true}).click();
 await expect(page.locator('.plan-panel')).toContainText('1/2 soru');
 await input.setInputFiles(await packed({...next,title:'Çakışma'}));await expect(page.getByRole('alert')).toContainText('Sürüm çakışması');await expect(page.getByRole('button',{name:'Programı yükle',exact:true})).toBeDisabled();await page.getByRole('button',{name:'İptal',exact:true}).click();
 await input.setInputFiles(await packed(p));await expect(page.getByText(/Eski sürüm: v1/)).toBeVisible();await page.getByRole('button',{name:'Programı yükle',exact:true}).click();
 await page.reload();await expect(page.locator('.plan-panel')).toContainText('1/2 soru');await expect(page.locator('.plan-panel')).toContainText('Yeni görev');
});
