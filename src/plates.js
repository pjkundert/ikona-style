// Phased multi-plate reducers (pure; Node or browser).
//
// N pinion plates share one ring.  Plate k orbits at phase alpha_k = 2 pi k / N; parallel cranks (or the
// output pins) keep every plate at the same orientation, so each plate's teeth must be clocked to suit its
// orbit phase.  In plate k's own carrier frame the ring sits off its meshing phase by
//
//   ringOffset_k = -(d alpha_k + Z2 beta_k) / Z1                                  (rad)
//
// where beta_k is the extra rotation of plate k's teeth relative to plate 0 (relative to the crank holes).
// The plate meshes iff ringOffset_k is a whole number of ring pitches 2 pi / Z1, ie.
//
//   Z2 beta_k / 2 pi + d k / N  =  0   (mod 1)                                     (pinion pitches)
//
// - N | d: identical plates, assembled identically (beta_k = 0).
// - else, identical plates assembled rotated by beta_k = 2 pi q k / N work when N | (d + q Z2) for some
//   integer q (possible iff gcd(Z2, N) | d), provided the crank/pin pattern repeats every 2 pi / N (N | M).
// - otherwise each plate is a different part, teeth clocked by clockPitches[k] pinion pitches.
//
// Whatever the clocking, plate k's mesh runs Z1 k / N (mod 1) tooth periods off plate 0's: when N does not
// divide Z1 the plates' meshes are staggered, smoothing torque and mesh stiffness.  See README-servo.org.
const TAU = 2 * Math.PI;
const frac = (x) => ((x % 1) + 1) % 1;
const near = (x, eps = 1e-9) => Math.abs(x - Math.round(x)) < eps;

/** Ring offset (rad) of plate k's mesh in its own carrier frame; valid iff a multiple of 2 pi / Z1. */
export function plateRingOffset(Z1, Z2, k, N, beta = 0) {
  return -((Z1 - Z2) * ((TAU * k) / N) + Z2 * beta) / Z1;
}

/**
 * Layout of N phased plates on M cranks: orbit phases, tooth clocking, whether identical plates can be used
 * (and how each is rotated at assembly), mesh stagger, and the shaking couple of the chosen widths.
 *   widths: relative plate widths (masses); default 1 each.  [1, 2, 1] with N = 2 phases [0, 180, 0] is the
 *   fully balanced "A-2B-A" stack: pass phases explicitly via `phase` (in units of 2 pi / N per plate).
 */
export function plateLayout({ ringTeeth, pinionTeeth, plates = 2, cranks = 6, phase = null, widths = null } = {}) {
  const Z1 = ringTeeth, Z2 = pinionTeeth, d = Z1 - Z2, N = plates;
  if (!(Z2 < Z1) || N < 1) throw new Error('plateLayout: need Z2 < Z1 and plates >= 1');
  const ks = phase ?? [...Array(N).keys()];                // orbit phase index of each plate
  const w = widths ?? ks.map(() => 1);
  const clockPitches = ks.map((k) => frac((-d * k) / N));
  let q = null;
  for (let qq = 0; qq < N; qq++) if ((d + qq * Z2) % N === 0) { q = qq; break; }
  const rotatable = q === 0 || (q !== null && cranks % N === 0);
  const identical = rotatable ? { q, rotateDeg: ks.map((k) => ((360 * q * k) / N) % 360) } : null;
  const beta = ks.map((k, i) => (identical ? (TAU * q * k) / N : (clockPitches[i] * TAU) / Z2));
  const ringOffsetPitches = ks.map((k, i) => (plateRingOffset(Z1, Z2, k, N, beta[i]) * Z1) / TAU);
  // shaking force / couple of the orbiting plates (per unit m e w^2), plates stacked at z = 0, 1, 2, ...
  let fx = 0, fy = 0, mx = 0, my = 0;
  ks.forEach((k, i) => { const a = (TAU * k) / N; fx += w[i] * Math.cos(a); fy += w[i] * Math.sin(a); mx += i * w[i] * Math.cos(a); my += i * w[i] * Math.sin(a); });
  const zc = w.reduce((s, wi, i) => s + i * wi, 0) / w.reduce((s, wi) => s + wi, 0); // couple about the stack's centre
  mx -= zc * fx; my -= zc * fy;
  return {
    Z1, Z2, d, plates: N, cranks, phaseDeg: ks.map((k) => (360 * k) / N), widths: w,
    clockPitches,                        // teeth of plate i rotated this many pinion pitches vs plate 0 (non-identical parts)
    identical,                           // null, or { q, rotateDeg }: identical parts, plate i assembled rotated by rotateDeg[i]
    beta,                                // tooth rotation used (rad), identical rotation if possible, else the clocking
    meshes: ringOffsetPitches.every((p) => near(p)),
    meshStagger: ks.map((k) => frac((Z1 * k) / N)), // tooth periods off plate 0
    shakingForce: Math.hypot(fx, fy),    // x (m e w^2) per unit width
    shakingCouple: Math.hypot(mx, my),   // x (m e w^2 s), s = plate pitch along the axis
  };
}
