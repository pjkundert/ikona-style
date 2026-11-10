// Pure geometry for an Ikona-style internal/external reducing gear pair.
// No DOM, no dependencies: usable in Node and in the browser.
//
// Frame ("carrier frame"): ring centre O1 = (0,0), pinion centre O2 = (0,e),
// pitch point P = (0,R1) (top). Ring rotates by psi, pinion by phi, with
// psi = phi * Z2 / Z1 (both in the same sense; internal mesh).

const TAU = 2 * Math.PI;

export const CONFIGURATIONS = {
  // ring fixed, carrier (eccentric) is input, pinion spin is output
  'fixed-ring': { describe: 'Ring fixed; eccentric input; pinion output. ratio = Z2/(Z1-Z2), output reversed.' },
  // pinion prevented from spinning (orbits only), ring is output
  'fixed-pinion': { describe: 'Pinion orbits without spinning; eccentric input; ring output. ratio = Z1/(Z1-Z2), same sense.' },
  // both gears on fixed axes, pinion drives ring
  'fixed-carrier': { describe: 'Fixed axes; pinion input, ring output. ratio = Z1/Z2, same sense.' },
};

export function ratioFor(Z1, Z2, configuration = 'fixed-ring') {
  const d = Z1 - Z2;
  switch (configuration) {
    case 'fixed-ring': return { ratio: Z2 / d, reversed: true };
    case 'fixed-pinion': return { ratio: Z1 / d, reversed: false };
    case 'fixed-carrier': return { ratio: Z1 / Z2, reversed: false };
    default: throw new Error(`unknown configuration ${configuration}`);
  }
}

/** Resolve tooth counts from any combination of ringTeeth, pinionTeeth, toothDifference, ratio. */
export function resolveTeeth(o = {}) {
  const cfg = o.configuration || 'fixed-ring';
  let Z1 = o.ringTeeth, Z2 = o.pinionTeeth;
  const d0 = o.toothDifference ?? 1;
  if (Z1 == null || Z2 == null) {
    if (Z1 == null && Z2 == null && o.ratio != null) {
      const r = o.ratio;
      if (cfg === 'fixed-ring') { Z2 = Math.round(r * d0); Z1 = Z2 + d0; }
      else if (cfg === 'fixed-pinion') { Z1 = Math.round(r * d0); Z2 = Z1 - d0; }
      else { Z2 = Math.round(d0 / (r - 1)); Z1 = Z2 + d0; }
    } else if (Z1 != null) Z2 = Z1 - d0;
    else if (Z2 != null) Z1 = Z2 + d0;
    else { Z1 = 20; Z2 = 19; }
  }
  if (!Number.isInteger(Z1) || !Number.isInteger(Z2) || Z2 < 4 || Z1 <= Z2)
    throw new Error(`invalid tooth counts Z1=${Z1}, Z2=${Z2} (need integers, Z1 > Z2 >= 4)`);
  return { Z1, Z2, configuration: cfg, ...ratioFor(Z1, Z2, cfg) };
}

const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [c * x - s * y, s * x + c * y]; };

/**
 * Build the complete geometry. Lengths are in units of the module m (scaled by options.module).
 */
