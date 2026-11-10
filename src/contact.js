// Contact detection on any gear pair geometry (pure; Node or browser).
// Carrier frame: ring centre O1 = (0,0), pinion centre O2 = (0,e); the pinion turns phi relative to the
// carrier and the ring psi = phi Z2/Z1 (+ an optional ring offset, for phased multi-plate reducers).
const TAU = 2 * Math.PI;

// radial lookup of the ring boundary (sorted by angle)
function ringLookup(g) {
  if (g._ringR) return g._ringR;
  const p = g.ring.outline.map(([x, y]) => [((Math.atan2(y, x) % TAU) + TAU) % TAU, Math.hypot(x, y)]).sort((a, b) => a[0] - b[0]);
  const A = Float64Array.from(p, (q) => q[0]), R = Float64Array.from(p, (q) => q[1]);
  return (g._ringR = (ang) => { ang = ((ang % TAU) + TAU) % TAU; let lo = 0, hi = A.length - 1; if (ang <= A[0] || ang >= A[hi]) return R[0];
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; (A[mid] <= ang ? (lo = mid) : (hi = mid)); }
    const t = (ang - A[lo]) / (A[hi] - A[lo] || 1); return R[lo] + t * (R[hi] - R[lo]); });
}
/** Contacts (carrier frame) at relative pinion phase phi (ring at phi Z2/Z1 + ringOffset): [{tooth, flank, x, y, gap}] (closest point per tooth flank).
 *  The pinion polyline is sampled at its vertices AND adaptively inside every segment that comes near
 *  the ring: on the steep flanks the true touching point usually lies between two vertices, and a
 *  vertex-only test randomly dropped teeth from the middle of the contact group. */
export function contactsAt(g, phi, tol, ringOffset = 0) {
  const ringR = ringLookup(g), psi = (phi * g.Z2) / g.Z1 + ringOffset, pitch = TAU / g.Z2, gc = g.pinion.centreAngle;
  const cp = Math.cos(phi), sp = Math.sin(phi), cr = Math.cos(psi), sr = Math.sin(psi), best = new Map();
  const O = g.pinion.outline, N = O.length, rMin = g.ring.tipRadius - g.e - 0.05 * g.m, step = 0.0005 * g.m;
  const test = (x, y) => {
    const X = cp * x - sp * y, Y = sp * x + cp * y + g.e, xr = cr * X + sr * Y, yr = -sr * X + cr * Y;
    const gap = ringR(Math.atan2(yr, xr)) - Math.hypot(xr, yr);
    if (gap < tol) {
      let rel = (Math.atan2(y, x) - gc) / pitch; const k = Math.round(rel); rel -= k;
      const tooth = ((k % g.Z2) + g.Z2) % g.Z2, flank = rel < 0 ? 0 : 1, key = tooth * 2 + flank;
      if (!best.has(key) || gap < best.get(key).gap) best.set(key, { tooth, flank, x: X, y: Y, gap });
    }
    return gap;
  };
  for (let i = 0; i < N; i++) {
    const A = O[i], B = O[(i + 1) % N];
    if (Math.hypot(A[0], A[1]) < rMin && Math.hypot(B[0], B[1]) < rMin) continue;
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), ga = test(A[0], A[1]);
    // segment can only reach the ring if an end is within (tol + its length) of it
    if (ga > tol + 4 * L) continue;
    const k = Math.ceil(L / step);
    for (let j = 1; j < k; j++) test(A[0] + ((B[0] - A[0]) * j) / k, A[1] + ((B[1] - A[1]) * j) / k);
  }
  return [...best.values()];
}

/** Measured path of contact over one tooth period and Archimedes fits r = a + b*theta about O1, O2, P. */
export function measurePath(g, { steps = 200, tol = 0.002 * g.m } = {}) {
  const pts = [], counts = [[], []];
  for (let s = 0; s < steps; s++) {
    const c = contactsAt(g, (TAU / g.Z2) * (s / steps), tol);
    for (const f of [0, 1]) counts[f].push(c.filter((q) => q.flank === f).length);
    for (const q of c) if (q.x < 0) pts.push([q.x, q.y]);
  }
  const fit = (cx, cy) => {
    const th = pts.map(([x, y]) => Math.atan2(y - cy, x - cx)), r = pts.map(([x, y]) => Math.hypot(x - cx, y - cy));
    const n = th.length, mt = th.reduce((a, b) => a + b, 0) / n, mr = r.reduce((a, b) => a + b, 0) / n;
    let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (th[i] - mt) * (r[i] - mr); sxx += (th[i] - mt) ** 2; }
    const b = sxy / sxx, a = mr - b * mt; let ss = 0; for (let i = 0; i < n; i++) ss += (r[i] - a - b * th[i]) ** 2;
    return { a: a / g.m, b: b / g.m, rms: Math.sqrt(ss / n) / g.m };
  };
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  return { points: pts, perFlank: counts.map(mean), minPerFlank: counts.map((v) => Math.min(...v)), maxPerFlank: counts.map((v) => Math.max(...v)),
    spiral: pts.length > 3 ? { aboutO1: fit(0, 0), aboutO2: fit(0, g.e), aboutP: fit(0, g.R1) } : null };
}

