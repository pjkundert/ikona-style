// 3D-printable demonstrator for an Ikona-style pair, built on stock bearings. Dimensions in mm.
//
// The ring is a tray that stays on the desk. The inner assembly is a spool: a web, a hollow tube and a carrier,
// turned by hand. The carrier holds M crank pins in bearings, the web holds their tips, and a keyed cam on each
// pin runs in a bearing in each pinion plate. The spool turns on two bearings on a post fixed in the tray, which
// centres it on the ring: without the post it could shift around a circle of radius e while the pins spin,
// instead of turning. Turning the carrier by phi turns every pin by -phi Z1/d relative to the carrier.
//
// Axial load path. Everything rests on the part below it, so lifting the tube lifts the whole inner assembly
// off the post. The web hangs on the bottom centre bearing by a lip over its outer race; that bearing's inner
// race sits on a spacer on the post's nut. The carrier sits on the tube's shoulder and is driven by its hex.
// The top centre bearing only locates the tube's top end. Each cam stack rests on its web bearing (lip below),
// or on a shaft collar when there is no web, and the pins hang from the carrier by their pointer collars. Each
// pinion plate hangs on its cam's flange by a lip over its bearing's outer race. No printed face rubs on
// another, and nothing that turns touches the tray.
//
// Printing. Each printed part says which face goes on the bed (print: 'up' as assembled, or 'flip'). Overhangs
// step out by at most a 45° stair, so no part needs supports: the tube's shoulder is chamfered underneath, and
// the web's bearing lip steps in. The pinions' flanks are offset inward along their normals by toothClearance.
//
// parts: [{ id, name, kind: 'printed'|'bearing'|'steel', qty, rank, layers, copies, print? }], in mm, z up from
// the tray floor. layers: [{ z0, z1, outer, holes }]; outer and each hole are a polygon or { r, c }. copies:
// [{ frame, at, rot, j?, k? }], frame 'tray' (fixed), 'carrier' (turns phi), 'crank' (pin j: on its axis,
// turns phi + E) or 'plate' (plate k: centred at R(phi) e u(E + alpha_k), turns phi). rank orders the explode:
// the tray is 0, and a part moves rank / maxRank of the explode distance (negative moves it down).
import { hubLayout, hubPose, plateShape } from './hub.js';

const TAU = 2 * Math.PI;

/** Deep-groove bearings, d × D × B mm. Check the supplier's datasheet. */
export const BEARINGS = {
  608: [8, 22, 7], 688: [8, 16, 5], 625: [5, 16, 5], 623: [3, 10, 4], MR105: [5, 10, 4], MR85: [5, 8, 2.5], MR63: [3, 6, 2.5],
  6700: [10, 15, 4], 6800: [10, 19, 5], 6801: [12, 21, 5], 6802: [15, 24, 5], 6803: [17, 26, 5], 6804: [20, 32, 7],
  6805: [25, 37, 7], 6808: [40, 52, 7], 6810: [50, 65, 7], 6812: [60, 78, 10],
};
/** Race shoulders are estimates: inner d + 0.3 (D - d), outer D - 0.3 (D - d). */
export function bearingSpec(name) {
  const [d, D, B] = BEARINGS[name] ?? [];
  if (!D) throw new RangeError(`Unknown bearing ${name}`);
  return { name: String(name), d, D, B, innerLand: d + 0.3 * (D - d), outerLand: D - 0.3 * (D - d) };
}
const lipHole = (b) => (b.outerLand + b.D) / 4; // a seat's lip bears on the outer race only
const raceFace = (b) => b.innerLand / 2 - 0.15; // a flange, spacer or washer bears on the inner race only

export const TRAY_PAIRS = {
  '61/60': { ringTeeth: 61, pinionTeeth: 60, note: '61:1, d = 1' },
  '41/39': { ringTeeth: 41, pinionTeeth: 39, note: '20.5:1, d = 2' },
  '31/30': { ringTeeth: 31, pinionTeeth: 30, note: '31:1, d = 1' },
};
const BOLTS = [30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90, 100];

