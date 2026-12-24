import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// "unico" junta tudo em um arquivo só, para mostrar o sistema sem precisar de servidor.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'unico' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'unico' ? 'dist-unico' : 'dist' },
  server: { proxy: { '/api': 'http://localhost:8080' } },
}));