export function computeGearPair(options = {}) {
  const { Z1, Z2, configuration, ratio, reversed } = resolveTeeth(options);
  const m = options.module ?? 1;
  const d = Z1 - Z2;
  const R1 = (m * Z1) / 2, R2 = (m * Z2) / 2, e = R1 - R2;
  const P = [0, R1], O2 = [0, e];
  const k = Z2 / Z1;

  // tooth depth (addendum each side). Far-side tip clearance requires h1+h2 < 2e = m*d.
  const h = (options.addendum ?? Math.min(0.4 * d, 0.5)) * m;
  const clearance = (options.rootClearance ?? 0.04) * m;
  const backlash = (options.backlash ?? 0.0) * m; // arc backlash on pitch circle
  const relief = (options.relief ?? 0.01) * m;    // flank relief across the pitch-point gap

  // ---- Path of contact: two Archimedes spiral segments r = a + b*theta around P,
  // point-symmetric about P (approach / recess) leaving a gap of 2a at P (TDC avoided).
  const a = (options.spiralA ?? 0.06) * m;
  const b = (options.spiralB ?? 0.5) * m;
  const alpha0 = ((options.pressureAngle ?? 35) * Math.PI) / 180; // direction of spiral at its start
  const sense = options.spiralSense ?? 1; // +1: pressure angle grows away from P
  const spiral = (th, sgn) => {
    const r = a + b * th, ang = alpha0 + sense * th;
    return [P[0] + sgn * r * Math.cos(ang), P[1] + sgn * r * Math.sin(ang)];
  };
  const solveEnd = (sgn, target, thMax) => {           // theta where |C - O1| reaches target radius
    const f = (t) => Math.hypot(...spiral(t, sgn)) - target;
    let lo = 0, hi = 0;
    while (Math.sign(f(hi)) === Math.sign(f(0))) { lo = hi; hi += 0.01; if (hi >= thMax) return thMax; }
    for (let i = 0; i < 80; i++) { const mid = (lo + hi) / 2; (Math.sign(f(mid)) === Math.sign(f(lo)) ? (lo = mid) : (hi = mid)); }
    return (lo + hi) / 2;
  };
  const thMax = options.thetaMax ?? Math.PI;
  const thP = solveEnd(+1, R1 + h, thMax); // recess segment: outside ring pitch circle (pinion addendum)
  const thM = solveEnd(-1, R1 - h, thMax); // approach segment: inside (ring addendum)
  const N = options.samples ?? 160;
  const pts = []; // ordered from approach end -> through bridge -> recess end
  for (let i = N; i >= 0; i--) pts.push({ C: spiral((thM * i) / N, -1), seg: 'approach' });
  const u0 = [Math.cos(alpha0), Math.sin(alpha0)];
  const NB = 24;
  for (let i = 1; i < NB; i++) { const t = -a + (2 * a * i) / NB; pts.push({ C: [P[0] + t * u0[0], P[1] + t * u0[1]], seg: 'bridge' }); }
  for (let i = 0; i <= N; i++) pts.push({ C: spiral((thP * i) / N, +1), seg: 'recess' });

  // normal at contact passes through P (Willis); for the bridge use u0.
  for (const p of pts) {
    const dx = p.C[0] - P[0], dy = p.C[1] - P[1], L = Math.hypot(dx, dy);
    p.n = p.seg === 'bridge' || L < 1e-12 ? u0 : [dx / L, dy / L];
  }
  // ---- Equation of meshing / tangency: profile tangent in the pinion frame must be
  // normal to n:  (dC - dphi * J(C-O2)) . n = 0  ->  dphi = dC.n / (J(C-O2).n).
  // n.v12 = 0 holds identically because n passes through P (checked in verify).
  pts[0].phi = 0;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i], q = pts[i - 1];
    const dC = [p.C[0] - q.C[0], p.C[1] - q.C[1]];
    const f = (pp) => { const n = pp.n, rx = pp.C[0] - O2[0], ry = pp.C[1] - O2[1]; return (dC[0] * n[0] + dC[1] * n[1]) / (-ry * n[0] + rx * n[1]); };
    p.phi = q.phi + 0.5 * (f(p) + f(q));
  }
  // zero phase at the virtual pitch-point contact (bridge midpoint)
  const mid = pts[N + NB / 2].phi;
  for (const p of pts) { p.phi -= mid; p.psi = p.phi * k; }

  // conjugate profiles: pinion (convex) and ring (concave) in their own frames
  for (const p of pts) {
    p.pin = rot(p.C[0] - O2[0], p.C[1] - O2[1], -p.phi);
    p.ring = rot(p.C[0], p.C[1], -p.psi);
    // pitch-gap relief bump (0 at segment ends, max at P)
    p.relief = p.seg === 'bridge' ? relief * Math.cos((Math.PI / 2) * (Math.hypot(p.C[0] - P[0], p.C[1] - P[1]) / a)) ** 2 : 0;
  }

  const sigma = options.side ?? 1; // which side of the generated flank the pinion tooth body lies
  // Arc tooth thickness at the pitch circle. toothThickness = pinion tooth as a fraction of the
  // circular pitch (0.5 = classic). Thinner pinion teeth = both flanks shifted toward the tooth
  // centre by flankShift = (0.5 - t) * pitch / 2 each; the ring sockets narrow to match, so ring
  // teeth get thicker (1 - t). Both flanks remain exact (mirrored) spiral conjugates.
  const tFrac = options.toothThickness ?? 0.5;
  const sP = tFrac * Math.PI * m - backlash / 2, sR = (1 - tFrac) * Math.PI * m - backlash / 2;
  const gc = Math.PI / 2 + (sigma * sP) / R2 / 2;
  const bc = Math.PI / 2 - (sigma * sR) / R1 / 2;

  const polar = (xy, c, ctr) => {
    let ang = Math.atan2(xy[1] - c[1], xy[0] - c[0]);
    while (ang - ctr > Math.PI) ang -= TAU; while (ang - ctr < -Math.PI) ang += TAU;
    return { r: Math.hypot(xy[0] - c[0], xy[1] - c[1]), a: ang };
  };
  // pinion flank: root (small r) -> tip ; ring flank: root (large r) -> tip (small r)
  let pinF = pts.map((p) => { const q = polar(p.pin, [0, 0], gc); q.a += sigma * (p.relief / q.r); return q; });
  let ringF = pts.map((p) => { const q = polar(p.ring, [0, 0], bc); q.a -= sigma * (p.relief / q.r); return q; });
  if (pinF[0].r > pinF[pinF.length - 1].r) pinF.reverse();
  if (ringF[0].r < ringF[ringF.length - 1].r) ringF.reverse();

  const pinTip = pinF[pinF.length - 1].r, ringTip = ringF[ringF.length - 1].r;
  const pinRoot = ringTip - e - clearance;          // ring tip closest approach to O2 is ringTip - e
  const ringRoot = pinTip + e + clearance;          // pinion tip farthest from O1 is pinTip + e

  const topland = (options.topland ?? 0.15) * m, tipTrim = (options.tipTrim ?? 0.02) * m;
  // Flat clipped tips: a chord perpendicular to the tooth axis at height
  // tipClip.pinion / tipClip.ring (x module, measured from the pitch circle). Lets the flanks be
  // generated tall (long path of contact) while the tip corners clear the side/far mesh zones.
  const clip = options.tipClip;
  const pinClip = clip ? { H: R2 + clip.pinion * m, sign: 1 } : null;
  const ringClip = clip ? { H: R1 - clip.ring * m, sign: -1 } : null;
  const pinion = buildGear(pinF, gc, Z2, pinRoot, { topland, clip: pinClip, tipLimit: (r) => r <= pinTip - tipTrim });
  const ring = buildGear(ringF, bc, Z1, ringRoot, { topland, clip: ringClip, tipLimit: (r) => r >= ringTip + tipTrim });
  // Ring = numerical envelope of the moving pinion (exact conjugate, includes every
  // multi-tooth contact branch). The spiral-derived ring flank above is kept for reference.
  const ringMethod = options.ringMethod ?? 'path';
  let envelopeContact = null;
  if (ringMethod === 'envelope') {
    const env = ringEnvelope(pinion.outline, { Z1, Z2, e, gc, pinTipR: pinion.tipR, pad: (options.envelopePad ?? 0.0005) * m, tipR: ring.tipR, backlashAngle: backlash / R2 / 2, bins: options.envelopeBins ?? 1500, steps: options.envelopeSteps ?? 600 });
    ring.pathFlank = ring.outline; ring.outline = env.outline; ring.tooth = env.tooth; envelopeContact = env.contact;
  }
  // a path point is "active" (real contact) only where both trimmed flanks still exist
  for (const p of pts) {
    const rp = Math.hypot(...p.pin), rr = Math.hypot(...p.ring);
    p.active = p.seg !== 'bridge' && rp <= pinion.tipR + 1e-9 && rr >= ring.tipR - 1e-9 && rp >= pinF[0].r - 1e-9;
  }

  // contact ratio for one drive flank (excluding the relieved pitch gap)
  const span = (seg) => { const f = pts.filter((p) => p.seg === seg && p.active); return f.length ? Math.abs(f[f.length - 1].phi - f[0].phi) : 0; };
  const pitchAngle = TAU / Z2;
  const contactRatio = (span('approach') + span('recess')) / pitchAngle;

  return {
    Z1, Z2, d, m, R1, R2, e, configuration, ratio, reversed, h, clearance, backlash,
    sigma, pitchPoint: P, pinionThickness: sP, ringThickness: sR, toothThickness: tFrac, flankShift: ((0.5 - tFrac) * Math.PI * m) / 2,
    pathOfContact: pts.map((p) => ({ x: p.C[0], y: p.C[1], phi: p.phi, segment: p.seg, active: p.active })),
    pinion: { center: O2, ...pinion, centreAngle: gc, tipRadius: pinion.tipR, rootRadius: pinRoot },
    ring: { center: [0, 0], ...ring, tipRadius: ring.tipR, rootRadius: Math.max(ringRoot, ...ring.outline.map((q) => Math.hypot(q[0], q[1]))) }, ringMethod,
    contactRatio, envelopeContact,
    spiral: { a, b, alpha0, thetaRecess: thP, thetaApproach: thM },
  };
}

