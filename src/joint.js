// Four driven cranks, stationary side carriers and a rotating output shell.
// Dimensions in mm. Bearing and motor envelopes are for packaging studies.
import { hubLayout, hubPose, plateShape } from './hub.js';
import { bearingSpec, dBore, offsetOutline } from './hub-print.js';

const quarter = Math.PI / 2;
const circle = (r, c = [0, 0]) => ({ r, c });
const layer = (z0, z1, r, holes = []) => ({ z0, z1, outer: circle(r), holes });
const fixed = [{ frame: 'carrier', at: [0, 0], rot: 0 }];
const output = [{ frame: 'tray', at: [0, 0], rot: 0 }];

export function jointPose(L, crank) {
  const pose = hubPose(L, crank / L.ratio);
  return { ...pose, pin: crank, phi: 0 };
}

export function jointLayout({ ringRoot = 64, web = 2.5, toothClearance = 0, seat = 0, camClearance = 0 } = {}) {
  if (!(ringRoot >= 54 && ringRoot <= 74 && web >= 2 && web <= 4)
      || ![toothClearance, seat, camClearance].every(v => v >= 0 && v <= 0.2)) {
    throw new RangeError('Joint dimensions outside the study range');
  }
  const pb = bearingSpec('6802'), jb = bearingSpec('688');
  const pin = jb.d, gap = 1, stack = 4 * pb.B + 3 * gap;
  const L = hubLayout({ ringRoot, drumWall: 9, ringTeeth: 64, pinionTeeth: 63, cranks: 4, plates: 4,
    stack, plateGap: gap, plateBearingRadius: pb.D / 2 + seat, journalRadius: pin / 2,
    minPlateWeb: web + toothClearance, tol: 0.0004 });
  const { e, thru, rCrank, crankAt } = L;
  const bore = thru - 6, camR = pb.d / 2 - camClearance;
  const tieAt = crankAt.map(([x, y]) => [(x - y) / Math.SQRT2 * (bore + 3) / rCrank, (x + y) / Math.SQRT2 * (bore + 3) / rCrank]);
  const ties = tieAt.map(at => circle(1.65, at));
  const carrierInner = stack / 2 + 1.5, carrierOuter = carrierInner + 7;
  const carrierR = ringRoot - 4, raceR = ringRoot + 4;
  const support = { name: 'Output support envelope', d: 2 * carrierR, D: 2 * raceR, B: 7,
    innerLand: 2 * carrierR + 4, outerLand: 2 * raceR - 4 };
  const parts = [];
  const add = (id, name, rank, layers, copies = fixed, extra = {}) => {
    parts.push({ id, name, rank, layers, copies, qty: copies.length, kind: 'printed', print: 'up', ...extra });
  };
  const onShaft = (rot = 0) => crankAt.map((_, j) => ({ frame: 'crank', j, at: [0, 0], rot }));
  const onCarrier = crankAt.map(at => ({ frame: 'carrier', at, rot: 0 }));
  const bearing = (id, name, rank, z, spec, copies) =>
    add(id, name, rank, [layer(z, z + spec.B, spec.D / 2, [circle(spec.d / 2)])], copies, { kind: 'bearing', bearing: spec });

  // Broad central sleeve clamped between identical end faces by four axial ties.
  add('sleeve', 'Stationary tie sleeve', 0, [layer(-carrierInner, carrierInner, thru, [circle(bore), ...ties])]);
  add('ties', 'M3 tie shank (ends schematic)', 0, [layer(-carrierOuter, carrierOuter, 1.5)],
    tieAt.map(at => ({ frame: 'carrier', at, rot: 0 })), { kind: 'steel' });
  const faceHoles = [circle(bore), ...ties, ...crankAt.map(at => circle(jb.D / 2 + seat, at))];
  for (const side of [-1, 1]) {
    const z = side < 0 ? -carrierOuter : carrierInner, end = side < 0 ? 'rear' : 'motor';
    add('face-' + end, end + ' bearing carrier', side * 6, [layer(z, z + 7, carrierR, faceHoles)]);
    bearing('journal-' + end, '688 shaft bearing', side * 6, z + 1, jb, onCarrier);
    bearing('race-' + end, 'Output bearing envelope', side * 6, z, support, fixed);
  }
  // End skirts are part of the ring. They surround the two output bearings.
  add('tray', '64-tooth output shell', 0, [
    layer(-carrierOuter, -carrierInner + 0.5, L.rDrum, [circle(raceR)]),
    layer(-carrierInner + 0.5, carrierInner - 0.5, L.rDrum, [L.ringOutline]),
    layer(carrierInner - 0.5, carrierOuter, L.rDrum, [circle(raceR)]),
  ], output, { mesh: true });
  add('pin', '8 mm D-shaft with motor extension', 0, [
    { z0: -carrierOuter, z1: carrierOuter + 16, outer: dBore(pin, 0, quarter), holes: [] },
  ], onShaft(), { kind: 'steel' });

  for (const [k, l] of L.layers.entries()) {
    const rank = 2 * k - 3, id = l.name.toLowerCase(), angle = k * 90;
    const plate = plateShape(L, k);
    // In the local cam frame the eccentricity always points up. Rotate the
    // D cut backwards so that all four flats align on the assembled shaft.
    const key = dBore(pin, seat, quarter - l.alpha);
    add('cam-' + id, 'Cam ' + l.name + ' · ' + angle + '°', rank,
      [{ z0: l.z0, z1: l.z1, outer: circle(camR, [0, e]), holes: [key] }], onShaft(l.alpha), { plate: k });
    bearing('brg-' + id, '6802 cam bearing', rank, l.z0, pb,
      crankAt.map(at => ({ frame: 'plate', k, at, rot: 0 })));
    add('plate-' + id, 'Pinion ' + l.name + ' · ' + angle + '°', rank,
      [{ z0: l.z0, z1: l.z1, outer: offsetOutline(plate.outline, -toothClearance), holes: plate.holes }],
      [{ frame: 'plate', k, at: [0, 0], rot: 0 }], { mesh: true });
  }
  const motorR = 14;
  add('motors', 'Ø28 motor envelope', 9, [layer(carrierOuter + 4, carrierOuter + 34, motorR, [circle(4.25)])],
    onCarrier, { kind: 'steel' });
  const fit = { bore, toothClearance, camWall: camR - e - pin / 2 - seat,
    sweep: L.rBore - e - thru, web: L.webs.root - toothClearance,
    motorGap: Math.SQRT2 * rCrank - 2 * motorR, motorToBore: rCrank - motorR - bore,
    seatToTube: rCrank - jb.D / 2 - seat - thru, outerLand: carrierR - rCrank - jb.D / 2 - seat };
  if (Math.min(...Object.values(fit)) < 0) throw new RangeError('Joint interference');
  return { L, e, parts, fit, maxRank: 9, pair: '64/63', plates: 4, cranks: 4, bearings: { plate: pb, pin: jb } };
}
