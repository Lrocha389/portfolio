import { defineConfig } from 'vite';

// base relativa: o dist/ abre na raiz do Railway e também numa subpasta (artefato)
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0 },
});