// Swept-pinion envelope in the ring frame. Ring material is r > rb(beta); rb is the max radius
// reached by the pinion at that ring angle over the whole relative motion (one pinion pitch of
// motion covers every configuration because of tooth periodicity), clamped to the ring tip circle.
function ringEnvelope(pin, { Z1, Z2, e, gc, pinTipR, pad, tipR, backlashAngle, bins, steps }) {
  const pitch1 = TAU / Z1, pitch2 = TAU / Z2;
  const rb = new Float64Array(bins).fill(tipR);
  const genFrame = new Int32Array(bins).fill(-1), genTooth = new Int32Array(bins), genSide = new Int8Array(bins);
  // densify pinion outline so binning has no holes
  const P = [];
  for (let i = 0; i < pin.length; i++) {
    const a = pin[i], b = pin[(i + 1) % pin.length];
    const r = Math.hypot(a[0], a[1] - 0);
    if (r < tipR - e - 0.05 * (TAU * tipR / Z1) && Math.hypot(b[0], b[1]) < tipR - e - 0.05 * (TAU * tipR / Z1)) { if (P.length) P[P.length - 1].brk = true; continue; } // cannot reach the ring tip circle
    const n = 1; // edges are rasterised below
    for (let k = 0; k < n; k++) {
      const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n;
      let rel = (Math.atan2(y, x) - gc) / pitch2; const kk = Math.round(rel); rel -= kk;
      // side: 0 = low-angle flank, 1 = high-angle flank; -1 = flat tip / corner (not a flank)
      const side = Math.hypot(x, y) > pinTipR - 1e-6 ? -1 : rel < 0 ? 0 : 1;
      P.push([x, y, ((kk % Z2) + Z2) % Z2, side]);
    }
  }
  const offs = backlashAngle ? [-backlashAngle, backlashAngle] : [0];
  // rasterise every (transformed) pinion edge into the angular bins, so steep flanks leave no holes
  const binW = pitch1 / bins;
  const put = (a, r, s, tooth, side) => {
    if (r <= tipR) return;
    let m = a % pitch1; if (m < 0) m += pitch1;
    const bI = Math.min(bins - 1, Math.floor(m / binW));
    if (r > rb[bI]) { rb[bI] = r; genFrame[bI] = s; genTooth[bI] = tooth; genSide[bI] = side; }
  };
  const nP = P.length, TA = new Float64Array(nP), TR = new Float64Array(nP);
  for (const off of offs) for (let s = 0; s < steps; s++) {
    const phi = (pitch2 * s) / steps + off, psi = ((pitch2 * s) / steps) * Z2 / Z1;
    const cp = Math.cos(phi), sp = Math.sin(phi), cr = Math.cos(psi), sr = Math.sin(psi);
    for (let i = 0; i < nP; i++) {
      const [x, y] = P[i];
      const X = cp * x - sp * y, Y = sp * x + cp * y + e;
      const xr = cr * X + sr * Y, yr = -sr * X + cr * Y;
      TA[i] = Math.atan2(yr, xr); TR[i] = Math.hypot(xr, yr);
    }
    for (let i = 0; i < nP; i++) {
      const j = (i + 1) % nP; if (P[i].brk) continue;
      const r0 = TR[i], r1 = TR[j];
      if (r0 <= tipR && r1 <= tipR) continue;
      let a0 = TA[i], a1 = TA[j];
      if (a1 - a0 > Math.PI) a1 -= TAU; else if (a0 - a1 > Math.PI) a1 += TAU;
      const nb = Math.ceil(Math.abs(a1 - a0) / binW) + 1;
      for (let k = 0; k <= nb; k++) { const t = k / nb; put(a0 + (a1 - a0) * t, r0 + (r1 - r0) * t, s, P[i][2], P[i][3]); }
    }
  }
  // Contact statistics without a tolerance: a pinion flank point that *generates* the envelope
  // in frame s is in contact at s. Count distinct teeth per flank per frame (window +-2 frames).
  const per = Array.from({ length: steps }, () => [new Set(), new Set()]);
  let tipContactBins = 0;
  for (let i = 0; i < bins; i++) {
    if (genFrame[i] < 0) continue;
    if (genSide[i] < 0) { tipContactBins++; continue; }
    for (let w = -2; w <= 2; w++) per[(genFrame[i] + w + steps) % steps][genSide[i]].add(genTooth[i]);
  }
  const contact = { meanTeethPerFlank: [0, 1].map((f) => per.reduce((acc, p) => acc + p[f].size, 0) / steps),
    coverage: [0, 1].map((f) => per.filter((p) => p[f].size > 0).length / steps),
    maxTeethPerFlank: [0, 1].map((f) => Math.max(...per.map((p) => p[f].size))), tipCornerShare: tipContactBins / bins };
  // close single-bin gaps (max-filter of width 3) and pad slightly so the envelope is conservative
  const rr = Float64Array.from(rb, (_, i) => Math.max(rb[i], rb[(i + 1) % bins], rb[(i + bins - 1) % bins]) + (rb[i] > tipR ? pad : 0));
  let tooth = Array.from(rr, (r, i) => ({ r, a: ((i + 0.5) / bins) * pitch1 }));
  tooth = simplifyPolar(tooth, 0.0002 * TAU * tipR / Z1);
  const outline = [];
  for (let z = 0; z < Z1; z++) for (const q of tooth) outline.push([q.r * Math.cos(q.a + z * pitch1), q.r * Math.sin(q.a + z * pitch1)]);
  return { outline, tooth, contact };
}

