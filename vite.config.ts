import {existsSync,realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {defineConfig} from 'vite';
const previewHost=process.env.CODEX_PREVIEW_HOST??process.env.VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS;
const root=fileURLToPath(new URL('.',import.meta.url));
const deps=fileURLToPath(new URL('./node_modules',import.meta.url));
export default defineConfig({
 server:{allowedHosts:previewHost?[previewHost]:[],fs:{allow:[root,...(existsSync(deps)?[realpathSync(deps)]:[])]}},
 base:process.env.VITE_DEPLOY_ROOT==='1'?'/':'/duayenpdf-study/',
 build:{outDir:process.env.STUDY_BUILD_DIR||'dist',rollupOptions:{input:{study:'index.html',library:'kitaplik/index.html'}}}
});