const C = (r, c = [0, 0]) => ({ r, c });
const round6 = (z) => Math.round(z * 1e6) / 1e6;
const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const arc = (r, a0, a1, n, c = [0, 0]) => Array.from({ length: n + 1 }, (_, i) => {
  const a = a0 + ((a1 - a0) * i) / n; return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)];
});
/** One body whose holes change with z (bearing seats and their lips). features: [{ z0, z1, hole }]. */
function stackLayers(outer, z0, z1, features) {
  const cuts = [...new Set([z0, z1, ...features.flatMap((f) => [f.z0, f.z1])].map(round6))]
    .filter((z) => z >= round6(z0) && z <= round6(z1)).sort((a, b) => a - b);
  return cuts.slice(1).map((b, i) => {
    const a = cuts[i], mid = (a + b) / 2;
    return { z0: a, z1: b, outer, holes: features.filter((f) => f.z0 < mid && mid < f.z1).map((f) => f.hole) };
  });
}
/** Bore for a D-shaft of diameter pin, its flat 0.5 mm deep and facing direction dir, plus radial clearance. */
export function dBore(pin, clearance, dir) {
  const r = pin / 2 + clearance, a = Math.acos((pin / 2 - 0.5 + clearance) / r);
  return arc(r, dir + a, dir + TAU - a, 48);
}
function hull(pts) { // monotone chain, counter-clockwise
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => list.reduce((h, q) => { while (h.length > 1 && cross(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); return h; }, []);
  const lo = half(p), hi = half(p.reverse());
  return [...lo.slice(0, -1), ...hi.slice(0, -1)];
}

/**
 * Offset a closed outline by d along its normals (d < 0 moves it inward). Each vertex moves along the bisector
 * of its edges' normals; where the outline curves more tightly than |d|, the loops this leaves are cut out.
 */
export function offsetOutline(pts, d) {
  if (!d) return pts.map(([x, y]) => [x, y]);
  const n = pts.length, area = pts.reduce((s, [x, y], i) => { const [u, v] = pts[(i + 1) % n]; return s + x * v - u * y; }, 0);
  const s = Math.sign(area), normal = (i) => {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % n], l = Math.hypot(bx - ax, by - ay) || 1;
    return [(s * (by - ay)) / l, (-s * (bx - ax)) / l];
  };
  const moved = pts.map((p, i) => {
    const a = normal((i - 1 + n) % n), b = normal(i), m = [a[0] + b[0], a[1] + b[1]], ml = Math.hypot(...m) || 1, u = [m[0] / ml, m[1] / ml];
    const k = d / Math.max(0.5, u[0] * a[0] + u[1] * a[1]);
    return [p[0] + u[0] * k, p[1] + u[1] * k];
  });
  const near = nearestOn(pts);
  return moved.filter(([x, y]) => near(x, y, 3 * Math.abs(d)) > 0.98 * Math.abs(d));
}
/** Distance from a point to a closed outline, searching only the edges within reach of its polar angle. */
export function nearestOn(poly, bins = 720) {
  const buckets = Array.from({ length: bins }, () => []), bin = (x, y) => Math.floor(((Math.atan2(y, x) / TAU + 1) % 1) * bins) % bins;
  poly.forEach(([ax, ay], i) => {
    const [bx, by] = poly[(i + 1) % poly.length];
    for (const b of new Set([bin(ax, ay), bin(bx, by)])) buckets[b].push(i);
  });
  return (x, y, reach) => {
    const span = Math.ceil((reach / Math.max(Math.hypot(x, y), 1) / TAU) * bins) + 1, b0 = bin(x, y);
    let best = Infinity;
    for (let k = -span; k <= span; k++) for (const i of buckets[(b0 + k + bins) % bins]) {
      const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
      const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
      best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    }
    return best;
  };
}

/**
 * Tray layout and parts. The web, a hollow tube and the carrier form one spool, which turns on two centre
 * bearings on the post: one in the web and one in the tube's top end, which stands `above` mm over the carrier.
 * Plate bearings are chosen to leave minWall around the pin in each cam.
 */
