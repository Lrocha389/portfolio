import { defineConfig } from 'vite';

// em dev, /api vai para o server.js (npm start em outra aba, porta 8080)
export default defineConfig({
  server: { proxy: { '/api': 'http://localhost:8080' } },
});
