// 'derived' profile: tooth flanks DERIVED from an analytic path of contact (see README-derivation.org).
//
// Carrier frame: ring centre O1 = (0,0), pinion centre O2 = (0,e), pitch point P = (0,R1),
// R1 = e Z1/d, R2 = e Z2/d, so P - O2 = (0, R2). The path of contact is an Archimedes spiral about O2,
//   C_s(theta) = O2 + rho(theta) (s sin(theta), cos(theta)),  rho = a + b theta,  theta in [theta1, theta2],
// on both sides s = +-1 of top dead centre (mirror images). Willis (normal through P) gives the pinion
// rotation relative to the carrier in closed form up to one quadrature:
//   dphi/dtheta = -s [ 1 + b ( 1/(R2 sin theta) - cos theta/(rho sin theta) ) ],
// and the conjugate flanks are p = Rot(-phi)(C - O2) (pinion), q = Rot(-k phi) C (ring), k = Z2/Z1.
// In polar form the pinion flank is simply  r = rho(theta),  angle = pi/2 + s b F(theta) + const,
//   F(theta) = ln tan(theta/2)/R2 - int cos(t)/((a+bt) sin t) dt.
import { resolveTeeth, ratioFor } from './geometry.js';
import { contactsAt } from './contact.js';

const TAU = 2 * Math.PI;
/** Free parameters (tooth module units unless stated) and their defaults. */
export const DERIVED_DEFAULTS = {
  module: 1,           // tooth module m: reference radii r = Z m / 2
  // e: free; default = pose rule sqrt((d/2+rho0)^2+tau0^2) m, the tooth's mid-contact pose (rho0, tau0) in its socket
  slipWindow: [0.41, 0.87], // contact window as tangential slip tau = e sin(theta) (x m); theta_i = asin(tau_i m / e)
  tipHeight: 0.30,     // pinion tip (= path start rho(theta1)) above the pinion reference radius r2
  workingDepth: 1.14,  // rho(theta1) - rho(theta2): radial extent of the path about O2 (sets b)
  thickness: 0.5,      // pinion tooth thickness / pitch at the mid-flank radius (sets the phase constant)
  tipRadius: 0.12,     // tip-edge fillet radius (pinion and ring)
  tipMargin: 0.02,     // exact flank continued this far past the end of contact before the fillet starts
  rootFillet: null,    // root fillet radius; null = the mating gear's tip radius (tipRadius, shared)
  wallClearance: 0.02, // radial wall starts where the mating tip's swept envelope is this far from the wall line
  baseBlend: 0.1,      // radius of the short tangent blend from the flank (below last contact) into the radial root wall
  socketRelief: 0.08,  // root circle this much deeper than the deepest reach of the mating tip
  samples: 240,        // path samples per flank
};
/** Mid-contact pose of a pinion tooth relative to its ring socket (x m): rho0 deeper, tau0 sideways. */
export const POSE = [0.256, 0.64];
export const poseRuleEccentricity = (d) => Math.hypot(d / 2 + POSE[0], POSE[1]);

