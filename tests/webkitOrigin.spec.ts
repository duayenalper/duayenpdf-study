import {test,expect} from '@playwright/test';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const run=promisify(execFile);
async function check(script:string, expected:string, args:string[]=[], extra:NodeJS.ProcessEnv={}){
 const {stdout,stderr}=await run(process.execPath,[script,...args],{
  env:{...process.env,BROWSER_ENGINE:'webkit',...extra},timeout:165000,
 });
 console.log(stdout);
 if(stderr)console.log(stderr);
 expect(stdout).toContain(expected);
}

test('WebKit control reads real local files and reloads when the origin disappears',async()=>{
 await check('scripts/webkit-control.mjs','"reload":"Offline control"',['origin-down']);
});

test('WebKit production shell, Turkish OCR and answer survive origin outage',async()=>{
 await check('scripts/origin-outage.mjs','PASS webkit cache');
});

test('WebKit transfers actual files across three profiles while origin is unreachable',async()=>{
 await check('scripts/device-transfer.mjs','(origin unavailable)',[],{TRANSFER_MODE:'origin-outage'});
});
