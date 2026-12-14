import {test,expect} from '@playwright/test';
import {buildTopicStats,entriesForTopic,struggleHeat,topicFor,markQuestion,editCoachQuestion,mergeCoachQuestions,validCoachQuestions} from '../src/insights';
import {recoverCoachChanges} from '../src/coachRecovery';
import {makeBackup,parseBackup,mergeBackup} from '../src/backup';
import type {Attempt,Question} from '../src/storage';
const q=(id:string,answer?:string,objective='Fonksiyon'):Question=>({id,section:'Matematik',number:1,labels:['A','B'],images:['data:image/png;base64,AA=='],answer,objective});
const a=(id:string,questions:Question[],answers:Record<string,string>,flags:Record<string,string[]>,finished:number):Attempt=>({id,bank:{id:'b',title:'Örnek',questions},index:0,answers,flags,ink:{},times:{},start:1,end:null,finished});
const first=a('a',[q('wrong','A'),q('guess','A'),q('unknown'),q('blank','B')],{wrong:'B',guess:'A',unknown:'A'},{wrong:['sure'],guess:['guess']},2);
test('topic metrics use distinct latest results, isolate missing keys and retain markers in backup',()=>{
 const stats=buildTopicStats([first])[0];
 expect(stats).toMatchObject({total:4,correct:1,wrong:1,blank:1,unknown:1,missingKey:1,uncertainCorrect:1,confidentWrong:1,eligible:3,struggling:3});
 expect(struggleHeat(stats)).toBe('high');
 expect(struggleHeat({eligible:3,struggling:1})).toBe('mid');
 expect(struggleHeat({eligible:3,struggling:0})).toBe('low');
 expect(struggleHeat({eligible:0,struggling:0})).toBe('none');
 expect(entriesForTopic([first],undefined,stats.subject,stats.topic).map(e=>e.q.id).sort()).toEqual(['blank','guess','unknown','wrong']);
 const latest=a('b',[q('wrong','A','')],{wrong:'A'},{wrong:['sure']},3);
 expect(buildTopicStats([first,latest])[0]).toMatchObject({total:4,correct:2,wrong:0,confidentWrong:0,eligible:3,struggling:2});
 const item=first.bank.questions[0],marked=markQuestion([],first,item,topicFor(first,item),4);
 expect(markQuestion(marked,first,item,topicFor(first,item),5)).toBe(marked);
 const done=editCoachQuestion(marked,item.id,{note:'Neden B değil?',state:'resolved'},6);
 expect(validCoachQuestions(done)).toBeTruthy();
 expect(validCoachQuestions([...done,...done])).toBeFalsy();
 expect(mergeCoachQuestions(done,marked)).toEqual(done);
 const data={attempts:[first],archive:{},emojiPrompt:true,dailyGoal:null,coachQuestions:done};
 const restored=parseBackup(JSON.stringify(makeBackup(data)));
 expect(mergeBackup({...data,coachQuestions:[]},restored).data.coachQuestions).toEqual(done);
 expect(()=>parseBackup(JSON.stringify({...restored,coachQuestions:[{...done[0],state:'bad'}]}))).toThrow();
 expect(()=>parseBackup(JSON.stringify({...restored,coachQuestions:[{...done[0],attemptId:'missing'}]}))).toThrow();
});
test('offline coach question mark, note, resolve, reopen and independent topic stats',async({page,context})=>{
 await page.goto('./');await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await page.evaluate(async(a)=>{await new Promise<void>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study');r.onsuccess=()=>{const d=r.result;const tx=d.transaction('data','readwrite');tx.objectStore('data').put([a],'attempts');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)}})},first);
 await page.reload();await context.setOffline(true);
 await page.getByRole('button',{name:'Gelişim sekmesi',exact:true}).click();await page.getByLabel('Dönem').selectOption('3')
 await page.getByText('Konular',{exact:true}).click()
 const stats=page.locator('.g-topic')
 await stats.locator('button').first().click()
 await expect(stats).toContainText('3 soru')
 await expect(stats.locator('.g-counts b')).toHaveText(['1','1','0','1'])
 await expect(stats).toContainText('1 emin olmadığın doğru')
 await page.getByLabel('Defterim sekmesi').click()
 await page.locator('.record').first().click()
 await page.getByRole('dialog').getByText('Koçuma sor').click()
 await expect(page.getByRole('dialog')).toBeVisible()
 await page.getByRole('dialog').getByLabel('Kapat').click()
 await page.locator('#coach-list summary').first().click()
 await expect(page.getByRole('button',{name:'Bekleyen (1)'})).toBeVisible();
 await page.getByLabel('Soru notu').fill('Neden bu şık?');
 await page.reload();await page.locator('#coach-list summary').first().click();await expect(page.getByLabel('Soru notu')).toHaveValue('Neden bu şık?');
 await page.getByRole('button',{name:'Çözüldü',exact:true}).click();await page.getByRole('button',{name:'Çözülen (1)'}).click();
 await expect(page.getByLabel('Soru notu')).toHaveValue('Neden bu şık?');await page.getByRole('button',{name:'Tekrar aç',exact:true}).click();await page.getByRole('button',{name:'Bekleyen (1)'}).click();
 await expect(page.getByLabel('Soru notu')).toHaveValue('Neden bu şık?');
 await expect(page.getByRole('note')).toContainText('Notların cihazında saklanır');
 await expect(page.getByRole('button',{name:'Görüşme özetini kopyala'})).toBeEnabled();
 await expect(page.getByRole('button',{name:'PDF al'})).toBeEnabled();
 await page.context().grantPermissions(['clipboard-read','clipboard-write']);
 await page.getByRole('button',{name:'Görüşme özetini kopyala'}).click();
 await expect(page.getByRole('status').filter({hasText:'panoya kopyalandı'})).toBeVisible();
 const dl=page.waitForEvent('download');await page.getByRole('button',{name:'Koçuma sor listesini indir'}).click();expect((await dl).suggestedFilename()).toBe('kocuma-sor.txt');
});


test('an interrupted coach note replays only over its own saved history',()=>{
 const marked=markQuestion([],first,first.bank.questions[0],topicFor(first,first.bank.questions[0]),4)[0];
 const typed={...marked,note:'ilk',updatedAt:5};
 const latest={...typed,note:'son',updatedAt:6};
 const entries=[{token:'a',before:marked,after:typed},{token:'b',before:typed,after:latest}];
 expect(recoverCoachChanges([marked],entries,()=>true)).toEqual({items:[latest],conflicts:0});
 expect(recoverCoachChanges([typed],entries,()=>true)).toEqual({items:[latest],conflicts:0});
 const other={...marked,note:'başka sekme',updatedAt:7};
 expect(recoverCoachChanges([other],entries,()=>true)).toEqual({items:[other],conflicts:1});
 expect(recoverCoachChanges([], [{token:'new',after:marked}],()=>false)).toEqual({items:[],conflicts:1});
});
