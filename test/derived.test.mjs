import assert from 'node:assert/strict';
import { computeDerivedPair } from '../src/derived.js';
import { interferenceCheck } from '../src/interference.js';
const TAU = 2 * Math.PI, mean = {};
for (const d of [1, 2, 3, 4]) for (const Z1 of [30, 60, 80]) {
  const g = computeDerivedPair({ ringTeeth: Z1, pinionTeeth: Z1 - d });
  assert.equal(interferenceCheck({ __geometry: g }, 500, TAU / g.Z2).minRadialGap > -1e-3, true, `interference d=${d} Z1=${Z1}`);
  const p = TAU / g.Z2; let sum = 0;
  for (const f of [0, 0.5]) {
    const c = g.contactsAt(f * p, 0.002 * g.m);
    const pos = c.map((q) => ({ flank: q.flank, k: Math.round(Math.atan2(-q.x, q.y - g.e) / p - f) }));
    for (const side of [-1, 1]) {
      const s = pos.filter((q) => Math.sign(q.k) === side), ks = [...new Set(s.map((q) => Math.abs(q.k)))].sort((a, b) => a - b);
      const tag = `d=${d} Z1=${Z1} f=${f} side=${side} ${ks}`;
      assert.ok(ks.length >= 1, `no contact ${tag}`);
      assert.equal(ks[ks.length - 1] - ks[0] + 1, ks.length, `gap ${tag}`);
      assert.ok(ks[0] >= 1 && ks[0] <= 6, `not near centre ${tag}`);
      assert.equal(new Set(s.map((q) => q.flank)).size, 1, `mixed flanks ${tag}`);
      sum += ks.length;
    }
    assert.equal(pos.filter((q) => q.k === 0).length, 0, `centre loaded d=${d} Z1=${Z1}`);
  }
  mean[`${d}/${Z1}`] = sum / 4;
}
for (const Z1 of [30, 60, 80]) for (const d of [1, 2, 3]) assert.ok(mean[`${d}/${Z1}`] >= mean[`${d + 1}/${Z1}`] - 0.25, JSON.stringify(mean));
console.log('derived ok', JSON.stringify(mean));

