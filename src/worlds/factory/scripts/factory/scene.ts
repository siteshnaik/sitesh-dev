import * as THREE from 'three';
import { crew as people } from '../../data/site';
import { $, blip, calm, pick, rand, root, store } from '../lib';
import { LOOK, planFor, type Plan, type Spot } from './plan';
import { Batch, box, flat, Labels, puck, readPalette, rim, shade, solid, TONE, toon } from './toon';

const GOODS = ['you', 'site', 'mail', 'photo', 'chai'], PARCELS = 18, GROUND = -1.15, G = 26;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const M = new THREE.Matrix4(), P = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), UP = V(0, 1, 0);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (dt: number, k: number) => 1 - Math.exp(-dt * k);

interface Worker {
  spot: Spot; name: string; says: string; tone: number; square: boolean; r: number; light: boolean;
  p: THREE.Vector3; v: THREE.Vector3; roll: number; spin: number; squash: number; sv: number;
  mode: 'home' | 'air' | 'held' | 'jump' | 'fall'; from: THREE.Vector3; t: number; wait: number;
  armL: THREE.Vector2; armR: THREE.Vector2; sit: number; sleep: number; blink: number; phase: number; cheer: number; look: THREE.Vector2; hidden: boolean;
}
interface Parcel { s: number; bad: boolean; text: string; stamped: boolean; mode: 'belt' | 'hop' | 'loose' | 'off'; t: number; from: THREE.Vector3; p: THREE.Vector3; squash: number }

