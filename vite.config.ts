import {defineConfig} from 'vite';

export default defineConfig(({mode}) => ({
  base: mode === 'ios' || process.env.VITE_DEPLOY_ROOT === '1' ? '/' : '/duayenpdf-study/',
  build: {outDir: mode === 'ios' ? 'dist-ios' : 'dist'},
}));