// Ramer–Douglas–Peucker on polar points (converted to xy).
function simplifyPolar(pts, eps) {
  const xy = pts.map((q) => [q.r * Math.cos(q.a), q.r * Math.sin(q.a)]);
  const keep = new Uint8Array(xy.length); keep[0] = keep[xy.length - 1] = 1;
  const stack = [[0, xy.length - 1]];
  while (stack.length) {
    const [i0, i1] = stack.pop(); const [ax, ay] = xy[i0], [bx, by] = xy[i1];
    const L = Math.hypot(bx - ax, by - ay) || 1; let dm = 0, im = -1;
    for (let i = i0 + 1; i < i1; i++) { const d = Math.abs((bx - ax) * (ay - xy[i][1]) - (ax - xy[i][0]) * (by - ay)) / L; if (d > dm) { dm = d; im = i; } }
    if (dm > eps) { keep[im] = 1; stack.push([i0, im], [im, i1]); }
  }
  return pts.filter((_, i) => keep[i]);
}

// Assemble a full gear outline from one flank given in polar (root -> tip).
function buildGear(flank, centre, Z, rootR, { topland = 0, tipLimit = null, clip = null } = {}) {
  // put the flank on the low-angle side of the tooth centre
  let L = flank.map((q) => ({ ...q }));
  const atPitchSide = L.reduce((acc, q) => acc + (q.a - centre), 0);
  if (atPitchSide > 0) L = L.map((q) => ({ r: q.r, a: 2 * centre - q.a }));
  // remove folds (undercut swallowtails): radius must increase monotonically root -> tip
  // (for the ring, "tip" is the smaller radius, so test the magnitude of the change)
  const dir = Math.sign(L[L.length - 1].r - L[0].r) || 1;
  L = L.filter((q, i, arr) => i === 0 || dir * (q.r - arr.slice(0, i).reduce((mx, p) => (dir > 0 ? Math.max(mx, p.r) : Math.min(mx, p.r)), arr[0].r)) > 0);
  // drop root points that lean past the middle of the space (would overlap the neighbour tooth)
  const spaceMid = centre - Math.PI / Z;
  { let i0 = 0; while (i0 < L.length - 2 && (L[i0].a - spaceMid) * L[i0].r < 0.02) i0++; if (i0) L = L.slice(i0); }
  // clip where flank would cross the centre line (pointed tooth)
  const Lc = [];
  if (!(L[0].a < centre)) throw new Error("degenerate tooth (pointed or undercut); reduce addendum or pressureAngle");
  for (const q of L) {
    if ((centre - q.a) * q.r < topland / 2) break;               // keep a minimum top land
    if (tipLimit && !tipLimit(q.r)) break;                       // tip trim (clearance)
    if (clip) {
      const proj = q.r * Math.cos(q.a - centre);
      if (clip.sign * (proj - clip.H) > 0) {                     // crossed the flat: interpolate onto it
        const p0 = Lc[Lc.length - 1];
        if (p0) {
          const x0 = p0.r * Math.cos(p0.a - centre), y0 = p0.r * Math.sin(p0.a - centre);
          const x1 = q.r * Math.cos(q.a - centre), y1 = q.r * Math.sin(q.a - centre);
          const t = (clip.H - x0) / (x1 - x0), x = x0 + t * (x1 - x0), y = y0 + t * (y1 - y0);
          Lc.push({ r: Math.hypot(x, y), a: centre + Math.atan2(y, x), flat: true });
        }
        break;
      }
    }
    Lc.push(q);
  }
  const R = Lc.map((q) => ({ r: q.r, a: 2 * centre - q.a })).reverse();
  const tipR = Lc[Lc.length - 1].r;
  const tooth = [...Lc];
  const tipA0 = Lc[Lc.length - 1].a, tipA1 = R[0].a;
  if (Lc[Lc.length - 1].flat) {                                   // straight chord (flat tip)
    const r0 = Lc[Lc.length - 1].r, h0 = r0 * Math.cos(tipA0 - centre), w0 = r0 * Math.sin(tipA0 - centre);
    for (let i = 1; i < 12; i++) { const w = w0 * (1 - (2 * i) / 12); tooth.push({ r: Math.hypot(h0, w), a: centre + Math.atan2(w, h0) }); }
  } else for (let i = 1; i < 12; i++) tooth.push({ r: tipR, a: tipA0 + ((tipA1 - tipA0) * i) / 12 });
  tooth.push(...R);
  const pitch = TAU / Z;
  // smooth root fillet to the next tooth: dips to rootR mid-space
  const e0 = R[R.length - 1], e1 = { r: Lc[0].r, a: Lc[0].a + pitch };
  const NR = 24;
  // keep narrow root gaps from turning into deep slivers: dip at most ~0.4 x the gap width
  const gapW = Math.abs(e1.a - e0.a) * Math.min(e0.r, e1.r);
  const rootLim = rootR < e0.r ? Math.max(rootR, Math.min(e0.r, e1.r) - 0.4 * gapW) : Math.min(rootR, Math.max(e0.r, e1.r) + 0.4 * gapW);
  rootR = rootLim;
  for (let i = 1; i < NR; i++) {
    const t = i / NR, w = (1 - Math.cos(2 * Math.PI * t)) / 2; // C1-smooth dip
    tooth.push({ r: (1 - w) * (e0.r + (e1.r - e0.r) * t) + w * rootR, a: e0.a + (e1.a - e0.a) * t });
  }
  const outline = [];
  for (let z = 0; z < Z; z++) for (const q of tooth) outline.push([q.r * Math.cos(q.a + z * pitch), q.r * Math.sin(q.a + z * pitch)]);
  return { outline, tooth, tipR };
}

