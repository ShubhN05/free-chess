// A small server for trying the site on this computer: npm start
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
};

// The kind of file, or undefined for one that must not be served.
export const typeOf = file => TYPES[path.extname(file)];

// The file a web address points to, or null if it must not be served.
export function resolvePath(root, url) {
  let address;
  try {
    address = decodeURIComponent(url.split(/[?#]/)[0]);
  } catch {
    return null;
  }
  const parts = address.split(/[\\/]/).filter(Boolean);
  if (parts.some(p => p.startsWith('.') || p.includes(':') || p.includes('\0'))) return null;
  const file = path.join(root, ...(parts.length ? parts : ['index.html']));
  return file.startsWith(root + path.sep) ? file : null;
}

function start(root, port) {
  createServer(async (request, response) => {
    const file = resolvePath(root, request.url);
    const type = file && typeOf(file);
    try {
      if (!type) throw new Error('not served');
      const body = await readFile(file);
      response.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
      response.end(body);
    } catch {
      response.writeHead(404, { 'Content-Type': 'text/plain' });
      response.end('Not found');
    }
  }).listen(port, '127.0.0.1', () => console.log(`Free Chess: http://localhost:${port}`));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  start(root, Number(process.env.PORT) || 8024);
}
