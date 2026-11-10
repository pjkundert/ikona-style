// Profile presets: 'derived' (default), the earlier short-tooth spiral-about-P profiles ('classic',
// 'thin-clipped'), and experimental taller teeth with flat clipped tips whose ring is the swept envelope of the pinion.
import { computeGearPair, resolveTeeth } from './geometry.js';
import { interferenceCheck } from './interference.js';
import { computeDerivedPair } from './derived.js';

// Clipped presets were the best of a parameter search (README "Contact ratio"). Lengths in modules.
export const PROFILE_CANDIDATES = {
  // Default: flanks derived from an analytic spiral path of contact (src/derived.js, README-derivation.org)
  derived: { generator: 'derived' },
  classic: { ringMethod: 'path' },
  // Thin pinion teeth (flanks shifted toward the tooth centre), thick ring teeth / narrow sockets,
  // taller spiral-conjugate flanks with flat clipped tips. Chosen by a search maximising strict
  // contact (gap <= 0.0002 m) with zero interference; depends on the tooth difference d.
  'thin-clipped': (d) => (d <= 1
    ? { ringMethod: 'path', topland: 0.05, toothThickness: 0.3, pressureAngle: 20, spiralB: 0.5, addendum: 0.7, tipClip: { pinion: 0.6, ring: 0.6 } }
    : { ringMethod: 'path', topland: 0.05, toothThickness: 0.46, pressureAngle: 38, spiralB: 6, addendum: 1.0, tipClip: { pinion: 0.9, ring: 0.9 } }),
  'clipped-A': { ringMethod: 'envelope', topland: 0, pressureAngle: 28, spiralB: 1.5, addendum: 0.9, tipClip: { pinion: 0.7, ring: 0.7 } },
  'clipped-B': { ringMethod: 'envelope', topland: 0, pressureAngle: 20, spiralB: 0.5, addendum: 0.7, tipClip: { pinion: 0.6, ring: 0.6 } },
  'clipped-C': { ringMethod: 'envelope', topland: 0, pressureAngle: 35, spiralB: 4, addendum: 0.9, tipClip: { pinion: 0.7, ring: 0.7 } },
};
const cache = new Map();
export const DEFAULT_PROFILE = 'derived';

/** Measured contact ratio per flank: mean number of pinion teeth on that flank within `tol`
 *  (x module) of the ring, over one mesh period; plus coverage (fraction of time >= 1 tooth). */
export function measureContact(g, { tol = 0.001, steps = 200 } = {}) {
  const r = interferenceCheck({ __geometry: g, contactTolerance: tol }, steps, (2 * Math.PI) / g.Z2);
  return { perFlank: r.measured.meanContacts, coverage: r.measured.coverage, maxPenetration: Math.max(0, -r.minRadialGap), tolerance: tol };
}

/**
 * profile: 'derived' (default), 'thin-clipped', 'classic', or another PROFILE_CANDIDATES name, or 'manual' (options as given).
 * Explicit options override the preset. Results are cached per option set.
 */
export function createGeometry(options = {}) {
  const profile = options.profile ?? DEFAULT_PROFILE;
  const key = JSON.stringify({ ...options, colors: undefined, speed: undefined, overlay: undefined, autoplay: undefined });
  if (cache.has(key)) return cache.get(key);
  let preset = profile === 'manual' ? {} : PROFILE_CANDIDATES[profile];
  if (typeof preset === 'function') { const { Z1, Z2 } = resolveTeeth(options); preset = preset(Z1 - Z2); }
  if (!preset) throw new Error(`unknown profile ${profile}`);
  const g = preset.generator === 'derived' ? computeDerivedPair(options) : computeGearPair({ ...preset, ...options });
  g.profile = { name: profile, ...preset };
  cache.set(key, g);
  return g;
}
