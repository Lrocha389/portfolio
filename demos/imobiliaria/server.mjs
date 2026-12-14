// Servidor estático mínimo para o Railway: entrega o dist/ (sem dependências).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const RAIZ = join(import.meta.dirname, 'dist');
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.json': 'application/json',
};

createServer(async (req, res) => {
  const caminho = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  let arq = join(RAIZ, caminho);
  try {
    if ((await stat(arq)).isDirectory()) arq = join(arq, 'index.html');
  } catch { arq = join(RAIZ, 'index.html'); }
  try {
    const corpo = await readFile(arq);
    const ext = extname(arq);
    res.writeHead(200, {
      'content-type': TIPOS[ext] || 'application/octet-stream',
      'cache-control': arq.includes('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
    });
    res.end(corpo);
  } catch {
    res.writeHead(404).end('não encontrado');
  }
}).listen(process.env.PORT || 8080, '0.0.0.0');
