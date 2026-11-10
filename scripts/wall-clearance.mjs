// Minimum clearance between each gear's root region (the radial wall, root fillet and root circle)
// and the mating gear over one pinion tooth period, ring frame. Brute force on outline vertices/segments near the mesh.
import { computeDerivedPair } from '../src/derived.js';
const res = {};
for (const [Z1, Z2] of (process.argv[2] ? process.argv[2].split(",").map((s) => s.split("/").map(Number)) : [[10, 9], [20, 19], [30, 28], [40, 39], [60, 56], [80, 78]])) {
  const g = computeDerivedPair({ ringTeeth: Z1, pinionTeeth: Z2 }), D = g.derivation, e = g.e, p2 = 2 * Math.PI / Z2;
  const rot = ([x, y], t) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
  const near = (q) => Math.abs(Math.atan2(q[0], q[1])) < 0.9 && q[1] > 0;
  const ringRoot = g.ring.outline.filter((q) => Math.hypot(...q) >= g.limits.rootWall.ring.wallFrom * g.m - 1e-9 && near(q));
  const pinRoot0 = g.pinion.outline.filter((q) => Math.hypot(...q) <= g.limits.rootWall.pinion.wallFrom * g.m + 1e-9);
  const segD = (P, A, B) => { const vx = B[0] - A[0], vy = B[1] - A[1], t = Math.max(0, Math.min(1, ((P[0] - A[0]) * vx + (P[1] - A[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(A[0] + t * vx - P[0], A[1] + t * vy - P[1]); };
  let ring = Infinity, pin = Infinity;
  for (let s = 0; s < 60; s++) {
    const phi = (p2 * s) / 60, psi = (phi * Z2) / Z1, pose = (q) => rot([rot(q, phi)[0], rot(q, phi)[1] + e], -psi);
    const P = g.pinion.outline.map(pose), Pn = P.map((q, i) => [q, P[(i + 1) % P.length]]).filter(([a]) => near(a) && Math.hypot(...a) > g.ring.tipRadius - 0.5);
    for (const q of ringRoot) for (const [a, b] of Pn) { const d = segD(q, a, b); if (d < ring) ring = d; }
    const R = g.ring.outline.map((q, i, A) => [q, A[(i + 1) % A.length]]).filter(([a]) => near(a) && Math.hypot(...a) < g.pinion.tipRadius + e + 0.5);
    for (const q0 of pinRoot0) { const q = pose(q0); if (!near(q) || Math.hypot(...q) > g.pinion.tipRadius + e + 0.5) continue; for (const [a, b] of R) { const d = segD(q, a, b); if (d < pin) pin = d; } }
  }
  res[`${Z1}/${Z2}`] = { ringSocketRootToPinion_m: +ring.toFixed(4), pinionRootToRing_m: +pin.toFixed(4) };
}
console.log(JSON.stringify(res));
