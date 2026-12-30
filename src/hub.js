// Experimental: an energy-recovering damper hub (pure; Node or browser).  Used by hub.html (3D model).
//
// A shock-absorber stem pulls two counter-wound steel bands on a drum.  The drum is the ring of an
// Ikona-style pair, run backwards as a speed increaser with the pinion plates NON-rotating: M crankshafts
// journalled in the housing hold the plates' orientation, and a central eccentric shaft is driven at
// Z1/d times the drum speed, carrying the rotor of a switched-reluctance (SR) machine whose stator,
// windings and power electronics are on the housing.  See README-servo.org.
//
// Frames: hub axis +z; the plates orbit in the xy plane; lengths in mm, angles in rad (CCW about +z).
// With the eccentric at angle E, plate k (orbit phase alpha_k, teeth turned beta_k relative to its crank
// holes) is centred at e(-sin(E + alpha_k), cos(E + alpha_k)) and does not turn; the ring turns E d / Z1.
import { computeDerivedPair } from './derived.js';
import { plateLayout } from './plates.js';
const TAU = 2 * Math.PI;
export const RHO_STEEL = 7850; // kg/m^3

/** Tooth pairs near 20:1 (ring output, ratio Z1/d), and 101/100 for comparison. */
export const HUB_PRESETS = {
  '41/39': { ringTeeth: 41, pinionTeeth: 39, cranks: 5, note: '20.5:1; d = 2: identical plates, assembled alike; any crank count; meshes staggered half a tooth' },
  '20/19': { ringTeeth: 20, pinionTeeth: 19, cranks: 6, note: '20:1; d = 1: identical plates, the 180° ones turned 180° (even crank count)' },
  '21/20': { ringTeeth: 21, pinionTeeth: 20, cranks: 6, note: '21:1; d = 1: the 180° plates are a different part, teeth clocked half a pitch' },
  '101/100': { ringTeeth: 101, pinionTeeth: 100, cranks: 6, note: '101:1; d = 1: clocked plates (Z2 even), small teeth' },
};

/** Closed-polygon Ramer-Douglas-Peucker: drop points within tol of the chord. */
export function simplify(pts, tol) {
  const c = [...pts, pts[0]], n = c.length, keep = new Uint8Array(n);
  keep[0] = keep[n - 1] = 1;
  const stack = [[0, n - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(), [ax, ay] = c[a], [bx, by] = c[b], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
    let dmax = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = len > 1e-12 ? Math.abs((c[i][0] - ax) * dy - (c[i][1] - ay) * dx) / len : Math.hypot(c[i][0] - ax, c[i][1] - ay);
      if (d > dmax) { dmax = d; idx = i; }
    }
    if (dmax > tol) { keep[idx] = 1; stack.push([a, idx], [idx, b]); }
  }
  return c.filter((_, i) => keep[i] && i < n - 1);
}

/** Area and polar second moment about the origin of a simple polygon (any winding). */
export function polygonMoments(pts) {
  let A = 0, J = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], cr = x0 * y1 - x1 * y0;
    A += cr / 2; J += (cr * (x0 * x0 + x0 * x1 + x1 * x1 + y0 * y0 + y0 * y1 + y1 * y1)) / 12;
  }
  return { area: Math.abs(A), J: Math.sign(A) * J };
}
const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

/**
 * Hub layout (mm).  plates: 3 = "A-2B-A" (half/full/half widths at 0/180/0 deg; fully balanced), 2 = equal
 * plates at 0/180 (force balanced; leaves a rocking couple).  ringRoot sets the scale (module = ringRoot /
 * ring root radius in modules); the drum is the ring's outside, drumWall beyond its roots.
 */
