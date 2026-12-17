import {expect,test} from '@playwright/test';
import {makeBackup,parseBackup} from '../src/backup';
import {emptyPrograms,type Program} from '../src/program';
import type {Attempt,Question} from '../src/storage';
import {studyCalendar,weekStart,type WeeklyGoal} from '../src/studyCalendar';
import {weeklyReport} from '../src/weeklyReport';
import {enterStudent} from './helpers';

const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=';
const q=(id:string,key?:string):Question=>({id,number:1,section:'Matematik',labels:['A','B'],images:[image],answer:key});
const at=(day:string,time='09:30')=>new Date(day+'T'+time+':00').getTime();
function attempt(id:string,day:string,data:[Question,string|undefined,string?][],time='09:30'):Attempt{
 const end=at(day,time);
 return {id,index:0,bank:{id:'own',title:'Sentetik kişisel PDF',questions:data.map(([q])=>q)},
  start:end-3000,finished:end,reviewedDay:day,end:null,feedback:'end',
  answers:Object.fromEntries(data.flatMap(([q,answer])=>answer===undefined?[]:[[q.id,answer]])),
  flags:Object.fromEntries(data.flatMap(([q,_,flag])=>flag?[[q.id,[flag]]]:[])),times:{},ink:{}};
}
const {first,second}=(()=>{
 const duplicate=q('common','A');
 return {first:attempt('first','2026-12-14',[[duplicate,'A','unsure'],[q('wrong-1','A'),'B'],[q('unknown'),'B'],[q('blank','A'),''],[q('skip','A'),undefined,'skip']]),
 second:attempt('second','2026-12-16',[[duplicate,'A','sure'],[q('correct','B'),'B'],[q('wrong-2','B'),'A']])};
})();
const goal:WeeklyGoal={version:1,changes:[{week:'2026-11-30',days:2},{week:'2026-12-07',days:1},{week:'2026-12-14',days:2}]};
const now=at('2026-12-16','12:30');
const select=(attempts:Attempt[],week='2026-12-14',time=now,weeklyGoal?:WeeklyGoal)=>weeklyReport(studyCalendar(attempts),weeklyGoal,week,time);
function activeProgram(kind:'general'|'video'){
 const program:Program={id:'report-plan',version:1,title:'Sentetik plan',coach:'Koç',student:'',start:'2026-12-14',end:'2026-12-20',grade:'',exam:'',createdAt:now,materials:[],tasks:[{
  id:'first-task',title:'Birlikte çalışma',kind,date:'2026-12-16',order:0,subject:'Matematik',topic:'',description:'',minutes:10,target:0,
  ...(kind==='video'?{url:'https://youtu.be/abcDEF12345'}:{})
 }]};
 return {...emptyPrograms(),activeId:program.id,received:[program]};
}

test('W07 kabulü · 3/5 %60, 6 işaret, 5 farklı soru ve ayrı güven/boş/anahtarsız',()=>{
 const partial={...second,id:'partial',finished:undefined};
 const forged=attempt('skip-mark','2026-12-15',[[q('skipped','A'),'A','skip'],[q('unseen','A'),undefined],[q('invalid','A'),'Z']]);
 const report=select([first,second,partial,forged,first],undefined,now,goal);
 expect(report.selectedMetrics).toMatchObject({correct:3,wrong:2,keyed:5,uncertain:1,sure:1,unique:5,marked:6,blank:1,unkeyed:1,days:2,target:2});
 expect(report.selectedMetrics.correct/report.selectedMetrics.keyed).toBe(.6);
 expect(report.bestDays).toBe(2);
 expect(report.comparison).toBe('sample');
});

test('pazartesi ayrımı, eş yerel saat ve tamamlanmış hafta karşılaştırması',()=>{
 const questions=Array.from({length:10},(_,i)=>q('q'+i,'A'));
 const dataset=(correct:boolean):[Question,string][]=>questions.map(question=>[question,correct?'A':'B']);
 const lastSunday=attempt('sunday','2026-12-13',dataset(true),'23:59');
 const thisMonday=attempt('monday','2026-12-14',dataset(false),'00:01');
 const before=attempt('before','2026-12-09',dataset(true),'11:30');
 const after=attempt('after','2026-12-09',dataset(false),'13:00');
 const mixed=select([before,after,lastSunday,thisMonday]);
 expect(mixed.selected).toMatchObject({lastDay:'2026-12-16',clock:'12:30'});
 expect(mixed.previous).toMatchObject({lastDay:'2026-12-09',clock:'12:30'});
 expect(mixed.previousMetrics).toMatchObject({keyed:10,correct:10,wrong:0});
 expect(mixed.selectedMetrics).toMatchObject({keyed:10,correct:0,wrong:10});
 expect(mixed.comparison).toBe('comparable');
 const prior=select([before,after,lastSunday,thisMonday],'2026-12-07');
 expect(prior.selected).toMatchObject({lastDay:'2026-12-13'});
 expect(prior.selectedMetrics).toMatchObject({keyed:30,correct:20,days:2});
 expect(prior.previousMetrics.keyed).toBe(0);
 expect(select([before,{...thisMonday,feedback:'instant'}]).comparison).toBe('scope');
 expect(select([before,{...thisMonday,bank:{...thisMonday.bank,questions:[...questions.slice(1),q('new','A')]},answers:{...thisMonday.answers,new:'B'}}]).comparison).toBe('scope');
});