export async function start(canvas: HTMLCanvasElement, host: HTMLElement) {
  await Promise.race([document.fonts.load('850 40px Anybody'), new Promise((r) => setTimeout(r, 1500))]);
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  gl.outputColorSpace = THREE.LinearSRGBColorSpace; // tones are already display colours
  gl.info.autoReset = false;
  readPalette();

  let dpr = Math.min(devicePixelRatio || 1, innerWidth < 768 ? 1.25 : 1.5);
  let W = 0, H = 0, plan!: Plan, world!: THREE.Group, scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(20, 1, 1, 200);
  const pointer = V(0, 0.2, 0); let yaw = 0, pitch = 0, touched = 0;

  /* ----- everything that depends on the layout ----- */
  let lens: number[] = [], total = 0, workers: Worker[] = [], parcels: Parcel[] = [], spawnT = 0, move = 0, holeKick = 0, press = 0, straining = 0, boxTone = 0;
  let coins!: Batch, blocks!: Batch, limbs!: Batch, balls!: Batch, faces!: Batch, slats!: Batch, crates!: Batch, goods!: Batch, blobs!: Batch, words!: Labels, arm!: THREE.Group, table: THREE.Group | null = null, tableY = 0, tableV = 0, tableUp = 0;
  let crate = [0, 1, 2].map(() => ({ p: V(), a: 0, t: 0 }));
  let toppled = 0;

  const onBelt = (s: number, out: THREE.Vector3) => {
    let i = 0; while (i < lens.length - 1 && s > lens[i]) s -= lens[i++];
    const [a, b] = [plan.belt[i], plan.belt[i + 1]], t = s / lens[i];
    return out.set(mix(a[0], b[0], t), 0.62, mix(a[1], b[1], t));
  };
  const inHole = (x: number, z: number, pad = 0) => Math.hypot(x - plan.hole[0], z - plan.hole[1]) < plan.holeR + pad;
  const floorAt = (x: number, z: number) => (Math.abs(x) < plan.w / 2 && Math.abs(z) < plan.d / 2 ? (z < -plan.d / 2 + 2 ? 1.05 : 0) : GROUND);

  function build() {
    scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    scene = new THREE.Scene(); world = new THREE.Group(); scene.add(world); table = null;
    lens = plan.belt.slice(1).map((b, i) => Math.hypot(b[0] - plan.belt[i][0], b[1] - plan.belt[i][1])); total = lens.reduce((a, b) => a + b);
    const { w, d } = plan, hw = w / 2, hd = d / 2, parts: THREE.BufferGeometry[] = [];

    // The Raspberry Pi: board, pin header, ports, chips
    parts.push(box(w, 0.7, d, TONE.pop, 0, -0.35, 0, 0.3));
    parts.push(box(w - 2.6, 0.75, 1.7, TONE.ink, 0, 0.38, -hd + 1.2, 0.1));
    for (let x = -hw + 1.9; x <= hw - 1.8; x += 0.86) for (const z of [-0.36, 0.36]) parts.push(box(0.26, 0.5, 0.26, TONE.zing, x, 0.86, -hd + 1.2 + z, 0.05));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) parts.push(rim(0.32, 0.1, TONE.zing, x * (hw - 0.62), 0.03, z * (hd - 0.62)));
    if (plan.key[0] !== 't') {
      parts.push(box(1.9, 0.9, 1.5, TONE.white, hw - 0.7, 0.45, 0.95), box(0.2, 0.5, 1, TONE.ink, hw + 0.27, 0.45, 0.95, 0.05));
      parts.push(box(1.7, 0.4, 1.5, TONE.ink, -hw + 2, 0.2, 1, 0.08), box(1.3, 0.35, 0.8, TONE.ink, 8, 0.17, 0.7, 0.08), box(1.1, 0.3, 0.7, TONE.white, -1.4, 0.15, 0.9, 0.08));
    } else parts.push(box(1.7, 0.4, 1.2, TONE.ink, -3.6, 0.2, 0.2, 0.08), box(1, 0.35, 0.8, TONE.white, -1.7, 0.17, 0.2, 0.08));
    // The sinkhole
    parts.push(box(plan.holeR * 2 + 0.55, 0.16, plan.holeR * 2 + 0.55, TONE.white, plan.hole[0], 0.05, plan.hole[1], 0.07));
    // Belts, with legs outside the board
    plan.belt.slice(1).forEach((b, i) => {
      const a = plan.belt[i], len = lens[i], along = a[1] === b[1];
      parts.push(box(along ? len + 1.3 : 1.3, 0.42, along ? 1.3 : len + 1.3, TONE.soft, (a[0] + b[0]) / 2, 0.3, (a[1] + b[1]) / 2, 0.16));
      if (along) for (let x = Math.min(a[0], b[0]) + 2; x < Math.max(a[0], b[0]); x += 4) if (Math.abs(x) > hw + 0.6) parts.push(box(0.3, 1.5, 0.3, TONE.white, x, -0.5, a[1], 0.08));
    });
    // Stamping post
    const sp = onBelt(plan.stamp, V()).clone();
    parts.push(box(0.6, 3, 0.6, TONE.zing, sp.x, 1.5, sp.z - 1.05), box(0.8, 0.55, 1.7, TONE.zing, sp.x, 2.95, sp.z - 0.45));
    solid(parts, world);
    const dark = new THREE.Mesh(puck(plan.holeR, 0.04, TONE.ink, plan.hole[0], 0.16, plan.hole[1], 0.02), flat); world.add(dark);
    holeRim = new THREE.Group(); holeRim.position.set(plan.hole[0], 0.18, plan.hole[1]); solid([rim(plan.holeR, 0.17, TONE.zing, 0, 0, 0)], holeRim); world.add(holeRim);
    arm = new THREE.Group(); arm.position.copy(sp); solid([puck(0.16, 1.1, TONE.white, 0, 1.95, 0), puck(0.56, 0.32, TONE.hot, 0, 1.4, 0)], arm); world.add(arm);
    if (plan.table) { table = new THREE.Group(); table.position.set(plan.table[0], 0, plan.table[1]); solid([box(2, 0.22, 1.3, TONE.white, 0, 1.05, 0, 0.1), ...[[-0.8, -0.45], [0.8, -0.45], [-0.8, 0.45], [0.8, 0.45]].map(([x, z]) => box(0.18, 1, 0.18, TONE.white, x, 0.5, z, 0.06))], table); world.add(table); }

    // The crew
    workers = plan.crew.map((spot, i) => {
      const look = LOOK[spot.id], who = people.find((c) => c.id === spot.id)!;
      const home = V(spot.x, floorAt(spot.x, spot.z), spot.z);
      return { spot, name: who.name, says: who.says, tone: look.tone, square: !!look.square, r: look.r * (spot.job === 'hold' ? 0.96 : 1), light: !!look.light, p: home.clone(), v: V(), roll: 0, spin: 0, squash: 0, sv: 0, mode: 'home', from: home, t: 0, wait: 0, armL: new THREE.Vector2(-1, -0.5), armR: new THREE.Vector2(1, -0.5), sit: 0, sleep: 0, blink: rand(1, 4), phase: i * 1.7, cheer: 0, look: new THREE.Vector2(), hidden: false } satisfies Worker;
    });
    const n = workers.length;
    coins = new Batch(puck(1, 0.62, 0, 0, 0, 0, 0.16, 22).rotateX(Math.PI / 2), n, toon, world, true);
    blocks = new Batch(box(1.86, 1.86, 0.62, 0, 0, 0, 0, 0.3), n, toon, world, true);
    limbs = new Batch(new THREE.CylinderGeometry(0.1, 0.1, 1, 8), n * 4, flat, world);
    balls = new Batch(new THREE.SphereGeometry(1, 9, 6), n * 4, flat, world);
    faces = new Batch(new THREE.CylinderGeometry(1, 1, 0.05, 16).rotateX(Math.PI / 2), n * 6, flat, world);
    slats = new Batch(new THREE.BoxGeometry(0.12, 0.06, 1), Math.floor(total / 1.1), flat, world);
    crates = new Batch(box(1.5, 0.8, 1.1, 0, 0, 0, 0, 0.1), 3, toon, world, true);
    goods = new Batch(box(1.16, 1, 1.05, 0, 0, 0, 0, 0.14), PARCELS, toon, world, true);
    blobs = new Batch(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), n, shade, scene);
    const floor = new THREE.Mesh(box(w + 0.6, 0.02, d + 0.4, 0, 0.7, GROUND, 1.1, 0.01), shade); scene.add(floor);
    words = new Labels([...people.map((c) => ({ text: c.name as string, light: LOOK[c.id].light })), ...GOODS.map((text) => ({ text })), { text: 'tracker', light: true }], n + PARCELS, world);
    parcels = Array.from({ length: PARCELS }, () => ({ s: 0, bad: false, text: 'site', stamped: false, mode: 'off', t: 0, from: V(), p: V(), squash: 0 }) as Parcel);
    for (let s = 1; s < total; s += 4.4) { const q = drop(); if (q) { q.s = s; q.stamped = s > plan.stamp; if (q.bad && s > plan.kick) { q.bad = false; q.text = pick(GOODS); } } }
    resetCrates();
  }
  let holeRim!: THREE.Group;
  const resetCrates = () => { crate.forEach((c, i) => { c.p.set(plan.crates[0], 0.42 + i * 0.84, plan.crates[1]); c.a = 0; }); };
  const drop = () => {
    const q = parcels.find((x) => x.mode === 'off'); if (!q) return;
    const lastBad = boxTone++ % 3 === 1;
    Object.assign(q, { s: 0, bad: lastBad, text: lastBad ? 'tracker' : pick(GOODS), stamped: false, mode: 'belt', t: 0, squash: 0 });
    return q;
  };

  /* ----- camera: fit the plan's box, keep raised hands at the top edge ----- */
  const aim = V(); let dist = 40, head = 0; // head: extra canvas above the floor, in CSS pixels
  function fit() {
    const tallPlan = plan.key[0] === 't', el = tallPlan ? 0.74 : 0.6, side = plan.w / 2 + (tallPlan ? 0.4 : plan.key === 'small' ? 0.3 : 2.6);
    cam.clearViewOffset(); cam.aspect = W / H; cam.userData.el = el; cam.updateProjectionMatrix();
    const pts = [V(-side, 0, plan.front), V(side, 0, plan.front), V(-side, plan.top, -plan.d / 2 + 1.2), V(side, plan.top, -plan.d / 2 + 1.2), V(0, GROUND - 0.2, plan.front)];
    aim.set(0, 1, 0); dist = 30;
    for (let i = 0; i < 24; i++) {
      place(0, 0); const n = pts.map((p) => p.clone().project(cam));
      const hi = Math.max(...n.map((p) => p.y)), lo = Math.min(...n.map((p) => p.y)), x = Math.max(...n.map((p) => Math.abs(p.x)));
      dist *= mix(1, Math.max(x / 0.98, (hi - lo) / 1.93), 0.8);
      aim.y += (hi - 0.97) * dist * Math.tan((cam.fov * Math.PI) / 360) * 0.9;
    }
  }
  const place = (y: number, x: number) => {
    const el = cam.userData.el + x; cam.position.set(Math.sin(y) * Math.cos(el) * dist, aim.y + Math.sin(el) * dist, Math.cos(y) * Math.cos(el) * dist);
    cam.lookAt(aim); cam.updateMatrixWorld();
  };
  function size() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    const next = planFor(w, h), change = !plan || next.key !== plan.key;
    if (!change && w === W && Math.abs(h - H) < 90 && h !== H && innerWidth < 1024) return; // Safari's toolbar moved, nothing else did
    W = w; H = h; head = Math.max(0, canvas.offsetHeight - h); gl.setPixelRatio(dpr); gl.setSize(W, H + head, false);
    if (change) { plan = next; build(); }
    fit(); if (head) cam.setViewOffset(W, H, 0, -head, W, H + head);
    if (!running) still();
  }

  /* ----- talking ----- */
  const sayBox = $('say'); let sayT = 0;
  const say = (who: string, text: string) => { sayBox.children[0].textContent = who; sayBox.children[1].textContent = text; sayBox.classList.add('on'); clearTimeout(sayT); sayT = window.setTimeout(() => sayBox.classList.remove('on'), 3600); };
  const by = (id: string) => workers.find((w) => w.spot.id === id && w.mode === 'home' && w.spot.job !== 'nap');
  const homeOf = (w: Worker, out = V()) => {
    if (w.spot.job !== 'run') return out.set(w.spot.x, floorAt(w.spot.x, w.spot.z), w.spot.z);
    const span = plan.w / 2, a = (clock * 0.26 + w.phase) % 2;
    return out.set(a < 1 ? mix(-span, span, a) : mix(span, -span, a - 1), GROUND, plan.front + 0.5);
  };
  const jumpHome = (w: Worker, wait = 0) => { w.mode = 'jump'; w.from = w.p.clone(); w.t = 0; w.wait = wait; };
  const hop = (w: Worker, v = 7) => { if (w.mode !== 'home') return; w.mode = 'air'; w.v.set(0, v, 0); w.wait = 0; w.sv -= 3; };

  /* ----- incidents: one every 15 to 20 seconds ----- */
  let nextEvent = 9, eventNo = 0;
  const events: (() => boolean)[] = [
    () => { if (!by('docker')) return false; toppled = 0.001; say('Docker', 'It was stable in my box.'); hop(by('docker')!, 6); return true; },
    () => { if (!table || !by('mysql')) return false; tableUp = 1.3; say('MySQL', 'Dropping the table. Stand back.'); return true; },
    () => { const q = parcels.find((x) => x.bad && x.mode === 'belt' && x.s > plan.stamp - 9 && x.s < plan.kick - 1); if (!q) return false; q.mode = 'loose'; q.t = 0; q.from.copy(onBelt(q.s, V())); say('Laravel', 'Tracker on the loose! It won’t get far.'); return true; },
    () => { straining = 2.6; say(pick(['Linux', 'PHP', 'SQLite']), 'This name is heavier than it looks.'); return true; },
  ];

  /* ----- one step of the world ----- */
  let clock = 0, intro = 0, out = 0; // out: 0 working, 1 clocked out
  const tmp = V();
  const tableDrop = () => { blip(90, 0.25, 'sine'); workers.forEach((w) => { if (w.mode === 'home' && w.spot.z > 0 && Math.abs(w.spot.x + 7) < 7) hop(w, 5); }); parcels.forEach((q) => { if (q.mode === 'belt') q.squash = -0.5; }); };
  const swallow = () => { holeKick = 1; blip(150, 0.22, 'sine'); };

  function step(dt: number) {
    clock += dt; const work = 1 - out, off = calm();
    out = off ? Math.min(1, out + dt * 1.6) : Math.max(0, out - dt * 1.6);
    if (intro < 1.6) intro += dt;
    world.position.y = intro < 0.35 ? mix(14, 0, (intro / 0.35) ** 2) : intro < 1 ? -Math.sin((intro - 0.35) * 18) * 0.35 * Math.exp(-(intro - 0.35) * 7) : 0;

    // Belt
    const speed = (straining > 0 ? 0.9 : 1.7) * work; move += speed * dt; spawnT -= speed * dt;
    if (spawnT <= 0) { drop(); spawnT = 4.4; }
    straining = Math.max(0, straining - dt); holeKick = Math.max(0, holeKick - dt * 1.9); press = Math.max(0, press - dt * 3.4);
    for (const q of parcels) {
      q.squash *= 1 - ease(dt, 9);
      if (q.mode === 'belt') {
        q.s += speed * dt; onBelt(q.s, q.p); q.p.y += 0.45;
        if (!q.stamped && q.s >= plan.stamp - 0.35) { press = 1; q.stamped = true; q.squash = 0.45; blip(q.bad ? 180 : 420, 0.06); }
        if (q.bad && q.s >= plan.kick) { q.mode = 'hop'; q.t = 0; q.from.copy(q.p); }
        if (q.s >= total) q.mode = 'off';
      } else if (q.mode === 'hop') {
        q.t += dt / 0.75; const t = Math.min(1, q.t); q.p.lerpVectors(q.from, tmp.set(plan.hole[0], -1.4, plan.hole[1]), t); q.p.y += Math.sin(t * Math.PI) * 2.3;
        if (q.t >= 1) { q.mode = 'off'; swallow(); }
      } else if (q.mode === 'loose') {
        // Bounces across the front of the board, then thinks better of it
        q.t += dt; const a = q.t * 1.5, r = plan.key[0] === 't' ? 3 : 6; q.p.set(plan.hole[0] + Math.sin(a) * r - 1, 0.45 + Math.abs(Math.sin(q.t * 7)) * 1.1, plan.front - 0.5);
        if (q.t < 0.4) q.p.lerpVectors(q.from, q.p, q.t / 0.4);
        if (q.t > 3.9) { q.mode = 'hop'; q.t = 0; q.from.copy(q.p); }
      }
    }
    // Docker's stack
    if (toppled) {
      toppled += dt; const f = Math.min(1, toppled / 0.55), back = Math.max(0, Math.min(1, (toppled - 4) / 0.5));
      crate.forEach((c, i) => { const y0 = 0.42 + i * 0.84, k = f * f * (1 - back); c.p.set(plan.crates[0] + k * i * 1.15, mix(y0, 0.42, k) + (back > 0 && back < 1 ? Math.sin(back * Math.PI) * 1.4 : 0), plan.crates[1] + k * i * 0.55); c.a = -k * i * 0.85; });
      if (back === 1) { toppled = 0; resetCrates(); }
    }
    // MySQL's table
    if (table) {
      if (tableUp > 0) { tableUp -= dt; tableY = mix(tableY, 2.5, ease(dt, 6)); tableV = 0; if (tableUp <= 0) tableV = -2; } else if (tableY > 0) { tableV -= G * 1.6 * dt; tableY += tableV * dt; if (tableY <= 0) { tableY = 0; tableDrop(); } }
      table.position.y = tableY;
    }
    if (!off && intro > 1.5 && (nextEvent -= dt) < 0) { for (let i = 0; i < events.length; i++) if (events[eventNo++ % events.length]()) break; nextEvent = rand(15, 20); }

    for (const w of workers) stepWorker(w, dt);
    const k = ease(dt, 5); yaw += ((off ? 0 : pointer.x * 0.07) - yaw) * k; pitch += ((off ? 0 : -pointer.y * 0.035) - pitch) * k; place(yaw, pitch);
  }

  const work = () => 1 - out;
  function stepWorker(w: Worker, dt: number) {
    const job = w.spot.job, R = w.r, t = clock + w.phase, k = ease(dt, 12);
    w.sv += (-w.squash * 420 - w.sv * 20) * dt; w.squash += w.sv * dt; w.cheer = Math.max(0, w.cheer - dt);
    const asleep = out > 0.5 || (job === 'nap' && !w.cheer && w.mode === 'home');
    w.sleep += ((asleep ? 1 : 0) - w.sleep) * ease(dt, 8);
    w.sit += ((out > 0.02 && w.mode === 'home' ? out : job === 'nap' && !w.cheer ? 1 : 0) - w.sit) * ease(dt, 9);
    let roll = 0, lx = -R - 0.3, ly = -0.55, rx = R + 0.3, ry = -0.55;
    if (w.mode === 'home') {
      homeOf(w, w.p); w.spin *= 1 - k;
      const bob = Math.sin(t * 3) * 0.03;
      if (w.sit < 0.5) {
        if (job === 'hold') { const s = straining > 0 ? Math.sin(clock * 22) * 0.05 - 0.28 : Math.sin(t * 1.9) * 0.05; lx = -0.62; rx = 0.62; ly = ry = R + 0.62 + s; w.squash = mix(w.squash, straining > 0 ? 0.2 : 0.02, k); roll = Math.sin(t * 1.3) * 0.03; }
        else if (job === 'point') { rx = R + 0.75; ry = 0.25 + Math.sin(t * 2.4) * 0.3; roll = Math.sin(t * 2.4) * 0.05; }
        else if (job === 'direct') { const a = Math.sin(t * 1.4) > 0; lx = -R - (a ? 0.85 : 0.35); ly = a ? 0.35 : -0.3; rx = R + (a ? 0.35 : 0.85); ry = a ? -0.3 : 0.35; roll = a ? 0.07 : -0.07; }
        else if (job === 'file') { if (tableUp > 0) { lx = -0.6; rx = R + 0.8; ly = ry = R + 0.3; } else { rx = R + 0.65; ry = -0.1 + Math.sin(t * 5) * 0.12; } }
        else if (job === 'run') { const a = (clock * 0.26 + w.phase) % 2; w.p.y += Math.abs(Math.sin(clock * 11)) * 0.35 * work(); roll = a < 1 ? -0.16 : 0.16; ly = Math.sin(clock * 11) * 0.5; ry = -ly; }
        else { roll = Math.sin(t * 1.5) * 0.06; ly += bob * 6; }
        if (w.cheer) { ly = ry = R + 0.4 + Math.sin(clock * 16) * 0.15; }
      } else { roll = job === 'hold' ? Math.sin(w.phase) * 0.12 : 0.18 * Math.sin(w.phase * 3); ly = ry = -0.75; }
    } else if (w.mode === 'air' || w.mode === 'fall') {
      w.v.y -= G * dt; w.p.addScaledVector(w.v, dt); w.spin += -w.v.x * dt * 0.35; ly = ry = R + 0.3 + Math.sin(clock * 30) * 0.2;
      const edge = (plan.w / 2 + 7); if (Math.abs(w.p.x) > edge) { w.p.x = Math.sign(w.p.x) * edge; w.v.x *= -0.5; }
      w.p.z = Math.max(-plan.d / 2 + 0.5, Math.min(plan.front + 1.5, w.p.z));
      if (w.mode === 'air') {
        const f = floorAt(w.p.x, w.p.z);
        if (w.v.y < 0 && inHole(w.p.x, w.p.z, -0.1) && w.p.y < 0.6) { w.mode = 'fall'; w.v.set(0, -9, 0); w.p.x = plan.hole[0]; w.p.z = plan.hole[1]; say(w.name, w.spot.id === 'dns' ? 'Resolved.' : 'Not a tracker! NOT A TRACKER!'); }
        else if (w.p.y <= f && w.v.y < 0) {
          w.p.y = f; w.sv += Math.min(9, -w.v.y * 0.45);
          if (w.v.y < -9) { w.v.y *= -0.38; w.v.x *= 0.6; w.v.z *= 0.6; blip(220, 0.07); } else if (homeOf(w, tmp).distanceTo(w.p) > 0.3) jumpHome(w, 0.7); else w.mode = 'home';
        }
      } else if (w.p.y < -5) { swallow(); w.p.set(w.spot.x, 13, w.spot.z); w.v.set(0, -4, 0); w.spin = 0; w.mode = 'air'; }
    } else if (w.mode === 'jump') {
      w.wait -= dt; w.spin *= 1 - k;
      if (w.wait <= 0) {
        if (w.t === 0) w.hidden = false;
        w.t += dt / 0.62; const a = Math.min(1, w.t); homeOf(w, tmp); w.p.lerpVectors(w.from, tmp, a); w.p.y += Math.sin(a * Math.PI) * Math.min(3, 1.4 + tmp.distanceTo(w.from) * 0.14); ly = ry = R * 0.7;
        if (a === 1) { w.mode = 'home'; w.sv += 6; }
      }
    } else { w.v.multiplyScalar(0.8); ly = R + 0.5; ry = R + 0.5; roll = Math.sin(clock * 9) * 0.12; }
    const a = w.mode === 'home' ? k : ease(dt, 20);
    w.armL.x += (lx - w.armL.x) * a; w.armL.y += (ly - w.armL.y) * a; w.armR.x += (rx - w.armR.x) * a; w.armR.y += (ry - w.armR.y) * a; w.roll += (roll - w.roll) * k;
    if ((w.blink -= dt) < -0.13) w.blink = rand(1.8, 5.5);
  }

  /* ----- write instances ----- */
  const a3 = V(), b3 = V(), c3 = V(), d3 = V();
  const put = (batch: Batch, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, tone: number) => { P.makeScale(sx, sy, sz).setPosition(x, y, z); batch.set(i, P.premultiply(M), tone); };
  const bone = (i: number, ax: number, ay: number, bx: number, by: number, z: number) => {
    a3.set(ax, ay, z).applyMatrix4(M); b3.set(bx, by, z).applyMatrix4(M); c3.subVectors(b3, a3); const l = c3.length() || 0.001;
    Q.setFromUnitVectors(UP, c3.divideScalar(l)); limbs.set(i, P.compose(a3.add(b3).multiplyScalar(0.5), Q, d3.set(1, l, 1)), TONE.ink);
  };
  function draw() {
    workers.forEach((w, i) => {
      const R = w.r, legs = mix(0.5, 0.08, w.sit), sq = Math.max(-0.3, Math.min(0.35, w.squash)), cy = legs + R * (1 - sq * 0.5);
      Q.setFromEuler(E.set(0, 0, w.roll + w.spin)); M.compose(a3.set(w.p.x, w.p.y + cy, w.p.z), Q, d3.set(w.hidden ? 0 : 1, w.hidden ? 0 : 1, w.hidden ? 0 : 1));
      const sx = R * (1 + sq * 0.45), sy = R * (1 - sq);
      put(w.square ? blocks : coins, i, 0, 0, 0, sx, sy, 1, w.tone); (w.square ? coins : blocks).set(i, ZERO);
      const run = w.spot.job === 'run' && w.mode === 'home' && !out ? Math.sin(clock * 11) * 0.45 : 0, air = w.mode === 'air' || w.mode === 'held' ? Math.sin(clock * 18 + i) * 0.2 : 0, foot = -sy - legs + 0.1;
      bone(i * 4, -R * 0.86, 0, w.armL.x, w.armL.y, 0.05); bone(i * 4 + 1, R * 0.86, 0, w.armR.x, w.armR.y, 0.05);
      const splay = mix(0.36, 0.75, w.sit); bone(i * 4 + 2, -0.34, -sy + 0.1, -splay + run + air, foot, 0.05); bone(i * 4 + 3, 0.34, -sy + 0.1, splay - run + air, foot, 0.05);
      put(balls, i * 4, w.armL.x, w.armL.y, 0.05, 0.19, 0.19, 0.19, TONE.ink); put(balls, i * 4 + 1, w.armR.x, w.armR.y, 0.05, 0.19, 0.19, 0.19, TONE.ink);
      put(balls, i * 4 + 2, -splay + run + air, foot, 0.14, 0.24, 0.14, 0.3, TONE.ink); put(balls, i * 4 + 3, splay - run + air, foot, 0.14, 0.24, 0.14, 0.3, TONE.ink);
      // Eyes follow the pointer
      a3.set(w.p.x, w.p.y + cy, w.p.z).project(cam); const dx = pointer.x - a3.x, dy = (pointer.y - a3.y) / (cam.aspect || 1), dl = Math.hypot(dx, dy) || 1, far = Math.min(1, dl * 4);
      w.look.x += ((dx / dl) * far - w.look.x) * 0.25; w.look.y += ((dy / dl) * far - w.look.y) * 0.25;
      const e = R * 0.27, open = Math.max(0.1, (1 - w.sleep) * (w.blink < 0 ? 0.1 : 1)), ey = sy * 0.36;
      for (const s of [0, 1]) {
        const x = (s ? 1 : -1) * R * 0.31, j = i * 6 + s * 3;
        put(faces, j, x, ey, 0.34, e + 0.065, (e + 0.065) * Math.max(open, 0.28), 1, TONE.ink); put(faces, j + 1, x, ey, 0.37, e, e * open, 1, w.sleep > 0.6 ? w.tone : TONE.white);
        put(faces, j + 2, x + w.look.x * e * 0.42, ey + w.look.y * e * 0.42 * open, 0.4, e * 0.48, e * 0.48 * (open > 0.5 ? 1 : 0), 1, TONE.ink);
      }
      P.makeScale(R * 1.62, R * 1.62 * (1 - sq), 1).setPosition(0, -sy * 0.3, 0.36); words.set(i, P.premultiply(M), w.name);
      const fl = floorAt(w.p.x, w.p.z), up = Math.max(0, w.p.y - fl), sc = w.hidden || w.mode === 'fall' ? 0 : R * Math.max(0.3, 1 - up * 0.12); blobs.set(i, P.makeScale(sc, 1, sc * 0.5).setPosition(w.p.x, fl + 0.05, w.p.z + 0.1), TONE.ink);
    });
    M.identity();
    for (let i = 0; i < slats.count; i++) {
      const s = (i * (total / slats.count) + move) % total; let j = 0, r = s; while (j < lens.length - 1 && r > lens[j]) r -= lens[j++];
      onBelt(s, a3); const turn = plan.belt[j][1] !== plan.belt[j + 1][1]; Q.setFromAxisAngle(UP, turn ? Math.PI / 2 : 0); slats.set(i, P.compose(a3.setY(0.53), Q, d3.set(1, 1, 1)), TONE.belt);
    }
    crate.forEach((c, i) => { Q.setFromEuler(E.set(0, c.a * 0.4, c.a)); crates.set(i, P.compose(c.p, Q, d3.set(1, 1, 1)), [TONE.hot, TONE.white, TONE.zing][i]); });
    parcels.forEach((q, i) => {
      const n = workers.length + i; if (q.mode === 'off') { goods.set(i, ZERO); words.set(n, ZERO, 'site'); return; }
      const spin = q.mode === 'hop' ? q.t * 4 : q.mode === 'loose' ? Math.sin(q.t * 7) * 0.2 : 0, sc = q.mode === 'hop' ? 1 - Math.max(0, q.t - 0.75) * 2 : 1;
      Q.setFromEuler(E.set(0, 0, spin)); M.compose(q.p, Q, d3.set(sc * (1 + q.squash * 0.4), sc * (1 - q.squash * 0.6), sc));
      goods.set(i, M, q.bad ? TONE.ink : q.text === 'you' ? TONE.zing : q.stamped ? TONE.white : TONE.cream); P.makeScale(1.08, 1.08, 1).setPosition(0, 0, 0.56); words.set(n, P.premultiply(M), q.text);
    });
    arm.position.y = 0.62 - (press > 0 ? Math.sin(press * Math.PI) * 0.5 : 0);
    const b = Math.sin(holeKick * Math.PI) * 0.22; holeRim.scale.set(1 + b, 1 + b * 5, 1 + b);
    [coins, blocks, limbs, balls, faces, slats, crates, goods, blobs, words].forEach((x) => x.flush());
    gl.info.reset(); gl.render(scene, cam);
  }

  /* ----- loop: runs only while it is on screen, awake and wanted ----- */
  let running = false, visible = true, raf = 0, last = 0, slow = 0, frames = 0, dead = false;
  const still = () => { if (dead) return; intro = 9; out = 1; for (let i = 0; i < 80; i++) step(0.03); draw(); };
  const frame = (now: number) => {
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000), idle = now - touched > 60000;
    if (idle && now - last < 30) { raf = requestAnimationFrame(frame); return; }
    if (!idle) { slow += now - last; if (++frames === 60) { if (slow / 60 > 34 && dpr > 0.75) { dpr = Math.max(0.75, dpr - 0.25); gl.setPixelRatio(dpr); gl.setSize(W, H + head, false); } slow = frames = 0; } }
    last = now; step(dt); draw(); root.dataset.fps = String(Math.round(1 / Math.max(dt, 0.001)));
    if (calm() && out === 1 && workers.every((w) => w.mode === 'home') && workers.every((w) => w.sleep > 0.98 && Math.abs(w.sv) < 0.02)) return sync(false);
    raf = requestAnimationFrame(frame);
  };
  const sync = (want: boolean) => {
    const go = want && visible && !document.hidden && !dead; if (go === running) return; running = go; cancelAnimationFrame(raf);
    root.dataset.running = String(go); if (go) { last = performance.now(); slow = frames = 0; raf = requestAnimationFrame(frame); }
  };
  const resume = () => sync(!calm() || (out < 1 && intro > 0));
  addEventListener('sm:motion', () => { sayBox.classList.remove('on'); sync(true); });
  addEventListener('sm:theme', () => { readPalette(); if (!running) draw(); });
  addEventListener('sm:dialog', () => sync(!document.querySelector('dialog[open]') && !calm()));
  document.addEventListener('visibilitychange', () => { resume(); if (!document.hidden && running) { say(pick(workers).name, 'Act normal. They’re back.'); workers.forEach((w) => hop(w, rand(4, 7))); } });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; resume(); }).observe(host);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; sync(false); root.dataset.factory = 'off'; });
  canvas.addEventListener('webglcontextrestored', () => { dead = false; root.dataset.factory = 'on'; build(); resume(); });

  /* ----- hands on: vertical swipes scroll the page, sideways drags pick workers up ----- */
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(), ndc = new THREE.Vector2();
  const toNdc = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); };
  const under = () => { let best: Worker | null = null, d = 1; for (const w of workers) { a3.set(w.p.x, w.p.y + 0.5 + w.r, w.p.z); b3.copy(a3).setX(a3.x + w.r * 1.15).project(cam); a3.project(cam); const q = Math.hypot(a3.x - ndc.x, (a3.y - ndc.y) / cam.aspect) / Math.abs(b3.x - a3.x); if (q < d) { d = q; best = w; } } return best; };
  // They keep count of who threw them, between visits too
  const thrown: Record<string, number> = (() => { try { return JSON.parse(store.get('sm-thrown') || '{}'); } catch { return {}; } })();
  const remember = (w: Worker) => { thrown[w.spot.id] = (Number(thrown[w.spot.id]) || 0) + 1; store.set('sm-thrown', JSON.stringify(thrown)); if (thrown[w.spot.id] % 3 === 0) say(w.name, `That’s ${thrown[w.spot.id]} times now. I keep a list.`); };
  const grudge = (w: Worker) => { const n = Number(thrown[w.spot.id]) || 0; return n > 1 ? pick([`You have thrown me ${n} times.`, `${n} throws. My union has been informed.`, w.says]) : n ? 'You threw me once. I remember.' : ''; };
  setTimeout(() => {
    const sore = [...workers].sort((a, b) => (thrown[b.spot.id] || 0) - (thrown[a.spot.id] || 0))[0], n = sore ? Number(thrown[sore.spot.id]) || 0 : 0;
    if (n && visible && !calm()) say(sore.name, `Oh no. It’s you. ${n} throw${n > 1 ? 's' : ''} last time.`);
  }, 5000);
  let held: Worker | null = null, downAt = 0, moved = 0, lx = 0, ly = 0, lt = 0;
  addEventListener('pointermove', (e) => { touched = performance.now(); if (e.pointerType === 'mouse' && visible) { toNdc(e); pointer.set(Math.max(-1.3, Math.min(1.3, ndc.x)), Math.max(-1, Math.min(2.4, ndc.y)), 0); if (!held && e.target === canvas) canvas.style.cursor = under() ? 'grab' : ''; } }, { passive: true });
  addEventListener('scroll', () => (touched = performance.now()), { passive: true });
  canvas.addEventListener('pointerdown', (e) => {
    touched = performance.now(); if (calm()) return; toNdc(e); pointer.set(ndc.x, ndc.y, 0);
    const w = under(); if (!w || w.mode === 'fall') return;
    held = w; downAt = e.timeStamp; moved = 0; lx = e.clientX; ly = e.clientY; lt = e.timeStamp; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!held) return; moved += Math.abs(e.clientX - lx) + Math.abs(e.clientY - ly); if (moved < 8) return;
    if (held.mode !== 'held') { held.mode = 'held'; held.v.set(0, 0, 0); if (held.p.z < 0) held.p.z = Math.min(held.p.z + 1.2, 0); blip(500, 0.06); }
    ray.setFromCamera(toNdc(e), cam); plane.setFromNormalAndCoplanarPoint(d3.set(0, 0, 1), held.p);
    if (ray.ray.intersectPlane(plane, c3)) { const dt = Math.max(0.008, (e.timeStamp - lt) / 1000); c3.y = Math.max(floorAt(c3.x, held.p.z), c3.y - held.r - 0.5); held.v.set(mix(held.v.x, (c3.x - held.p.x) / dt, 0.4), mix(held.v.y, (c3.y - held.p.y) / dt, 0.4), 0); held.p.copy(c3).setZ(held.p.z); }
    lx = e.clientX; ly = e.clientY; lt = e.timeStamp; pointer.set(ndc.x, ndc.y, 0);
  });
  const release = (e: PointerEvent) => {
    const w = held; if (!w) return; held = null; canvas.style.cursor = '';
    if (w.mode === 'held') { if (e.timeStamp - lt > 90) w.v.set(0, 0, 0); w.v.clampLength(0, 24); if (w.p.z < 1.5) w.v.z = 4.5; if (w.v.length() > 5) remember(w); w.mode = 'air'; }
    else if (e.type === 'pointerup' && e.timeStamp - downAt < 500) poke(w);
  };
  canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
  const poke = (w: Worker) => { w.cheer = 1.4; if (w.mode === 'home') hop(w, 7.5); say(w.name, grudge(w) || w.says); blip(rand(300, 600)); };
  addEventListener('sm:crew', (e) => { const w = workers.find((x) => x.spot.id === (e as CustomEvent).detail); if (w && !calm()) poke(w); });
  $('shake').onclick = () => {
    if (calm()) return say('Night shift', 'Everyone has clocked out. Press play first.');
    blip(120, 0.25, 'sine'); toppled ||= 0.001;
    workers.forEach((w) => { if (w.mode === 'home') { w.mode = 'air'; w.v.set(rand(-7, 7), rand(9, 15), w.spot.z < 0 ? rand(1, 5) : rand(-1, 1)); } }); parcels.forEach((q) => (q.squash = -0.6));
  };

  /* ----- go ----- */
  size();
  new ResizeObserver(size).observe(host);
  if (calm()) still();
  else { workers.forEach((w, i) => { w.hidden = true; w.mode = 'jump'; w.from = V(w.spot.x < 0 ? -plan.w / 2 : plan.w / 2, 0.6, -1.4); w.t = 0; w.wait = 0.5 + i * 0.08; }); }
  root.dataset.factory = 'on'; touched = performance.now(); resume();
  Object.assign(window, { __factory: (q?: number, skip = 0) => { for (let i = 0; i < skip * 30; i++) step(1 / 30); if (q) { dpr = q; frames = -1e9; gl.setPixelRatio(q); gl.setSize(W, H + head, false); draw(); } return { calls: gl.info.render.calls, triangles: gl.info.render.triangles, running, dpr, plan: plan.key, crew: workers.length }; } });
}
