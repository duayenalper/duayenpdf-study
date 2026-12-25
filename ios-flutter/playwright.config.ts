import {defineConfig,devices} from '@playwright/test';

const port=42158;
const baseURL=`http://localhost:${port}/`;
export default defineConfig({
 testDir:'..',
 timeout:120000,
 use:{baseURL,headless:true},
 webServer:{command:'dart scripts/serve_bundle.dart',url:baseURL,reuseExistingServer:false},
 projects:[
  {name:'chromium',testMatch:['**/ios-flutter/tests/*.spec.ts','**/tests/unified-solving.spec.ts','**/tests/course-focus-backup.spec.ts'],
   use:{...devices['iPhone 13'],browserName:'chromium',isMobile:true,launchOptions:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}}},
  {name:'webkit',testMatch:'**/ios-flutter/tests/*.spec.ts',use:{...devices['iPhone 13']}},
 ],
});
