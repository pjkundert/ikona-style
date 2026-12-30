// Damper hub (hub.js, hub.html): the world poses mesh, crank lobes sit in the plate holes, the SR
// commutation partitions a rotor pole pitch, and the sizing scales as claimed.
import { jointLayout, jointPose } from '../src/joint.js';
import assert from 'node:assert/strict';
import { hubLayout, hubPose, plateShape, srPhase, srPhases, hubSizing, HUB_PRESETS, polygonMoments,
  crankDrive, crankCommutation, crankTorqueSummary } from '../src/hub.js';
import { printableTray, trayPose, trayInterference, copyPlacement, offsetOutline, nearestOn } from '../src/hub-print.js';
const TAU = 2 * Math.PI;

function radial(outline) { // star-shaped boundary radius by angle
  const p = outline.map(([x, y]) => [((Math.atan2(y, x) % TAU) + TAU) % TAU, Math.hypot(x, y)]).sort((a, b) => a[0] - b[0]);
  p.push([p[0][0] + TAU, p[0][1]]);
  return (t) => { t = ((t % TAU) + TAU) % TAU; let lo = 0, hi = p.length - 1; if (t < p[0][0]) t += TAU;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; (p[mid][0] <= t ? (lo = mid) : (hi = mid)); }
    return p[lo][1] + ((t - p[lo][0]) / (p[hi][0] - p[lo][0] || 1)) * (p[hi][1] - p[lo][1]); };
}

// 1. every plate of every preset, posed in the world (non-rotating, on its orbit) and taken into the turning
//    ring's frame: never overlaps the ring, and always touches it, over two mesh periods of the drum
for (const [name, p] of Object.entries(HUB_PRESETS)) for (const plates of [2, 3]) {
  const L = hubLayout({ ...p, plates, tol: 1e-7 }), R = radial(L.ringOutline), steps = 60; // full outlines
  assert.ok(L.layout.meshes, `${name}: layout meshes`);
  for (let k = 0; k < L.layers.length; k++) {
    const { outline } = plateShape(L, k); let pen = -Infinity, minTouch = Infinity;
    for (let s = 0; s < steps; s++) {
      const drum = ((2 * TAU) / L.Z1) * (s / steps), pose = hubPose(L, drum), pl = pose.plates[k], c = Math.cos(-drum), sn = Math.sin(-drum);
      let touch = 0;
      for (const [x, y] of outline) {
        const X = x + pl.x, Y = y + pl.y, u = c * X - sn * Y, v = sn * X + c * Y, gap = R(Math.atan2(v, u)) - Math.hypot(u, v);
        pen = Math.max(pen, -gap / L.m); if (gap < 0.01 * L.m) touch++;
      }
      minTouch = Math.min(minTouch, touch);
    }
    assert.ok(pen < 1e-3, `${name} plates=${plates} layer ${k}: overlaps the ring by ${pen.toFixed(4)} m`);
    assert.ok(minTouch > 0, `${name} plates=${plates} layer ${k}: lost contact`);
  }
  // crank lobe centres (journal + e at the layer's phase, turning with E) coincide with the plate holes
  const pose = hubPose(L, 0.37);
  L.layers.forEach((l, k) => L.crankAt.forEach(([cx, cy]) => {
    const lobe = [cx - L.e * Math.sin(pose.eccentric + l.alpha), cy + L.e * Math.cos(pose.eccentric + l.alpha)];
    const hole = [cx + pose.plates[k].x, cy + pose.plates[k].y];
    assert.ok(Math.hypot(lobe[0] - hole[0], lobe[1] - hole[1]) < 1e-9);
  }));
  assert.ok(L.webs.bore > 0.5 && L.webs.root > 0.5 && L.webs.between > 0.5, `${name}: plate webs ${JSON.stringify(L.webs)}`);
}
console.log('hub poses mesh, cranks align ok');

// 2. SR commutation: exactly one phase per stroke, for motoring and generating, either direction
for (const [Ns, Nr] of [[6, 4], [8, 6], [12, 8]]) for (const gen of [false, true]) for (const dir of [1, -1]) {
  const seen = new Set();
  for (let i = 0; i < 720; i++) { const ph = srPhase((TAU * (i + 0.5)) / 720, dir, gen, Ns, Nr); assert.ok(ph >= 0, `${Ns}/${Nr}`); seen.add(ph); }
  assert.equal(seen.size, srPhases(Ns, Nr));
}
// motoring excites the phase the rotor is approaching; generating the one it has just passed
assert.equal(srPhase(-0.1, 1, false), 0); assert.equal(srPhase(0.1, 1, true), 0); assert.equal(srPhase(0.1, -1, false), 0);
console.log('SR commutation ok');