const f4 = (v) => (Math.abs(v) < 5e-5 ? '0' : v.toFixed(4));
export function outlineToPath(outline, close = true) {
  return outline.map((p, i) => `${i ? 'L' : 'M'}${f4(p[0])} ${f4(-p[1])}`).join('') + (close ? 'Z' : '');
}

/** Relative mesh state at a given input angle for a configuration. */
export function kinematics(g, input) {
  const { Z1, Z2, configuration } = g;
  let carrier = 0, phi = 0; // phi: pinion relative to carrier
  if (configuration === 'fixed-ring') { carrier = input; phi = (-input * Z1) / Z2; }
  else if (configuration === 'fixed-pinion') { carrier = input; phi = -input; }
  else { carrier = 0; phi = input; }
  const psi = (phi * Z2) / Z1;
  return { carrier, phi, psi, ringAbs: carrier + psi, pinionAbs: carrier + phi };
}

/** Contact points (carrier frame) on the drive flank at relative pinion phase phi. */
export function contactPoints(g, phi, { mirror = true } = {}) {
  if (g.contactsAt) return g.contactsAt(phi).map((c) => [c.x, c.y]);
  const out = scanContacts(g, phi, false);
  // opposite flank: mirror image of the path about the line of centres. By symmetry the
  // mirrored contact occurs at phase  phi_i = -phi - sigma*tau2  (exact when backlash = 0).
  if (mirror) {
    const tau2 = g.pinionThickness / g.R2;
    for (const [x, y] of scanContacts(g, -phi - g.sigma * tau2, true)) out.push([-x, y]);
  }
  return out;
}
function scanContacts(g, phi) {
  const pitch = TAU / g.Z2, out = [], pc = g.pathOfContact;
  for (let i = 1; i < pc.length; i++) {
    const A = pc[i - 1], B = pc[i];
    if (!A.active || !B.active) continue;
    const lo = Math.min(A.phi, B.phi), hi = Math.max(A.phi, B.phi);
    for (let kk = Math.ceil((lo - phi) / pitch); phi + kk * pitch <= hi; kk++) {
      const t = (phi + kk * pitch - A.phi) / (B.phi - A.phi || 1);
      if (t < 0 || t > 1) continue;
      out.push([A.x + t * (B.x - A.x), A.y + t * (B.y - A.y)]);
    }
  }
  return out;
}

