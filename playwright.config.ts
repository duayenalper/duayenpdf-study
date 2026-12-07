import {defineConfig} from '@playwright/test';
const chromiumLaunch=process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{};
export default defineConfig({
 testDir:'tests',
 timeout:180000,
 use:{baseURL:'http://127.0.0.1:3000/duayenpdf-study/'},
 webServer:{command:'npm run preview',url:'http://127.0.0.1:3000/duayenpdf-study/',reuseExistingServer:true},
 projects:[
  {name:'mobile',testIgnore:'**/webkitOrigin.spec.ts',use:{viewport:{width:390,height:844},isMobile:true,hasTouch:true,launchOptions:chromiumLaunch}},
  {name:'desktop',testIgnore:'**/webkitOrigin.spec.ts',use:{viewport:{width:1280,height:900},launchOptions:chromiumLaunch}},
  {name:'webkit-origin',testMatch:'**/webkitOrigin.spec.ts'}
 ]
});
