import {test,expect} from '@playwright/test';
import {chooseRole,enterStudent} from './helpers';
import {patchAttempt,patchArchive,patchPrograms,ConcurrentEditError} from '../src/dataMerge';
import {recoverAttempts} from '../src/attemptRecovery';
import {emptyPrograms,type Program} from '../src/program';
import {makeBackup,parseBackup} from '../src/backup';
import type {Attempt} from '../src/storage';

const q={id:'q',number:1,section:'Matematik',labels:['A','B'],images:['data:image/png;base64,AA=='],answer:''};
const a:Attempt={id:'a',bank:{id:'b',title:'Matematik',questions:[q]},index:0,answers:{},flags:{},ink:{},times:{},start:1,end:null};
const draft=(id:string):Program=>({id,version:1,title:id,coach:'',student:'',start:'2026-11-30',end:'2026-12-06',grade:'',exam:'',createdAt:1,tasks:[],materials:[]});
test('legacy empty answer key is normalized; concurrent independent records survive and same-record edits conflict',()=>{
 const data={attempts:[a],archive:{},emojiPrompt:true,dailyGoal:null,programs:emptyPrograms()};
 const legacy={...makeBackup(data),attempts:[a]};
 expect(parseBackup(JSON.stringify(legacy)).attempts[0].bank.questions[0].answer).toBeUndefined();
 expect(parseBackup(JSON.stringify(makeBackup(data))).attempts[0].bank.questions[0].answer).toBeUndefined();
 const base=emptyPrograms(),one={...base,drafts:[draft('one')]},two={...base,drafts:[draft('two')]};
 expect(patchPrograms(base,two,one).drafts.map(p=>p.id)).toEqual(['one','two']);
 const edited={...one,drafts:[{...one.drafts[0],title:'New'}]};
 expect(()=>patchPrograms(one,edited,{...one,drafts:[{...one.drafts[0],title:'Other'}]})).toThrow(ConcurrentEditError);
 expect(patchArchive({}, {q:'archived'}, {other:'hidden'})).toEqual({q:'archived',other:'hidden'});
 const other={...a,id:'other'};expect(patchAttempt(undefined,other,[a]).map(x=>x.id)).toEqual(['other','a']);
 expect(()=>patchAttempt(a,{...a,answers:{q:'A'}},[{...a,answers:{q:'B'}}])).toThrow(ConcurrentEditError);
});
test('self-generated backup with cleared answer key opens in a fresh profile',async({page,browser})=>{
 await enterStudent(page);
 await page.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');
 await page.getByRole('button',{name:'Soruları hazırla'}).click();
 const first=page.locator('details').filter({has:page.locator('summary').filter({hasText:/^1\. soru$/})}).first();
 await first.locator('summary').click();await first.getByLabel('Doğrulanmış cevap',{exact:true}).fill('A');await first.getByLabel('Doğrulanmış cevap',{exact:true}).fill('');
 await page.getByRole('button',{name:'Deneme başlat'}).click();await page.getByRole('radio',{name:'B',exact:true}).click();await page.getByRole('dialog').getByRole('button',{name:/Eminim/}).click();await page.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click();
 const dl=page.waitForEvent('download');await page.getByRole('button',{name:'Profil sekmesi',exact:true}).click();await page.getByRole('button',{name:'Tek tıkla yedekle'}).click();const path=await(await dl).path();
 const fresh=await browser.newContext();
 try{const p=await fresh.newPage();await p.goto(page.url());await chooseRole(p,'student');await p.getByRole('button',{name:'Profil sekmesi',exact:true}).click();await p.getByLabel('Yedek dosyası seç').setInputFiles(path!);await expect(p.getByRole('heading',{name:'Yedek önizleme'})).toBeVisible();await p.getByRole('button',{name:'Geri yükle'}).click();await expect(p.getByText('1 deneme eklendi, 0 mevcut deneme korundu.')).toBeVisible()}finally{await fresh.close()}
});
test('two stale tabs retain both independent programs, attempts and backup snapshot',async({page,context})=>{
 await page.goto('./');const other=await context.newPage();await other.goto(page.url());
 await chooseRole(page,'coach');await chooseRole(other,'coach');
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();await page.getByLabel('Program adı',{exact:true}).fill('Birinci sekme');
 await other.getByRole('button',{name:'Yeni program oluştur'}).click();await other.getByLabel('Program adı',{exact:true}).fill('İkinci sekme');
 await page.reload();await expect(page.getByRole('button',{name:/Birinci sekme ·/})).toBeVisible();await expect(page.getByRole('button',{name:/İkinci sekme ·/})).toBeVisible();
 await chooseRole(other,'student');await chooseRole(page,'student');
 for(const p of [page,other]){await p.locator('input[accept="application/pdf"]').setInputFiles('public/examples/metin.pdf');await p.getByRole('button',{name:'Soruları hazırla'}).click();await p.getByRole('button',{name:'Deneme başlat'}).click();await p.getByRole('radio',{name:'B',exact:true}).click();await p.getByRole('dialog').getByRole('button',{name:/Eminim/}).click();await p.getByRole('button',{name:'Denemeden çık, ilerlemeyi kaydet'}).click()}
 await page.reload();await expect(page.getByRole('button',{name:/metin · .*Devam et/})).toHaveCount(2);
 const dl=other.waitForEvent('download');await other.getByRole('button',{name:'Profil sekmesi',exact:true}).click();await other.getByRole('button',{name:'Tek tıkla yedekle'}).click();const path=await(await dl).path();const text=await (await import('node:fs/promises')).readFile(path!,'utf8');const backup=parseBackup(text);expect(backup.attempts).toHaveLength(2);expect(backup.programs?.drafts).toHaveLength(2);
});
test('stale edit conflicts explicitly; restore merges against latest durable snapshot',async({page,context})=>{
 await page.goto('./');await chooseRole(page,'coach');
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();await page.getByLabel('Program adı',{exact:true}).fill('Ortak program');
 const second=await context.newPage();await second.goto(page.url());await second.getByRole('button',{name:/Ortak program ·/}).click();
 await page.getByLabel('Program adı',{exact:true}).fill('İlk sekmenin kaydedilen adı');
 await second.getByLabel('Program adı',{exact:true}).fill('Diğer sekmenin eski düzenlemesi');
 await expect(second.getByRole('alert')).toContainText('başka bir sekmede değiştirildi');
 await expect(second.getByLabel('Program adı',{exact:true})).toHaveValue('İlk sekmenin kaydedilen adı');
 await page.getByRole('button',{name:'Yeni program oluştur'}).click();await page.getByLabel('Program adı',{exact:true}).fill('Sonradan eklenen');
 const incoming=makeBackup({attempts:[],archive:{},emojiPrompt:true,dailyGoal:null,programs:{...emptyPrograms(),drafts:[draft('backup-draft')]}});
 await second.getByRole('button',{name:'Ayarlar'}).click();
 await second.getByLabel('Yedek dosyası seç').setInputFiles({name:'restore.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(incoming))});
 await second.getByRole('button',{name:'Geri yükle'}).click();
 await second.getByRole('button',{name:'Programlar sekmesi',exact:true}).click();await expect(second.getByRole('button',{name:/Sonradan eklenen ·/})).toBeVisible();
 await expect(second.getByRole('button',{name:/backup-draft ·/})).toBeVisible();
});

test('reload journal recovers latest pending answer state without replacing concurrent edits',()=>{
 const {bank,...before}=a;
 const middle={...before,answers:{q:'A'}};
 const after={...middle,flags:{q:['sure']}};
 const journal=[{token:'1',id:a.id,before,after:middle},{token:'2',id:a.id,before:middle,after}];
 expect(recoverAttempts([a],journal)).toEqual({attempts:[{...after,bank}],conflicts:0});
 expect(recoverAttempts([{...middle,bank}],journal)).toEqual({attempts:[{...after,bank}],conflicts:0});
 const other={...a,answers:{q:'B'}};
 expect(recoverAttempts([other],journal)).toEqual({attempts:[other],conflicts:1});
});
