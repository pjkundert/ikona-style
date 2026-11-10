// Close-up SVGs (80/78 derived defaults): ring socket at top dead centre with the mating pinion tooth, and a
// pinion root with the mating ring tooth at its deepest; marks contact ends, radial walls and the tip-to-root gap.
import { writeFileSync } from 'node:fs';
import { computeDerivedPair } from '../src/derived.js';
const [Z1, Z2] = (process.argv[2] || '80/78').split('/').map(Number);
const mode = process.argv[3] || 'socket', file = process.argv[4] || `out/derived-${mode}.svg`;
const g = computeDerivedPair({ ringTeeth: Z1, pinionTeeth: Z2 }), D = g.derivation, e = g.e, p2 = (2 * Math.PI) / Z2;
const rot = ([x, y], t) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
// pinion pose in the ring frame (as in the interference check): spin phi about O2, offset e, carrier -psi
const phi = mode === 'socket' ? 0 : p2 / 2, psi = (phi * Z2) / Z1;
let pin = g.pinion.outline.map((q) => rot([rot(q, phi)[0], rot(q, phi)[1] + e], -psi)), ring = g.ring.outline;
const O2 = rot([0, e], -psi);
// rotate the scene so the feature is at the top: socket -> axis pi/2; pinion gap -> pinion gap direction
const spin = mode === 'socket' ? 0 : -Math.atan2(rot([0, 1], phi + p2 / 2 - psi)[0] * 0, 1) + psi; // gap axis at top in the ring frame
pin = pin.map((q) => rot(q, spin)); ring = ring.map((q) => rot(q, spin)); const C2 = rot(O2, spin);
const W = 900, H = 640, span = 1.6, cy0 = mode === 'socket' ? D.rf1 - 0.75 : C2[1] + D.rf2 + 0.75, s = W / (2 * span);
const X = (x) => W / 2 + x * s, Y = (y) => H / 2 - (y - cy0) * s;
const inView = ([x, y]) => Math.abs(x) < span * 1.3 && Math.abs(y - cy0) < span;
const path = (P) => { let o = '', pen = false; for (const p of P) { if (!inView(p)) { pen = false; continue; } o += `${pen ? 'L' : 'M'}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`; pen = true; } return o; };
const circ = (r, c, col, dash = '') => { const P = []; for (let a = -0.25; a <= 0.25; a += 0.0005) P.push([c[0] + r * Math.sin(a), c[1] + r * Math.cos(a)]); return `<path d="${path(P)}" fill="none" stroke="${col}" stroke-dasharray="${dash}" stroke-width="1.2"/>`; };
const marks = (O, c, r, txt, col) => { const pts = O.filter(([x, y]) => Math.abs(Math.hypot(x - c[0], y - c[1]) - r) < 0.004 && inView([x, y]));
  return pts.map(([x, y]) => `<circle cx="${X(x)}" cy="${Y(y)}" r="5" fill="${col}"/>`).join('') + `<text x="12" y="74" font-size="15" fill="${col}">● ${txt}</text>`; };
let o = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="sans-serif"><rect width="${W}" height="${H}" fill="#fff"/>`;
o += `<path d="${path(ring)}" fill="none" stroke="#3b6ea8" stroke-width="2.4"/><path d="${path(pin)}" fill="none" stroke="#c88a1a" stroke-width="2.4"/>`;
if (mode === 'socket') {
  o += circ(D.rf1, [0, 0], '#3b6ea8', '5 4') + circ(D.rt2, C2, '#c88a1a', '5 4') + marks(ring, [0, 0], D.contactEnd1, 'ring: lowest contact point → blend → radial wall → fillet', '#2f8f4e');
  const gap = D.rf1 - (D.rt2 + e);
  o += `<line x1="${X(0.05)}" y1="${Y(D.rt2 + e)}" x2="${X(0.05)}" y2="${Y(D.rf1)}" stroke="#d0342c" stroke-width="3"/><text x="${X(0.1)}" y="${Y((D.rf1 + D.rt2 + e) / 2) + 5}" font-size="16" fill="#d0342c">TDC tip–root ${gap.toFixed(3)} m</text>`;
} else {
  o += circ(D.rf2, C2, '#c88a1a', '5 4') + circ(D.rt1, [0, 0], '#3b6ea8', '5 4') + marks(pin, C2, D.contactEnd2, 'pinion: lowest contact point → blend → radial wall → fillet', '#2f8f4e');
  // closest approach of the ring tip to the pinion root circle in this pose
  let best = Infinity; for (const q of ring) if (inView(q)) best = Math.min(best, Math.hypot(q[0] - C2[0], q[1] - C2[1]) - D.rf2);
  o += `<text x="12" y="50" font-size="16" fill="#d0342c">ring tip to pinion root circle in this pose: ${best.toFixed(3)} m · wall clearance (swept envelope) ${g.limits.wallClearance.pinion.toFixed(4)} m</text>`;
  const Wp = g.limits.rootWall.pinion; for (const sgn of [-1, 1]) { const a = Math.PI / 2 + sgn * 0 ; void a; }
  // mark the wall start E' on both flanks of the gap
  const aW = (() => { let best = null; for (const q of g.pinion.outline) { const r = Math.hypot(...q); if (Math.abs(r - Wp.wallFrom * g.m) < 0.003) best = q; } return best; })();
  if (aW) o += `<text x="12" y="98" font-size="15" fill="#7a3fb0">◆ radial wall from r = ${Wp.wallFrom.toFixed(3)} to ${Wp.wallTo.toFixed(3)} m (${Wp.transition} transition above)</text>`;
  o += marks(pin, C2, Wp.wallFrom * g.m, '', '#7a3fb0');
}
o += `<text x="12" y="24" font-size="17" fill="#1d2330">${Z1}/${Z2} derived · ${mode === 'socket' ? 'ring socket at top dead centre' : 'pinion root, ring tooth half a pitch past TDC'} (m = 1)</text>`;
o += `<text x="12" y="${H - 14}" font-size="14" fill="#1d2330">tipRadius = root fillet ${D.tipRadius} · tipMargin ${D.tipMargin} · socketRelief ${D.socketRelief} · baseBlend ${D.baseBlend} · wallClearance ${D.wallClearance} · dashed: root / mating tip circles</text></svg>`;
writeFileSync(file, o); console.log(file);
