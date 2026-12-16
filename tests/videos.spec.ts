import {test,expect} from '@playwright/test';
import {enterStudent} from './helpers';
import {normalizeVideoUrl,youtubeId,youtubeEmbedUrl,suggestions,saveResource,createVideoTask,validVideoLibrary,validPersonalVideoTasks,mergeVideoTasks,type VideoResource} from '../src/videoRecommendations';
import {emptyPrograms,validProgramData,type Program} from '../src/program';
import {prepareProgramFile} from '../src/programPack';
import {localDay} from '../src/learning';
import {makeBackup,parseBackup,mergeBackup} from '../src/backup';
const url='https://www.youtube.com/watch?v=abcDEF12345';
const v:VideoResource={id:'v',title:'Fonksiyon anlatımı',teacher:'Hoca',subject:'Matematik',topic:'Fonksiyonlar',url,minutes:20};
test('safe URLs, topic matching, independent tasks and backup merging',()=>{
 expect(normalizeVideoUrl('https://youtu.be/abcDEF12345?t=20')).toBe(url);
 expect(normalizeVideoUrl('https://www.youtube.com/shorts/abcDEF12345')).toBe(url);
 expect(youtubeId('https://youtu.be/abcDEF12345')).toBe('abcDEF12345');
 expect(youtubeEmbedUrl(url)).toContain('youtube-nocookie.com/embed/abcDEF12345');
 for(const bad of ['http://youtube.com/watch?v=abcDEF12345','https://youtube.com.evil.example/watch?v=abcDEF12345','https://youtube.com@evil.example/watch?v=abcDEF12345','javascript:alert(1)','https://youtube.com/results?search_query=abc','https://youtube.com/watch?v=short','https://youtube.com:8443/watch?v=abcDEF12345'])expect(normalizeVideoUrl(bad)).toBeNull();
 const day='2026-11-30';
 const plan:Program={id:'p',version:1,title:'Hafta',coach:'Koç',student:'Ada',start:day,end:day,grade:'',exam:'',createdAt:1,materials:[],tasks:[{id:'t',date:day,subject:'Matematik',topic:'Fonksiyonlar',title:'Koç videosu',description:'',order:0,kind:'video',target:0,minutes:10,teacher:'Koç',url:'https://youtu.be/abcDEF12345'}]};
 const data={...emptyPrograms(),received:[plan],videoLibrary:[v]};
 expect(suggestions(data,{subject:'MATEMATİK',topic:'Fonksiyon'})).toHaveLength(1);
 expect(suggestions(data,{subject:'Türkçe',topic:'Paragraf'})).toHaveLength(0);
 expect(suggestions({...data,videoLibrary:[]})[0].source).toBe('coach');
 expect(()=>saveResource([v],{...v,id:'other'})).toThrow();
 const tasks=createVideoTask([],v,day,'task');expect(createVideoTask(tasks,v,day,'task2')).toBe(tasks);expect(tasks[0].title).toBe(v.title);expect(validVideoLibrary([v])).toBeTruthy();expect(validPersonalVideoTasks(tasks)).toBeTruthy();
 const completed=[{...tasks[0],completedAt:42}];expect(mergeVideoTasks(completed,tasks)).toEqual(completed);
 const personal={attempts:[],archive:{},emojiPrompt:true,dailyGoal:null,programs:{...data,personalVideoTasks:completed}};
 const restored=parseBackup(JSON.stringify(makeBackup(personal)));
 expect(validProgramData(restored.programs)).toBeTruthy();
 expect(mergeBackup({...personal,programs:emptyPrograms()},restored).data.programs.personalVideoTasks).toEqual(completed);
 expect(()=>parseBackup(JSON.stringify({...restored,programs:{...restored.programs,videoLibrary:[{...v,url:'https://evil.example'}]}}))).toThrow();
});

