import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import {chromium} from 'playwright';
import {previewOrigin,waitForAppCache} from '../../scripts/test-origin.mjs';

const output = process.env.W00_ARTIFACTS;
const extendedMeasure = process.env.W08_EXTENDED_MEASURE === '1';
if (output) await mkdir(output, {recursive:true});
const live = process.env.W00_LIVE;
const origin = live ? null : await previewOrigin();
const url = live || origin.url + '/duayenpdf-study/';
const browser = await chromium.launch({
  executablePath:process.env.CHROMIUM_PATH || undefined,
  ...(live && process.env.HTTPS_PROXY ? {proxy:{server:process.env.HTTPS_PROXY}} : {}),
});
const viewport = {width:390,height:844};
const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF1sAAAAASUVORK5CYII=';
const record = (name,value) => console.log(JSON.stringify({name,value}));
let context, page;
const nav = name => page.getByRole('button',{name:name+' sekmesi',exact:true});
const button = name => page.getByRole('button',{name,exact:true});
const hero = () => page.locator('.hero');
async function setup() {
  context = await browser.newContext({viewport,isMobile:true,hasTouch:true,timezoneId:'Europe/Istanbul'});
  page = await context.newPage();
  context.setDefaultTimeout(15000);
  await page.addInitScript(() => localStorage.setItem('duayen-role-onboarded','1'));
}
async function snapshot(name,locator) {
  await locator.first().waitFor();
  record(name,(await locator.first().innerText()).slice(0,650));
  if (output) await page.screenshot({path:output+'/'+name+'.png'});
}
function backup(size,{plan=false,unfinished=false}={}) {
  const now = Date.now();
  const localDate = Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul',dateStyle:'short'}).format(now);
  const questions = Array.from({length:size},(_,i) => ({
    id:'q'+i,section:'Matematik',number:i+1,labels:['A','B'],images:[image],answer:'A',
  }));
  const attempts = [];
  for (let offset=0;offset<size;offset+=100) {
    const batch=questions.slice(offset,offset+100);
    const id='a'+offset;
    attempts.push({
      id,bank:{id,title:'Sentetik kaynak '+offset,questions:batch},
      index:0,start:now-1000,end:null,finished:now,reviewedDay:localDate,
      answers:Object.fromEntries(batch.map(q => [q.id,'B'])),
      flags:Object.fromEntries(batch.map(q => [q.id,['sure']])),times:{},ink:{},
    });
  }
  if (unfinished) attempts.push({...attempts[0],id:'unfinished',finished:undefined,start:now});
  const task = {date:localDate,subject:'Matematik',topic:'',description:'',target:0,minutes:15};
  const program = {
    id:'p0',version:1,title:'Sentetik koç planı',coach:'Sentetik Koç',student:'Sentetik öğrenci',
    start:localDate,end:localDate,grade:'',exam:'',createdAt:now,materials:[],
    tasks:[
      {...task,id:'v0',title:'Sentetik video',kind:'video',order:1,url:'https://youtu.be/abcDEF12345'},
      {...task,id:'h0',title:'Sentetik ödev',kind:'general',order:2},
    ],
  };
  return {kind:'duayen-personal-backup',version:4,attempts,archive:{},
    emojiPrompt:false,dailyGoal:null,...(plan?{programs:{drafts:[],received:[program],completions:[],activeId:'p0',role:'student'}}:{programs:{drafts:[],received:[],completions:[],activeId:null,role:'student'}})};
}
async function restore(data) {
  await button('Ayarlar').click();
  await page.locator('summary').filter({hasText:'Verilerim'}).click();
  await page.getByLabel('Yedek dosyası seç').setInputFiles({
    name:'w00-synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data)),
  });
  await page.getByText('Geri yükle',{exact:true}).click();
  await page.getByText(/deneme eklendi/).waitFor();
}
async function timed(action,ready) {
  const start=performance.now();
  await action();
  await ready().waitFor();
  return Math.round(performance.now()-start);
}
async function storageSize() {
  return page.evaluate(async()=>{
    const requestResult=request=>new Promise((resolve,reject)=>{
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    const db=await requestResult(indexedDB.open('duayenpdf-study'));
    try {
      const stores=[...db.objectStoreNames];
      const tx=db.transaction(stores,'readonly');
      const encoder=new TextEncoder();
      const pairs=await Promise.all(stores.map(async store=>{
        const rows=await requestResult(tx.objectStore(store).getAll());
        return [store,{rows:rows.length,jsonBytes:encoder.encode(JSON.stringify(rows)).byteLength}];
      }));
      const estimate=await navigator.storage.estimate();
      return {stores:Object.fromEntries(pairs),usage:estimate.usage,usageDetails:estimate.usageDetails};
    } finally {db.close();}
  });
}
async function measure(size) {
  await setup();
  try {
    await page.goto(url);
    await hero().waitFor();
    if (size) await restore(backup(size));
    const cold=[],today=[],growth=[];
    for (let i=0;i<5;i++) {
      await page.close();
      page=await context.newPage();
      cold.push(await timed(()=>page.goto(url),hero));
      growth.push(await timed(()=>nav('Gelişim').click(),()=>page.getByText('Genel bakış',{exact:true})));
      today.push(await timed(()=>nav('Bugün').click(),hero));
    }
    record('timings-ms',{size,cold,today,growth,viewport,zone:'Europe/Istanbul',browser:browser.version()});
    if (extendedMeasure) {
      const weekly=[];
      for(let i=0;i<5;i++) {
        await nav('Gelişim').click();
        const weeklyPanel=page.locator('.week-report');
        if(!await weeklyPanel.count())break;
        weekly.push(await timed(()=>weeklyPanel.locator(':scope > summary').click(),()=>weeklyPanel.locator('.week-observation')));
        await nav('Bugün').click();
      }
      record('w08-report-and-storage',{size,weekly:weekly.length?weekly:null,...await storageSize()});
    }
  } finally {await context.close();}
}
try {
  if (process.env.W00_MODE === 'cold') {
    const cold=[];
    for (let i=0;i<5;i++) {
      await setup();
      try {cold.push(await timed(()=>page.goto(url),hero));}
      finally {await context.close();}
    }
    record('clean-profile-cold-ms',{cold,viewport,zone:'Europe/Istanbul',browser:browser.version()});
  } else if (process.env.W00_MODE === 'measure') {
    for (const size of [0,1000,10000]) await measure(size);
  } else {
    await setup();
    const requests=[];
    const workerResponses=[];
    context.on('response',r=>{
      if(r.fromServiceWorker()||new URL(r.url()).pathname.endsWith('/sw.js'))
        workerResponses.push({path:new URL(r.url()).pathname,fromServiceWorker:r.fromServiceWorker()});
    });
    context.on('request',r => {
      const u=new URL(r.url());
      const worker=!!r.serviceWorker();
      if (!worker && u.origin===new URL(url).origin && r.resourceType()!=='document') return;
      requests.push({url:u.origin+u.pathname,type:r.resourceType(),worker});
    });
    await page.goto(url);
    await snapshot('clean-today',hero());
    await button('Örnek soruları dene').click();
    await snapshot('example',page.locator('.sample-bar'));
    await button('Örnekten çık').click();
    let offlineFailure;
    if (!live) {
      const cache=await waitForAppCache(page);
      record('module-cache-match',await page.evaluate(async()=>{
        const script=document.querySelector('script[type=module][src]').src;
        const normal=await caches.match(script);
        return {vary:normal?.headers.get('vary')??null,byUrl:!!normal};
      }));
      assert(cache.root&&cache.script&&cache.worker);
      origin.setAvailable(false);
      await assert.rejects(fetch(url+'w00-uncached-origin-proof'));
      assert(origin.rejected>0);
      await page.close();
      page=await context.newPage();
      page.on('pageerror',e=>record('offline-page-error',e.message));
      page.on('requestfailed',r=>record('offline-request-failed',[r.url(),r.failure()?.errorText]));
      const offline=await page.goto(url);
      record('origin-outage',{rejected:origin.rejected,status:offline?.status(),fromServiceWorker:offline?.fromServiceWorker(),cacheEntries:cache.entries});
      try {
        await snapshot('offline-today',hero());
        await page.reload();
        await hero().waitFor();
        await button('Örnek soruları dene').click();
        await snapshot('offline-example',page.locator('.sample-bar'));
        await button('Örnekten çık').click();
      } catch (error) {
        offlineFailure=error;
        record('offline-body',await page.locator('body').innerText());
        if (output) await page.screenshot({path:output+'/offline-failed.png'});
      } finally {
        origin.setAvailable(true);
      }
      if (offlineFailure) await page.goto(url);
    }
    if (!live) {
      const seeded=backup(5);
      seeded.attempts[0].reflections={q0:{pdfArchived:true,reason:'attention'}};
      await restore(seeded);
      await nav('Bugün').click();
      await snapshot('due-review',hero());
      await nav('Gelişim').click();
      await snapshot('existing-growth',page.locator('main'));
      await nav('Defterim').click();
      await page.getByText('Geçmiş',{exact:true}).click();
      await snapshot('archived',page.locator('.record-state').filter({hasText:'PDF’ye alındı'}));
      await page.locator('.record').filter({hasText:'PDF’ye alındı'}).click();
      await button('Geri al').click();
      await page.getByRole('dialog').waitFor({state:'hidden'});
      await page.getByText('Güncel',{exact:true}).click();
      await page.locator('.record').nth(4).waitFor();
      await snapshot('archive-restored',page.locator('.notebook'));
      await page.getByText('Özel deneme iste',{exact:true}).click();
      await page.locator('.request-summary').waitFor();
      await snapshot('g05-request',page.getByRole('dialog'));
      const workers=requests.filter(r=>r.worker);
      record('service-worker-network',{workerRequestsObserved:workers.length,
        responses:workerResponses.length,sample:workerResponses.slice(0,6)});
      record('clean-profile-external',requests.filter(r=>new URL(r.url).origin!==new URL(url).origin));
      await context.close();

      requests.length=0;
      await setup();
      await context.route(/https:\/\/(?:i\.ytimg\.com|(?:www\.)?youtube(?:-nocookie)?\.com)\//,r=>r.fulfill({status:204}));
      context.on('request',r=>{
        if (new URL(r.url()).origin===new URL(url).origin) return;
        requests.push({url:r.url(),type:r.resourceType(),worker:!!r.serviceWorker()});
      });
      await page.goto(url);
      await hero().waitFor();
      await restore(backup(5,{plan:true,unfinished:true}));
      await nav('Bugün').click();
      await snapshot('unfinished',hero());
      const poster=context.waitForEvent('request',r=>r.url().includes('i.ytimg.com'));
      await nav('Plan').click();
      await poster;
      await snapshot('coach-plan',page.locator('main'));
      record('student-video-before-play',requests.splice(0));
      await page.locator('#task-v0 summary').click();
      const iframe=page.locator('.youtube-embed iframe');
      await Promise.all([
        context.waitForEvent('request',r=>r.url().includes('youtube-nocookie.com/embed/abcDEF12345')),
        (async()=>{
          await page.locator('#task-v0').getByRole('button',{name:/videosunu sitede oynat/}).click();
          const src=await iframe.getAttribute('src');
          assert.match(src,/youtube-nocookie\.com\/embed\/abcDEF12345/);
          record('student-iframe-src',src);
          await iframe.scrollIntoViewIfNeeded();
        })(),
      ]);
      record('student-video-after-play',requests.splice(0));
      record('video-external-links',await page.locator('a[href]').evaluateAll(links=>links
        .map(link=>link.href).filter(href=>/^https?:/.test(href)&&new URL(href).origin!==location.origin)));
      await button('Ayarlar').click();
      await page.getByText('Koç modu',{exact:true}).click();
      await page.locator('.role-switch').getByRole('button',{name:'Eğitim koçu',exact:true}).click();
      await button('Yeni program oluştur').click();
      await page.getByLabel('Koç adı').fill('Sentetik Koç');
      await button('Devam').click();
      await button('Video ders ekle').click();
      const metadata=context.waitForEvent('request',r=>r.url().includes('/oembed'));
      const youtube=page.getByLabel('YouTube bağlantısı');
      await youtube.fill('https://youtu.be/abcDEF12345');
      await youtube.press('Tab');
      await metadata;
      record('coach-video-metadata',requests.splice(0));
    }
    record('requests',requests);
    await context.close();
    if (offlineFailure) throw offlineFailure;
  }
} finally {
  await browser.close();
  if (origin) await origin.close();
}