export function printableTray({ pair = '61/60', ringRoot = 48, drumWall = 5, plates = 1, cranks = 4, web = true,
  pin = 5, post = 8, pinBearing = '625', centreBearing = '688', plateBearing = null, toothClearance = 0.15,
  seat = 0.05, camClearance = 0.05, gap = 0.8, lip = 1.2, minWall = 1.5, tubeWall = 2, above = 6, tol = 0.004 } = {}) {
  const spec = TRAY_PAIRS[pair];
  if (!spec) throw new RangeError(`Unknown tooth pair ${pair}`);
  if (![1, 2].includes(plates)) throw new RangeError('Use one or two pinion plates');
  if (!Number.isInteger(cranks) || cranks < 3 || cranks > 6) throw new RangeError('Use three to six crank pins');
  if (![toothClearance, seat, camClearance].every((c) => Number.isFinite(c) && c >= 0 && c <= 0.4)) throw new RangeError('Clearances run from 0 to 0.4 mm');
  const nb = bearingSpec(pinBearing), cb = bearingSpec(centreBearing);
  if (nb.d !== pin || cb.d !== post) throw new RangeError('The pin and the post must fit their bearings');
  const pinFit = 0.1, tubeBore = cb.innerLand / 2 + 0.4, tubeR = tubeBore + tubeWall; // the bore clears the centre bearings' inner races
  const L0 = hubLayout({ ringTeeth: spec.ringTeeth, pinionTeeth: spec.pinionTeeth, ringRoot, drumWall, plates, cranks, thru: tubeR, tol });
  const e = L0.e, needBore = 2 * (camClearance + e + pin / 2 + pinFit + minWall);
  const pick = plateBearing ?? Object.keys(BEARINGS).filter((k) => BEARINGS[k][0] >= needBore)
    .sort((a, b) => BEARINGS[a][1] - BEARINGS[b][1] || BEARINGS[a][2] - BEARINGS[b][2])[0];
  if (!pick) throw new RangeError('No listed bearing is large enough for the cam');
  const pb = bearingSpec(pick), rHole = pb.D / 2 + seat;
  // The plate holes become bearing seats: hubLayout's plateBearingRadius, without deriving the teeth again.
  const L = { ...L0, rHole, webs: { bore: L0.rCrank - rHole - L0.rBore, root: L0.rPlateRoot - L0.rCrank - rHole,
    between: 2 * L0.rCrank * Math.sin(Math.PI / cranks) - 2 * rHole } };
  const { rDrum, rCrank, crankAt } = L;

  // Radii. The tube's hex end holds the top bearing; under the hex, a shoulder carries the carrier.
  const keyIn = cb.D / 2 + seat + 2, keyOut = keyIn / Math.cos(Math.PI / 6), rShoulder = keyOut + 0.8, rCounter = rShoulder + 0.3;
  const stair = 0.5, nStair = Math.ceil((rShoulder - tubeR) / stair), chamfer = nStair * stair; // a 45° stair under the shoulder

  // Heights. The plates hang between the web and the carrier, inside the tray's teeth.
  const nc = web ? 1 : 2; // bearings per carrier seat: two when the pins are cantilevered
  const base = 10, pocket = 5.6, flange = 1.5, slack = 0.2, collar = { r: 5, h: 5 }, nutH = 6.5, spacerH = 1.5, hexKey = 3;
  const plateT = pb.B + lip, webT = Math.max(cb.B, web ? nb.B : 0) + lip;
  const w0 = nutH + spacerH, w1 = w0 + webT, pz = [];
  for (let k = 0, p = web ? w1 + gap + flange : Math.max(w1 + gap, 1.5 + collar.h + flange); k < plates; k++, p += plateT + gap + flange) pz.push(p);
  const top = pz[plates - 1] + plateT, H = top + 0.5, c0 = H + gap, zStair = top + 0.3, zShoulder = zStair + chamfer;
  const carT = Math.max(zShoulder + hexKey - c0, nc * nb.B + lip), c1 = c0 + carT;
  const tubeTop = c1 + above, pinTop = c1 + 6.6, pinBottom = web ? w1 - nb.B : pz[0] - flange - collar.h;
  const headTop = -base + pocket, boltLength = BOLTS.find((b) => b >= tubeTop - 1 - headTop) ?? Math.ceil(tubeTop - headTop);

  const rWeb = web ? Math.min(L.rRingTip - 1, rCrank + nb.D / 2 + 3) : cb.D / 2 + seat + 2.5;
  const rc = pb.d / 2 - camClearance, rf = raceFace(pb), rs = raceFace(nb);
  const hexOf = (rIn, c = [0, 0]) => arc(rIn / Math.cos(Math.PI / 6), 0, TAU, 6, c).slice(0, 6);
  const handleAt = rot([0, rDrum - 7], 0); // over pin 0, between two windows
  let rw = 12; const rwc = () => rDrum - 3 - rw, mid = (j) => rot([0, 1], (TAU * (j + 0.5)) / cranks);
  const fits = () => Math.hypot(...[0, 1].map((i) => mid(0)[i] * rwc() - crankAt[0][i])) >= rw + nb.D / 2 + 2 && rwc() - rw >= rCounter + 2;
  while (rw > 3 && !fits()) rw -= 0.25;
  const windows = crankAt.map((_, j) => C(rw, mid(j).map((v) => v * rwc())));

  const parts = [];
  const add = (id, name, kind, layers, copies, extra = {}) => parts.push({ id, name, kind, layers, copies, qty: copies.length, ...extra });
  const fixed = [{ frame: 'tray', at: [0, 0], rot: 0 }], onCarrier = [{ frame: 'carrier', at: [0, 0], rot: 0 }];
  const atPins = (frame, k) => crankAt.map((at, j) => ({ frame, at, rot: 0, j, k }));
  const onPins = (r = 0) => crankAt.map((_, j) => ({ frame: 'crank', at: [0, 0], rot: r, j }));
  const races = (b, z, n = 1) => Array.from({ length: n }, (_, i) => ({ z0: z + i * b.B, z1: z + (i + 1) * b.B, outer: C(b.D / 2), holes: [C(b.d / 2)] }));
  const disc = (r, z0, z1, hole) => [{ z0, z1, outer: C(r), holes: hole ? [hole] : [] }];
  const roundHole = C(pin / 2 + pinFit), postHole = C(post / 2 + 0.2), bore = C(tubeBore);
  // The centre lip steps in from the bearing's outer race toward the tube's bore, so it prints without sagging.
  const lipStairs = (z0, z1) => [0, 1, 2].map((i) => ({ z0: z0 + ((z1 - z0) * i) / 3, z1: z0 + ((z1 - z0) * (i + 1)) / 3,
    hole: C(lipHole(cb) - (i * (lipHole(cb) - tubeBore)) / 4) }));
  const stairs = Array.from({ length: nStair }, (_, i) => ({ z0: zStair + i * stair, z1: zStair + (i + 1) * stair,
    r: tubeR + ((i + 1) * (rShoulder - tubeR)) / nStair }));

  add('tray', `Tray: ring of ${L.Z1} teeth on a solid base`, 'printed', [
    { z0: -base, z1: headTop, outer: C(rDrum), holes: [hexOf(6.65)] },
    { z0: headTop, z1: 0, outer: C(rDrum), holes: [postHole] },
    { z0: 0, z1: H, outer: C(rDrum), holes: [L.ringOutline] },
  ], fixed, { mesh: true, print: 'up' });
  add('bolt', `M${post} × ${boltLength} hex bolt: the post, its head in the tray's pocket`, 'steel',
    [{ z0: headTop - 5.3, z1: headTop, outer: hexOf(6.5), holes: [] }, ...disc(post / 2, headTop, headTop + boltLength)], fixed, { rank: -2 });
  add('post-nut', `M${post} nut: clamps the post to the floor`, 'steel', [{ z0: 0, z1: nutH, outer: hexOf(6.5), holes: [postHole] }], fixed);
  add('post-spacer', 'Post spacer under the web bearing', 'printed', disc(raceFace(cb), nutH, w0, postHole), fixed, { print: 'up' });
  add('centre-low', `${cb.name} in the ${web ? 'web' : 'hub'}, on the post`, 'bearing', races(cb, w0), onCarrier, { bearing: cb });
  add('web', web ? 'Web and tube: one part; the carrier sits on the tube' : 'Hub and tube: one part; the carrier sits on the tube', 'printed', [
    ...stackLayers(C(rWeb), w0, w1, [
      { z0: w0, z1: w0 + cb.B, hole: C(cb.D / 2 + seat) }, ...lipStairs(w0 + cb.B, w1),
      ...(web ? crankAt.flatMap((c) => [{ z0: w0, z1: w1 - nb.B, hole: C(lipHole(nb), c) }, { z0: w1 - nb.B, z1: w1, hole: C(nb.D / 2 + seat, c) }]) : []),
    ]),
    ...disc(tubeR, w1, zStair, bore), ...stairs.flatMap((s) => disc(s.r, s.z0, s.z1, bore)),
    { z0: zShoulder, z1: tubeTop - cb.B, outer: hexOf(keyIn), holes: [bore] },
    { z0: tubeTop - cb.B, z1: tubeTop, outer: hexOf(keyIn), holes: [C(cb.D / 2 + seat)] },
  ], onCarrier, { print: 'up' });
  add('centre-top', `${cb.name} in the top of the tube, on the post`, 'bearing', races(cb, tubeTop - cb.B), onCarrier, { bearing: cb });
  if (web) add('web-brg', `${nb.name} in the web, at each pin tip`, 'bearing', races(nb, w1 - nb.B), atPins('carrier'), { bearing: nb });
  add('pin', `Crank pin: ${pin} mm D-shaft, ${(pinTop - pinBottom).toFixed(1)} mm long`, 'steel',
    [{ z0: pinBottom, z1: pinTop, outer: dBore(pin, 0, TAU / 4), holes: [] }], onPins());
  const spacer = (z0, z1) => disc(rs, z0, z1, roundHole);
  if (web) add('spacer-low', 'Pin spacer: web bearing to the first cam', 'printed', spacer(w1, pz[0] - flange), onPins(), { print: 'up' });
  else add('collar', `${pin} mm shaft collar under the cams`, 'steel', disc(collar.r, pinBottom, pinBottom + collar.h, roundHole), onPins());
  L.layers.forEach((layer, k) => {
    const p = pz[k], n = layer.name.toLowerCase(), last = k === plates - 1, throwAt = [0, e];
    add(`cam-${n}`, `Cam ${layer.name}: throw ${Math.round((layer.alpha * 180) / Math.PI)}° from the pin's flat`, 'printed', [
      { z0: p - flange, z1: p, outer: C(rf, throwAt), holes: [dBore(pin, pinFit, TAU / 4 - layer.alpha)] },
      { z0: p, z1: p + pb.B, outer: C(rc, throwAt), holes: [dBore(pin, pinFit, TAU / 4 - layer.alpha)] },
    ], onPins(layer.alpha), { plate: k, print: 'up' });
    add(`brg-${n}`, `${pb.name} in pinion ${layer.name}`, 'bearing', races(pb, p), atPins('plate', k), { bearing: pb });
    const outline = offsetOutline(plateShape(L, k).outline, -toothClearance);
    add(`plate-${n}`, `Pinion ${layer.name}: ${L.Z2} teeth`, 'printed', stackLayers(outline, p, p + plateT, [
      { z0: p, z1: p + plateT, hole: C(L.rBore) },
      ...crankAt.flatMap((c) => [{ z0: p, z1: p + pb.B, hole: C(rHole, c) }, { z0: p + pb.B, z1: p + plateT, hole: C(lipHole(pb), c) }]),
    ]), [{ frame: 'plate', at: [0, 0], rot: 0, k }], { mesh: true, print: 'flip' });
    if (!last) add(`spacer-${n}`, `Pin spacer between cams ${layer.name} and ${L.layers[k + 1].name}`, 'printed', spacer(p + pb.B, pz[k + 1] - flange), onPins(), { print: 'up' });
  });
  add('spacer-top', 'Pin spacer: last cam to the carrier', 'printed', spacer(top - lip, c1 - nc * nb.B - slack), onPins(), { print: 'up' });
  add('carrier', 'Carrier: on the tube\'s shoulder, driven by its hex; turn it by the handle', 'printed', [
    ...stackLayers(C(rDrum), c0, c1, [
      ...stairs.filter((s) => s.z1 > c0 + 1e-9).map((s) => ({ z0: Math.max(c0, s.z0), z1: s.z1, hole: C(s.r + 0.3) })),
      { z0: zShoulder, z1: c1, hole: hexOf(keyIn + 0.15) },
      ...crankAt.flatMap((c) => [{ z0: c0, z1: c1 - nc * nb.B, hole: C(lipHole(nb), c) }, { z0: c1 - nc * nb.B, z1: c1, hole: C(nb.D / 2 + seat, c) }]),
      ...windows.map((hole) => ({ z0: c0, z1: c1, hole })),
    ]),
    { z0: c1, z1: c1 + 14, outer: C(4, handleAt), holes: [] },
  ], onCarrier, { print: 'up' });
  add('carrier-brg', `${nb.name}${nc > 1 ? ' pair' : ''} in the carrier, at each pin`, 'bearing', races(nb, c1 - nc * nb.B, nc), atPins('carrier'), { bearing: nb });
  add('pin-washer', 'Pin washer on the carrier bearing', 'printed', spacer(c1, c1 + 0.6), onPins(), { print: 'up' });
  const blade = hull([...arc(4.5, 0, TAU, 36), ...arc(1.6, 0, TAU, 18, [0, 8.5])]);
  add('pointer', 'Pointer: keyed to the pin\'s flat, glued', 'printed', [
    { z0: c1 + 0.6, z1: c1 + 4.1, outer: C(4.5), holes: [dBore(pin, pinFit / 2, TAU / 4)] },
    { z0: c1 + 4.1, z1: pinTop, outer: blade, holes: [dBore(pin, pinFit / 2, TAU / 4)] },
  ], onPins(), { print: 'flip' });

  // Explode order: bottom to top, except the top bearing, which lifts just out of the tube's end.
  const order = parts.filter((p) => p.rank === undefined && p.id !== 'centre-top');
  order.splice(order.findIndex((p) => p.id === 'web') + 1, 0, parts.find((p) => p.id === 'centre-top'));
  order.forEach((p, i) => { p.rank = i; });
  const maxRank = Math.max(...parts.map((p) => p.rank));
  const fit = {
    camWall: rc - e - pin / 2 - pinFit, webs: L.webs, webRadius: rWeb, ringTip: L.rRingTip, plateBore: L.rBore, toothClearance,
    tube: { bore: tubeBore, outer: tubeR, key: keyIn, shoulder: rShoulder }, orbitClearance: L.rBore - e - tubeR,
    carrierSeats: rCrank - nb.D / 2 - seat - rCounter, windowRadius: rw,
  };
  fit.ok = fit.camWall >= minWall - 1e-9 && Math.min(...Object.values(L.webs)) >= 2 && rWeb <= L.rRingTip - 1 + 1e-9 && fit.carrierSeats >= 2;
  return { L, e, pair, plates, cranks, web, parts, maxRank, bearings: { plate: pb, pin: nb, centre: cb },
    z: { base, w0, w1, pz, top, H, c0, c1, tubeTop, pinTop, pinBottom }, lengths: { bolt: boltLength, pin: pinTop - pinBottom }, fit };
}

