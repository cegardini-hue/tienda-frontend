import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('test'),
  },
  build: {
    outDir: '.test-dist',
    emptyOutDir: true,
    lib: {
      entry: 'src/test-entry.js',
      name: 'TiendaTests',
      formats: ['iife'],
      fileName: 'tests',
    },
  },
});
