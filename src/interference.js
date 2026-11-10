// Numeric interference / clearance check through a full mesh cycle.
import { computeGearPair } from './geometry.js';

const TAU = 2 * Math.PI;
// Star-shaped boundary radius lookup r(angle) from an outline sorted by angle.
function radialTable(outline) {
  const pts = outline.map(([x, y]) => [((Math.atan2(y, x) % TAU) + TAU) % TAU, Math.hypot(x, y)]).sort((p, q) => p[0] - q[0]);
  const A = Float64Array.from(pts, (p) => p[0]), Rr = Float64Array.from(pts, (p) => p[1]);
  return (ang) => {
    ang = ((ang % TAU) + TAU) % TAU;
    let lo = 0, hi = A.length - 1;
    if (ang <= A[0] || ang >= A[hi]) { const a0 = A[hi] - TAU, t = (ang > Math.PI ? ang - TAU : ang) - a0; return Rr[hi] + (Rr[0] - Rr[hi]) * (t / (A[0] - a0)); }
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; (A[mid] <= ang ? (lo = mid) : (hi = mid)); }
    const t = (ang - A[lo]) / (A[hi] - A[lo] || 1); return Rr[lo] + t * (Rr[hi] - Rr[lo]);
  };
}

/**
 * Rotates the pinion one full revolution relative to the carrier (ring follows at Z2/Z1),
 * which covers every tooth pairing. Reports the worst penetration (negative gap) and the
 * minimum radial gap, both in units of module. options.ringOffset (rad) shifts the ring off its
 * meshing phase (used to test phased multi-plate layouts, see plates.js).
 */
export function interferenceCheck(options = {}, steps = 2000, span = 2 * Math.PI) {
  const g = options.__geometry || computeGearPair(options);
  const ringR = radialTable(g.ring.outline), pinR = radialTable(g.pinion.outline);
  const e = g.e;
  let minGap = Infinity, worst = null, pinInRing = Infinity, ringInPin = Infinity;
  const tol = (options.contactTolerance ?? 0.002) * g.m, pitch2 = TAU / g.Z2, gc = g.pinion.centreAngle;
  let contactSum = [0, 0], framesWithContact = [0, 0], maxSim = [0, 0];
  for (let s = 0; s < steps; s++) {
    const phi = (span * s) / steps, psi = (phi * g.Z2) / g.Z1 + (options.ringOffset ?? 0);
    const cp = Math.cos(phi), sp = Math.sin(phi), cr = Math.cos(psi), sr = Math.sin(psi);
    // pinion vertices into ring frame: gap = |x| - ringR (ring material outside its boundary)
    const touching = [new Set(), new Set()];
    for (const [x, y] of g.pinion.outline) {
      const X = cp * x - sp * y, Y = sp * x + cp * y + e; // carrier frame
      const xr = cr * X + sr * Y, yr = -sr * X + cr * Y;   // ring frame
      const gap = ringR(Math.atan2(yr, xr)) - Math.hypot(xr, yr);
      if (gap < tol && Math.hypot(x, y) > g.pinion.rootRadius + 0.05 * g.m) {
        // which tooth / which flank of that tooth is touching
        let rel = (Math.atan2(y, x) - gc) / pitch2; const k = Math.round(rel); rel -= k;
        touching[rel < 0 ? 0 : 1].add(((k % g.Z2) + g.Z2) % g.Z2);
      }
      if (gap < pinInRing) pinInRing = gap; if (gap < minGap) { minGap = gap; worst = { phi, where: 'pinion vertex in ring', at: (Math.atan2(Y, X) * 180) / Math.PI, r: Math.hypot(X, Y) / g.m }; }
    }
    for (const f of [0, 1]) { contactSum[f] += touching[f].size; if (touching[f].size) framesWithContact[f]++; maxSim[f] = Math.max(maxSim[f], touching[f].size); }
    // ring vertices into pinion frame: gap = |x| - pinR (pinion material inside its boundary)
    for (const [x, y] of g.ring.outline) {
      const X = cr * x - sr * y, Y = sr * x + cr * y - e;
      const xp = cp * X + sp * Y, yp = -sp * X + cp * Y;
      const gap = Math.hypot(xp, yp) - pinR(Math.atan2(yp, xp));
      if (gap < ringInPin) ringInPin = gap; if (gap < minGap) { minGap = gap; worst = { phi, where: 'ring vertex in pinion', at: (Math.atan2(Y + e, X) * 180) / Math.PI, r: Math.hypot(X, Y + e) / g.m }; }
    }
  }
  // meshing-equation residual n.v12 along the path (should be ~0)
  let resid = 0;
  for (const p of g.pathOfContact) {
    if (p.segment === 'bridge') continue;
    const nx = p.x, ny = p.y - g.R1, L = Math.hypot(nx, ny);
    const k = g.Z2 / g.Z1; // v12 / omega2 = J[(C-O2) - k C]
    const vx = -((p.y - e) - k * p.y), vy = p.x - k * p.x;
    resid = Math.max(resid, Math.abs((nx * vx + ny * vy) / L));
  }
  // Tip-corner radial-lookup artefacts: a tip vertex of one gear can sit 'inside' the star-shaped
  // radius of the other without any material overlap. Treat as overlap only when BOTH directions
  // show penetration beyond 1e-3 m, or when the pinion-into-ring direction does.
  const overlap = pinInRing < -1e-3 * g.m || (pinInRing < -1e-4 * g.m && ringInPin < -1e-3 * g.m);
  return { Z1: g.Z1, Z2: g.Z2, steps, minRadialGap: Math.min(pinInRing, ringInPin) / g.m, overlap, pinInRing: pinInRing / g.m, ringInPin: ringInPin / g.m, worst, meshingResidual: resid, contactRatio: g.contactRatio,
    // measured: mean number of pinion teeth touching (gap < tol) per flank, and coverage
    measured: { tolerance: tol / g.m, meanContacts: contactSum.map((v) => v / steps), coverage: framesWithContact.map((v) => v / steps), maxSimultaneous: maxSim } };
}
