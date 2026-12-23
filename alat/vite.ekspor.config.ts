import { defineConfig } from 'vite';
export default defineConfig({ publicDir: false, build: { ssr: 'alat/ekspor.ts', outDir: '.superpowers/cahaya/alat', emptyOutDir: true }, ssr: { noExternal: true } });