{ // tip fillets start past contact end, sockets relieved
  for (const [a, b] of [[20, 19], [60, 58], [80, 78]]) {
    const g = computeDerivedPair({ ringTeeth: a, pinionTeeth: b, tipMargin: 0.02, socketRelief: 0.08 });
    assert.ok(g.limits.filletStartBeyondContact1 >= 0.02 - 1e-3 && g.limits.filletStartBeyondContact2 >= 0.02 - 1e-3);
    assert.ok(Math.abs(g.derivation.rf1 - (g.derivation.rt2 + g.e + 0.08)) < 1e-9);
    assert.ok(g.limits.bdcClearance > 0);
  }
  assert.throws(() => computeDerivedPair({ ringTeeth: 20, pinionTeeth: 19, tipRadius: 0.6 }));
  console.log('derived tip fillet / socket relief ok');
}
{ // no corners: discrete curvature never exceeds the tightest fillet's
  for (const [a, b] of [[20, 19], [80, 78]]) {
    const g = computeDerivedPair({ ringTeeth: a, pinionTeeth: b }), kMax = 1.05 / Math.min(g.derivation.tipRadius, g.derivation.rootFillet, g.derivation.baseBlend);
    for (const [O, n] of [[g.pinion.outline, g.pinion.samplesPerTooth], [g.ring.outline, g.ring.outline.length / a]]) for (let i = 1; i < n; i++) {
      const [A, B, C] = [O[i - 1], O[i], O[i + 1]]; let t = Math.atan2(C[1] - B[1], C[0] - B[0]) - Math.atan2(B[1] - A[1], B[0] - A[0]); t -= Math.round(t / TAU) * TAU;
      const sl = 0.5 * (Math.hypot(B[0] - A[0], B[1] - A[1]) + Math.hypot(C[0] - B[0], C[1] - B[1]));
      assert.ok(Math.abs(t) / sl <= kMax, `${a}/${b} corner at ${i}: ${Math.abs(t) / sl}`);
    }
  }
  console.log('derived no-corner ok');
}
{ // no undercut: from the lowest contact point down to the root circle the radius is monotonic (toward the root)
  // and the angle from the tooth axis never decreases (the wall never leans into its own tooth); the wall is radial
  for (const [a, b] of [[10, 9], [20, 19], [30, 28], [40, 39], [60, 56], [80, 78]]) {
    const g = computeDerivedPair({ ringTeeth: a, pinionTeeth: b });
    for (const [name, O, n, Z, ax0, rEnd, rRoot, outward] of [['pinion', g.pinion.outline, g.pinion.samplesPerTooth, b, Math.PI / 2, g.derivation.contactEnd2, g.derivation.rf2, true],
      ['ring', g.ring.outline, g.ring.outline.length / a, a, Math.PI / 2 + Math.PI / a, g.derivation.contactEnd1, g.derivation.rf1, false]]) {
      // right half of tooth 0 walking from the tooth flank down to the gap centre: indices n/2 .. n-1 (a = angle from axis, >0)
      const pts = []; for (let i = Math.floor(n / 2); i < n; i++) { const [x, y] = O[i]; pts.push({ r: Math.hypot(x, y), a: Math.atan2(y, x) - ax0 }); }
      const k0 = pts.findIndex((p) => (outward ? p.r <= rEnd + 1e-9 : p.r >= rEnd - 1e-9));
      assert.ok(k0 >= 0, `${a}/${b} ${name}: contact end not found`);
      for (let i = k0 + 1; i < pts.length; i++) {
        const dr = pts[i].r - pts[i - 1].r, da = pts[i].a - pts[i - 1].a;
        assert.ok(outward ? dr <= 1e-9 : dr >= -1e-9, `${a}/${b} ${name}: radius not monotonic at ${i}`);
        assert.ok(da >= -1e-9, `${a}/${b} ${name}: wall leans into its own tooth at ${i} (${da})`);
      }
      const W = g.limits.rootWall[name]; assert.ok(W.length > 0.02, `${a}/${b} ${name}: no radial wall`);
    }
  }
  console.log('derived root wall: no undercut ok');
}
{ // root clearance: the mating tip's swept envelope stays >= wallClearance from the radial wall, fillet and root
  for (const [a, b] of [[10, 9], [20, 19], [30, 28], [40, 39], [60, 56], [80, 78]]) {
    const g = computeDerivedPair({ ringTeeth: a, pinionTeeth: b }), c = g.derivation.wallClearance;
    assert.ok(g.limits.wallClearance.pinion >= c - 1e-9 && g.limits.wallClearance.ring >= c - 1e-9, `${a}/${b} wall clearance ${JSON.stringify(g.limits.wallClearance)}`);
  }
  // independent brute-force distance check on 10/9: ring outline vertices vs pinion wall/fillet/root segments
  const g = computeDerivedPair({ ringTeeth: 10, pinionTeeth: 9 }), e = g.e, p2 = TAU / 9, W = g.limits.rootWall.pinion.wallFrom * g.m;
  const rot = ([x, y], t) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
  const root = g.pinion.outline.map((q, i, A) => [q, A[(i + 1) % A.length]]).filter(([q, r]) => Math.hypot(...q) <= W + 1e-9 && Math.hypot(...r) <= W + 1e-9);
  const ringPts = g.ring.outline.filter((q) => Math.hypot(...q) < g.ring.tipRadius + 1.2);
  const segD = (P, A, B) => { const vx = B[0] - A[0], vy = B[1] - A[1], t = Math.max(0, Math.min(1, ((P[0] - A[0]) * vx + (P[1] - A[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(A[0] + t * vx - P[0], A[1] + t * vy - P[1]); };
  let min = Infinity;
  for (let s = 0; s < 60; s++) { const phi = (p2 * s) / 60, psi = (phi * 9) / 10;
    for (const Q of ringPts) { const c0 = rot(Q, psi), p = rot([c0[0], c0[1] - e], -phi); if (Math.hypot(...p) > W + 0.3) continue; for (const [A, B] of root) min = Math.min(min, segD(p, A, B)); } }
  assert.ok(min >= 0.02 - 1e-4, `10/9 brute-force pinion root clearance ${min}`);
  console.log('derived wall clearance ok', min.toFixed(4));
}