/** Parts to buy and print: [{ kind, id, name, qty }], bearings counted per race pair. */
export function trayBom(T) {
  return T.parts.map((p) => ({ kind: p.kind, id: p.id, name: p.name,
    qty: p.copies.length * (p.kind === 'bearing' ? p.layers.length : 1), bearing: p.bearing }));
}

/** Pose for carrier angle phi (rad), the tray fixed. pin: each pin's angle; plates: centre and rotation. */
export function trayPose(L, phi) {
  const h = hubPose(L, -phi);
  const plates = h.plates.map(({ x, y }) => { const [px, py] = rot([x, y], phi); return { x: px, y: py, rot: phi }; });
  return { phi, E: h.eccentric, pin: phi + h.eccentric, plates };
}

/** World placement of a part copy at a pose: origin [x, y] and rotation. */
export function copyPlacement(L, pose, copy) {
  const { frame, at, rot: r } = copy;
  if (frame === 'tray') return { o: at, a: r };
  if (frame === 'carrier') return { o: rot(at, pose.phi), a: pose.phi + r };
  if (frame === 'crank') return { o: rot(L.crankAt[copy.j], pose.phi), a: pose.pin + r };
  const p = pose.plates[copy.k];
  return { o: [p.x + rot(at, p.rot)[0], p.y + rot(at, p.rot)[1]], a: p.rot + r };
}