export function hubLayout({ ringTeeth = 41, pinionTeeth = 39, plates = 3, cranks = 5, ringRoot = 32, drumWall = 5,
  stack = 18, plateGap = 0.6, shaftRadius = 3, journalRadius = 2, tol = 0.004, thru = null,
  plateBearingRadius = null, crankMachines = null, minPlateWeb = null } = {}) {
  if (thru !== null && (!(thru > 0) || cranks < 3)) throw new RangeError('A through bore needs a positive radius and at least three cranks');
  if (crankMachines && thru === null) throw new RangeError('Crank machines require the through-bore layout');
  const g = computeDerivedPair({ ringTeeth, pinionTeeth, samples: 120, toothSamples: 24 });
  const Z1 = g.Z1, Z2 = g.Z2, d = Z1 - Z2, m = ringRoot / g.ring.rootRadius, e = g.e * m;
  const lay = plates === 3
    ? plateLayout({ ringTeeth, pinionTeeth, plates: 2, cranks, phase: [0, 1, 0], widths: [1, 2, 1] })
    : plateLayout({ ringTeeth, pinionTeeth, plates, cranks });
  const wsum = lay.widths.reduce((s, w) => s + w, 0), unit = (stack - plateGap * (lay.widths.length - 1)) / wsum;
  let z = -stack / 2;
  const layers = lay.widths.map((w, i) => {
    const z0 = z; z += w * unit + plateGap;
    return { alpha: (lay.phaseDeg[i] * Math.PI) / 180, beta: lay.beta[i], width: w * unit, z0, z1: z0 + w * unit, name: plates === 3 ? (w > 1 ? 'B' : 'A') : 'ABCD'[i] };
  });
  const rPlateRoot = g.pinion.rootRadius * m;
  // With equal inner and outer webs the bearing circle is at the midpoint.
  // Solve for the largest stationary tube under the moving pinions.
  if (minPlateWeb !== null) {
    if (!(minPlateWeb > 0 && plateBearingRadius > 0 && cranks >= 3)) throw new RangeError('Invalid bearing or web constraint');
    thru = rPlateRoot - 2 * (plateBearingRadius + minPlateWeb) - e - 0.5;
    if (thru <= 0) throw new RangeError('No space for a central tube');
  }
  const rShaftLobe = thru === null ? shaftRadius + e + 0.8 : 0;
  const rBore = thru === null ? rShaftLobe + 1.2 : thru + e + 0.5;             // swept bore, including radial running clearance
  const rCrankLobe = journalRadius + e + 0.6, rHole = plateBearingRadius ?? rCrankLobe + 1.0;
  const rCrank = (rBore + rPlateRoot) / 2; // crank circle centred in the web
  const crankAt = [...Array(cranks).keys()].map((j) => rot([0, rCrank], (TAU * j) / cranks));
  const scale = (pts) => pts.map(([x, y]) => [x * m, y * m]);
  const L = {
    Z1, Z2, d, m, e, ratio: Z1 / d, plates, cranks, layout: lay, layers, stack,
    ringRoot, rDrum: ringRoot + drumWall, rRingTip: g.ring.tipRadius * m, rPlateRoot, rPlateTip: g.pinion.tipRadius * m,
    thru, shaftRadius, rShaftLobe, rBore, journalRadius, rCrankLobe, rHole, rCrank, crankAt,
    webs: { bore: rCrank - rHole - rBore, root: rPlateRoot - rCrank - rHole, between: 2 * rCrank * Math.sin(Math.PI / cranks) - 2 * rHole },
    ringOutline: scale(simplify(g.ring.outline, tol)),     // ring tooth boundary, ring frame
    plateOutline: scale(simplify(g.pinion.outline, tol)),  // pinion tooth boundary, plate frame (teeth not yet turned by beta)
  };
  return { ...L, drive: crankMachines ? crankDrive(L, crankMachines) : null };
}

/** Pose of every part for drum (ring) angle `drum` (rad). */
export function hubPose(L, drum) {
  const E = (drum * L.Z1) / L.d;
  return {
    drum, eccentric: E,
    plates: L.layers.map((l) => ({ x: -L.e * Math.sin(E + l.alpha), y: L.e * Math.cos(E + l.alpha), rot: 0 })),
  };
}
/** Plate k's outline (teeth turned beta_k) and its holes, in its own (non-rotating) frame. */
export function plateShape(L, k) {
  return {
    outline: L.plateOutline.map((p) => rot(p, L.layers[k].beta)),
    holes: [{ c: [0, 0], r: L.rBore }, ...L.crankAt.map((c) => ({ c, r: L.rHole }))],
  };
}

