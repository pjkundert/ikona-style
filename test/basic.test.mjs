import assert from 'node:assert/strict';
import { computeGearPair, gearSvgPaths, resolveTeeth, interferenceCheck, createGeometry } from '../src/index.js';
assert.deepEqual([resolveTeeth({ ringTeeth: 20 }).Z2], [19]);
assert.equal(resolveTeeth({ ratio: 39 }).Z1, 40);                         // fixed-ring: Z2/(Z1-Z2)
assert.equal(resolveTeeth({ ratio: 40, configuration: 'fixed-pinion' }).Z2, 39);
assert.equal(resolveTeeth({ ratio: 15, toothDifference: 2 }).Z1, 32);
const g = computeGearPair({ ringTeeth: 20, pinionTeeth: 19 });
assert.ok(g.ring.outline.length > 100 && g.pinion.outline.length > 100);
const s = gearSvgPaths({ ringTeeth: 20, overlay: true }, 0.3);
assert.match(s.ringPath, /^M/); assert.match(s.svg, /^<svg/);
const r = interferenceCheck({ ringTeeth: 10, pinionTeeth: 9 }, 200);
assert.equal(r.overlap, false);
const t = createGeometry({ ringTeeth: 20, profile: 'thin-clipped' }); assert.equal(t.profile.name, 'thin-clipped'); assert.equal(t.toothThickness, 0.3);
const dv = createGeometry({ ringTeeth: 20 }); assert.equal(dv.profile.name, 'derived');
assert.ok(Math.abs(dv.e - 0.9905) < 1e-3);                                 // pose rule e(d = 1)
const ir = interferenceCheck({ __geometry: dv }, 400); assert.ok(ir.minRadialGap > -1e-3);
assert.ok(dv.contactsAt(0).length >= 2);
assert.match(gearSvgPaths({ ringTeeth: 20, overlay: true }, 0.1).overlayMarkup, /fill-opacity/);
console.log('ok');
