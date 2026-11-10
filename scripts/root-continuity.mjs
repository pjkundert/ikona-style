// Numerical tangent/curvature continuity of the derived tooth outline (one pinion tooth, one ring tooth):
// at every vertex, turning angle (tangent jump) and discrete curvature on each side; report the largest
// tangent jump anywhere (sharp corners) and curvature on both sides of the contact-end junction.
import { computeDerivedPair } from '../src/derived.js';
const cases = [[20, 19], [40, 39], [30, 28], [60, 56], [80, 78]];
const turn = (A, B, C) => { const a1 = Math.atan2(B[1] - A[1], B[0] - A[0]), a2 = Math.atan2(C[1] - B[1], C[0] - B[0]); let d = a2 - a1; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI; return d; };
const circK = (A, B, C) => { const a = Math.hypot(B[0] - A[0], B[1] - A[1]), b = Math.hypot(C[0] - B[0], C[1] - B[1]), c = Math.hypot(C[0] - A[0], C[1] - A[1]);
  const cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); return (2 * cr) / (a * b * c); };
const res = {};
for (const [Z1, Z2] of cases) {
  const g = computeDerivedPair({ ringTeeth: Z1, pinionTeeth: Z2 });
  const out = {};
  for (const [name, O, n, ctr] of [['pinion', g.pinion.outline, g.pinion.samplesPerTooth, [0, 0]], ['ring', g.ring.outline, Math.round(g.ring.outline.length / Z1), [0, 0]]]) {
    const P = O.slice(0, n + 2);
    let maxJump = 0, at = -1, maxK = 0; for (let i = 1; i < P.length - 1; i++) { const t = Math.abs(turn(P[i - 1], P[i], P[i + 1])); if (t > maxJump) { maxJump = t; at = i; }
      const sl = 0.5 * (Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])); if (sl > 0) maxK = Math.max(maxK, t / sl); }
    // contact-end junction: the flank point whose radius equals the flank's contact-end radius
    const D = g.derivation, rEnd = name === 'pinion' ? D.contactEnd2 : D.contactEnd1;
    let k = 0, best = Infinity; for (let i = 2; i < n - 2; i++) { const dr = Math.abs(Math.hypot(...P[i]) - rEnd); if (dr < best) { best = dr; k = i; } }
    const L = (i, s) => { let j = i; let len = 0; while (len < 0.03 * g.m && j + s > 0 && j + s < P.length) { len += Math.hypot(P[j + s][0] - P[j][0], P[j + s][1] - P[j][1]); j += s; } return j; };
    const kb = circK(P[L(k, -1)], P[L(L(k, -1), -1)] ? P[L(k, -1)] : P[k], P[k]);
    const before = circK(P[L(L(k, -1), -1)], P[L(k, -1)], P[k]), after = circK(P[k], P[L(k, 1)], P[L(L(k, 1), 1)]);
    const tb = Math.atan2(P[k][1] - P[k - 1][1], P[k][0] - P[k - 1][0]), ta = Math.atan2(P[k + 1][1] - P[k][1], P[k + 1][0] - P[k][0]);
    out[name] = { maxDiscreteCurvature_perM: +(maxK * g.m).toFixed(2), smallestFilletCurvature_perM: +(1 / Math.min(g.derivation.tipRadius, g.derivation.rootFillet)).toFixed(2), maxTangentJumpDeg: +(maxJump * 180 / Math.PI).toFixed(3), contactEndTangentJumpDeg: +(Math.abs(((ta - tb + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * 180 / Math.PI).toFixed(4),
      curvatureBefore_perM: +(Math.abs(before) * g.m).toFixed(4), curvatureAfter_perM: +(Math.abs(after) * g.m).toFixed(4), vertexSpacing_m: +(Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]) / g.m).toFixed(4) };
    void kb;
  }
  res[`${Z1}/${Z2}`] = out;
}
console.log(JSON.stringify(res, null, 1));
import { writeFileSync } from 'node:fs'; writeFileSync(new URL('../data/derived-continuity.json', import.meta.url), JSON.stringify(res, null, 1));