/** SR machine outlines: Ns stator / Nr rotor poles (6/4, 8/6, 12/8), pole arcs ~0.48 and ~0.36 of pitch. */
export function srArcs(Ns, Nr) { const bs = (0.48 * TAU) / Ns; return { bs, br: Math.min(1.07 * bs, 0.42 * (TAU / Nr)) }; }
function polarPoles(n, arc, rOn, rOff, phase = 0, seg = 6) {
  const pts = [], pitch = TAU / n;
  for (let i = 0; i < n; i++) {
    const c = phase + i * pitch;
    for (let s = 0; s <= seg; s++) { const a = c - arc / 2 + (arc * s) / seg; pts.push([rOn * Math.cos(a), rOn * Math.sin(a)]); }
    for (let s = 0; s <= seg; s++) { const a = c + arc / 2 + ((pitch - arc) * s) / seg; pts.push([rOff * Math.cos(a), rOff * Math.sin(a)]); }
  }
  return pts;
}
export function srRotorOutline(r, Ns, Nr) { return polarPoles(Nr, srArcs(Ns, Nr).br, r, 0.72 * r); }
export function srStatorBore(rBore, rYoke, Ns, Nr) { return polarPoles(Ns, srArcs(Ns, Nr).bs, rBore, rYoke); }

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export const srPhases = (Ns, Nr) => Ns / gcd(Ns, Nr); // 6/4 and 12/8: 3 phases; 8/6: 4

/** One motor on each selected shaft. Clocking is relative to the shaft, whose angle is shared by all cranks. */
export function crankDrive(L, { count = L.cranks, rotorRadius = 4.5, stackLength = 60, Ns = 6, Nr = 4, stagger = true } = {}) {
  if (!Number.isInteger(count) || count < 0 || count > L.cranks) throw new RangeError('Motor count must be between zero and the crank count');
  const nph = srPhases(Ns, Nr), stroke = TAU / (nph * Nr);
  const machines = Array.from({ length: count }, (_, j) => ({
    crank: Math.floor(j * L.cranks / count), clock: stagger ? j * stroke / count : 0,
  }));
  const minSpacing = count > 1 ? 2 * L.rCrank * Math.sin(Math.PI * Math.floor(L.cranks / count) / L.cranks) : Infinity;
  const canRadius = 1.5 * rotorRadius + 1.8;
  const margins = {
    neighbors: minSpacing - 2 * canRadius,
    bore: L.rCrank - canRadius - L.thru,
    housing: L.rDrum + 4 - L.rCrank - canRadius,
  };
  const maxCan = Math.min((minSpacing - 0.5) / 2, L.rCrank - L.thru - 0.5, L.rDrum + 4 - L.rCrank - 0.5);
  return { machines, rotorRadius, stackLength, Ns, Nr, canRadius, margins, maxRotorRadius: (maxCan - 1.8) / 1.5 };
}

/** Signed, normalized dL/dθ for a single phase. Pole-arc overlap gives a trapezoid in L;
 * the ramps approximate fringing at the ends of its sloped region. */
export function srPhaseTorque(rotor, phase, Ns, Nr) {
  const pitch = TAU / Nr, { bs, br } = srArcs(Ns, Nr);
  const rel = rotor - TAU * phase / Ns;
  const delta = rel - pitch * Math.round(rel / pitch);
  const inner = Math.abs(bs - br) / 2, outer = (bs + br) / 2, fringe = 0.15 * (outer - inner);
  const x = Math.max(0, Math.min(1, (Math.abs(delta) - inner) / fringe, (outer - Math.abs(delta)) / fringe));
  return -Math.sign(delta) * x * x * (3 - 2 * x);
}

/** Select the phase with the greatest available torque in the commanded quadrant. */
export function crankCommutation(drive, angle, dir, generating) {
  const sign = generating ? -dir : dir;
  return drive.machines.map(({ clock }) => {
    let phase = -1, torque = 0;
    for (let j = 0; j < srPhases(drive.Ns, drive.Nr); j++) {
      const available = sign * srPhaseTorque(angle + clock, j, drive.Ns, drive.Nr);
      if (available > torque) { phase = j; torque = available; }
    }
    return { phase, torque };
  });
}