test('öğrenci video atamasını görür, dış istek göndermez ve çevrimdışı ödevi tamamlar',async({page,context,baseURL})=>{
 const external:string[]=[];
 const origin=new URL(baseURL!).origin;
 context.on('request',request=>{
  if(/^https?:/.test(request.url())&&new URL(request.url()).origin!==origin)external.push(request.url());
 });
 await context.route(/^https:\/\/(?!127\.0\.0\.1)/,route=>route.abort());
 // The provider is intercepted, while the first rendering represents an online browser.
 await page.addInitScript(()=>Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>!sessionStorage.getItem('w01-test-offline')}));
 await enterStudent(page);
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 const day=localDay(new Date());
 const common={date:day,subject:'Matematik',topic:'',description:'',target:0,minutes:10};
 const plan:Program={id:'w01',version:1,title:'Sentetik plan',coach:'Koç',student:'',start:day,end:day,grade:'',exam:'',createdAt:1,materials:[],tasks:[
  {...common,id:'video',kind:'video',order:0,title:'Atanan video',url},
  {...common,id:'homework',kind:'general',order:1,title:'Sentetik ödev'},
  {...common,id:'invalid',kind:'video',order:2,title:'Eski hatalı atama',url:'https://www.youtube.com/results?search_query=eski'},
 ]};
 const file=await prepareProgramFile(plan);
 const openPlan=()=>page.getByLabel('Plan sekmesi').click();
 await openPlan();
 await page.locator('summary').filter({hasText:'Program ekle'}).click();
 await page.getByLabel('Koçumun programını yükle').setInputFiles({name:file.name,mimeType:file.type,buffer:Buffer.from(await file.arrayBuffer())});
 await page.getByRole('button',{name:'Programı yükle',exact:true}).click();
 const video=page.locator('#task-video');
 await expect(video.getByText('Atanan video')).toBeVisible();
 expect(external).toEqual([]);
 await video.locator('summary').click();
 await expect(video.getByText(/öğrenci oynatması kapalı/)).toBeVisible();
 await expect(video.locator('.video-local-cover')).toBeVisible();
 await video.getByText(/öğrenci oynatması kapalı/).click();
 await expect(video.locator('iframe,a[href],img')).toHaveCount(0);
 await expect(video.getByRole('button',{name:/İnternetle oynat/})).toHaveCount(0);
 await expect(video.getByRole('button',{name:'Atanan video · Tamamla'})).toHaveAttribute('aria-pressed','false');
 await page.locator('#task-invalid summary').click();
 await expect(page.getByText('Geçerli bir YouTube videosu atanmadı.')).toBeVisible();
 await expect(page.locator('#task-invalid .video-local-cover')).toHaveCount(0);
 const collection=page.locator('details').filter({has:page.locator('summary',{hasText:'Video görevleri'})});
 await collection.locator('summary',{hasText:'Video görevleri'}).click();
 await expect(collection.getByRole('heading',{name:'Atanan video'})).toBeVisible();
 await expect(collection.getByText('Eski hatalı atama')).toHaveCount(0);
 await expect(collection.locator('iframe,img,a[href]')).toHaveCount(0);
 expect(external).toEqual([]);

 await page.evaluate(()=>sessionStorage.setItem('w01-test-offline','1'));
 await context.setOffline(true);
 await page.reload();
 expect(await page.evaluate(()=>navigator.onLine)).toBe(false);
 await expect(video.getByText('Atanan video')).toBeVisible();
 const homework=page.getByRole('button',{name:'Sentetik ödev · Tamamla'});
 await homework.click();
 const done=page.getByRole('button',{name:'Sentetik ödev · Geri al'});
 await expect(done).toHaveAttribute('aria-pressed','true');
 await page.reload();
 await expect(done).toHaveAttribute('aria-pressed','true');
 await expect(video.getByRole('button',{name:'Atanan video · Tamamla'})).toHaveAttribute('aria-pressed','false');
 expect(external).toEqual([]);
 console.log('Student video flow: 0 external requests; offline homework persisted.');
});
