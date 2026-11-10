// Browser animation wrapper. The geometry itself is pure (see geometry.js) and works in Node.
import { computeGearPair, gearSvgPaths as rawGearSvgPaths, kinematics, contactPoints, outlineToPath, resolveTeeth, ratioFor, CONFIGURATIONS } from './geometry.js';
import { createGeometry, PROFILE_CANDIDATES } from './tune.js';
export { createGeometry, PROFILE_CANDIDATES };
/** Pure: static SVG strings (Node or browser). Uses createGeometry (profile: 'derived' by default). */
export const gearSvgPaths = (options = {}, angle = 0) => rawGearSvgPaths({ ...options, __geometry: options.__geometry || createGeometry(options) }, angle);
export { computeGearPair, kinematics, contactPoints, outlineToPath, resolveTeeth, ratioFor, CONFIGURATIONS };
export { interferenceCheck } from './interference.js';
export { contactsAt, measurePath } from './contact.js';
export { computeDerivedPair, derivePath, DERIVED_DEFAULTS, POSE, poseRuleEccentricity } from './derived.js';
export { plateLayout, plateRingOffset } from './plates.js';

/**
 * Mount an animated SVG gear pair in `container` (a DOM element).
 * Returns { play, pause, setSpeed, setOverlay, update, destroy, geometry, angle }.
 */
export function createIkonaGear(container, options = {}) {
  if (!container || typeof document === 'undefined') throw new Error('createIkonaGear needs a DOM container; use gearSvgPaths() in Node');
  let opts = { speed: 0.25, overlay: false, ...options };
  let g, input = 0, playing = false, raf = 0, last = 0, ringG, pinG, ovG;
  const host = document.createElement('div');
  host.style.cssText = 'width:100%;height:100%';
  container.appendChild(host);

  function build() {
    g = createGeometry(opts);
    host.innerHTML = gearSvgPaths({ ...opts, __geometry: g }, input).svg;
    ringG = host.querySelector('.ikona-ring'); pinG = host.querySelector('.ikona-pinion'); ovG = host.querySelector('.ikona-overlay');
  }
  function draw() {
    const s = gearSvgPaths({ ...opts, __geometry: g }, input);
    ringG.setAttribute('transform', s.ringTransform);
    pinG.setAttribute('transform', s.pinionTransform);
    ovG.innerHTML = s.overlayMarkup;
  }
  function frame(t) {
    if (!playing) return;
    const dt = last ? Math.min(0.1, (t - last) / 1000) : 0; last = t;
    input += dt * opts.speed * 2 * Math.PI; // speed = input revolutions per second
    draw(); raf = requestAnimationFrame(frame);
  }
  build();
  const api = {
    play() { if (!playing) { playing = true; last = 0; raf = requestAnimationFrame(frame); } return api; },
    pause() { playing = false; cancelAnimationFrame(raf); return api; },
    setSpeed(v) { opts.speed = Number(v); return api; },
    setOverlay(v) { opts.overlay = !!v; draw(); return api; },
    update(newOpts) { opts = { ...opts, ...newOpts }; build(); draw(); return api; },
    get geometry() { return g; },
    get angle() { return input; },
    destroy() { api.pause(); host.remove(); },
  };
  if (opts.autoplay !== false) api.play();
  return api;
}
export { constraints, constrainedOptions, eccentricityRange, LIMITS } from './constraints.js';
