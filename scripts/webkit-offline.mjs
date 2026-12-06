import {webkit,devices} from 'playwright';
import assert from 'node:assert/strict';
import {chooseRole} from './choose-role.mjs';
const browser=await webkit.launch();
try{
 const context=await browser.newContext(devices['iPhone 13']);
 const page=await context.newPage();
 await page.goto('http://127.0.0.1:3000/duayenpdf-study/');
 await chooseRole(page,'student');
 await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await page.waitForFunction(()=>!!navigator.serviceWorker.controller,{},{timeout:20000});
 assert(await page.evaluate(async()=>!!await caches.match(location.href)));
 await context.setOffline(true);
 await page.reload();
 await chooseRole(page,'student');
 console.log('PASS WebKit offline reload');
}finally{await browser.close()}