/**
 * Pure function: static SVG path strings (and a complete SVG document) for a given input angle.
 * Coordinates are SVG coordinates (y down) centred on the ring axis.
 */
export function gearSvgPaths(options = {}, input = 0) {
  const g = options.__geometry || computeGearPair(options);
  const kin = kinematics(g, input);
  const deg = (r) => (-r * 180) / Math.PI;
  const [ox, oy] = rot(0, g.e, kin.carrier);
  const segPath = (sx) => ['approach', 'recess'].map((sg) => {
    const pp = g.pathOfContact.filter((p) => p.active && p.segment === sg);
    return pp.length > 1 ? outlineToPath(pp.map((p) => rot(sx * p.x, p.y, kin.carrier)), false) : '';
  }).join('');
  const pathM = segPath(-1), pathC = segPath(1);
  const contacts = contactPoints(g, kin.phi).map((c) => rot(c[0], c[1], kin.carrier)).map(([x, y]) => [x, -y]);
  return {
    geometry: g, kinematics: kin,
    ringPath: outlineToPath(g.ring.outline),
    pinionPath: outlineToPath(g.pinion.outline),
    ringTransform: `rotate(${deg(kin.ringAbs).toFixed(4)})`,
    pinionTransform: `translate(${ox.toFixed(4)} ${(-oy).toFixed(4)}) rotate(${deg(kin.pinionAbs).toFixed(4)})`,
    pathOfContact: pathC, pathOfContactMirror: pathM,
    contactPoints: contacts,
    svg: renderSvg(g, kin, options, pathC + pathM, contacts),
    overlayMarkup: overlayMarkup(g, kin, options, pathC + pathM, contacts),
  };
}

