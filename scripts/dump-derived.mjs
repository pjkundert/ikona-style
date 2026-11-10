import { writeFileSync } from 'node:fs';
import { computeDerivedPair } from '../src/derived.js';
const out = {};
for (const [a, b] of [[10, 9], [20, 19], [30, 28], [40, 39], [80, 78]]) {
  const g = computeDerivedPair({ ringTeeth: a, pinionTeeth: b });
  out[`${a}/${b}`] = { Z1: a, Z2: b, e: g.e, m: g.m, pinion: g.pinion.outline, ring: g.ring.outline };
}
writeFileSync(process.env.OUTLINES || '/tmp/derived-outlines.json', JSON.stringify(out));
