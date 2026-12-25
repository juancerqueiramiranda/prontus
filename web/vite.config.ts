import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// "programa" é o que vai dentro do instalador do Windows: começa pela abertura.
// "unico" junta tudo em um arquivo só, para mostrar o sistema sem precisar de servidor.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), ...(mode === 'programa' ? [{ name: 'abertura', transformIndexHtml: (html: string) => html.replace('<html ', '<html class="com-abertura" ') }] : []), ...(mode === 'unico' ? [viteSingleFile()] : [])],
  build: { outDir: mode === 'unico' ? 'dist-unico' : 'dist' },
  server: { proxy: { '/api': 'http://localhost:8080' } },
}));
