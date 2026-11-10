// Phased multi-plate layouts: check plateLayout's clocking rule against the geometry, independently of its
// algebra.  Every plate is posed directly in the fixed ring's frame (centre at orbit angle -psi + alpha_k,
// orientation phi d/Z1 + beta_k) and its outline tested against the ring outline by radial lookup.
import assert from 'node:assert/strict';
import { computeDerivedPair } from '../src/derived.js';
import { plateLayout } from '../src/plates.js';
const TAU = 2 * Math.PI;

function radial(outline) { // star-shaped boundary radius by angle
  const p = outline.map(([x, y]) => [((Math.atan2(y, x) % TAU) + TAU) % TAU, Math.hypot(x, y)]).sort((a, b) => a[0] - b[0]);
  return (t) => { t = ((t % TAU) + TAU) % TAU; let lo = 0, hi = p.length - 1; if (t <= p[0][0] || t >= p[hi][0]) return p[0][1];
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; (p[mid][0] <= t ? (lo = mid) : (hi = mid)); }
    return p[lo][1] + ((t - p[lo][0]) / (p[hi][0] - p[lo][0] || 1)) * (p[hi][1] - p[lo][1]); };
}
/** Worst penetration (x m, > 0 = overlap) and teeth within tol of the ring, for plate (alpha, beta), over one mesh period. */
function plateMesh(g, alpha, beta, steps = 60, tol = 0.002) {
  const R = radial(g.ring.outline), d = g.Z1 - g.Z2; let pen = -Infinity, touch = 0;
  for (let s = 0; s < steps; s++) {
    const phi = ((TAU / g.Z2) * s) / steps, psi = (phi * g.Z2) / g.Z1, rot = phi * d / g.Z1 + beta, c = -psi + alpha;
    const ox = -g.e * Math.sin(c), oy = g.e * Math.cos(c), cr = Math.cos(rot), sr = Math.sin(rot); let n = 0;
    for (const [x, y] of g.pinion.outline) {
      const X = cr * x - sr * y + ox, Y = sr * x + cr * y + oy, gap = R(Math.atan2(Y, X)) - Math.hypot(X, Y);
      pen = Math.max(pen, -gap / g.m); if (gap < tol * g.m) n++;
    }
    touch += n / steps;
  }
  return { pen, touch };
}

// 1. the rule's cases, by layout
let L = plateLayout({ ringTeeth: 20, pinionTeeth: 19, plates: 2, cranks: 6 });       // d=1, Z2 odd: identical, 2nd turned 180
assert.deepEqual(L.identical.rotateDeg, [0, 180]); assert.ok(L.meshes); assert.deepEqual(L.meshStagger, [0, 0]);
L = plateLayout({ ringTeeth: 20, pinionTeeth: 19, plates: 2, cranks: 5 });           // 5 cranks: no 180 symmetry -> clocked parts
assert.equal(L.identical, null); assert.deepEqual(L.clockPitches, [0, 0.5]); assert.ok(L.meshes);
L = plateLayout({ ringTeeth: 21, pinionTeeth: 19, plates: 2 });                      // d=2: identical, same way up; Z1 odd: staggered
assert.deepEqual(L.identical.rotateDeg, [0, 0]); assert.deepEqual(L.meshStagger, [0, 0.5]);
L = plateLayout({ ringTeeth: 101, pinionTeeth: 100, plates: 3, cranks: 6 });         // d=1, Z2 = 1 (mod 3): identical, staggered thirds
assert.deepEqual(L.identical.rotateDeg, [0, 240, 120]); assert.ok(L.meshes); assert.ok(Math.abs(L.meshStagger[1] - 2 / 3) < 1e-12);
L = plateLayout({ ringTeeth: 31, pinionTeeth: 30, plates: 3 });                      // gcd(30, 3) = 3 does not divide d = 1
assert.equal(L.identical, null); assert.ok(L.meshes);
// balance: two plates 180 deg apart leave a couple; three at 120 deg a larger one; A-2B-A (1,2,1 at 0,180,0) none
assert.ok(plateLayout({ ringTeeth: 20, pinionTeeth: 19, plates: 2 }).shakingForce < 1e-12);
assert.ok(Math.abs(plateLayout({ ringTeeth: 20, pinionTeeth: 19, plates: 2 }).shakingCouple - 1) < 1e-12);
assert.ok(Math.abs(plateLayout({ ringTeeth: 21, pinionTeeth: 20, plates: 3 }).shakingCouple - Math.sqrt(3)) < 1e-12);
const abA = plateLayout({ ringTeeth: 20, pinionTeeth: 19, plates: 2, phase: [0, 1, 0], widths: [1, 2, 1] });
assert.ok(abA.shakingForce < 1e-12 && abA.shakingCouple < 1e-12 && abA.meshes);
// three contact zones AND full balance: a mirrored stack 0/120/240/240/120/0 of identical plates
const mir = plateLayout({ ringTeeth: 101, pinionTeeth: 100, plates: 3, cranks: 6, phase: [0, 1, 2, 2, 1, 0] });
assert.ok(mir.shakingForce < 1e-12 && mir.shakingCouple < 1e-12 && mir.meshes && mir.identical);
console.log('plate layout rules ok');

// 2. geometry: the predicted tooth rotation meshes cleanly; identical plates assembled the naive way collide
for (const [Z1, Z2, N, M] of [[20, 19, 2, 6], [21, 19, 2, 6], [31, 30, 3, 6], [40, 39, 3, 6]]) {
  const g = computeDerivedPair({ ringTeeth: Z1, pinionTeeth: Z2, samples: 120, toothSamples: 24 }), lay = plateLayout({ ringTeeth: Z1, pinionTeeth: Z2, plates: N, cranks: M });
  const base = plateMesh(g, 0, 0);
  for (let k = 1; k < N; k++) {
    const ok = plateMesh(g, (TAU * k) / N, lay.beta[k]), naive = plateMesh(g, (TAU * k) / N, 0);
    const tag = `${Z1}/${Z2} N=${N} plate ${k}`;
    assert.ok(ok.pen < 1e-3, `${tag}: predicted clocking overlaps by ${ok.pen}`);
    assert.ok(Math.abs(ok.touch - base.touch) <= 0.5 + 0.05 * base.touch, `${tag}: contact ${ok.touch} vs plate 0 ${base.touch}`);
    if ((Z1 - Z2) % N) assert.ok(naive.pen > 0.05, `${tag}: identical unclocked plate should collide (pen ${naive.pen})`);
  }
}
console.log('plate clocking vs geometry ok');