/** Path, timing and conjugate flanks for side s = +1 (right of TDC); everything in absolute units. */
export function derivePath(Z1, Z2, m, e, o = {}) {
  const P = { ...DERIVED_DEFAULTS, ...o }, d = Z1 - Z2, k = Z2 / Z1;
  const R1 = (e * Z1) / d, R2 = (e * Z2) / d, r2 = (Z2 * m) / 2;
  const th1 = Math.asin(Math.min(1, (P.slipWindow[0] * m) / e)), th2req = Math.asin(Math.min(1, (P.slipWindow[1] * m) / e));
  const b = (-P.workingDepth * m) / (th2req - th1), a = r2 + P.tipHeight * m - b * th1;
  // undercut / curvature-reversal limit: dBeta/dTheta = b (1/(R2 sin) - cos/(rho sin)) changes sign where rho = R2 cos(theta)
  let thU = null; for (let t = th1; t < Math.PI / 2; t += 1e-4) if (a + b * t >= R2 * Math.cos(t)) { thU = t; break; }
  let th2 = thU !== null ? Math.min(th2req, thU - 0.02) : th2req;
  // the exact flanks are continued past the window by ext = (tipMargin + tipRadius) m so the tip fillet
  // starts beyond the end of contact: pinion past theta1 (rho grows by ext), ring past theta2 (|C| shrinks by ext)
  const ext = ((P.tipMargin ?? 0) + (P.tipRadius ?? 0)) * m;
  const Cabs = (t) => Math.hypot((a + b * t) * Math.sin(t), e + (a + b * t) * Math.cos(t));
  const x1 = Math.min(th1 * 0.8, ext / Math.abs(b));
  const tMax = thU !== null ? thU - 0.005 : Math.PI / 2 - 0.01;
  // the ring's extension must fit before the undercut limit: pull the window end in if needed
  while (th2 > th1 + 0.05 && Cabs(th2) - Cabs(tMax) < ext) th2 -= 1e-4;
  let tEnd = th2; const target = Cabs(th2) - ext;
  while (tEnd < tMax && Cabs(tEnd) > target) tEnd += 1e-4;
  const tA = th1 - x1, tB = Math.max(th2, tEnd);
  const N = P.samples, pts = [];
  const f = (tt) => -(1 + b * (1 / (R2 * Math.sin(tt)) - Math.cos(tt) / ((a + b * tt) * Math.sin(tt))));
  let phi = 0, tp = tA;
  for (let i = 0; i <= N; i++) {
    const t = tA + ((tB - tA) * i) / N, rho = a + b * t;
    if (i) { phi += 0.5 * (f(t) + f(tp)) * (t - tp); } // trapezoid on dphi/dtheta (s = +1)
    tp = t;
    const C = [rho * Math.sin(t), e + rho * Math.cos(t)];
    pts.push({ theta: t, rho, C, phi, inWindow: t >= th1 - 1e-12 && t <= th2 + 1e-12 });
  }
  return { d, k, R1, R2, r2, r1: (Z1 * m) / 2, a, b, th1, th2, th2req, thU, tA, tB, pts, params: P };
}

const rot = ([x, y], t) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
const ang = ([x, y]) => Math.atan2(y, x);