test('eski yedek, tarih uyuşmazlığı, yıl değişimi ve DST',()=>{
 const parsed=parseBackup(JSON.stringify({version:2,attempts:[{...first,reviewedDay:undefined}],archive:{},emojiPrompt:false}));
 const report=select(parsed.attempts);
 expect(report.undated).toBe(true);
 expect(report.selectedMetrics).toMatchObject({days:0,marked:0,keyed:0});
 const aligned=attempt('same-day','2026-12-09',[[q('z','A'),'A']]);
 const travelled={...aligned,finished:at('2026-12-10')};
 expect(select([travelled]).comparison).toBe('time');
 const start=weekStart('2027-01-01');
 expect(start).toBe('2026-12-28');
 expect(select([],start,at('2027-01-01')).previous.lastDay).toBe('2026-12-25');
 const dst=select([],weekStart('2027-04-04'),at('2027-04-04','02:30'));
 expect(dst.previous.lastDay).toBe('2027-03-28');
 if(Intl.DateTimeFormat().resolvedOptions().timeZone==='Europe/Berlin')expect(dst.comparison).toBe('time');
});

test('G03 haftasında en son uygun kontrol tekildir, sonraki hafta ve beyan geçmişi değiştirmez',()=>{
 const question=q('repeat','A');
 const wrong=attempt('origin','2026-12-07',[[question,'B','sure']]);
 wrong.reflections={repeat:{understanding:'understood',understoodAt:wrong.finished!+50}};
 const correct=attempt('correct','2026-12-09',[[question,'A','sure']]);
 correct.firstMarks={repeat:{answer:'A',at:correct.start+50}};
 const unclear=attempt('unclear','2026-12-10',[[question,'A','sure']]);
 const futureWrong=attempt('future','2026-12-16',[[question,'B','sure']]);
 futureWrong.reflections={repeat:{understanding:'understood',understoodAt:futureWrong.finished!+50}};
 const oldWeek=select([wrong,correct,unclear,futureWrong],'2026-12-07');
 expect(oldWeek.delayed).toBe(1);
 expect(oldWeek.recovered).toBe(1);
 expect(select([wrong,correct,unclear,futureWrong]).delayed).toBe(0);
 const laterWrong=attempt('later-wrong','2026-12-12',[[question,'B','sure']]);
 expect(select([wrong,correct,unclear,laterWrong],'2026-12-07').delayed).toBe(0);
 const newDeclaration={...wrong,reflections:{repeat:{understanding:'understood' as const,understoodAt:futureWrong.finished!}}};
 expect(select([newDeclaration,correct],'2026-12-07').delayed).toBe(0);
 const corrected={...correct,firstMarks:{repeat:{answer:'B',at:correct.start+50}}};
 expect(select([wrong,corrected],'2026-12-07').recovered).toBe(0);
});

test('rekorlar dönem sonuna kadar, hedef boşluklarında koparak ve haftalık günleri tekil sayarak türetilir',()=>{
 const dates=['2026-11-30','2026-12-01','2026-12-07','2026-12-14','2026-12-16','2026-12-16','2026-12-17'];
 const attempts=dates.map((day,i)=>attempt('a'+i,day,[[q('same','A'),'A']]));
 expect(select(attempts,'2026-12-14',now,goal)).toMatchObject({bestStreak:3,bestDays:2});
 expect(select(attempts,'2026-12-07',now,goal)).toMatchObject({bestStreak:2,bestDays:2});
 const gap:WeeklyGoal={version:1,changes:[goal.changes[0],{week:'2026-12-07',days:null},goal.changes[2]]};
 expect(select(attempts,'2026-12-14',now,gap)).toMatchObject({bestStreak:1,bestDays:2});
 expect(select([],undefined,now,goal)).toMatchObject({bestStreak:0,bestDays:0});
});

test('10.000 soruluk geçmişte sayılar ve eski dönem sınırı kararlı kalır',()=>{
 const pool=Array.from({length:100},(_,i)=>attempt('large-'+i,i<50?'2026-12-09':'2026-12-16',
  Array.from({length:100},(_,j)=>[q(i+'-'+j,'A'),j%2?'A':'B','sure'])));
 const start=performance.now();
 const report=select(pool);
 const duration=Math.round(performance.now()-start);
 expect(report.selectedMetrics).toMatchObject({marked:5000,unique:5000,correct:2500,wrong:2500,days:1});
 expect(report.previousMetrics).toMatchObject({marked:5000,correct:2500});
 expect(select([...pool].reverse()).selectedMetrics.marked).toBe(5000);
 console.log('W07 sentetik 10.000 soru, bir tarihli rapor (ms):',duration);
});

