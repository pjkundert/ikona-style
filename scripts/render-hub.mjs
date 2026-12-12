// Dev-only: screenshots of the 3D damper hub (hub.html) with headless Chrome and software WebGL.
// Serves the repository on a local port (ES modules do not load from file://); three.js comes from its CDN.
//   node scripts/render-hub.mjs                      -> the hub cutaway, band and crank-drive stills
//   node scripts/render-hub.mjs name 'query' [W H]   -> out/name.png
//   PAGE=hub-print.html node scripts/render-hub.mjs name 'query' [W H]   -> a still of another page
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { mkdirSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { extname, join, normalize } from 'node:path';
const chrome = process.env.CHROME || 'google-chrome', page = process.env.PAGE || 'hub.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const root = process.cwd();
const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  let body; try { body = await readFile(join(root, path)); } catch { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'application/octet-stream' }); res.end(body);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const port = server.address().port;
const [, , name, query, W = '1600', H = '1000'] = process.argv;
const shots = name ? [[name, query || '', W, H]] : [
  ['hub-cutaway', 'figure&paused&t=0.13&zoom=1.3', '1400', '1000'],
  ['hub-bands', 'figure&paused&t=0.13&cam=bands&zoom=1.45&housing=hidden', '1400', '1000'],
  ['hub-crank-drive', 'figure&paused&t=0.13&drive=cranks&len=60&zoom=1.12', '1400', '1000'],
];
mkdirSync('out', { recursive: true });
try {
  for (const [n, qs, w, h] of shots) {
    await promisify(execFile)(chrome, ['--headless=new', '--no-sandbox', '--hide-scrollbars', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist', '--virtual-time-budget=15000', `--window-size=${w},${h}`, `--screenshot=${root}/out/${n}.png`,
      `http://127.0.0.1:${port}/${page}?${qs}`]); // async: this process also serves the page
    console.log(`out/${n}.png`);
  }
} finally { server.close(); }
