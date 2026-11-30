import {test,expect} from '@playwright/test';
import {trackQuestion,dailyRecords,dailyStats,normalizeActivity} from '../src/activity';
import {buildReport,validReport} from '../src/report';
import {makeBackup,parseBackup} from '../src/backup';
import {taskProgress,type Program} from '../src/program';
import type {Attempt} from '../src/storage';
import JSZip from 'jszip';

const day='2026-11-30',next='2026-12-01';
const q={id:'q',number:1,section:'Matematik',labels:['A','B'],images:['data:image/png;base64,AA=='],answer:'A'};
const bank={id:'b',title:'Matematik',questions:[q]};
const p:Program={id:'p',version:1,title:'Haftalık',coach:'Koç',student:'Ada',start:day,end:day,grade:'',exam:'',createdAt:1,materials:[bank],tasks:[{id:'t',date:day,subject:'Matematik',topic:'Fonksiyon',title:'Soru çöz',description:'',order:0,kind:'questions',target:1,minutes:10,bankId:'b',questionIds:['q']},{id:'v',date:day,subject:'Matematik',topic:'Fonksiyon',title:'Video',description:'',order:1,kind:'video',target:0,minutes:10,teacher:'Koç',url:'https://youtu.be/abcDEF12345'}]};
const at=new Date(2026,10,30,12).getTime(),later=new Date(2026,11,1,12).getTime();
const a:Attempt={id:'a',bank,programId:'p',taskId:'t',index:0,answers:{q:'B'},flags:{q:['sure']},ink:{},times:{},start:at,end:null};

test('daily snapshots preserve previous outcomes and confidence, count explicit next-day answer once',()=>{
 const first=trackQuestion(a,'q',at,undefined,'answer');
 const visit=trackQuestion(first,'q',later,undefined,'visit');
 expect(dailyStats([visit],next).total).toBe(0);
 const changed=trackQuestion({...visit,answers:{q:'A'},flags:{q:['guess']}},'q',later,undefined,'answer');
 expect(dailyStats([changed],day)).toMatchObject({unique:1,wrong:1,correct:0});
 expect(dailyStats([changed],next)).toMatchObject({unique:1,wrong:0,correct:1,repeated:1});
 expect(dailyRecords([changed],day)[0].confidence).toBe('sure');
 expect(dailyRecords([changed],next)[0].confidence).toBe('guess');
 const cleared=trackQuestion({...changed,answers:{q:''},flags:{}},'q',later+100,undefined,'answer');
 expect(dailyStats([cleared],day)).toMatchObject({wrong:1,blank:0});
 expect(dailyStats([cleared],next)).toMatchObject({unique:0,blank:1});
 const data={attempts:[changed],archive:{},emojiPrompt:true,dailyGoal:null};
 const restored=parseBackup(JSON.stringify(makeBackup(data)));
 expect(dailyStats(restored.attempts,day).wrong).toBe(1);
 expect(()=>parseBackup(JSON.stringify({...makeBackup(data),attempts:[{...changed,activity:{q:{...changed.activity!.q,days:{[day]:{timestamp:at,result:'Doğru'}}}}}]}))).toThrow();
});
test('legacy dated activity migrates once without inventing undated events',()=>{
 const old={...a,activity:{q:{firstSeen:at,lastSeen:at,answerDay:day,milliseconds:{}}}};
 const migrated=normalizeActivity(old);
 expect(migrated.activity?.q.days?.[day].result).toBe('Yanlış');
 expect(normalizeActivity(migrated)).toBe(migrated);
 const changed=trackQuestion({...migrated,answers:{q:'A'}},'q',later,undefined,'answer');
 expect(dailyStats([changed],day).wrong).toBe(1);
 expect(dailyStats([a],day).total).toBe(0);
});
test('report period metrics and current task progress are separate; old reports still validate',()=>{
 const late=trackQuestion({...a,answers:{q:'A'}},'q',later,undefined,'answer');
 const completions=[{programId:p.id,taskId:'v',at:later,day:next,source:'student' as const}];
 const r=buildReport(p,[late],completions,'Ada','r',later);
 expect(r.schema).toBe(2);expect(r.metrics.answered).toBe(0);
 expect(r.tasks.map(t=>[t.done,t.currentDone])).toEqual([[false,true],[false,true]]);
 expect(r.tasks[0].currentAnswered).toBe(taskProgress(p,p.tasks[0],[late],completions).count);
 expect(validReport(r)).toBeTruthy();
 expect(validReport({...r,tasks:r.tasks.map(t=>({...t,currentDone:false}))})).toBeFalsy();
 const old={...r,schema:1,tasks:r.tasks.map(({currentDone,currentAnswered,currentCompletionAt,...t})=>t)};
 expect(validReport(old)).toBeTruthy();
});
test('offline late completion appears as current, not as in-period activity',async({page,context})=>{
 await page.clock.install({time:new Date(2026,10,30,12)});
 await page.goto('./');await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 const z=new JSZip();z.file('manifest.json',JSON.stringify({kind:'duayenplan',schema:1,program:p}));
 await context.setOffline(true);await page.getByRole('button',{name:'Program sekmesi',exact:true}).click();await page.getByLabel('Koçumun programını yükle').setInputFiles({name:'plan.duayenplan',mimeType:'application/zip',buffer:await z.generateAsync({type:'nodebuffer'})});
 await page.getByRole('button',{name:'Programı yükle',exact:true}).click();
 await page.getByRole('button',{name:'Soruları çöz'}).click();await page.getByRole('radio',{name:'B',exact:true}).click();await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click();
 await page.clock.setSystemTime(new Date(2026,11,1,12));await page.clock.runFor(1000);
 await page.getByRole('button',{name:'Yarım kalan'}).click();await page.getByRole('button',{name:'Tamamladım',exact:true}).click();
 await page.getByRole('button',{name:'Bugün sekmesi',exact:true}).click();await page.getByRole('button',{name:/Soru çöz · .*Devam et/}).click();await page.getByRole('radio',{name:'A',exact:true}).click();await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click();
 await expect(page.locator('.goal-card')).toContainText('1 farklı soru');
 await page.getByRole('button',{name:'Program sekmesi',exact:true}).click();await page.getByRole('button',{name:'Rapor oluştur'}).click();
 await expect(page.locator('.report')).toContainText('Dönem içinde: 1/2 görev tamamlandı');
 await expect(page.locator('.report')).toContainText('Rapor anındaki güncel durum: 2/2 tamamlanan görev');
 await expect(page.locator('.report')).toContainText('2026-11-30 · 1 farklı soru · 0 doğru / 1 yanlış');
});
