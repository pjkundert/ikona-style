// Valid parameter ranges for the demo / API: given (possibly inconsistent) options and the name of
// the option the user just changed, return consistent clamped values, the valid range of every
// parameter, and which values had to be clamped. Pure; unit-tested in test/constraints.test.mjs.
import { ratioFor } from './geometry.js';
import { PROFILE_CANDIDATES } from './tune.js';
import { computeDerivedPair, DERIVED_DEFAULTS, poseRuleEccentricity } from './derived.js';

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
/** Ranges that `npm run verify` / test/constraints.test.mjs exercise without interference. */
export const LIMITS = {
  ringTeeth: [8, 120],
  pinionMin: 6,
  // tooth difference d: derived 1..4 (test/derived.test.mjs), thin-clipped searched for 1..2, classic up to 3
  maxDifference: { derived: 4, 'thin-clipped': 2, classic: 3, default: 2 },
};
/** 'derived' centre offset range (x tooth module): +-0.05 m around the pose rule poseRuleEccentricity(d). Further
 *  out, the contact window theta = asin(tau/e) drifts; the low end is also checked against bottom-dead-centre
 *  tip clearance by building the pair (see constraints()). */
export function eccentricityRange(d) {
  const e0 = poseRuleEccentricity(d);
  return [+(e0 - 0.05).toFixed(3), +(e0 + 0.05).toFixed(3)];
}

