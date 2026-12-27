import * as THREE from 'three';
import { Batch, box, flat, Labels, puck, solid, TONE } from '../factory/toon';
import { blip } from '../lib';
import { ease, V, type Mini } from './stage';

/** Three pets, three doors. The pet for the chosen role tries each door; only its own opens. */
const ROLES = ['Owner', 'Clinic', 'Admin'];
let choose: ((i: number) => void) | undefined, role = 0;
export const setRole = (i: number) => { role = i; choose?.(i); };

export function doors(narrow: boolean, tell: (line: string) => void): Mini {
  const scene = new THREE.Scene(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  const gap = narrow ? 5 : 7.4, X = [-gap, 0, gap], half = gap + (narrow ? 2.8 : 4);
  solid([box(half * 2, 0.8, 9, TONE.white, 0, -0.4, 0.8, 0.25)], scene);
  const tones = [TONE.zing, TONE.hot, TONE.cream];
  const leaves = X.map((x, i) => {
    solid([box(0.5, 5.2, 0.9, TONE.ink, x - 1.75, 2.6, -2, 0.1), box(0.5, 5.2, 0.9, TONE.ink, x + 1.75, 2.6, -2, 0.1), box(4.3, 1.3, 1, TONE.white, x, 5.5, -2, 0.2), box(3.4, 5, 0.3, TONE.soft, x, 2.5, -4.3, 0.05), box(0.3, 5, 2.2, TONE.soft, x - 1.8, 2.5, -3.3, 0.05), box(0.3, 5, 2.2, TONE.soft, x + 1.8, 2.5, -3.3, 0.05)], scene);
    const g = new THREE.Group(); solid([box(2.9, 4.7, 0.28, tones[i], 1.45, 2.4, 0, 0.08), puck(0.17, 0.3, TONE.ink, 2.5, 0, 0).rotateX(Math.PI / 2).translate(0, 2.3, 0.25)], g);
    g.position.set(x - 1.45, 0, -2); scene.add(g); return { g, a: 0, want: 0, rattle: 0, sign: ROLES[i] };
  });
  const signs = new Labels([...ROLES, 'Open', '403'].map((text) => ({ text })), 6, scene);

  // Dog, cat, rabbit. Same body, different ears, tail and markings.
  const ears = [
    [box(0.42, 1, 0.3, TONE.ink, -0.92, 2.35, 0.1, 0.12), box(0.42, 1, 0.3, TONE.ink, 0.92, 2.35, 0.1, 0.12), box(0.25, 0.25, 1, TONE.ink, 0, 1.2, -1.1, 0.1)],
    [cone(-0.55, 3.05, TONE.white), cone(0.55, 3.05, TONE.white), box(0.22, 1.5, 0.22, TONE.white, 0.5, 1.5, -0.9, 0.08)],
    [box(0.4, 1.7, 0.3, TONE.white, -0.42, 3.4, 0, 0.14), box(0.4, 1.7, 0.3, TONE.white, 0.42, 3.4, 0, 0.14), box(0.5, 0.5, 0.5, TONE.white, 0, 0.7, -0.9, 0.2)],
  ];
  const coat = [TONE.zing, TONE.white, TONE.white], home = (i: number) => V([-0.5, 0.5, 1.3][i] * gap, 0, 2.8); // between the doors, so nobody hides them
  const pets = ears.map((e, i) => {
    const g = new THREE.Group();
    solid([box(1.7, 1.35, 1.3, coat[i], 0, 0.95, 0, 0.35), box(1.75, 1.45, 1.4, coat[i], 0, 2.1, 0.1, 0.4), box(0.42, 0.45, 0.55, TONE.ink, -0.45, 0.2, 0.2, 0.12), box(0.42, 0.45, 0.55, TONE.ink, 0.45, 0.2, 0.2, 0.12), box(0.75, 0.42, 0.35, TONE.cream, 0, 1.8, 0.8, 0.12), box(0.3, 0.2, 0.16, TONE.ink, 0, 1.95, 1, 0.05), ...e], g);
    scene.add(g); g.position.copy(home(i));
    return { g, p: home(i), from: home(i), to: home(i), t: 1, sq: 0, sv: 0, turn: 0, wantTurn: 0, no: 0 };
  });
  const eyes = new Batch(new THREE.CylinderGeometry(1, 1, 0.05, 14).rotateX(Math.PI / 2), 12, flat, scene);
  const chest = new Labels(ROLES.map((text) => ({ text })), 3, scene);

  let t = 0, plan: { at: number; do: () => void }[] = [], clock = 0, cur = role;
  const go = (p: (typeof pets)[number], to: THREE.Vector3) => { p.from.copy(p.p); p.to.copy(to); p.t = 0; p.wantTurn = to.z < p.p.z - 0.5 ? Math.PI : 0; blip(300, 0.05); };
  const act = (i: number) => {
    cur = i; clock = 0; plan = []; leaves.forEach((d, k) => { d.want = 0; d.sign = ROLES[k]; }); pets.forEach((p, k) => { if (p.to.distanceTo(home(k)) > 0.1) go(p, home(k)); });
    const p = pets[i], order = [(i + 1) % 3, (i + 2) % 3, i]; let c = 1;
    const add = (wait: number, f: () => void) => { plan.push({ at: c, do: f }); c += wait; };
    for (const d of order) {
      const door = leaves[d]; add(0.75, () => go(p, V(X[d], 0, -0.6)));
      if (d !== i) {
        add(1.3, () => { door.rattle = 1; door.sign = '403'; p.sv += 9; p.no = 1; p.wantTurn = 0; blip(130, 0.2); tell(`The ${ROLES[i].toLowerCase()} pet tries the ${ROLES[d].toLowerCase()} door. It stays shut.`); });
        add(0, () => { door.sign = ROLES[d]; });
      } else {
        add(0.5, () => { door.want = 1; door.sign = 'Open'; blip(520, 0.14); tell(`The ${ROLES[i].toLowerCase()} door knows its ${ROLES[i].toLowerCase()}. In you go.`); });
        add(0.6, () => go(p, V(X[d], 0, -3))); add(1.1, () => { door.want = 0; door.sign = ROLES[d]; });
        add(0.45, () => { door.want = 1; }); add(1.2, () => go(p, home(i))); add(2.4, () => { door.want = 0; }); add(0, () => act(cur));
      }
    }
  };
  choose = act;

  function step(dt: number) {
    t += dt; clock += dt; while (plan.length && clock >= plan[0].at) plan.shift()!.do();
    leaves.forEach((d, i) => {
      d.a += (d.want - d.a) * ease(dt, 9); d.rattle = Math.max(0, d.rattle - dt * 2.2); d.g.rotation.y = d.a * 1.75 + Math.sin(d.rattle * 40) * d.rattle * 0.06;
      signs.set(i, M.compose(V(X[i], 5.5, -1.42), Q.identity(), V(3.4, 3.4, 1)), d.sign);
    });
    for (let i = 3; i < 6; i++) signs.set(i, M.makeScale(0, 0, 0), 'Open'); signs.flush();
    pets.forEach((p, i) => {
      if (p.t < 1) { p.t = Math.min(1, p.t + dt / 0.65); p.p.lerpVectors(p.from, p.to, p.t); p.p.y = Math.sin(p.t * Math.PI * 2) ** 2 * 1.1; if (p.t === 1) { p.sv += 5; if (p.to.z > 2) p.wantTurn = 0; } } else p.p.y = i === cur ? 0 : Math.max(0, Math.sin(t * 2.2 + i * 2) - 0.75) * 1.6;
      p.sv += (-p.sq * 380 - p.sv * 18) * dt; p.sq += p.sv * dt; p.turn += (p.wantTurn - p.turn) * ease(dt, 11); p.no = Math.max(0, p.no - dt);
      const s = Math.max(-0.25, Math.min(0.3, p.sq)); p.g.position.copy(p.p); p.g.scale.set(1 + s * 0.5, 1 - s, 1 + s * 0.5); p.g.rotation.set(0, p.turn + Math.sin(p.no * 22) * p.no * 0.5 + (p.turn < 1 ? Math.sin(t * 0.9 + i) * 0.14 : 0), Math.sin(t * 2.4 + i) * 0.03); p.g.updateMatrixWorld();
      const blink = (t + i * 1.3) % 3.4 < 0.13 ? 0.12 : 1;
      for (const k of [0, 1]) { const x = k ? 0.42 : -0.42; eyes.set(i * 4 + k * 2, M.compose(V(x, 2.35, 0.83), Q.identity(), V(0.24, 0.27 * blink, 1)).premultiply(p.g.matrixWorld), TONE.ink); eyes.set(i * 4 + k * 2 + 1, M.compose(V(x + 0.07, 2.44, 0.87), Q.identity(), V(0.08, 0.08 * blink, 1)).premultiply(p.g.matrixWorld), TONE.white); }
      chest.set(i, M.compose(V(0, 1, 0.72), Q.identity(), V(1.5, 1.5, 1)).premultiply(p.g.matrixWorld), ROLES[i]);
    }); eyes.flush(); chest.flush();
  }
  act(role); step(0);
  return {
    scene, tilt: [0.3, 0], step, bounds: [V(-half, -0.8, 5.3), V(half, -0.8, 5.3), V(-half, 6.6, -2), V(half, 6.6, -2)],
    // Paused: the pet stands at its own open door
    settle() { act(role); plan = []; pets.forEach((p, i) => { p.p.copy(i === role ? V(X[i], 0, -0.4) : home(i)); p.to.copy(home(i)); p.t = 1; p.sq = p.sv = p.no = 0; p.turn = p.wantTurn = 0; }); leaves.forEach((d, i) => { d.want = d.a = i === role ? 1 : 0; d.sign = i === role ? 'Open' : ROLES[i]; }); step(0); tell(`Only the ${ROLES[role].toLowerCase()} door opens for the ${ROLES[role].toLowerCase()} pet.`); act(role); },
  };
}
const cone = (x: number, y: number, tone: number) => { const g = new THREE.ConeGeometry(0.42, 0.75, 4).rotateY(Math.PI / 4).translate(x, y, 0.1).toNonIndexed(); g.setAttribute('tone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(tone), 1)); return g; };
