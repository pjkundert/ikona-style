// Face view of a phased multi-plate reducer: one fixed ring, N plates orbiting at 2 pi k / N on M parallel
// cranks, each plate's teeth clocked per plateLayout (identical parts turned at assembly where possible).
// Teeth in contact are filled, so the N separate contact zones show.  SVG (+ PNG with headless Chrome).
//   node scripts/render-plates.mjs [Z1/Z2] [N] [M] [name] [phi] [W]
import { writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { computeDerivedPair } from '../src/derived.js';
import { plateLayout, plateRingOffset } from '../src/plates.js';

const TAU = 2 * Math.PI;
export function platesSvg({ Z1 = 41, Z2 = 40, N = 3, M = 6, phi = 0.12, W = 900, H = W, crop = null, labels = true } = {}) {
  const g = computeDerivedPair({ ringTeeth: Z1, pinionTeeth: Z2 }), L = plateLayout({ ringTeeth: Z1, pinionTeeth: Z2, plates: N, cranks: M });
  const d = Z1 - Z2, e = g.e, psi = (phi * Z2) / Z1, n = g.pinion.samplesPerTooth;
  const rot = ([x, y], t) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
  const P = (pts) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(4)} ${(-y).toFixed(4)}`).join('') + 'Z';
  const Rout = g.ring.rootRadius + 3 * g.m, hole = 0.09 * Z2 * g.m, rc = 0.55 * g.R2 * (Z2 / 2) / g.R2; // crank circle ~ 0.55 r2
  const colors = ['#e0a030', '#2f9e8f', '#b0569a'];
  let body = `<circle r="${Rout}" fill="#33415c"/><path d="${P(g.ring.outline)}" fill="#f7f5f0"/>`;
  const plates = [];
  for (let k = 0; k < N; k++) {
    const alpha = (TAU * k) / N, beta = L.beta[k], c = -psi + alpha, O = [-e * Math.sin(c), e * Math.cos(c)], th = (phi * d) / Z1 + beta;
    const place = (q) => { const r = rot(q, th); return [r[0] + O[0], r[1] + O[1]]; };
    const col = colors[k % colors.length];
    let s = `<path d="${P(g.pinion.outline.map(place))}" fill="${col}" fill-opacity="0.28" stroke="${col}" stroke-width="${0.06 * g.m}"/>`;
    // teeth in contact (each plate in its own carrier frame: phi' = phi + beta - alpha, ring offset per plateRingOffset)
    for (const q of g.contactsAt(phi + beta - alpha, 0.002 * g.m, plateRingOffset(Z1, Z2, k, N, beta))) {
      const T = []; for (let i = 0; i <= n; i++) T.push(place(g.pinion.outline[(q.tooth * n + i) % g.pinion.outline.length]));
      s += `<path d="${P(T)}" fill="${col}" fill-opacity="0.9"/>`;
    }
    // crank pins (plate holes) for M cranks; journals are fixed at the pin positions minus this plate's orbit offset
    for (let j = 0; j < M; j++) { const a = (TAU * j) / M + th - beta, h = [rc * Math.cos(a) + O[0], rc * Math.sin(a) + O[1]];
      s += `<circle cx="${h[0].toFixed(4)}" cy="${(-h[1]).toFixed(4)}" r="${hole}" fill="none" stroke="${col}" stroke-width="${0.08 * g.m}"/>`; }
    s += `<circle cx="${O[0].toFixed(4)}" cy="${(-O[1]).toFixed(4)}" r="${0.32 * hole}" fill="${col}"/>`;
    plates.push(s);
  }
  body += plates.join('');
  for (let j = 0; j < M; j++) { const a = (TAU * j) / M + (phi * d) / Z1; body += `<circle cx="${(rc * Math.cos(a)).toFixed(4)}" cy="${(-rc * Math.sin(a)).toFixed(4)}" r="${0.35 * hole}" fill="#33415c"/>`; }
  body += `<circle r="${0.35 * hole}" fill="#33415c"/>`;
  const vb = crop ?? [-Rout * 1.04, -Rout * 1.04, 2 * Rout * 1.04, 2 * Rout * 1.04];
  const cap = labels ? `<text x="${vb[0] + vb[2] * 0.02}" y="${vb[1] + vb[3] * 0.97}" font-family="system-ui,sans-serif" font-size="${vb[3] * 0.022}" fill="#1d2330">${Z1}/${Z2} · ${N} plates at ${L.phaseDeg.join('/')}° · ${M} cranks · ${L.identical ? `identical plates turned ${L.identical.rotateDeg.join('/')}°` : `teeth clocked ${L.clockPitches.map((v) => v.toFixed(2)).join('/')} pitch`}</text>` : '';
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.join(' ')}" width="${W}" height="${H}"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#eceae4"/>${body}${cap}</svg>`, layout: L, geometry: g };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , pair = '41/40', N = '3', M = '6', name = '', phi = '0.12', W = '900'] = process.argv;
  const [Z1, Z2] = pair.split('/').map(Number), file = `out/${name || `plates-${Z1}-${Z2}-N${N}`}`;
  const { svg } = platesSvg({ Z1, Z2, N: +N, M: +M, phi: +phi, W: +W });
  mkdirSync('out', { recursive: true }); writeFileSync(`${file}.svg`, svg);
  try {
    writeFileSync(`${file}.html`, `<html><head><meta charset="utf-8"></head><body style="margin:0">${svg}</body></html>`);
    execFileSync(process.env.CHROME || 'google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--screenshot=${process.cwd()}/${file}.png`, `--window-size=${W},${W}`, `file://${process.cwd()}/${file}.html`], { stdio: 'ignore' });
    console.log(`${file}.png`);
  } catch (err) { console.log(`${file}.svg (no PNG: ${err.message.split('\n')[0]})`); }
  finally { try { execFileSync('rm', ['-f', `${file}.html`]); } catch { /* ignore */ } }
}