export function constraints(opts = {}, changed = null) {
  const profile = opts.profile ?? 'derived', configuration = opts.configuration ?? 'fixed-ring';
  const clamped = [], v = {}, ranges = {};
  const kmax = LIMITS.maxDifference[profile] ?? LIMITS.maxDifference.default;
  const set = (k, val, lo, hi, step = 1) => {
    const c = clamp(val, lo, hi); ranges[k] = { min: lo, max: hi, step };
    if (Math.abs(c - val) > 1e-9) clamped.push(k); v[k] = c; return c;
  };
  let Z1 = Math.round(opts.ringTeeth ?? 20);
  let d = Math.round(opts.toothDifference ?? (opts.pinionTeeth != null ? Z1 - opts.pinionTeeth : 1));
  if (changed === 'pinionTeeth' && opts.pinionTeeth != null) d = Z1 - Math.round(opts.pinionTeeth);
  if (changed === 'ratio' && opts.ratio != null) {
    const dd = clamp(d, 1, kmax), r = opts.ratio;
    if (configuration === 'fixed-ring') Z1 = Math.round(r * dd) + dd;
    else if (configuration === 'fixed-pinion') Z1 = Math.round(r * dd);
    else Z1 = Math.round((r * dd) / (r - 1 || 1e-9));
  }
  const [zlo, zhi] = LIMITS.ringTeeth;
  Z1 = set('ringTeeth', Z1, Math.max(zlo, LIMITS.pinionMin + 1), zhi);
  d = set('toothDifference', d, 1, Math.min(kmax, Z1 - LIMITS.pinionMin));
  // Z2 < Z1, Z2 >= Z1 - kmax
  const Z2 = set('pinionTeeth', Z1 - d, Math.max(LIMITS.pinionMin, Z1 - ranges.toothDifference.max), Z1 - 1);
  if (changed === 'pinionTeeth' && opts.pinionTeeth != null && Math.round(opts.pinionTeeth) !== Z2) { if (!clamped.includes('pinionTeeth')) clamped.push('pinionTeeth'); }
  const { ratio, reversed } = ratioFor(Z1, Z2, configuration);
  const rr = (z1) => ratioFor(z1, z1 - d, configuration).ratio;
  const rlo = Math.min(rr(ranges.ringTeeth.min), rr(ranges.ringTeeth.max)), rhi = Math.max(rr(ranges.ringTeeth.min), rr(ranges.ringTeeth.max));
  ranges.ratio = { min: rlo, max: rhi, step: 'any' }; v.ratio = ratio; v.reversed = reversed;
  if (changed === 'ratio' && opts.ratio != null && Math.abs(opts.ratio - ratio) > 1e-9) clamped.push('ratio'); // snapped to integer teeth
  if (profile === 'derived') {
    let [lo, hi] = eccentricityRange(d);
    const builds = (ee) => { try { computeDerivedPair({ ringTeeth: Z1, pinionTeeth: Z2, eccentricity: ee, tipRadius: 0, toothSamples: 6, samples: 120 }); return true; } catch { return false; } };
    while (lo < hi && !builds(lo)) lo = +(lo + 0.005).toFixed(3); // bottom-dead-centre tip clearance
    const ev = set('eccentricity', opts.eccentricity ?? poseRuleEccentricity(d), lo, hi, 0.005);
    {
      // tip fillet (also the mating root fillet) must fit on the tip flat of both gears and in the root gap: 2 tipRadius <= 0.9 * narrower flat;
      // socket relief limited by root strength (<= 0.3 m); fillet starts tipMargin past end of contact (<= 0.1 m)
      let flat = 0.5;
      try { const g0 = computeDerivedPair({ ringTeeth: Z1, pinionTeeth: Z2, eccentricity: ev, tipRadius: 0, tipMargin: opts.tipMargin ?? DERIVED_DEFAULTS.tipMargin, toothSamples: 6, samples: 120, allowInvalid: true });
        flat = Math.min(g0.limits.tipFlatUnrounded1, g0.limits.tipFlatUnrounded2); } catch { /* keep fallback */ }
      let rmax = Math.max(0, Math.floor(0.45 * flat * 100) / 100);
      // the flank extension (tipMargin + tipRadius) narrows the tip, so confirm the bound with a build
      const fits = (r) => { try { computeDerivedPair({ ringTeeth: Z1, pinionTeeth: Z2, eccentricity: ev, tipRadius: r, tipMargin: opts.tipMargin ?? DERIVED_DEFAULTS.tipMargin, toothSamples: 6, samples: 120 }); return true; } catch { return false; } };
      while (rmax > 0 && !fits(rmax)) rmax = Math.round((rmax - 0.01) * 100) / 100;
      set('tipRadius', opts.tipRadius ?? DERIVED_DEFAULTS.tipRadius, 0, rmax, 0.01);
      set('tipMargin', opts.tipMargin ?? DERIVED_DEFAULTS.tipMargin, 0, 0.1, 0.005);
      set('wallClearance', opts.wallClearance ?? DERIVED_DEFAULTS.wallClearance, 0, 0.05, 0.005);
      set('socketRelief', opts.socketRelief ?? DERIVED_DEFAULTS.socketRelief, 0.02, 0.3, 0.01);
    }
  } else {
    let preset = PROFILE_CANDIDATES[profile] ?? {}; if (typeof preset === 'function') preset = preset(d);
    // ranges from a scan of 10/9, 20/19, 40/39 (d=1) and 30/28, 80/78 (d=2): every grid point
    // inside is interference-free (scripts in README "Parameter solver"); thin-clipped only
    if (profile === 'thin-clipped') {
      set('tipClip', opts.tipClip ?? preset.tipClip.pinion, 0.3, 0.9, 0.05);
      const [blo, bhi] = d <= 1 ? [0.5, 0.5] : [1, 6];
      set('spiralB', opts.spiralB ?? preset.spiralB, blo, bhi, 0.25);
    }
  }
  return { values: v, ranges, clamped, profile, configuration };
}

/** Map clamped constraint values to createIkonaGear / createGeometry options. */
export function constrainedOptions(c) {
  const o = { ringTeeth: c.values.ringTeeth, pinionTeeth: c.values.pinionTeeth, profile: c.profile, configuration: c.configuration };
  if (c.values.eccentricity != null) o.eccentricity = c.values.eccentricity;
  if (c.values.tipClip != null) o.tipClip = { pinion: c.values.tipClip, ring: c.values.tipClip };
  if (c.values.spiralB != null) o.spiralB = c.values.spiralB;
  for (const k of ['tipRadius', 'tipMargin', 'socketRelief', 'wallClearance']) if (c.values[k] != null) o[k] = c.values[k];
  return o;
}