test('örnek yalıtımı, hafta seçimi, eski yedek ve çevrimdışı rapor',async({page,context})=>{
 await page.clock.install({time:now});
 await enterStudent(page);
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 const button=(name:string)=>page.getByRole('button',{name,exact:true});
 await button('Örnek soruları dene').click();
 await page.getByRole('radio',{name:'A',exact:true}).click();
 await button('Denemeyi bitir').click();
 await button('Sonuçları gör').click();
 await button('Bugüne dön').click();
 await page.getByLabel('Gelişim sekmesi').click();
 const report=page.locator('.week-report');
 await report.locator(':scope > summary').click();
 const measure=(label:string)=>report.locator('.week-measures > div').filter({has:page.getByText(label,{exact:true})}).locator('dd');
 await expect(measure('İşaretli yanıt')).toHaveText('0');
 await expect(report.getByText('Yanıt doğruluğu · Veri yok',{exact:true}).first()).toBeVisible();
 const old:Attempt={...first,id:'old-undated',reviewedDay:undefined};
 const backup=makeBackup({attempts:[first,second,old],archive:{},dailyGoal:null,emojiPrompt:false,weeklyGoal:goal,programs:activeProgram('general')});
 await page.getByLabel('Ayarlar',{exact:true}).click();
 await page.locator('summary').filter({hasText:/^Verilerim$/}).click();
 const restore=async(count:number)=>{
  await page.getByLabel('Yedek dosyası seç').setInputFiles({name:'w07.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
  await button('Geri yükle').click();
  await expect(page.getByText(new RegExp('^'+count+' deneme eklendi'))).toBeVisible();
 };
 await restore(3);
 await restore(0);
 await page.getByLabel('Gelişim sekmesi').click();
 await context.setOffline(true);
 await page.reload();
 await report.locator(':scope > summary').click();
 await expect(measure('İşaretli yanıt')).toHaveText('6');
 await expect(measure('Farklı yanıtlanmış soru')).toHaveText('5');
 await expect(measure('Açık boş')).toHaveText('1');
 await expect(measure('Anahtarsız yanıt')).toHaveText('1');
 await expect(measure('Şüpheli doğru')).toHaveText('1');
 await expect(measure('Emin doğru')).toHaveText('1');
 await expect(measure('Soru çalışılan gün')).toHaveText('2 / 2 hedef');
 await report.getByText(/Yanıt doğruluğu · %60/).click();
 await expect(report.getByText('3 doğru / 5 anahtarlı yanıt')).toBeVisible();
 await expect(report.getByText(/Bitiş günü kaydedilmemiş/)).toBeVisible();
 const week=report.getByLabel('Hafta seç');
 await week.fill('2026-12-09');
 await expect(week).toHaveValue('2026-12-07');
 await expect(measure('İşaretli yanıt')).toHaveText('0');
 await week.fill('2026-12-16');
 await expect(measure('İşaretli yanıt')).toHaveText('6');
 for(const theme of ['light','night'])for(const width of [320,375,390,430,768,1280]){
  await page.setViewportSize({width,height:844});
  await page.evaluate(value=>{document.documentElement.dataset.visual=value},theme);
  expect(await report.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await report.getByRole('button',{name:'Bugün’de tekrara git'}).click();
 await expect(page.getByRole('heading',{name:'Bugün',exact:true})).toBeVisible();
});

for(const [kind,label] of [['general','Planı aç'],['video','Kitaplığı aç']] as const)test(`hafta raporu sonraki eylem · ${label}`,async({page})=>{
 await page.clock.install({time:now});
 await enterStudent(page);
 await page.getByLabel('Ayarlar',{exact:true}).click();
 await page.locator('summary').filter({hasText:/^Verilerim$/}).click();
 const backup=makeBackup({attempts:[],archive:{},dailyGoal:null,emojiPrompt:false,programs:activeProgram(kind)});
 await page.getByLabel('Yedek dosyası seç').setInputFiles({name:'w07-plan.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(backup))});
 await page.getByRole('button',{name:'Geri yükle',exact:true}).click();
 await expect(page.getByText(/^0 deneme eklendi/)).toBeVisible();
 await page.getByLabel('Gelişim sekmesi').click();
 const report=page.locator('.week-report');
 await report.locator(':scope > summary').click();
 await expect(report.getByRole('button',{name:label,exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:label,exact:true})).toHaveCount(1);
 await expect(report.locator('.week-next')).toHaveCount(1);
 await expect(page.getByText('Koç programı raporu',{exact:true})).toBeVisible();
});
