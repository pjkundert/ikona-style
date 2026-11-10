import assert from 'node:assert/strict';
import { constraints, constrainedOptions, createGeometry, interferenceCheck } from '../src/index.js';
let c = constraints({ ringTeeth: 20, pinionTeeth: 25 }, 'pinionTeeth');          // Z2 >= Z1 -> clamped
assert.equal(c.values.pinionTeeth, 19); assert.ok(c.clamped.includes('pinionTeeth'));
c = constraints({ ringTeeth: 20, pinionTeeth: 10 }, 'pinionTeeth');              // d too big for derived (<= 4)
assert.equal(c.values.toothDifference, 4); assert.equal(c.values.pinionTeeth, 16);
c = constraints({ ringTeeth: 20, toothDifference: 3, profile: 'classic' });
assert.equal(c.values.pinionTeeth, 17); assert.deepEqual(c.clamped, []);
c = constraints({ ringTeeth: 500 }); assert.equal(c.values.ringTeeth, 120); assert.ok(c.clamped.includes('ringTeeth'));
c = constraints({ ringTeeth: 20, toothDifference: 1, ratio: 39.4 }, 'ratio');    // ratio snaps to teeth
assert.equal(c.values.ringTeeth, 40); assert.equal(c.values.ratio, 39); assert.ok(c.clamped.includes('ratio'));
c = constraints({ ringTeeth: 80, pinionTeeth: 78, ratio: 1e6 }, 'ratio'); assert.equal(c.values.ringTeeth, 120);
c = constraints({ ringTeeth: 30, toothDifference: 2, configuration: 'fixed-pinion' });
assert.equal(c.values.ratio, 15); assert.ok(c.ranges.ratio.min <= 15 && c.ranges.ratio.max >= 15);
c = constraints({ ringTeeth: 20, eccentricity: 9 }); assert.equal(c.values.eccentricity, constraints({ ringTeeth: 20 }).ranges.eccentricity.max); assert.ok(c.clamped.includes('eccentricity'));
c = constraints({ ringTeeth: 20, profile: 'thin-clipped', tipClip: 5 }); assert.equal(c.values.tipClip, 0.9); assert.equal(c.values.spiralB, 0.5);
// range extremes are interference-free
for (const o of [{ ringTeeth: 20, eccentricity: constraints({ ringTeeth: 20 }).ranges.eccentricity.min },
  { ringTeeth: 20, profile: 'thin-clipped', tipClip: 0.9, spiralB: 3 }, { ringTeeth: 30, toothDifference: 2, profile: 'thin-clipped', tipClip: 0.3, spiralB: 1 }]) {
  const g = createGeometry(constrainedOptions(constraints(o)));
  assert.ok(interferenceCheck({ __geometry: g }, 400).minRadialGap > -1e-3, JSON.stringify(o));
}
console.log('constraints ok');
