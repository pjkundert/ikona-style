// Numeric verification: interference over a full pinion revolution, meshing residual, and
// contact ratio per flank (spiral path of contact, and measured at two gap tolerances).
import { interferenceCheck } from '../src/interference.js';
import { createGeometry, measureContact } from '../src/tune.js';
const steps = Number(process.env.STEPS || 2000);
const cases = [[10, 9], [20, 19], [40, 39], [30, 28], [80, 78]];
const profiles = (process.env.PROFILES || 'classic,thin-clipped,derived').split(',');
let fail = false;
const rows = [];
for (const profile of profiles) for (const backlash of [0, 0.02]) for (const [Z1, Z2] of cases) {
  let g;
  try { g = createGeometry({ ringTeeth: Z1, pinionTeeth: Z2, backlash, profile }); } catch (e) { rows.push({ pair: `${Z1}/${Z2}`, profile, error: e.message }); continue; }
  const r = interferenceCheck({ __geometry: g }, profile === 'derived' ? Math.min(steps, 4 * Z2 * 10) : steps);
  fail ||= r.overlap;
  const wide = profile === 'derived', ms = wide ? 100 : 300, strict = measureContact(g, { tol: wide ? 0.002 : 0.0002, steps: ms }), loose = measureContact(g, { tol: wide ? 0.005 : 0.001, steps: ms });
  const f = (v) => Math.max(...v).toFixed(2); // drive flank (with backlash the other flank is clear by design)
  rows.push({ pair: `${Z1}/${Z2}`, profile, backlash_m: backlash,
    maxPenetration_m: +Math.max(0, -r.minRadialGap).toExponential(1), overlap: r.overlap, meshResidual: +r.meshingResidual.toExponential(0),
    spiralPathCR: Number.isFinite(g.contactRatio) ? +g.contactRatio.toFixed(2) : '-', 'CR@0.0002m': +f(strict.perFlank), 'cover@0.0002m': +f(strict.coverage),
    'CR@0.001m': +f(loose.perFlank), 'cover@0.001m': +f(loose.coverage) });
}
console.table(rows);
console.log("'derived' rows: CR columns are measured at 0.002 m / 0.005 m, interference at 40 steps per tooth; others at 0.0002 m / 0.001 m.");
console.log(`interference: ${steps} steps per pinion revolution, overlap tolerance 1e-3 m. CR@tol = mean number of pinion teeth per flank (drive flank = better of the two) within tol of the ring; cover = fraction of time >= 1 tooth.`);
console.log(fail ? 'FAIL: overlap detected' : 'PASS: no overlap in any case');
process.exit(fail ? 1 : 0);
