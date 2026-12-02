import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { createInstrumenter } from 'istanbul-lib-instrument';

function coverageInstrumenter() {
  return {
    name: 'istanbul-test-coverage',
    enforce: 'pre',
    transform(source, id) {
      const file = id.split('?')[0].replace(/\\/g, '/');
      if (!file.endsWith('/src/api/httpClient.js')
          && !file.endsWith('/src/components/ProductCard.jsx')) {
        return null;
      }

      const instrumenter = createInstrumenter({
        coverageVariable: '__coverage__',
        compact: false,
        esModules: true,
        parserPlugins: ['jsx'],
        produceSourceMap: true,
      });
      const code = instrumenter.instrumentSync(source, file);
      return { code, map: instrumenter.lastSourceMap() };
    },
  };
}

export default defineConfig({
  plugins: [coverageInstrumenter(), react()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('test'),
  },
  build: {
    outDir: '.test-dist',
    emptyOutDir: true,
    sourcemap: true,
    lib: {
      entry: 'src/test-entry.js',
      name: 'TiendaTests',
      formats: ['iife'],
      fileName: 'tests',
    },
  },
});
