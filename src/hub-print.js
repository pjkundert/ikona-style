// Hand-driven 608/623 demonstrator. All dimensions are in mm.
import { hubLayout, plateShape } from './hub.js';

export const PRINT_BEARINGS = {
  plate: { name: '608', bore: 8, od: 22, width: 7 },
  journal: { name: '623', bore: 3, od: 10, width: 4 },
};

export function printableHub({ plates = 1, seatClearance = 0.05, camClearance = 0.05, toothRelief = 0.18 } = {}) {
  if (![1, 2].includes(plates)) throw new RangeError('Use one or two pinion plates');
  if (![seatClearance, camClearance, toothRelief].every(Number.isFinite)
      || Math.abs(seatClearance) > 0.3 || camClearance < 0 || camClearance > 0.3 || toothRelief < 0 || toothRelief > 0.4) {
    throw new RangeError('Clearance out of range for this demonstrator');
  }
  const { plate, journal } = PRINT_BEARINGS;
  const endGap = 1.5, plateGap = 2, stack = plates * plate.width + (plates - 1) * plateGap;
  const L = hubLayout({
    ringTeeth: 61, pinionTeeth: 60, ringRoot: 48, thru: 9, plates, cranks: 4, stack, plateGap,
    journalRadius: journal.bore / 2, plateBearingRadius: plate.od / 2 + seatClearance, tol: 0.00025,
  });
  const camRadius = plate.bore / 2 - camClearance, screwRadius = 1.6, spacerRadius = 2.12;
  if (camRadius - L.e - spacerRadius < 0 || Math.min(...Object.values(L.webs)) < 2) {
    throw new RangeError('Insufficient material around a bearing or spacer');
  }
  const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)], hole = (r, c = [0, 0]) => ({ r, c });
  const guideInner = L.rDrum + 0.35, guideOuter = L.rDrum + 8.5, mountRadius = L.rDrum + 4.5;
  const guideWidth = stack + 2 * endGap, journalZ = guideWidth / 2;
  const guideAngles = [0, 2 * Math.PI / 3, 4 * Math.PI / 3];
  const mountOffsets = [-0.24, 0.24], mountHole = (a) => hole(2.15, polar(mountRadius, a));
  const arc = (r, from, to) => Array.from({ length: 25 }, (_, i) => polar(r, from + (to - from) * i / 24));
  const guideOutline = [...arc(guideOuter, -0.36, 0.36), ...arc(guideInner, 0.36, -0.36)];
  const gearPlates = L.layers.map((_, k) => {
    const { outline, holes } = plateShape(L, k);
    return {
      name: 'pinion-' + L.layers[k].name.toLowerCase(), height: plate.width, holes,
      outer: outline.map(([x, y]) => {
        // Radial relief is easy to tune per printer. It gives radial clearance to the exact profile.
        const scale = 1 - toothRelief / Math.hypot(x, y);
        return [x * scale, y * scale];
      }),
    };
  });
  const spacer = (name, height) => ({ name, height, outer: spacerRadius, holes: [hole(screwRadius)] });
  const parts = [
    { name: 'ring', height: guideWidth - 0.6, outer: L.rDrum, holes: [L.ringOutline] },
    ...gearPlates,
    { name: 'end-plate', height: journal.width, outer: guideOuter, holes: [
      hole(L.thru), ...L.crankAt.map((c) => hole(journal.od / 2 + seatClearance, c)),
      ...guideAngles.flatMap((a) => mountOffsets.map((d) => mountHole(a + d))),
      ...L.crankAt.map((_, i) => hole(11.5, polar(43, (i + 0.5) * Math.PI / 2))),
    ] },
    { name: 'ring-guide', height: guideWidth, outer: guideOutline, holes: mountOffsets.map(mountHole) },
    // Profile is centered on the cam OD for printing. Place its screw hole on the shaft axis during assembly.
    { name: 'cam', height: plate.width, outer: camRadius, holes: [hole(screwRadius, [0, -L.e])] },
    spacer('inner-spacer', endGap),
    spacer('outer-spacer', 1),
    ...(plates === 2 ? [spacer('middle-spacer', plateGap)] : []),
  ];
  return { L, parts, guideAngles, journalZ, endGap, gearPlates, toothRelief };
}