export function computeDerivedPair(options = {}) {
  if (options.tipRadius != null) return buildDerivedPair(options);
  // default tip radius: largest of 0.12, 0.10, ... 0 that fits on both tip flats (small Z1 / d = 1 have narrow ring tips)
  for (let r = DERIVED_DEFAULTS.tipRadius; ; r = Math.max(0, Math.round((r - 0.02) * 100) / 100)) {
    try { return buildDerivedPair({ ...options, tipRadius: r }); } catch (err) { if (r <= 0 || !/tipRadius/.test(err.message)) throw err; }
  }
}
function buildDerivedPair(options) {
  const { Z1, Z2 } = resolveTeeth(options);
  const m = options.module ?? 1, d = Z1 - Z2;
  const e = (options.eccentricity ?? poseRuleEccentricity(d)) * m;
  const D = derivePath(Z1, Z2, m, e, options), { k, pts } = D, P = D.params;
  const p2 = TAU / Z2, p1 = TAU / Z1, relief = (P.socketRelief ?? 0.08) * m, rr = (P.tipRadius ?? 0) * m;
  // conjugate flanks (phase constant c0 still free): pinion p = Rot(-(phi+c0))(C-O2), ring q = Rot(-k(phi+c0)) C
  const pin0 = pts.map((q) => rot([q.C[0], q.C[1] - e], -q.phi)), ring0 = pts.map((q) => rot(q.C, -k * q.phi));
  // the s=+1 contact is on the pinion flank facing TDC (counter-clockwise side of a tooth right of TDC):
  // choose c0 so that this flank sits thickness*pitch/2 counter-clockwise of a tooth axis at the mid-flank radius
  const win = pts.map((q, i) => (q.inWindow ? i : -1)).filter((i) => i >= 0), mid = pin0[win[Math.floor(win.length / 2)]], half2 = (P.thickness * p2) / 2;
  let c0 = ang(mid) - (Math.PI / 2 + half2); c0 -= Math.round(c0 / p2) * p2;
  const pinF = pin0.map((q) => rot(q, -c0)), ringF = ring0.map((q) => rot(q, -k * c0));
  // polar flank tables relative to the nearest tooth axis / socket axis
  const rel = (q, axis0, pitch) => { let a = ang(q) - axis0; a -= Math.round(a / pitch) * pitch; return a; };
  // pinion flank: window + extension past theta1 (its tip end); ring flank: window + extension past theta2
  const pinPolar = pinF.map((q, i) => ({ r: Math.hypot(...q), a: rel(q, Math.PI / 2, p2), t: pts[i].theta })).filter((q) => q.t <= D.th2 + 1e-12);
  const ringPolar = ringF.map((q, i) => ({ r: Math.hypot(...q), a: rel(q, Math.PI / 2 + p1 / 2, p1), t: pts[i].theta })).filter((q) => q.t >= D.th1 - 1e-12);
  const rt2 = Math.max(...pinPolar.map((q) => q.r)), rL2 = Math.min(...pinPolar.map((q) => q.r));
  const rt1 = Math.min(...ringPolar.map((q) => q.r)), rL1 = Math.max(...ringPolar.map((q) => q.r));
  const rt2t = rt2, rt1t = rt1;
  // socket relief: each root circle sits socketRelief deeper than the deepest reach of the mating tip
  // (pinion tip reaches rt2 + e from O1 at TDC; ring tip comes to rt1 - e from O2 at TDC)
  const rf2 = rt1t - e - relief, rf1 = rt2t + e + relief;
  const wp = pts.filter((q) => q.inWindow);
  const limits = {
    minEccentricity: rt2t - rt1t,                         // bottom dead centre: pinion tip rt2 - e must pass under ring tip rt1
    bdcClearance: rt1t - (rt2t - e),                      // radial gap pinion tip / ring tip at bottom dead centre
    tdcRootClearance: relief,                             // tip-to-root gap at top dead centre (both gears)
    undercutTheta: D.thU, windowTheta: [D.th1, D.th2], windowClipped: D.th2 < D.th2req - 1e-9, flankExtension: [D.tA, D.tB],
    contactRatioPath: Math.abs(wp[wp.length - 1].phi - wp[0].phi) / p2, // per flank: pinion rotation over the window / pitch
  };
  // pinion flank must be monotone in r and stay inside its half pitch; ring tooth must fit its pitch
  const sortR = (A) => [...A].sort((u, v) => u.r - v.r);
  const pinS = sortR(pinPolar), ringS = sortR(ringPolar);
  const bad = [];
  if (pinS.some((q) => q.a <= 0 || q.a >= p2 / 2)) bad.push('pinion flank leaves its half pitch (tooth too thick/thin)');
  if (rf2 >= rL2) bad.push('pinion root circle above flank end');
  if (limits.bdcClearance <= 0) bad.push(`teeth collide at bottom dead centre: need e >= ${(limits.minEccentricity / m).toFixed(3)} m`);
  // pinion tooth (axis pi/2): root arc, radial wall, right flank (mirror), tip flat, left flank, wall, root arc
  const n = options.toothSamples ?? 40;
  const arc = (r, a0, a1, list, nn = n) => { for (let i = 0; i <= nn; i++) list.push([r, a0 + ((a1 - a0) * i) / nn]); };
  // circular tip fillet of radius rr tangent to the flank and the tip circle (tooth-local x = r sin a, y = r cos a).
  // flank: [{r, a}] with a > 0, ordered root -> tip; inward = ring (tip is the smallest radius).
  const roundTip = (flank, rt, inward) => {
    const xy = flank.map((q) => [q.r * Math.sin(q.a), q.r * Math.cos(q.a)]);
    const aTip = flank[flank.length - 1].a;
    if (!(rr > 0)) return { flank, gamma: aTip, flat: 2 * rt * aTip, filletStartR: rt };
    const rc = inward ? rt + rr : rt - rr;
    const dist = (cx, cy) => { let best = Infinity, at = 0; for (let i = 1; i < xy.length; i++) {
      const [ax, ay] = xy[i - 1], [bx, by] = xy[i], vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy;
      const t = Math.max(0, Math.min(1, ((cx - ax) * vx + (cy - ay) * vy) / (L2 || 1))), dx = ax + t * vx - cx, dy = ay + t * vy - cy, dd = Math.hypot(dx, dy);
      if (dd < best) { best = dd; at = i - 1 + t; } } return [best, at]; };
    let gamma = null, at = 0;
    for (let g = 0; g <= aTip; g += aTip / 400) { const [dd, i] = dist(rc * Math.sin(g), rc * Math.cos(g)); if (dd <= rr) { gamma = g; at = i; break; } }
    if (gamma !== null && gamma > 0) { let lo = Math.max(0, gamma - aTip / 400), hi = gamma; // bisect to exact tangency
      for (let it = 0; it < 40; it++) { const mid = (lo + hi) / 2; if (dist(rc * Math.sin(mid), rc * Math.cos(mid))[0] <= rr) hi = mid; else lo = mid; }
      gamma = hi; at = dist(rc * Math.sin(hi), rc * Math.cos(hi))[1]; }
    if (gamma === null || gamma <= 1e-6) return null;  // fillet does not fit on the tip flat
    const cx = rc * Math.sin(gamma), cy = rc * Math.cos(gamma), i0 = Math.floor(at), tt = at - i0;
    const T1 = [xy[i0][0] + tt * (xy[i0 + 1][0] - xy[i0][0]), xy[i0][1] + tt * (xy[i0 + 1][1] - xy[i0][1])];
    const T2 = [rt * Math.sin(gamma), rt * Math.cos(gamma)];
    let a1 = Math.atan2(T1[1] - cy, T1[0] - cx), a2 = Math.atan2(T2[1] - cy, T2[0] - cx);
    while (a2 - a1 > Math.PI) a2 -= TAU; while (a1 - a2 > Math.PI) a2 += TAU;
    const kept = flank.slice(0, i0 + 1), arcPts = [];
    for (let j = 0; j <= 24; j++) { const t = a1 + ((a2 - a1) * j) / 24, x = cx + rr * Math.cos(t), y = cy + rr * Math.sin(t); arcPts.push({ r: Math.hypot(x, y), a: Math.atan2(x, y) }); }
    return { flank: [...kept, ...arcPts], gamma, flat: 2 * rt * gamma, filletStartR: Math.hypot(...T1) };
  };

  // Root: below the lowest contact point A the flank turns, through a short circular blend of radius bb tangent
  // to the flank at A, into a straight RADIAL wall (no undercut, no lean), which meets the root circle with a
  // tangent fillet of radius q. flank: [{r, a}] root -> tip, a > 0 (tooth axis a = 0, gap centre gapA);
  // outward: the gap lies at r > rf (pinion; the wall runs toward smaller r), else ring (wall runs outward).
  const rootBlend = (flank, rf, outward, gapA, q, bb, env = null, cw = 0) => {
    const xy = flank.map((p) => [p.r * Math.sin(p.a), p.r * Math.cos(p.a)]), A = xy[0];
    let j = 1; while (j < xy.length - 1 && Math.hypot(xy[j][0] - A[0], xy[j][1] - A[1]) < 0.01 * m) j++;
    const tl = Math.hypot(A[0] - xy[j][0], A[1] - xy[j][1]), t0 = [(A[0] - xy[j][0]) / tl, (A[1] - xy[j][1]) / tl]; // heading away from the flank
    const sg = outward ? -1 : 1;                                   // radial direction of the wall (toward the root)
    const cross = (u, v) => u[0] * v[1] - u[1] * v[0];
    // wall: radial line at angle aW; blend circle centre C = A + bb*n (n = normal of t0 on the turning side),
    // tangent to the wall: |cross(C, w)| = bb with w = (sin aW, cos aW). Search the turning side giving a wall
    // tangent point E beyond A (along the wall direction) with the arc's end tangent = sg*w.
    let best = null;
    for (const side of [1, -1]) {
      const n = [-t0[1] * side, t0[0] * side], C = [A[0] + bb * n[0], A[1] + bb * n[1]], Cr = Math.hypot(...C), aC = Math.atan2(C[0], C[1]);
      if (bb >= Cr) continue;
      for (const pm of [1, -1]) {
        const aW = aC + pm * Math.asin(bb / Cr), w = [Math.sin(aW), Math.cos(aW)], tE = C[0] * w[0] + C[1] * w[1], E = [tE * w[0], tE * w[1]];
        // arc from A to E around C in rotation direction "side"; end tangent must be sg*w
        const tanE = [-(E[1] - C[1]) * side / bb, (E[0] - C[0]) * side / bb];
        if (tanE[0] * sg * w[0] + tanE[1] * sg * w[1] < 0.999) continue;
        let b0 = Math.atan2(A[1] - C[1], A[0] - C[0]), b1 = Math.atan2(E[1] - C[1], E[0] - C[0]), sweep = (b1 - b0) * side; sweep -= Math.floor(sweep / TAU) * TAU;
        if (!best || sweep < best.sweep) best = { C, aW, E, b0, sweep, side };
      }
    }
    if (!best || best.sweep > Math.PI / 2) return null;
    const { C, E, b0, sweep, side } = best; let aW = best.aW;
    let rE = Math.hypot(...E), bez = null, wallTopGap = null;
    if (env) {
      // the radial wall starts where the mating tip's swept envelope (smallest angle env(r) it reaches) is at least
      // cw from the wall line, all the way down to the root. Between the last contact point A and that start E' a
      // G1 cubic turns the flank tangent into the radial direction; the wall angle is chosen so this transition
      // turns gently (lateral offset ~ drop * sin(turn) / 2) instead of with the short blend.
      const rA = Math.hypot(...A), aA = Math.atan2(A[0], A[1]), dr = 0.002 * m;
      const uA = [sg * Math.sin(aA), sg * Math.cos(aA)], sinD = Math.abs(cross(t0, uA));
      const startFor = (aw) => { let suffix = Infinity, rS = null;
        for (let r = rf; outward ? r <= rA : r >= rA; r += outward ? dr : -dr) { suffix = Math.min(suffix, (env(r) - aw) * r); if (suffix >= cw) rS = r; else break; }
        return rS; };
      let aw = aW, rS = startFor(aw);
      const natOK = rS !== null && (outward ? rS >= rE : rS <= rE); // the short arc blend already clears: keep it
      if (!natOK) {
        for (let it = 0; it < 12 && rS !== null; it++) { const next = aA + (Math.abs(rA - rS) * sinD) / 2 / rA, rN = startFor(next); if (rN === null) break; aw = next; rS = rN; }
        if (rS === null) return null;                               // clearance not achievable
        const build = (aw0, rS0) => {
          const Ep = [rS0 * Math.sin(aw0), rS0 * Math.cos(aw0)], u = [sg * Math.sin(aw0), sg * Math.cos(aw0)], nw = [Math.cos(aw0), -Math.sin(aw0)];
          const L = Math.hypot(Ep[0] - A[0], Ep[1] - A[1]), xA = A[0] * nw[0] + A[1] * nw[1], t0x = t0[0] * nw[0] + t0[1] * nw[1];
          const lam = t0x > 1e-9 ? Math.min(L / 3, -xA / t0x) : L / 3, mu = L / 3;
          const P1 = [A[0] + lam * t0[0], A[1] + lam * t0[1]], P2 = [Ep[0] - mu * u[0], Ep[1] - mu * u[1]], pts = [];
          for (let i = 0; i < 40; i++) { const t = i / 40, w = 1 - t; const B = (k) => w ** 3 * Ep[k] + 3 * w * w * t * P2[k] + 3 * w * t * t * P1[k] + t ** 3 * A[k]; pts.push([B(0), B(1)]); }
          let gmin = Infinity; for (const [x, y] of pts) { const r = Math.hypot(x, y); if (Math.abs(r - rA) > 0.01 * m) gmin = Math.min(gmin, (env(r) - Math.atan2(x, y)) * r); }
          return { pts, gmin };
        };
        // the transition itself must stay outside the swept envelope: pull the wall toward the tooth until it does
        let T = build(aw, rS);
        for (let it = 0; it < 40 && T.gmin < 0; it++) { aw = aA + 0.92 * (aw - aA); rS = startFor(aw); if (rS === null) return null; T = build(aw, rS); }
        if (T.gmin < -1e-4 * m) return null;
        aW = aw; rE = rS; bez = T.pts;
      }
      let g = Infinity; for (let r = rE; outward ? r >= rf : r <= rf; r += outward ? -dr : dr) g = Math.min(g, (env(r) - aW) * r); wallTopGap = g;
    }
    if (aW <= 0 || aW >= gapA) return null;
    // root fillet: centre on r = rf +- q, tangent to the radial wall on the gap side (angle aW + asin(q/rc))
    const rc = outward ? rf + q : rf - q, aF = aW + Math.asin(q / rc);
    if (!(aF < gapA)) return null;                                  // fillet does not fit in the gap
    const F = [rc * Math.sin(aF), rc * Math.cos(aF)], tW = F[0] * Math.sin(aW) + F[1] * Math.cos(aW); // wall tangent point radius
    const T2 = [rf * Math.sin(aF), rf * Math.cos(aF)];
    if (outward ? tW >= rE : tW <= rE) return null;                // no room for the wall
    const pol = ([x, y]) => ({ r: Math.hypot(x, y), a: Math.atan2(x, y) });
    const out = [], na = Math.max(4, Math.round(n / 3));
    for (let i = 0; i <= na; i++) out.push({ r: rf, a: gapA + ((aF - gapA) * i) / na });           // root circle
    let f0 = Math.atan2(T2[1] - F[1], T2[0] - F[0]), f1 = Math.atan2(Math.cos(aW) * tW - F[1], Math.sin(aW) * tW - F[0]);
    while (f1 - f0 > Math.PI) f1 -= TAU; while (f0 - f1 > Math.PI) f1 += TAU;
    for (let i = 1; i <= 24; i++) { const t = f0 + ((f1 - f0) * i) / 24; out.push(pol([F[0] + q * Math.cos(t), F[1] + q * Math.sin(t)])); } // fillet
    const nw = Math.max(2, Math.ceil(Math.abs(rE - tW) / (0.02 * m)));
    for (let i = 1; i < nw; i++) out.push({ r: tW + ((rE - tW) * i) / nw, a: aW });                 // straight radial wall
    if (bez) for (const pt of bez) out.push(pol(pt));                                                 // G1 transition E' -> A
    else for (let i = 24; i >= 1; i--) { const t = b0 + (side * sweep * i) / 24; out.push(pol([C[0] + bb * Math.cos(t), C[1] + bb * Math.sin(t)])); } // blend E -> A
    return { root: out, cut: 0, wallAngle: aW, wall: [tW, rE], blendTurnDeg: (sweep * 180) / Math.PI, transition: bez ? 'cubic' : 'arc', wallGap: wallTopGap };
  };
  const pinR = roundTip(pinS, rt2t, false);
  const ringFl = [...ringS].sort((u, v) => v.r - u.r).map((q) => ({ r: q.r, a: -q.a })); // root (large r) -> tip, a > 0
  const ringR = roundTip(ringFl, rt1t, true);
  if (!pinR) bad.push('tipRadius does not fit on the pinion tip flat');
  if (!ringR) bad.push('tipRadius does not fit on the ring tip flat');
  if (!pinR || !ringR) { if (!options.allowInvalid) throw new Error(`derived profile invalid for ${Z1}/${Z2}: ${bad.join('; ')}`); }
  const PR = pinR ?? { flank: pinS, gamma: pinS[pinS.length - 1].a, flat: 0 }, RR = ringR ?? { flank: ringFl, gamma: ringFl[ringFl.length - 1].a, flat: 0 };
  // fillet must start beyond the end of contact (window end radius on each gear)
  const pinContactEnd = Math.max(...pinPolar.filter((q) => q.t >= D.th1 - 1e-12).map((q) => q.r));
  const ringContactEnd = Math.min(...ringPolar.filter((q) => q.t <= D.th2 + 1e-12).map((q) => q.r));
  Object.assign(limits, { tipFlat2: PR.flat / m, tipFlat1: RR.flat / m, tipFlatUnrounded2: (2 * rt2t * pinS[pinS.length - 1].a) / m, tipFlatUnrounded1: (2 * rt1t * ringFl[ringFl.length - 1].a) / m,
    filletStartBeyondContact2: pinR ? (pinR.filletStartR - pinContactEnd) / m : null, filletStartBeyondContact1: ringR ? (ringContactEnd - ringR.filletStartR) / m : null });
  // pinion tooth (axis pi/2): root arc, wall, right flank (mirror), rounded tip, left flank, wall, root arc
  const qf = (P.rootFillet ?? P.tipRadius ?? 0) * m, bb = (P.baseBlend ?? 0.1) * m; // root fillet = mating tip radius
  // swept envelope of each mating tip in the other gear's tooth frame (one pinion tooth period, folded onto the
  // tooth lattice): env(r) = smallest angle from the own tooth axis that the mating tip reaches at radius r
  // envelope distance is angular (r * delta a); target 15% more so the true (perpendicular) clearance meets wallClearance
  const cw = 1.15 * (P.wallClearance ?? 0.02) * m;
  const tipPts = (F, gamma, rt) => { const half = [...F, { r: rt, a: gamma * 0.5 }, { r: rt, a: 0 }], out = [];
    for (let i = 0; i < half.length; i++) { out.push(half[i]); if (i + 1 < half.length) { const A0 = half[i], B0 = half[i + 1];
      const xa = [A0.r * Math.sin(A0.a), A0.r * Math.cos(A0.a)], xb = [B0.r * Math.sin(B0.a), B0.r * Math.cos(B0.a)], L = Math.hypot(xb[0] - xa[0], xb[1] - xa[1]), k = Math.ceil(L / (0.004 * m));
      for (let j = 1; j < k; j++) { const x = xa[0] + ((xb[0] - xa[0]) * j) / k, y = xa[1] + ((xb[1] - xa[1]) * j) / k; out.push({ r: Math.hypot(x, y), a: Math.atan2(x, y) }); } } }
    const res = out.flatMap((q) => [q, { r: q.r, a: -q.a }]); res.rMid = (F[0].r + rt) / 2; res.half = Math.abs(rt - F[0].r) / 2; res.rt = rt; return res; };
  const envelope = (tpl0, Zm, axisM, toOwn, axisO, pitchO, r0, r1) => {
    const tpl = tpl0.filter((q) => Math.abs(q.r - tpl0.rt) <= Math.abs(r1 - r0) + 0.3 * m); tpl.rMid = tpl0.rMid; tpl.half = tpl0.half;
    const dr = 0.002 * m, nb = Math.ceil(Math.abs(r1 - r0) / dr) + 1, lo = Math.min(r0, r1), env = new Float64Array(nb).fill(Infinity), steps = 120, wAng = D.th2 + 0.35;
    for (let st = 0; st < steps; st++) { const phi = (p2 * st) / steps, psi = (phi * Z2) / Z1;
      for (let j = 0; j < Zm; j++) { const ax = axisM + (j * TAU) / Zm;
        const [cx, cy] = toOwn([tpl.rMid * Math.cos(ax), tpl.rMid * Math.sin(ax)], phi, psi), rc = Math.hypot(cx, cy); // tooth centre: skip teeth far from the band
        if (rc < lo - tpl.half - 0.2 * m || rc > lo + Math.abs(r1 - r0) + tpl.half + 0.2 * m || Math.abs(Math.atan2(cx, cy)) > wAng) continue;
        for (const q of tpl) { const t = ax + q.a, [x, y] = toOwn([q.r * Math.cos(t), q.r * Math.sin(t)], phi, psi), r = Math.hypot(x, y), b = Math.round((r - lo) / dr);
          if (b < 0 || b >= nb) continue; let a = Math.atan2(y, x) - axisO; a -= Math.round(a / pitchO) * pitchO; a = Math.abs(a); if (a < env[b]) env[b] = a; } } }
    return (r) => { const b = Math.round((r - lo) / dr); let v = Infinity; for (let k = b - 1; k <= b + 1; k++) if (k >= 0 && k < nb) v = Math.min(v, env[k]); return v; };
  };
  const R2 = (p, t) => [p[0] * Math.cos(t) - p[1] * Math.sin(t), p[0] * Math.sin(t) + p[1] * Math.cos(t)];
  const ringToPin = (Q, phi, psi) => { const c = R2(Q, psi); return R2([c[0], c[1] - e], -phi); };
  const pinToRing = (p, phi, psi) => { const c = R2(p, phi); return R2([c[0], c[1] + e], -psi); };
  const useEnv = cw > 0;
  const envPin = useEnv ? envelope(tipPts(RR.flank, RR.gamma, rt1t), Z1, Math.PI / 2 + p1 / 2, ringToPin, Math.PI / 2, p2, rf2 - 0.05 * m, pinS[0].r + 0.05 * m) : null;
  const envRing = useEnv ? envelope(tipPts(PR.flank, PR.gamma, rt2t), Z2, Math.PI / 2, pinToRing, Math.PI / 2 + p1 / 2, p1, ringFl[0].r - 0.05 * m, rf1 + 0.05 * m) : null;
  const pinB = rootBlend(PR.flank, rf2, true, p2 / 2, qf, bb, envPin, cw), ringB = rootBlend(RR.flank, rf1, false, p1 / 2, qf, bb, envRing, cw);
  if (!pinB) bad.push('root fillet / radial wall does not fit in the pinion tooth gap'); if (!ringB) bad.push('root fillet / radial wall does not fit in the ring socket');
  limits.wallClearance = { pinion: pinB?.wallGap != null ? pinB.wallGap / m : null, ring: ringB?.wallGap != null ? ringB.wallGap / m : null }; // angular envelope gap (target 1.15 x wallClearance)
  limits.rootWall = { pinion: pinB && { transition: pinB.transition, wallFrom: pinB.wall[1] / m, wallTo: pinB.wall[0] / m, length: Math.abs(pinB.wall[1] - pinB.wall[0]) / m, blendTurnDeg: pinB.blendTurnDeg },
    ring: ringB && { transition: ringB.transition, wallFrom: ringB.wall[1] / m, wallTo: ringB.wall[0] / m, length: Math.abs(ringB.wall[1] - ringB.wall[0]) / m, blendTurnDeg: ringB.blendTurnDeg } };
  if (bad.length && !options.allowInvalid) throw new Error(`derived profile invalid for ${Z1}/${Z2}: ${bad.join('; ')}`);
  const half = (B, F) => [...(B ? B.root : []), ...F.slice(B ? B.cut : 0)]; // gap centre -> root -> flank -> tip
  // pinion tooth (axis pi/2): left half mirrored (a < 0), rounded tip, right half
  const H2 = half(pinB, PR.flank), tooth2 = [];
  for (const q of H2) tooth2.push([q.r, -q.a]);
  arc(rt2t, -PR.gamma, PR.gamma, tooth2, Math.max(6, Math.round(n / 2)));
  for (const q of [...H2].reverse()) tooth2.push([q.r, q.a]);
  if (ringS.some((q) => q.a >= 0 || q.a <= -p1 / 2)) bad.push('ring flank leaves its half pitch');
  const H1 = half(ringB, RR.flank), tooth1 = [];
  for (const q of H1) tooth1.push([q.r, -q.a]);
  arc(rt1t, -RR.gamma, RR.gamma, tooth1, Math.max(6, Math.round(n / 2)));
  for (const q of [...H1].reverse()) tooth1.push([q.r, q.a]);
  const place = (T0, Z, axis0) => { // per-tooth template without duplicate vertices (keeps samplesPerTooth uniform)
    const T = []; for (const q of T0) { const L = T[T.length - 1]; if (!L || Math.abs(q[0] - L[0]) + Math.abs(q[1] - L[1]) * q[0] > 1e-9 * (q[0] + 1)) T.push(q); }
    if (Math.abs(T[T.length - 1][0] - T[0][0]) < 1e-9 * (T[0][0] + 1) && Math.abs(T[T.length - 1][1] - T[0][1] - TAU / Z) < 1e-9) T.pop();
    place.n = T.length; const out = []; for (let j = 0; j < Z; j++) for (const [r, a] of T) { const t = axis0 + j * (TAU / Z) + a; out.push([r * Math.cos(t), r * Math.sin(t)]); } return out; };
  const g = {
    Z1, Z2, d, m, e, R1: D.R1, R2: D.R2, configuration: options.configuration ?? 'fixed-ring', ...ratioFor(Z1, Z2, options.configuration ?? 'fixed-ring'),
    pathModel: 'derived', pitchPoint: [0, D.R1], derivation: { a: D.a, b: D.b, theta1: D.th1, theta2: D.th2, rt2: rt2t, rf2, rt1: rt1t, rf1, c0, tipRadius: P.tipRadius, tipMargin: P.tipMargin, socketRelief: P.socketRelief, rootFillet: qf / m, baseBlend: P.baseBlend, wallClearance: P.wallClearance, contactEnd2: pinS[0].r, contactEnd1: ringFl[0].r }, limits, errors: bad,
    pathOfContact: [], contactRatio: limits.contactRatioPath, mirrorPhase: 0,
    pathPoints: pts.filter((q) => q.inWindow).map((q) => q.C),
    pinion: { center: [0, e], outline: place(tooth2, Z2, Math.PI / 2), samplesPerTooth: place.n, centreAngle: Math.PI / 2, tipRadius: rt2t, rootRadius: rf2, tipR: rt2t },
    ring: { center: [0, 0], outline: place(tooth1, Z1, Math.PI / 2 + p1 / 2), tipRadius: rt1t, rootRadius: rf1, tipR: rt1t },
  };
  if (bad.length && !options.allowInvalid) throw new Error(`derived profile invalid for ${Z1}/${Z2}: ${bad.join('; ')}`);
  g.contactsAt = (phi, tol = 0.002 * m, ringOffset = 0) => contactsAt(g, phi, tol, ringOffset);
  return g;
}