const palette = (o) => ({ ring: '#3b6ea8', pinion: '#e0a030', stroke: '#1d2330', background: '#f7f5f0', overlay: '#d0342c', contactA: '#d0342c', contactB: '#2f8f4e', ...(o.colors || {}) });

function overlayMarkup(g, kin, o, pathC, contacts) {
  if (!o.overlay) return '';
  const c = palette(o), sw = 0.04 * Math.max(g.m, g.ring.rootRadius / 12); // keep overlay legible on big gears
  let teeth = '';
  if (g.contactsAt && g.pinion.samplesPerTooth) {
    const n = g.pinion.samplesPerTooth, O = g.pinion.outline, [ox, oy] = rot(0, g.e, kin.carrier);
    const tr = `translate(${ox.toFixed(4)} ${(-oy).toFixed(4)}) rotate(${((-kin.pinionAbs * 180) / Math.PI).toFixed(4)})`;
    const touching = new Map();
    for (const q of g.contactsAt(kin.phi)) touching.set(q.tooth, (touching.get(q.tooth) ?? 0) | (1 << q.flank));
    teeth = `<g transform="${tr}">` + [...touching].map(([k, f]) => {
      const pts = []; for (let i = 0; i <= n; i++) pts.push(O[(k * n + i) % O.length]);
      return `<path d="${outlineToPath(pts, false)}" fill="${f === 1 ? c.contactB : c.contactA}" fill-opacity="0.85" stroke="none"/>`;
    }).join('') + '</g>';
  }
  return teeth + `<path d="${pathC}" fill="none" stroke="${c.overlay}" stroke-width="${2 * sw}" stroke-linecap="round"/>` +
    `<circle cx="${(-Math.sin(kin.carrier) * g.R1).toFixed(3)}" cy="${(-Math.cos(kin.carrier) * g.R1).toFixed(3)}" r="${2 * sw}" fill="none" stroke="${c.overlay}" stroke-width="${sw}"/>` +
    contacts.map(([x, y]) => `<circle cx="${x.toFixed(3)}" cy="${y.toFixed(3)}" r="${3.5 * sw}" fill="${c.overlay}" stroke="#fff" stroke-width="${sw}"/>`).join('');
}

