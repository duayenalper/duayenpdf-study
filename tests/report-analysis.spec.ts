import {test,expect} from '@playwright/test';
import {chooseRole} from './helpers';
import {buildReport} from '../src/report';
import type {Program} from '../src/program';
import type {Attempt} from '../src/storage';

const day='2026-11-30';
const bank={id:'b',title:'Mat',questions:[{id:'q1',number:1,section:'Matematik',objective:'Türev',labels:['A','B'],images:['data:image/png;base64,AA=='],answer:'A'},{id:'q2',number:2,section:'Matematik',objective:'Türev',labels:['A','B'],images:['data:image/png;base64,AA=='],answer:'A'}]};
const plan:Program={id:'p',version:1,title:'Hafta',coach:'Koç',student:'Ada',start:day,end:'2026-12-06',grade:'',exam:'',createdAt:1,materials:[bank],tasks:[{id:'t',date:day,subject:'Matematik',topic:'Türev',title:'Soru çöz',description:'',order:0,kind:'questions',target:2,minutes:20,bankId:'b',questionIds:['q1','q2']}]};
const attempt:Attempt={id:'a',bank,programId:'p',taskId:'t',index:0,answers:{q1:'B',q2:'A'},flags:{q1:['sure'],q2:['guess']},ink:{},times:{},start:1,end:null,finished:2,activity:{q1:{firstSeen:1,lastSeen:2,answerDay:day,milliseconds:{[day]:1000},days:{[day]:{timestamp:2,answer:'B',result:'Yanlış',confidence:'sure'}}},q2:{firstSeen:1,lastSeen:2,answerDay:day,milliseconds:{[day]:1000},days:{[day]:{timestamp:2,answer:'A',result:'Doğru',confidence:'guess'}}}}};

test('Koç rapor yüklemesinde özet analiz kartı görünür',async({page})=>{
 const report=buildReport(plan,[attempt],[],'Ada','rapor-1',Date.now(),[{id:'f',label:'Matematik',mode:'pomodoro',startedAt:1,endedAt:2,milliseconds:30*60000,day}]);
 await page.goto('./');
 await chooseRole(page,'coach');
 await page.getByRole('button',{name:'Raporlar sekmesi',exact:true}).click();
 await page.getByLabel('Öğrenci raporunu yükle').setInputFiles({name:'ada.duayenreport',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(report))});
 const summary=page.getByLabel('Haftalık özet analiz');
 await expect(summary).toBeVisible();
 await expect(summary).toContainText('Toplam çalışma (Pomodoro)');
 await expect(summary).toContainText('30 dk');
 await expect(summary).toContainText('Çözülen soru');
 await expect(summary).toContainText('Türev');
 await expect(summary).toContainText('Eminim');
 await expect(summary).toContainText('Tahmin ettim');
});
