import * as THREE from 'three';
import { Batch, box, Labels, puck, solid, TONE, toon } from '../factory/toon';
import { blip } from '../lib';
import { ease, V, type Mini } from './stage';

/** A toy table of 96 rows. The reader visits exactly the rows the query would have to read. */
export const ROWS = 96, MATCH = [13, 38, 59, 82];
export interface Query { index: boolean; eager: boolean }
let run: ((q: Query) => void) | undefined;
export const runQuery = (q: Query) => run?.(q);

export function query(narrow: boolean, start: Query, progress: (rows: number, queries: number, done: boolean) => void): Mini {
  const scene = new THREE.Scene(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), cols = narrow ? 8 : 12, rows = ROWS / cols;
  const at = (i: number) => V(((i % cols) - (cols - 1) / 2) * 1.5, 0, (Math.floor(i / cols) - (rows - 1) / 2) * 1.5);
  const w = cols * 0.75 + 0.7, d = rows * 0.75 + 0.7, desk = V(0, 0, d + 1.9);
  solid([box(w * 2, 0.7, d * 2, TONE.ink, 0, -0.4, 0, 0.25), box(6.4, 0.7, 2.4, TONE.pop, desk.x, -0.4, desk.z, 0.25)], scene);
  const cells = new Batch(box(1.12, 0.9, 1.12, 0, 0, 0.45, 0, 0.12), ROWS, toon, scene, true);
  const lift = new Float32Array(ROWS), heat = new Float32Array(ROWS), found = new Uint8Array(ROWS);
  const reader = new THREE.Group(); solid([puck(0.75, 0.5, TONE.hot, 0, 0, 0, 0.16, 20).rotateX(Math.PI / 2)], reader); scene.add(reader);
  const face = new Labels([{ text: 'SQL' }, { text: 'app' }], 2, scene);

  let t = 0, path: { i: number; q: number }[] = [], n = 0, wait = 0, pace = 0.1, read = 0, asked = 0, end = true, now = start; const pos = desk.clone(), to = desk.clone();
  const begin = (q: Query) => {
    now = q; found.fill(0); n = read = asked = 0; end = false; wait = 0.35; path = [];
    const visit = q.index ? MATCH : Array.from({ length: ROWS }, (_, i) => i); visit.forEach((i) => path.push({ i, q: 1 }));
    // -1 is a trip back to the app: once for all pets, or once for each of them
    if (q.eager) path.push({ i: -1, q: 2 }); else MATCH.forEach((m, k) => path.push({ i: -1, q: k + 2 }, { i: -2 - m, q: k + 2 }));
    pace = q.index ? 0.36 : 0.045; progress(0, 1, false);
  };
  run = begin;
  function visit() {
    const s = path[n++]; if (!s) { end = true; to.copy(desk); wait = 6; progress(read, asked, true); blip(660, 0.15); return; }
    asked = s.q;
    if (s.i >= 0) { read++; heat[s.i] = 1; lift[s.i] = 0.9; if (MATCH.includes(s.i)) { found[s.i] = 1; lift[s.i] = 1.6; blip(420 + read, 0.08); } to.copy(at(s.i)).setY(1.8); wait = pace; }
    else if (s.i === -1) { to.copy(desk); wait = 0.4; blip(200, 0.08); } else { const m = -2 - s.i; lift[m] = 1.6; to.copy(at(m)).setY(2); wait = 0.4; }
    progress(read, asked, false);
  }
  function step(dt: number) {
    t += dt; wait -= dt; let guard = 0; while (wait <= 0 && guard++ < 8) { if (end) { begin(now); break; } const w0 = wait; visit(); wait += Math.max(w0, -0.05); }
    pos.lerp(to, ease(dt, now.index || n >= path.length - 9 ? 13 : 30));
    for (let i = 0; i < ROWS; i++) {
      lift[i] += ((found[i] ? 0.7 : 0) - lift[i]) * ease(dt, 6); heat[i] = Math.max(0, heat[i] - dt * 0.5); const p = at(i);
      const wave = Math.max(0, Math.sin(t * 1.3 - p.x * 0.35 - p.z * 0.2) - 0.86) * 1.2;
      cells.set(i, M.compose(V(p.x, lift[i] + wave, p.z), Q.identity(), V(1, 1, 1)), found[i] ? TONE.zing : heat[i] > 0 ? TONE.pop : TONE.white);
    } cells.flush();
    reader.position.set(pos.x, pos.y + 1.5 + Math.abs(Math.sin(t * 5)) * 0.35, pos.z); reader.rotation.z = Math.max(-0.4, Math.min(0.4, (pos.x - to.x) * 0.12));
    face.set(0, M.compose(V(0, 0, 0.32), Q.identity(), V(1.25, 1.25, 1)).premultiply(reader.matrix.compose(reader.position, reader.quaternion, reader.scale)), 'SQL');
    face.set(1, M.compose(V(2.1, -0.01, desk.z + 0.35), Q.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), V(2, 2, 1)), 'app'); face.flush();
  }
  begin(start); step(0);
  return {
    scene, tilt: [0.72, narrow ? 0 : -0.32], step, bounds: [V(-w, 0, d), V(w, 0, d), V(-w, 1.6, -d), V(w, 1.6, -d), V(0, -0.8, desk.z + 1.2)],
    settle() { begin(now); while (!end) visit(); pos.copy(desk); found.forEach((f, i) => (lift[i] = f ? 0.7 : 0)); if (!now.index) heat.fill(1); const h = heat.slice(); step(0); heat.set(h); wait = 6; },
  };
}