/** Sample one rotor pitch. Both torque signs represent all four speed/torque quadrants. */
export function crankTorqueSummary(drive, samples = 720) {
  return [1, -1].map((dir) => {
    let min = Infinity, max = 0, sum = 0, covered = 0;
    for (let i = 0; i < samples; i++) {
      const torque = crankCommutation(drive, TAU * i / (samples * drive.Nr), dir, false)
        .reduce((total, phase) => total + phase.torque, 0);
      min = Math.min(min, torque); max = Math.max(max, torque); sum += torque;
      if (torque > 1e-9) covered++;
    }
    return { coverage: covered / samples, min, max, ripple: sum ? (max - min) / (sum / samples) : null };
  });
}

/**
 * Which phase (0..q-1; stator pole i is phase i mod q) to excite, or -1: motoring excites a phase while its inductance rises (rotor pole
 * approaching alignment), generating while it falls.  rotor: rotor angle (rad), dir: sign of its speed.
 */
export function srPhase(rotor, dir, generating, Ns = 6, Nr = 4) {
  if (!dir) return -1;
  const q = srPhases(Ns, Nr), rp = TAU / Nr, stroke = TAU / (q * Nr);
  for (let j = 0; j < q; j++) {
    let dl = (((rotor - (TAU * j) / Ns) % rp) + rp) % rp; if (dl >= rp / 2) dl -= rp; // rotor pole vs phase j, (-rp/2, rp/2]
    const ahead = dir > 0 ? dl : -dl; // > 0: past alignment in the direction of travel
    if (generating ? ahead >= 0 && ahead < stroke : ahead < 0 && ahead >= -stroke) return j;
  }
  return -1;
}

/**
 * Mass properties and drive sizing (SI).  sr: { rotorRadius, stackLength (mm), Ns, Nr, trv (N m / m^3, peak
 * torque per rotor volume), flywheelRadius, flywheelThickness (mm; 0 = none) }; Fpeak (N), vmax (m/s), eta
 * (gear x machine), aRef (m/s^2, for the inertial force).  Inertances are the apparent mass at the stem:
 * b = J_highspeed (N/r)^2 + J_ring / r^2.  As a shock absorber the machine must make Fpeak; as an inerter
 * ("J-damper") the inertance makes the force b a, and the machine only damps or tunes.
 */