// 3. sizing: ratio and speeds; a torque-sized rotor's inertance does not depend on the ratio
const L = hubLayout(), S = hubSizing(L, { rotorRadius: 14, stackLength: 20 }, { Fpeak: 2000, vmax: 2 });
assert.equal(S.ratio, 20.5);
assert.ok(Math.abs(S.rpmPerMs - (20.5 / 0.037) * 60 / TAU) < 1e-6);
assert.ok(S.Fcap < S.Treq * 20.5 * 0.9 / 0.037 && S.Tcap < S.Treq); // a 28 mm rotor cannot make 2 kN at 20:1
const sq = polygonMoments([[0, 0], [2, 0], [2, 2], [0, 2]]); assert.ok(Math.abs(sq.area - 4) < 1e-12 && Math.abs(sq.J - 32 / 3) < 1e-12);
for (const N of [10, 20, 100]) { // rotor radius from the torque at fixed length: b = J (N/r)^2 is the same
  const r = 0.037, F = 2000, T = (F * r) / (N * 0.9), V = T / 30e3, len = 0.05, rr = Math.sqrt(V / (Math.PI * len));
  const b = 0.5 * 7850 * V * rr * rr * (N / r) ** 2;
  assert.ok(Math.abs(b / hubSizing(L, { stackLength: 50 }, { Fpeak: F }).bSized - 1) < 1e-9);
}
// a flywheel adds b = J (N/r)^2: a 40 x 10 mm steel disc at 20.5:1 on a 37 mm drum is about 97 kg
const F0 = hubSizing(L), F1 = hubSizing(L, { flywheelRadius: 40, flywheelThickness: 10 });
const Jf = 0.5 * 7850 * Math.PI * 0.04 ** 4 * 0.01;
assert.ok(Math.abs(F1.b.flywheel - Jf * (20.5 / 0.037) ** 2) < 1e-9 && F1.b.flywheel > 90 && F1.b.flywheel < 100 && F0.b.flywheel === 0);
assert.ok(Math.abs(F1.bTotal - F0.bTotal - F1.b.flywheel) < 0.01 * F1.b.flywheel && F1.amplification > 50); // (the shaft grows a little)
assert.ok(Math.abs(F1.Finertial - F1.bTotal * 9.81) < 1e-9);
console.log('hub sizing ok');

// 4. Through bore and drive fit, including the narrowest gearbox in the viewer.
for (const preset of Object.values(HUB_PRESETS)) {
  const open = hubLayout({ ...preset, cranks: 6, ringRoot: 38, thru: 8, crankMachines: {} });
  assert.equal(open.rShaftLobe, 0);
  assert.ok(Math.min(...Object.values(open.webs)) > 0.5);
  assert.ok(Object.values(open.drive.margins).every((gap) => gap > 0.5));
  assert.ok(crankDrive(open, { rotorRadius: 20 }).margins.neighbors < 0);
  const central = hubLayout({ ...preset, cranks: 6, ringRoot: 38 });
  assert.deepEqual(hubPose(open, 0.37), hubPose(central, 0.37));
  assert.deepEqual(plateShape(open, 1).outline, plateShape(central, 1).outline);
}
const open = hubLayout({ ringRoot: 38, thru: 6, crankMachines: { count: 5 } });
assert.deepEqual(crankDrive(open, { count: 3 }).machines.map(({ crank }) => crank), [0, 1, 3]);
const driven = hubSizing(open), one = hubSizing({ ...open, drive: crankDrive(open, { count: 1 }) });
assert.equal(driven.Jshaft, 0);
assert.equal(driven.b.rotor, 0);
assert.ok(Math.abs(driven.Tcap - 5 * one.Tcap) < 1e-12);
assert.ok(Math.abs(driven.b.crankRotors - 5 * one.b.crankRotors) < 1e-12);
assert.ok(Math.abs(driven.lobeForceAtCapacity - one.lobeForceAtCapacity) < 1e-12);
assert.equal(hubSizing({ ...open, drive: crankDrive(open, { count: 0 }) }).Tcap, 0);
for (const [Ns, Nr, count] of [[4, 4, 3], [6, 4, 5], [8, 6, 1], [12, 8, 5]]) {
  const drive = crankDrive(open, { Ns, Nr, count });
  for (let i = 0; i < 720; i++) for (const dir of [-1, 1]) {
    const angle = TAU * i / (720 * Nr);
    const motoring = crankCommutation(drive, angle, dir, false);
    assert.ok(motoring.some(({ torque }) => torque > 1e-9), `${Ns}/${Nr} at ${angle}`);
    assert.deepEqual(motoring, crankCommutation(drive, angle, -dir, true));
  }
  assert.ok(crankCommutation(drive, 0, 0, false).every(({ phase }) => phase === -1));
}
const staggered = crankTorqueSummary(open.drive);
const aligned = crankTorqueSummary(crankDrive(open, { stagger: false }));
for (let i = 0; i < 2; i++) {
  assert.equal(staggered[i].coverage, 1);
  assert.ok(staggered[i].ripple < aligned[i].ripple);
}
console.log('through bore, crank drive fit, sizing and four-quadrant commutation ok');