function renderSvg(g, kin, o, pathC, contacts) {
  const c = palette(o);
  const R = g.ring.rootRadius + 1.6 * g.m, sw = 0.04 * g.m, Rb = R - 0.6 * g.m;
  const deg = (r) => (-r * 180) / Math.PI;
  const [ox, oy] = rot(0, g.e, kin.carrier);
  const ringBody = `M${Rb} 0A${Rb} ${Rb} 0 1 0 ${-Rb} 0A${Rb} ${Rb} 0 1 0 ${Rb} 0Z`;
  const hub = Math.max(0.6 * g.m, g.pinion.rootRadius * 0.25);
  const mark = `<line x1="0" y1="0" x2="${(g.pinion.rootRadius * 0.8).toFixed(3)}" y2="0" stroke="${c.stroke}" stroke-width="${2 * sw}" stroke-linecap="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-R} ${-R} ${2 * R} ${2 * R}" width="100%" height="100%">` +
    `<rect x="${-R}" y="${-R}" width="${2 * R}" height="${2 * R}" fill="${c.background}"/>` +
    `<g class="ikona-ring" transform="rotate(${deg(kin.ringAbs).toFixed(4)})"><path d="${ringBody} ${outlineToPath(g.ring.outline)}" fill="${c.ring}" fill-rule="evenodd" stroke="${c.stroke}" stroke-width="${sw}"/>` +
    `<circle cx="0" cy="${-(R - 1.1 * g.m)}" r="${0.25 * g.m}" fill="${c.background}"/></g>` +
    `<g class="ikona-pinion" transform="translate(${ox.toFixed(4)} ${(-oy).toFixed(4)}) rotate(${deg(kin.pinionAbs).toFixed(4)})"><path d="${outlineToPath(g.pinion.outline)}" fill="${c.pinion}" stroke="${c.stroke}" stroke-width="${sw}"/>` +
    `<circle r="${hub}" fill="${c.background}" stroke="${c.stroke}" stroke-width="${sw}"/>${mark}</g>` +
    `<circle r="${0.15 * g.m}" fill="${c.stroke}"/><g class="ikona-overlay">${overlayMarkup(g, kin, o, pathC, contacts)}</g></svg>`;
}
