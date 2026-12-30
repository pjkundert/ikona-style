// Reproduce the rigid, single-plate mesh checks in README-servo-througbore.org.
import { computeDerivedPair } from '../src/derived.js';
import { measurePath, contactsAt } from '../src/contact.js';
import { jointLayout } from '../src/joint.js';

const pair = computeDerivedPair({ ringTeeth: 64, pinionTeeth: 63, samples: 120, toothSamples: 24 });
const { minPerFlank, perFlank, maxPerFlank } = measurePath(pair, { steps: 128 });
console.log('Derived flanks, min/mean/max', minPerFlank, perFlank, maxPerFlank);

// Use the actual export polygons in mm. The first pinion has zero clocking.
for (const toothClearance of [0.01, 0.05, 0.15]) {
  const { L, parts, fit } = jointLayout({ toothClearance, seat: 0.05, camClearance: 0.05 });
  const pinion = parts.find(p => p.copies[0].k === 0 && p.mesh);
  const g = { m: L.m, e: L.e, Z1: L.Z1, Z2: L.Z2,
    ring: { outline: L.ringOutline, tipRadius: L.rRingTip },
    pinion: { outline: pinion.layers[0].outer, centreAngle: pair.pinion.centreAngle } };
  const widths = [];
  for (let i = 0; i < 32; i++) {
    const phase = 2 * Math.PI * i / (32 * L.Z2);
    const hits = angle => contactsAt(g, phase, 0, angle).length > 0;
    if (hits(0)) throw Error('Initial interference');
    let width = 0;
    for (const sign of [-1, 1]) {
      let lo = 0, hi = 0.005;
      if (!hits(sign * hi)) throw Error('Contact outside search interval');
      for (let j = 0; j < 18; j++) {
        const mid = (lo + hi) / 2;
        if (hits(sign * mid)) hi = mid;
        else lo = mid;
      }
      width += hi;
    }
    widths.push(width * 10800 / Math.PI);
  }
  console.log('Relief and bore (mm), free travel range (arcmin)', toothClearance,
    2 * fit.bore, Math.min(...widths), Math.max(...widths));
}