// 5. Printed teeth. The pinions' flanks are offset inward along their normals, so over a mesh period each plate
// clears the ring by the tooth clearance, measured as the Euclidean distance both ways, and by no more.
{
  const circle = Array.from({ length: 360 }, (_, i) => [10 * Math.cos((TAU * i) / 360), 10 * Math.sin((TAU * i) / 360)]);
  for (const [x, y] of offsetOutline(circle, -0.5)) assert.ok(Math.abs(Math.hypot(x, y) - 9.5) < 1e-3);
  const square = [[0, 0], [4, 0], [4, 4], [0, 4]], near = nearestOn(square);
  for (const [x, y, want] of [[2, 1, 1], [3.5, 2, 0.5], [6, 4, 2], [2, 2, 2]]) assert.ok(Math.abs(near(x, y, 9) - want) < 1e-12);
}
for (const [pair, plates] of [['61/60', 2], ['41/39', 1], ['31/30', 1]]) {
  const T = printableTray({ pair, plates }), { L } = T, c = T.fit.toothClearance, toRing = nearestOn(L.ringOutline);
  for (let k = 0; k < plates; k++) {
    const outline = T.parts.find((p) => p.id === `plate-${L.layers[k].name.toLowerCase()}`).layers[0].outer;
    for (let s = 0; s < 12; s++) {
      const drum = (TAU / L.Z1) * (s / 12) + 0.01, { x, y } = hubPose(L, drum).plates[k], cs = Math.cos(-drum), sn = Math.sin(-drum);
      const posed = outline.map(([px, py]) => { const u = px + x, v = py + y; return [u * cs - v * sn, u * sn + v * cs]; });
      const toPinion = nearestOn(posed);
      const gap = Math.min(...posed.map(([u, v]) => toRing(u, v, 1)), ...L.ringOutline.map(([u, v]) => toPinion(u, v, 1)));
      assert.ok(gap > c - 0.015 && gap < c + 0.01, `${pair} plate ${L.layers[k].name}: clearance ${gap}`);
    }
  }
}
console.log('printed teeth clear the ring by the tooth clearance ok');

// 6. Tray demonstrator: each cam stays centred in its plate's bearing, the pins turn -Z1/d relative to the carrier,
// every part has its own explode proportion, and parts that move relative to each other never overlap.
for (const plates of [1, 2]) for (const web of [true, false]) {
  const T = printableTray({ plates, web }), { L } = T, label = `${plates} plate(s), ${web ? 'web' : 'cantilevered'}`;
  assert.ok(T.fit.ok, label);
  assert.equal(new Set(T.parts.map((p) => p.rank)).size, T.parts.length, label);
  assert.equal(T.parts.find((p) => p.id === 'tray').rank, 0);
  assert.deepEqual(trayInterference(T), [], label);
  for (const phi of [0, 0.3, 1.7, -2.2]) {
    const pose = trayPose(L, phi);
    assert.ok(Math.abs(pose.pin - phi + L.ratio * phi) < 1e-9);
    for (const cam of T.parts.filter((p) => p.id.startsWith('cam-'))) for (const copy of cam.copies) {
      const { o, a } = copyPlacement(L, pose, copy), seat = copyPlacement(L, pose, { frame: 'plate', k: cam.plate, at: L.crankAt[copy.j], rot: 0 }).o;
      const throwAt = [o[0] - T.e * Math.sin(a), o[1] + T.e * Math.cos(a)];
      assert.ok(Math.hypot(throwAt[0] - seat[0], throwAt[1] - seat[1]) < 1e-9, `${label}: ${cam.id} on pin ${copy.j}`);
    }
  }
}
console.log('tray demonstrator: cams follow the plates, pins at -Z1/d, no overlaps ok');

