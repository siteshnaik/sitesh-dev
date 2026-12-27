import * as THREE from 'three';
import { Batch, box, Labels, puck, solid, TONE, toon } from '../factory/toon';
import { blip, rand } from '../lib';
import { ease, nearest, V, type Mini } from './stage';

/** The four projects as toys on a shelf. They take turns showing off. */
const NAMES = ['Combustion Lab', 'Apex Garage', 'Nonet', 'You’re the sun'];
let poke: ((i: number) => void) | undefined;
export const play = (i: number) => poke?.(i);

export function shelf(narrow: boolean): Mini {
  const scene = new THREE.Scene(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = V(1, 1, 1);
  const at = narrow ? [V(-3.6, 7.2), V(3.6, 7.2), V(-3.6, 0), V(3.6, 0)] : [V(-10.8, 0), V(-3.6, 0), V(3.6, 0), V(10.8, 0)];
  const half = narrow ? 7.2 : 14.4, planks: THREE.BufferGeometry[] = [];
  for (const y of narrow ? [0, 7.2] : [0]) {
    planks.push(box(half * 2, 0.9, 5, TONE.white, 0, y - 0.45, 0, 0.2));
    for (const x of [-half + 1.6, half - 1.6]) planks.push(box(0.6, 1.3, 3.6, TONE.ink, x, y - 1.4, -0.3, 0.12));
  }
  solid(planks, scene);
  const words = new Labels(NAMES.map((text) => ({ text })), 4, scene);
  at.forEach((p, i) => words.set(i, M.compose(V(p.x, p.y - 0.46, 2.58), Q.identity(), V(...([[3.5, 3.5], [3.1, 3.1], [2, 2], [3.2, 3.2]][i] as [number, number]), 1)), NAMES[i])); words.flush();
  const toys = at.map((p) => { const g = new THREE.Group(); g.position.copy(p); scene.add(g); return g; });
  const group = (to: THREE.Object3D, parts: THREE.BufferGeometry[]) => { const g = new THREE.Group(); solid(parts, g); to.add(g); return g; };

  // V8: two banks of four, pistons on a shared crank
  const [v8, car, pad, isle] = toys;
  solid([box(2, 1.3, 3.4, TONE.ink, 0, 0.75, 0, 0.2), box(0.5, 0.5, 0.5, TONE.ink, -0.9, 0.2, 1.3), box(0.5, 0.5, 0.5, TONE.ink, 0.9, 0.2, 1.3)], v8);
  const banks = [-1, 1].map((s) => { const b = group(v8, [box(1.35, 1.5, 3.5, TONE.hot, 0, 1, 0, 0.18)]); b.position.y = 0.95; b.rotation.z = -s * 0.72; return b; });
  const pistons = new Batch(puck(0.34, 1.1, 0, 0, 0, 0, 0.1, 14), 8, toon, v8, true);
  const pulley = group(v8, [puck(0.62, 0.35, TONE.zing).rotateX(Math.PI / 2), box(0.2, 1, 0.5, TONE.ink, 0, 0, 0, 0.05)]); pulley.position.set(0, 0.95, 1.95);
  const puffs = new Batch(new THREE.IcosahedronGeometry(1, 1), 8, toon, scene, true), puff = Array.from({ length: 8 }, () => ({ p: V(), t: 1 })); let puffT = 0, puffN = 0;

  // Car, nose to the right
  const body = group(car, [box(4.7, 0.8, 2.1, TONE.hot, 0, 0.95, 0, 0.25), box(2.3, 0.85, 1.75, TONE.ink, -0.35, 1.65, 0, 0.3), box(1.7, 0.2, 1.7, TONE.hot, -0.4, 2.1, 0, 0.08), box(0.3, 0.8, 0.2, TONE.ink, -2.05, 1.6, 0.6, 0.05), box(0.3, 0.8, 0.2, TONE.ink, -2.05, 1.6, -0.6, 0.05), box(0.8, 0.16, 2.1, TONE.hot, -2.1, 2.05, 0, 0.06), box(0.2, 0.3, 0.5, TONE.white, 2.3, 1.05, 0.65, 0.05), box(0.2, 0.3, 0.5, TONE.white, 2.3, 1.05, -0.65, 0.05)]);
  const wheels = new Batch(mergeWheel(), 4, toon, body, true);

  // Macro pad, tilted toward the viewer
  const base = group(pad, [box(4, 0.7, 4, TONE.ink, 0, 0, 0, 0.25)]); base.position.set(0, 1.55, 0); base.rotation.x = 0.62;
  const keys = new Batch(box(0.9, 0.55, 0.9, 0, 0, 0, 0, 0.14), 9, toon, base, true), press = Array(9).fill(0) as number[];
  const digits = new Labels(Array.from({ length: 9 }, (_, i) => ({ text: String(i + 1) })), 9, base);
  const knob = group(base, [puck(0.38, 0.5, TONE.zing, 0, 0, 0, 0.1, 16), box(0.12, 0.2, 0.4, TONE.ink, 0, 0.25, 0.18, 0.03)]); knob.position.set(1.42, 0.55, -1.4);

  // Island, its houses, and the sun they worship
  solid([puck(2.3, 0.7, TONE.ink, 0, 0.35, 0, 0.25, 22), puck(1.95, 0.3, TONE.pop, 0, 0.8, 0, 0.1, 22)], isle);
  const spots = [[-1, -0.5], [0.1, -1], [1.1, -0.3], [-0.6, 0.7], [0.6, 0.8]];
  const walls = new Batch(box(0.62, 0.6, 0.62, 0, 0, 0.3, 0, 0.06), 5, toon, isle, true), roofs = new Batch(roof(), 5, toon, isle, true);
  const sun = group(isle, [puck(0.7, 0.45, TONE.hot, 0, 0, 0, 0.14, 18).rotateX(Math.PI / 2)]);

  let t = 0, turn = -1, next = 0.6, crank = 0, roll = 0, turnT = 0, shake = 0, seed = 0;
  const heat = [0, 0, 0, 0], hop = [0, 0, 0, 0], hopV = [0, 0, 0, 0];
  const start = (i: number) => { turn = i; turnT = 0; next = 5.2; hopV[i] = 8.5; if (i === 0) shake = 1; blip([110, 220, 440, 330][i], 0.14); };
  poke = start;

  function step(dt: number) {
    t += dt; turnT += dt; shake = Math.max(0, shake - dt * 0.45);
    if ((next -= dt) < 0) start((turn + 1) % 4);
    toys.forEach((g, i) => {
      const on = turn === i && turnT < 3.8; heat[i] += ((on ? 1 : 0) - heat[i]) * ease(dt, on ? 6 : 2.5);
      hopV[i] -= 30 * dt; hop[i] += hopV[i] * dt; if (hop[i] < 0) { hop[i] = 0; hopV[i] = hopV[i] < -5 ? -hopV[i] * 0.32 : 0; }
      // A revving V8 rattles its neighbours
      const buzz = (i ? shake * 0.05 : heat[0] * 0.07) * Math.sin(t * 60 + i * 2);
      g.position.set(at[i].x + buzz, at[i].y + hop[i], 0); g.rotation.z = buzz * 0.4;
      g.rotation.y = [-0.5, -0.45, -0.3, 0][i] + Math.sin(t * 0.7 + i * 1.6) * 0.16;
    });
    crank += dt * (3 + heat[0] * 24); pulley.rotation.z = -crank;
    for (let i = 0; i < 8; i++) { const b = i < 4 ? 0 : 1, k = i % 4; M.copy(banks[b].matrix.compose(banks[b].position, banks[b].quaternion, S)).multiply(new THREE.Matrix4().makeTranslation(0, 1.75 + Math.sin(crank + [0, 3.14, 1.57, 4.71][k] + b * 1.57) * 0.38, -1.25 + k * 0.84)); pistons.set(i, M, TONE.white); }
    pistons.flush();
    if ((puffT -= dt * (heat[0] > 0.4 ? 1 : 0)) < 0) { puffT = 0.16; const q = puff[puffN++ % 8]; q.t = 0; q.p.set(at[0].x + (puffN % 2 ? 1.6 : -1.6), at[0].y + 1.2, 1.6); }
    puff.forEach((q, i) => { q.t = Math.min(1, q.t + dt * 1.1); q.p.y += dt * 2.6; q.p.x += Math.sign(q.p.x - at[0].x) * dt * 0.7; const s = Math.sin(q.t * Math.PI) * 0.42; puffs.set(i, M.compose(q.p, Q.identity(), V(s, s, s)), TONE.white); if (s < 0.04) puffs.set(i, M.makeScale(0, 0, 0)); }); puffs.flush();

    // The car spins its wheels, lifts its nose, then does a full turn
    roll -= dt * (1.5 + heat[1] * 22); const lift = heat[1] * Math.max(0, Math.sin(Math.min(1, turnT / 1.5) * Math.PI)) * 0.42 * (turn === 1 ? 1 : 0);
    body.rotation.z = lift; body.position.y = lift * 2; if (turn === 1 && turnT > 1.6 && turnT < 3) car.rotation.y += (1 - Math.cos(((turnT - 1.6) / 1.4) * Math.PI)) * Math.PI;
    [[1.5, 1.05], [1.5, -1.05], [-1.5, 1.05], [-1.5, -1.05]].forEach(([x, z], i) => wheels.set(i, M.compose(V(x, 0.62, z), Q.setFromEuler(E.set(0, 0, roll)), S), TONE.ink)); wheels.flush();

    if (turn === 2 && turnT < 3.6) { const k = Math.floor(turnT * 9); if (k !== seed) { seed = k; press[k % 9] = 1; blip(262 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19][k % 9] / 12), 0.07); } } else if (Math.random() < dt * 0.9) press[Math.floor(rand(0, 9))] = 1;
    knob.rotation.y += dt * (0.4 + heat[2] * 9);
    for (let i = 0; i < 9; i++) { press[i] = Math.max(0, press[i] - dt * 4.5); const x = -1.22 + (i % 3) * 1.1, z = -0.98 + Math.floor(i / 3) * 1.1 + 0.25, y = 0.62 - press[i] * 0.3; keys.set(i, M.compose(V(x - 0.1, y, z), Q.identity(), S), i === 8 ? TONE.hot : press[i] > 0.1 ? TONE.zing : TONE.white); digits.set(i, M.compose(V(x - 0.1, y + 0.3, z), Q.setFromEuler(E.set(-Math.PI / 2, 0, 0)), V(1.9, 1.9, 1)), String(i + 1)); }
    keys.flush(); digits.flush();

    const a = t * (0.6 + 0) + heat[3] * 0.5; sun.position.set(Math.sin(a) * 2, 4 + Math.cos(a * 2) * 0.3, 0.4);
    spots.forEach(([x, z], i) => { const j = Math.abs(Math.sin(t * 7 - i * 0.7)) * heat[3] * 0.9, s = 1 + (i % 2) * 0.22; Q.setFromEuler(E.set(0, i, (sun.position.x - x) * -0.05)); M.compose(V(x, 0.95 + j, z), Q, V(s, s, s)); walls.set(i, M, TONE.white); roofs.set(i, M, TONE.hot); }); walls.flush(); roofs.flush();
  }
  step(0);
  const top = narrow ? 12.6 : 5.4;
  return {
    scene, tilt: [0.2, 0], step, bounds: [V(-half, -2, 2.4), V(half, -2, 2.4), V(-half, top, 0), V(half, top, 0)],
    settle() { turn = -1; heat.fill(0); hop.fill(0); hopV.fill(0); shake = 0; press.fill(0); puff.forEach((q) => (q.t = 1)); step(0); },
    tap(ray) { const i = nearest(ray, at.map((p) => V(p.x, p.y + 1.6, 0)), 2.9); if (i >= 0) start(i); },
  };
}
const mergeWheel = () => puck(0.62, 0.5, 0, 0, 0, 0, 0.12, 8).rotateX(Math.PI / 2); // eight sides, so the spin shows
const roof = () => new THREE.ConeGeometry(0.62, 0.55, 4).rotateY(Math.PI / 4).translate(0, 0.85, 0).toNonIndexed();