/**
 * Parts that move relative to each other must not overlap. Checked for printed and steel parts whose
 * z ranges overlap, at sampled poses: each pair of shapes must be apart, or one must lie inside a round
 * hole of the other. Polygon outlines count as their bounding circle and polygon holes as their inscribed
 * circle about the part's origin. The gear mesh (tray with plates) is checked elsewhere.
 */
export function trayInterference(T, { samples = 12, clearance = 0.2 } = {}) {
  const { L } = T, found = [];
  const circleOf = (shape, inner) => {
    if (!Array.isArray(shape)) return shape;
    const radii = shape.map(([x, y]) => Math.hypot(x, y));
    return C(inner ? Math.min(...radii) : Math.max(...radii));
  };
  const items = T.parts.filter((p) => p.kind !== 'bearing').flatMap((part) => part.copies.flatMap((copy) =>
    part.layers.map((layer) => ({ part, copy, layer, outer: circleOf(layer.outer, false), holes: layer.holes.filter(Boolean).map((h) => circleOf(h, true)) }))));
  const sameBody = (a, b) => a.frame === b.frame && (a.frame === 'tray' || a.frame === 'carrier' || (a.frame === 'crank' ? a.j === b.j : a.k === b.k));
  for (let s = 0; s < samples; s++) {
    const pose = trayPose(L, (TAU * s) / (samples * L.ratio) + 0.37 * s);
    const placed = items.map((it) => {
      const { o, a } = copyPlacement(L, pose, it.copy), place = (c) => { const [x, y] = rot(c.c, a); return { r: c.r, c: [o[0] + x, o[1] + y] }; };
      return { ...it, o: place(it.outer), h: it.holes.map(place) };
    });
    for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) {
      const A = placed[i], B = placed[j];
      if (A.part === B.part && sameBody(A.copy, B.copy)) continue;
      if (sameBody(A.copy, B.copy) || (A.part.mesh && B.part.mesh)) continue;
      if (Math.min(A.layer.z1, B.layer.z1) - Math.max(A.layer.z0, B.layer.z0) <= 1e-6) continue;
      const dist = (p, q) => Math.hypot(p.c[0] - q.c[0], p.c[1] - q.c[1]);
      const apart = dist(A.o, B.o) >= A.o.r + B.o.r + clearance;
      const inside = (X, Y) => Y.h.some((h) => dist(X.o, h) + X.o.r <= h.r - clearance);
      if (!apart && !inside(A, B) && !inside(B, A)) found.push(`${A.part.id} × ${B.part.id} at z ${Math.max(A.layer.z0, B.layer.z0).toFixed(1)}`);
    }
  }
  return [...new Set(found)];
}