export function hubSizing(L, { rotorRadius = 14, stackLength = 20, Ns = 6, Nr = 4, trv = 30e3, flywheelRadius = 0, flywheelThickness = 10 } = {},
  { Fpeak = 2000, vmax = 2, eta = 0.9, aRef = 9.81 } = {}) {
  const mm = 1e-3, N = L.ratio, r = L.rDrum * mm, k = N / r;
  const disc = (rad, len) => ({ M: RHO_STEEL * Math.PI * (rad * mm) ** 2 * len * mm, J: 0.5 * RHO_STEEL * Math.PI * (rad * mm) ** 4 * len * mm });
  const central = L.thru === null, count = central ? 1 : L.drive?.machines.length ?? 0;
  if (L.drive) ({ rotorRadius, stackLength, Ns, Nr } = L.drive);
  if (!central) flywheelRadius = 0;
  // rotor: salient outline less the shaft
  const ro = polygonMoments(srRotorOutline(rotorRadius, Ns, Nr)), sh = disc(central ? L.shaftRadius : L.journalRadius, stackLength);
  const Jrotor = count * (RHO_STEEL * stackLength * mm * ro.J * mm ** 4 - sh.J);
  const Mrotor = count * (RHO_STEEL * stackLength * mm * ro.area * mm ** 2 - sh.M);
  const fly = flywheelRadius > 0 ? disc(flywheelRadius, flywheelThickness) : { M: 0, J: 0 };
  // plates (translate on the orbit e) and the lobes of the shaft and cranks (spin about their own axes)
  const holesArea = Math.PI * (L.rBore ** 2 + L.cranks * L.rHole ** 2);
  const plateArea = polygonMoments(L.plateOutline).area - holesArea;
  const plateMass = L.layers.map((l) => RHO_STEEL * plateArea * mm ** 2 * l.width * mm);
  const Mp = plateMass.reduce((s, x) => s + x, 0), Jorbit = Mp * (L.e * mm) ** 2;
  const lobe = (rl, w) => { const c = disc(rl, w); return c.J + c.M * (L.e * mm) ** 2; };
  const span = L.stack + 16;
  const shaftLen = span + stackLength + 12 + (flywheelRadius > 0 ? flywheelThickness + 4 : 0);
  const Jshaft = central ? disc(L.shaftRadius, shaftLen).J + L.layers.reduce((s, l) => s + lobe(L.rShaftLobe, l.width), 0) : 0;
  const extensions = disc(L.journalRadius, central ? 0 : count * (stackLength + 9));
  const Jcranks = L.cranks * (disc(L.journalRadius, span).J + L.layers.reduce((s, l) => s + lobe(L.rCrankLobe, l.width), 0)) + extensions.J;
  const Mshafts = (central ? disc(L.shaftRadius, shaftLen).M : 0) + L.cranks * disc(L.journalRadius, span).M + extensions.M
    + L.layers.reduce((s, l) => s + disc(L.rShaftLobe, l.width).M + L.cranks * disc(L.rCrankLobe, l.width).M, 0);
  const ringArea = Math.PI * L.rDrum ** 2 - polygonMoments(L.ringOutline).area, ringLen = L.stack + 2;
  const Jring = RHO_STEEL * ringLen * mm * (0.5 * Math.PI * (L.rDrum * mm) ** 4 - Math.abs(polygonMoments(L.ringOutline).J) * mm ** 4);
  const Vrotor = Math.PI * (rotorRadius * mm) ** 2 * stackLength * mm, Tcap = count * trv * Vrotor;
  const Treq = Fpeak * r / (N * eta);
  const b = { rotor: central ? Jrotor * k * k : 0, crankRotors: central ? 0 : Jrotor * k * k,
    flywheel: fly.J * k * k, shaftCranks: (Jshaft + Jcranks) * k * k, plates: Jorbit * k * k, ring: Jring / (r * r) };
  const bTotal = Object.values(b).reduce((sum, value) => sum + value, 0), omegaMax = k * vmax;
  const ringMass = RHO_STEEL * ringArea * mm ** 2 * ringLen * mm, movingMass = Mrotor + fly.M + Mshafts + Mp + ringMass;
  return {
    ratio: N, drumRadius: r,
    rpmPerMs: (k * 60) / TAU,                       // motor rpm per m/s of stem speed
    rpmMax: (omegaMax * 60) / TAU, tipSpeed: count ? omegaMax * rotorRadius * mm : 0,
    Treq, Tcap, Fcap: (Tcap * N * eta) / r,
    lobeForceAtCapacity: count ? (Tcap / count) / (L.e * mm) : 0,
    journalReaction: Fpeak * r * (L.Z2 / L.Z1) / (L.cranks * L.rCrank * mm),
    Jrotor, Jflywheel: fly.J, Jshaft, Jcranks, Jorbit, Jring, plateMass, plateArea, ringMass, Mrotor, Mflywheel: fly.M,
    b, bTotal,
    // as an inerter: the moving parts' mass, the amplification b / mass, the force and drum torque at aRef,
    // and the kinetic energy stored at 1 m/s
    movingMass, amplification: bTotal / movingMass, Finertial: bTotal * aRef, TdrumInertial: bTotal * aRef * r, energyAt1: bTotal / 2,
    // A rotor sized just to the peak torque (solid-cylinder J), of this length: independent of ratio and drum.
    bSized: count ? (RHO_STEEL * Fpeak ** 2) / (2 * Math.PI * count * stackLength * mm * eta ** 2 * trv ** 2) : null,
    rSized: count ? Math.sqrt(Treq / (count * trv * Math.PI * stackLength * mm)) / mm : null, // radius per rotor (mm)
    L5: count ? (RHO_STEEL * Fpeak ** 2) / (2 * Math.PI * 5 * count * eta ** 2 * trv ** 2) : null, // length per rotor (m)
  };
}
