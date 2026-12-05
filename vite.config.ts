import {defineConfig} from 'vite';
export default defineConfig({base:process.env.VITE_DEPLOY_ROOT==='1'?'/':'/duayenpdf-study/'});