// 7. Printing. On its bed face (print: 'up' as assembled, or 'flip'), each layer of a printed part sits within the
// layer beneath it, or steps out by at most a 45° stair, so no part needs supports.
for (const plates of [1, 2]) for (const web of [true, false]) {
  const T = printableTray({ plates, web });
  for (const part of T.parts.filter((p) => p.kind === 'printed')) {
    assert.ok(['up', 'flip'].includes(part.print), part.id);
    const zmax = Math.max(...part.layers.map((l) => l.z1)), flip = part.print === 'flip';
    const layers = part.layers.map((l) => (flip ? { ...l, z0: zmax - l.z1, z1: zmax - l.z0 } : l)), bed = Math.min(...layers.map((l) => l.z0));
    const circle = (s, inner) => (Array.isArray(s) ? { c: [0, 0], r: Math[inner ? 'min' : 'max'](...s.map(([x, y]) => Math.hypot(x, y))) } : s);
    for (const l of layers) {
      if (l.z0 <= bed + 1e-9) continue;
      const up = circle(l.outer, false);
      const held = layers.filter((m) => Math.abs(m.z1 - l.z0) < 1e-6).some((m) => {
        if (m.outer === l.outer) return true;
        const down = circle(m.outer, true);
        return Math.hypot(up.c[0] - down.c[0], up.c[1] - down.c[1]) + up.r <= down.r + 0.6;
      });
      assert.ok(held, `${part.id} overhangs at z ${l.z0.toFixed(2)} printed ${part.print}`);
    }
  }
}
console.log('printed parts need no supports ok');

// Four shafts, each turning all four pinions. Check the physical flats as well as the throws.
for (const ringRoot of [54, 64, 74]) {
  const T = jointLayout({ ringRoot }), { L, fit } = T;
  assert.deepEqual(L.layout.identical.rotateDeg, [0, 90, 180, 270]);
  assert.ok(L.layout.meshes && L.layout.shakingForce < 1e-9 && L.layout.shakingCouple > 0);
  assert.ok(Math.abs(L.webs.bore - 2.5) < 1e-9 && Math.abs(L.webs.root - 2.5) < 1e-9);
  assert.ok(fit.motorGap > 0 && fit.motorToBore > 0 && fit.seatToTube > 0 && fit.outerLand > 0);
  assert.ok(fit.camWall > 1 && Math.abs(fit.sweep - 0.5) < 1e-9);
  const cams = T.parts.filter(p => p.plate !== undefined);
  assert.equal(cams.length, 4);
  for (const cam of cams) {
    const key = cam.layers[0].holes[0], a = cam.copies[0].rot;
    for (const [x, y] of [key[0], key.at(-1)]) assert.ok(Math.abs(x * Math.sin(a) + y * Math.cos(a) - 3.5) < 1e-9);
  }
  const R = radial(L.ringOutline), plates = T.parts.filter(p => p.id.startsWith('plate-'));
  for (let step = 0; step < 64; step++) {
    const angle = TAU * step / 64, pose = jointPose(L, angle);
    assert.ok(Math.abs(pose.drum * 64 - angle) < 1e-10);
    for (const cam of cams) {
      const k = cam.plate, pl = pose.plates[k];
      for (const copy of cam.copies) {
        const { o, a } = copyPlacement(L, pose, copy);
        const [x, y] = L.crankAt[copy.j];
        assert.ok(Math.hypot(o[0] - T.e * Math.sin(a) - x - pl.x, o[1] + T.e * Math.cos(a) - y - pl.y) < 1e-8);
      }
      assert.ok(L.rBore - Math.hypot(pl.x, pl.y) >= L.thru + 0.5 - 1e-9);
      let gap = Infinity;
      for (const [x, y] of plates[k].layers[0].outer) {
        const u = x + pl.x, v = y + pl.y;
        gap = Math.min(gap, R(Math.atan2(v, u) - pose.drum) - Math.hypot(u, v));
      }
      assert.ok(Math.abs(gap) < 0.01, 'quarter-phase mesh gap ' + gap);
    }
  }
}
console.log('servo sleeve clearance, cam flats, shaft synchronization and four meshes ok');
