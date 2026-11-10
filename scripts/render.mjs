// Dev-only: render PNG frames with headless Chrome (not a runtime dependency).
import { gearSvgPaths } from '../src/index.js';
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const chrome = process.env.CHROME || 'google-chrome';
const [, , name = 'frame', optsJson = '{}', inputs = '0', zoom = ''] = process.argv;
const opts = JSON.parse(optsJson);
mkdirSync('out', { recursive: true });
for (const [i, a] of inputs.split(',').map(Number).entries()) {
  let { svg, geometry: g } = gearSvgPaths({ overlay: true, ...opts }, a);
  let W = 800, H = 800;
  if (zoom === 'arc') { // close-up of the upper tooth arc (where the teeth mesh)
    const R = g.ring.rootRadius, x0 = -0.8 * R, y0 = -R - 1.5 * g.m, w = 1.6 * R, h = 0.5 * R; W = 1600; H = Math.round((1600 * h) / w);
    svg = svg.replace(/viewBox="[^"]*"/, `viewBox="${x0} ${y0} ${w} ${h}"`);
  } else if (zoom) { const z = Number(zoom) * g.m; svg = svg.replace(/viewBox="[^"]*"/, `viewBox="${-z} ${-g.R1 - z} ${2 * z} ${2 * z}"`); }
  const html = `<html><body style="margin:0">${svg.replace('width="100%" height="100%"', `width="${W}" height="${H}"`)}</body></html>`;
  const f = `/tmp/ikona-${name}-${i}.html`; writeFileSync(f, html);
  execFileSync(chrome, ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--screenshot=${process.cwd()}/out/${name}-${i}.png`, `--window-size=${W},${H}`, `file://${f}`], { stdio: 'ignore' });
  console.log(`out/${name}-${i}.png`);
}
