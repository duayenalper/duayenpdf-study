import {test,expect} from '@playwright/test';
import {buildReviewSchedule,dueReviews,reviewSummary} from '../src/spacedRepetition';
import {latestQuestions} from '../src/learning';
import {parseBackup,makeBackup} from '../src/backup';
import type {Attempt} from '../src/storage';
const question={id:'q',section:'Matematik',number:1,labels:['A','B'],images:['data:image/png;base64,AA=='],answer:'A'};
function attempt(id:string,day:string,answer:string,flag='sure'):Attempt{
 const at=Date.parse(day+'T12:00:00Z');
 return {id,bank:{id:'b',title:'Matematik',questions:[question]},index:0,answers:answer?{q:answer}:{},flags:{q:[flag]},ink:{},times:{},start:at-1000,end:null,finished:at,reviewedDay:day};
}
test('review spacing uses completed history and does not reward early repetition',()=>{
 const weak=attempt('a','2026-12-30','B'),correct=attempt('b','2026-12-31','A'),early=attempt('c','2026-12-31','A'),due=attempt('d','2027-01-01','A'),failure=attempt('e','2027-01-02','B');
 expect(buildReviewSchedule([weak]).get('q')).toMatchObject({stage:0,due:'2026-12-30'});
 expect(buildReviewSchedule([weak,correct,early]).get('q')).toMatchObject({stage:1,due:'2027-01-01'});
 expect(buildReviewSchedule([weak,correct,early,due]).get('q')).toMatchObject({stage:2,due:'2027-01-04'});
 expect(buildReviewSchedule([weak,correct,early,due,failure]).get('q')).toMatchObject({stage:0,due:'2027-01-03'});
 const attempts=[weak,correct];const schedule=buildReviewSchedule(attempts),entries=latestQuestions(attempts);
 expect(dueReviews(entries,{},schedule,'2026-12-31')).toHaveLength(0);
 expect(dueReviews(entries,{},schedule,'2027-01-01')).toHaveLength(1);
 expect(dueReviews(entries,{q:'archived'},schedule,'2027-01-01')).toHaveLength(0);
 expect(reviewSummary(entries,{},schedule,'2026-12-31')).toEqual({due:0,future:1,next:'2027-01-01'});
 const unknown={...correct,bank:{...correct.bank,questions:[{...question,answer:undefined}]}};
 expect(buildReviewSchedule([unknown]).size).toBe(0);
 const restored=parseBackup(JSON.stringify(makeBackup({attempts,archive:{},emojiPrompt:true,dailyGoal:null})));
 expect(buildReviewSchedule(restored.attempts)).toEqual(schedule);
});
test('offline daily review schedules tomorrow and survives reload',async({page,context})=>{
 await page.clock.install({time:new Date(2026,10,30,12)});
 await page.goto('./');await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await page.evaluate(async(a)=>{await new Promise<void>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study',1);r.onsuccess=()=>{const d=r.result;const tx=d.transaction('data','readwrite');tx.objectStore('data').put([a],'attempts');tx.objectStore('data').put(false,'emojiPrompt');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)}})},attempt('a','2026-11-29','B'));
 await page.reload();await context.setOffline(true);
 await page.getByRole('button',{name:'Tekrarı başlat'}).click();await page.getByRole('radio',{name:'A',exact:true}).click();await page.getByRole('button',{name:'Denemeyi bitir'}).click();await page.getByRole('dialog').getByRole('button',{name:'Sonuçları gör'}).click();await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click();
 await expect(page.locator('.daily-card')).toContainText('Sonraki: 2026-12-01');
 await page.reload();await expect(page.locator('.daily-card')).toContainText('Sonraki: 2026-12-01');
 const cache=await page.evaluate(()=>new Promise<any[]>((resolve,reject)=>{const r=indexedDB.open('duayenpdf-study',1);r.onsuccess=()=>{const d=r.result;const q=d.transaction('data').objectStore('data').get('reviewSchedule');q.onsuccess=()=>{d.close();resolve(q.result)};q.onerror=()=>reject(q.error)};r.onerror=()=>reject(r.error)}));
 expect(cache).toEqual([expect.objectContaining({questionId:'q',stage:1,due:'2026-12-01'})]);
 await page.clock.setSystemTime(new Date(2026,11,1,12));await page.clock.runFor(1000);
 await expect(page.locator('.daily-card')).toContainText('1 soru tekrar için hazır');
 await page.getByRole('button',{name:'Tekrarı başlat'}).click();await expect(page.locator('.question-counter')).toContainText('1 / 1');
});
