import * as THREE from 'three';
import { crew } from '../../data/site';
import { $, blip, calm, hush, note, pick, rand, root, store } from '../lib';
import { phase, raining, type Phase } from '../sky';
import { Labels } from '../stage/toon';
import { arch, awning, ball, between, box, clay, group, join, mesh, paint, rod, roof, soft, V, wheel, type Geo } from './kit';

const C = { lime: '#f6f4ec', cobalt: '#2346d8', sky: '#8fc4ea', pink: '#ff4f81', mint: '#63cdb0', leaf: '#1f7a5c', palm: '#2f9466', roof: '#b8493a', roofD: '#97382d', wood: '#8a5a3c', ink: '#12293b', stone: '#cfc9ba', road: '#5b6472', sand: '#efdcb4', steel: '#aab7c2', white: '#ffffff' };

/** Light for each part of the day */
interface Light { sun: string; si: number; dir: [number, number, number]; top: string; low: string; hi: number; fog: string; lamp: number; sea: string; glint: string }
const LIGHT: Record<Phase | 'rain', Light> = {
  dawn: { sun: '#ffc9a8', si: 2.1, dir: [-14, 7, 9], top: '#f3d9ea', low: '#a9979f', hi: 1.75, fog: '#ffe3d3', lamp: 0.35, sea: '#7fb3c9', glint: '#ffe9dc' },
  day: { sun: '#fff3dc', si: 2.6, dir: [-8, 15, 14], top: '#eef7ff', low: '#dccfba', hi: 2.25, fog: '#e6f5f8', lamp: 0, sea: '#3fa7c4', glint: '#d9fbff' },
  sunset: { sun: '#ff9a63', si: 2.5, dir: [-16, 6, 7], top: '#a58ad0', low: '#7c5468', hi: 1.5, fog: '#ff9d6e', lamp: 0.8, sea: '#7a4f8e', glint: '#ffc08a' },
  night: { sun: '#7fa2ff', si: 0.75, dir: [10, 14, 8], top: '#3f5ea8', low: '#27304f', hi: 1.5, fog: '#21406f', lamp: 1, sea: '#12305c', glint: '#7fa6e8' },
  rain: { sun: '#cfdbe0', si: 0.7, dir: [-6, 16, 10], top: '#c5d4db', low: '#8c9296', hi: 1.9, fog: '#c3d0d4', lamp: 0.65, sea: '#6d8f9c', glint: '#c9dadf' },
};

interface Spot { id: string; at: THREE.Vector3; r: number; hop: number; node?: THREE.Object3D }

export async function start(canvas: HTMLCanvasElement, host: HTMLElement) {
  await Promise.race([document.fonts.load('60px Shrikhand'), new Promise((r) => setTimeout(r, 1500))]);
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  gl.outputColorSpace = THREE.LinearSRGBColorSpace; gl.shadowMap.enabled = true; gl.shadowMap.autoUpdate = false; gl.info.autoReset = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 2, 260), fog = new THREE.Fog('#fff', 60, 190); scene.fog = fog;
  const sun = new THREE.DirectionalLight('#fff', 2), hemi = new THREE.HemisphereLight('#fff', '#999', 1.5); scene.add(sun, sun.target, hemi);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 1024); Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 20, bottom: -14, near: 1, far: 70 }); sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.05;
  const lamps = [[-1.2, 4, 3.4], [6.6, 3, 3.8], [14, 3.4, 3.6]].map(([x, y, z]) => { const l = new THREE.PointLight('#ffbf73', 0, 13, 1.4); l.position.set(x, y, z); scene.add(l); return l; });

  /* ---------- What never moves: one mesh ---------- */
  const S: Geo[] = [], glass: Geo[] = [], spots: Spot[] = [], signs: { text: string; light?: boolean; x: number; y: number; z: number; s: number; id: string }[] = [];
  const spot = (id: string, x: number, y: number, z: number, r: number, node?: THREE.Object3D) => { const s = { id, at: V(x, y, z), r, hop: 0, node }; spots.push(s); return s; };
  S.push(box(130, 1.2, 9, C.stone, 0, -1.25, 0.6), box(130, 1.2, 6.4, C.road, 0, -1.32, 8), box(130, 0.16, 0.35, C.white, 0, -0.1, 4.9), box(130, 1.4, 14, C.stone, 0, -1.4, 18), ...Array.from({ length: 60 }, (_, i) => paint(new THREE.CylinderGeometry(0.95, 0.95, 0.03, 18, 1, false, i % 2 ? 0 : Math.PI, Math.PI).rotateY(Math.PI / 2).scale(1, 1, 0.7).translate(-56 + i * 1.9, 0.01, 12.7), C.cobalt)));
  for (let x = -60; x < 60; x += 3.4) S.push(box(1.7, 0.02, 0.16, '#e9edf0', x, -0.12, 7.9));
  for (let x = -58; x < -4.4; x += 2.2) S.push(soft(0.42, 0.95, 0.42, C.lime, x, 0, -3.4, 0.08)); // sea wall
  S.push(soft(56, 0.22, 0.6, C.lime, -31.6, 0.9, -3.4, 0.06));

  interface Shop { id: string; sign: string; x: number; w: number; h: number; wall: string; trim: string; board: string; light?: boolean; a: string; b: string; tiled?: boolean; open?: boolean }
  const shop = (o: Shop) => {
    const { x, w, h, wall, trim } = o, f = 1.7, two = h > 5;
    S.push(box(w, h, 4.4, wall, x, 0, -0.5), box(w + 0.16, 0.5, 4.56, trim, x, 0, -0.5), box(w + 0.24, 0.2, 4.64, C.lime, x, h - 0.1, -0.5));
    if (o.tiled) S.push(...roof(w + 0.7, 1.5, 5.6, C.roof, C.roofD, x, h + 0.08, -0.5)); else { S.push(box(w, 0.55, 0.3, wall, x, h, f - 0.18), arch(w * 0.42, 1.25, 0.32, wall, x, h, f - 0.34), box(w + 0.2, 0.12, 0.42, C.lime, x, h + 0.5, f - 0.18)); }
    for (const s of [-1, 1]) S.push(box(0.24, h, 0.12, C.lime, x + s * (w / 2 - 0.12), 0, f + 0.04)); // corner pillars
    if (two) {
      const n = w > 5.4 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const wx = x + (i - (n - 1) / 2) * (w / n) * 0.94, y = 3.95; S.push(arch(1.12, 1.95, 0.1, C.lime, wx, y - 0.08, f)); glass.push(arch(0.84, 1.68, 0.05, C.white, wx, y, f + 0.09));
        S.push(box(0.06, 1.62, 0.04, C.lime, wx, y, f + 0.14), box(0.84, 0.06, 0.04, C.lime, wx, y + 0.86, f + 0.14)); for (const s of [-1, 1]) S.push(box(0.42, 1.36, 0.08, trim, wx + s * 0.8, y, f + 0.1));
      }
    }
    const dw = w - 1.1, top = 2.55; glass.push(box(dw, top - 0.35, 0.05, C.white, x, 0.35, f + 0.01));
    if (!o.open) { for (let i = 0; i <= 3; i++) S.push(box(0.09, top - 0.35, 0.1, trim, x - dw / 2 + (dw / 3) * i, 0.35, f + 0.06)); S.push(box(dw, 0.75, 0.14, trim, x, 0.3, f + 0.05), box(dw + 0.1, 0.1, 0.3, C.lime, x, 1.05, f + 0.1)); }
    S.push(...awning(w - 0.5, o.a, o.b, x, 2.86, f), soft(w - 0.9, 0.72, 0.16, o.board, x, 3.07, f + 0.12, 0.05));
    signs.push({ text: o.sign, light: o.light, x, y: 3.44, z: f + 0.22, s: Math.min(w - 1.1, 3.6), id: o.id }); spot(o.id, x, h / 2, f, w * 0.52);
  };
  const back = Number(store.get('sm-visits')) > 1;
  shop({ id: 'pi', sign: 'Pi Bakery', x: -2.6, w: 3.7, h: 4.1, wall: C.lime, trim: C.leaf, board: C.leaf, light: true, a: C.leaf, b: C.lime, tiled: true });
  shop({ id: 'mysql', sign: 'MySQL Records', x: 1.7, w: 4.7, h: 6.3, wall: '#7fb7e6', trim: C.cobalt, board: C.lime, a: C.cobalt, b: C.lime });
  shop({ id: 'me', sign: back ? 'Welcome back' : 'Sitesh & Code', x: 7.2, w: 6.1, h: 7, wall: C.lime, trim: C.cobalt, board: C.cobalt, light: true, a: C.pink, b: C.lime, tiled: true, open: true });
  shop({ id: 'laravel', sign: 'Laravel Café', x: 12.7, w: 4.7, h: 6, wall: '#ff8fae', trim: '#a8325c', board: C.lime, a: '#a8325c', b: C.lime });
  shop({ id: 'php', sign: 'PHP Stores', x: 17.1, w: 3.9, h: 4.4, wall: '#74cdb6', trim: C.leaf, board: C.lime, a: C.leaf, b: C.lime, tiled: true });
  shop({ id: 'linux', sign: 'Linux Repairs', x: 21.6, w: 4.9, h: 6.2, wall: '#e9e4d4', trim: C.ink, board: C.ink, light: true, a: C.ink, b: C.lime });
  // My shop: a balcony, a desk with a screen, and shelves
  S.push(box(6.4, 0.16, 1.1, C.lime, 7.2, 3.72, 2.2)); for (let i = 0; i <= 12; i++) S.push(rod(0.045, 0.72, C.cobalt, 4.25 + i * 0.49, 3.88, 2.68)); S.push(box(6.2, 0.1, 0.12, C.cobalt, 7.2, 4.58, 2.68));
  S.push(box(5, 0.05, 2.2, C.wood, 7.2, 0.36, 0.7), soft(2, 0.14, 0.5, C.wood, 6.2, 1.15, 1.95), box(0.12, 0.8, 0.4, C.wood, 5.4, 0.36, 1.95), box(0.12, 0.8, 0.4, C.wood, 7, 0.36, 1.95), soft(0.95, 0.62, 0.08, C.ink, 6.1, 1.42, 1.9), box(0.12, 0.16, 0.1, C.ink, 6.1, 1.28, 1.9));
  for (const y of [1.15, 1.85]) { S.push(box(1.5, 0.07, 0.35, C.wood, 8.7, y, 1.86)); for (let i = 0; i < 5; i++) S.push(box(0.2, 0.34 + (i % 3) * 0.08, 0.24, [C.pink, C.cobalt, C.mint, C.lime, C.leaf][(i + (y > 1.5 ? 2 : 0)) % 5], 8.15 + i * 0.27, y + 0.07, 1.9)); }
  // Café tables, record crates, bread basket, spare tyres
  for (const x of [11.4, 13.9]) S.push(rod(0.05, 0.8, C.ink, x, 0, 3.5), rod(0.5, 0.07, C.lime, x, 0.8, 3.5, 0.5, 16), rod(0.09, 0.17, '#c9824a', x + 0.15, 0.87, 3.5, 0.11), soft(0.42, 0.5, 0.42, C.pink, x - 0.8, 0, 3.5), soft(0.42, 0.5, 0.42, C.pink, x + 0.8, 0, 3.5));
  for (const x of [0.6, 1.9]) { S.push(soft(1, 0.62, 0.7, C.wood, x, 0, 3.1, 0.05)); for (let i = 0; i < 6; i++) S.push(box(0.1, 0.42, 0.55, [C.pink, C.cobalt, C.mint, C.lime][i % 4], x - 0.36 + i * 0.145, 0.42, 3.1)); }
  S.push(soft(1.3, 0.6, 0.7, C.wood, -3.2, 0, 3)); for (let i = 0; i < 7; i++) S.push(ball(0.2, '#dfa468', -3.65 + (i % 4) * 0.3, 0.68 + Math.floor(i / 4) * 0.2, 2.95 + (i % 2) * 0.18));
  for (let i = 0; i < 3; i++) S.push(paint(new THREE.TorusGeometry(0.42, 0.16, 7, 14).rotateX(Math.PI / 2).translate(23.2, 0.16 + i * 0.3, 3.1), C.ink));
  // Street lamps
  const bulbs: Geo[] = []; for (const x of [-8.6, 4.2, 15.2, 25]) { S.push(rod(0.07, 4.3, C.ink, x, 0, 4.4, 0.05), rod(0.18, 0.4, C.ink, x, 0, 4.4, 0.1), box(0.75, 0.07, 0.07, C.ink, x + 0.3, 4.2, 4.4), rod(0.24, 0.16, C.ink, x + 0.6, 4.06, 4.4, 0.1)); bulbs.push(ball(0.19, C.white, x + 0.6, 3.98, 4.4)); }
  // Git: a tree, because branches
  const tb = V(-6.6, 0, 0.6), tip = V(-6.3, 3, 0.4), twigs = [V(-8.6, 5, 0), V(-6.6, 6, -0.4), V(-4.6, 4.9, 0.6), V(-7.6, 5.6, 1.2)]; S.push(between(tb, tip, 0.34, C.wood, 0.24)); twigs.forEach((t) => S.push(between(tip, t, 0.2, C.wood, 0.1)));
  twigs.forEach((t, i) => { S.push(ball(1.35, [C.leaf, C.palm][i % 2], t.x, t.y + 0.3, t.z, 2)); for (let k = 0; k < 7; k++) S.push(ball(0.24, C.pink, t.x + Math.sin(k * 2.4 + i) * 1.2, t.y + 0.4 + Math.cos(k * 1.7) * 0.8, t.z + 0.95 + (k % 2) * 0.15)); });
  S.push(soft(1.5, 0.6, 0.12, C.lime, -6.5, 1.5, 1.02, 0.05)); signs.push({ text: 'git branch', x: -6.5, y: 1.8, z: 1.1, s: 1.35, id: 'git' }); spot('git', -6.6, 4, 0.8, 2.2);
  // Bougainvillea over my door
  for (let i = 0; i < 26; i++) S.push(ball(0.2 + (i % 3) * 0.07, i % 4 ? C.pink : C.leaf, 9.85 + Math.sin(i * 1.9) * 0.34 - (i > 17 ? (i - 17) * 0.2 : 0), 1.2 + Math.min(1, i / 18) * 5.4, 2.05 + Math.cos(i * 2.3) * 0.16, 1));
  // Docker's containers on the jetty
  S.push(box(9.5, 0.35, 8, C.wood, -14.5, -0.35, -7)); for (const x of [-18.6, -14.5, -10.4]) for (const z of [-9.8, -5]) S.push(rod(0.18, 2, C.wood, x, -2.1, z));
  const can = (x: number, y: number, c: string, z = -6.5) => { S.push(box(3.7, 1.55, 1.7, c, x, y, z)); for (let i = 0; i < 9; i++) S.push(box(0.12, 1.36, 0.06, '#ffffff', x - 1.62 + i * 0.405, y + 0.09, z + 0.86)); }; can(-16.4, 0, C.cobalt); can(-12.5, 0, C.mint);
  spot('docker', -14.5, 1.6, -6, 3.2);
  const church = (x: number, y: number) => [box(4, 3, 3, C.lime, x, y, -70), arch(2.4, 4.8, 0.8, C.lime, x, y, -68.6), box(0.9, 5.4, 0.9, C.lime, x - 1.9, y, -68), box(0.9, 5.4, 0.9, C.lime, x + 1.9, y, -68), box(0.14, 1.1, 0.14, C.lime, x, y + 4.7, -68), box(0.6, 0.14, 0.14, C.lime, x, y + 5.3, -68)];
  // Far side of the bay: hills and a small white church
  for (const [x, z, r, h] of [[-34, -76, 22, 7], [-58, -84, 24, 10], [-12, -92, 26, 5], [40, -80, 34, 13], [70, -90, 30, 16]]) S.push(paint(new THREE.SphereGeometry(r, 18, 9, 0, 6.3, 0, 1.57).scale(1, h / r, 0.5).translate(x, -1.2, z), '#5fa08a'));
  S.push(...church(-47, 5.6));
  const street = mesh(S, scene); street.castShadow = street.receiveShadow = true;
  const glow = new THREE.MeshBasicMaterial({ color: '#9fc3d6' }), bulb = new THREE.MeshBasicMaterial({ color: '#fff' }); mesh(glass, scene, glow); mesh(bulbs, scene, bulb);

  /* ---------- What moves ---------- */
  const sea = new THREE.ShaderMaterial({
    uniforms: { t: { value: 0 }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, f: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 p; varying float d; void main(){ p = position; vec4 v = modelViewMatrix * vec4(position,1.); d = -v.z; gl_Position = projectionMatrix * v; }',
    fragmentShader: 'uniform float t; uniform vec3 a,b,f; varying vec3 p; varying float d; void main(){ float k = 1. / (1. + d * .012); float w = sin(p.x*.55 + sin(p.z*.5+t*.7)*1.6 + t*.5) * sin(p.z*1.5 - t*1.1 + sin(p.x*.2)*2.); float g = smoothstep(.72,.8,w) * k; vec3 c = mix(a, a*1.16, sin(p.z*.22+t*.35)*.5+.5); c = mix(c, b, g*.85); gl_FragColor = vec4(mix(c, f, smoothstep(45.,175.,d)*.92), 1.); }',
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(420, 190).rotateX(-Math.PI / 2).translate(0, -1.25, -98), sea));

  const palmAt = (x: number, z: number, h: number, lean: number) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const curve = new THREE.QuadraticBezierCurve3(V(), V(lean * 0.2, h * 0.6), V(lean, h)); mesh([paint(new THREE.TubeGeometry(curve, 8, 0.16, 7), '#a98563')], g);
    const top = new THREE.Group(); top.position.set(lean, h, 0); g.add(top); const leaves: Geo[] = [ball(0.2, C.wood, 0.2, -0.2, 0.1), ball(0.2, C.wood, -0.15, -0.22, 0.15)];
    for (let i = 0; i < 9; i++) { const p = new THREE.PlaneGeometry(2.7, 0.75, 6, 2).rotateX(-Math.PI / 2).translate(1.35, 0, 0), a = p.attributes.position; for (let k = 0; k < a.count; k++) { const u = a.getX(k) / 2.7; a.setY(k, Math.sin(u * 2.4) * 0.62 - u * u * 1.15 - Math.abs(a.getZ(k)) * 0.55); a.setZ(k, a.getZ(k) * Math.sin(Math.min(1, u * 1.15 + 0.12) * 2.9)); } p.computeVertexNormals(); const back = p.clone(); back.setIndex([...back.index!.array].reverse()); back.computeVertexNormals(); for (const q of [p, back]) leaves.push(paint(q.rotateY((i / 9) * 6.283 + x), i % 2 ? C.palm : C.leaf)); }
    mesh(leaves, top); return top;
  };
  const palms = [palmAt(-10.2, 1.2, 7.4, -1.2), palmAt(-20.5, 0.5, 6.4, 1.3), palmAt(-23, 1.5, 7.6, -0.9), palmAt(25.6, -2.2, 9.4, 1), palmAt(10.2, -4.6, 9.4, 0.9)];

  // JavaScript on a scooter, carrying the visitor's parcel
  const rider = group([soft(1.5, 0.3, 0.42, C.pink, 0, 0.36, 0), soft(0.3, 0.95, 0.5, C.pink, 0.72, 0.4, 0), soft(0.95, 0.42, 0.46, C.pink, -0.45, 0.55, 0), box(0.08, 0.5, 0.08, C.ink, 0.74, 1.2, 0), box(0.1, 0.07, 0.75, C.ink, 0.7, 1.62, 0), ball(0.11, C.white, 0.9, 1.2, 0), soft(0.55, 0.85, 0.5, C.cobalt, -0.3, 0.95, 0, 0.2), between(V(-0.2, 1.55, 0.2), V(0.65, 1.55, 0.3), 0.09, C.cobalt), between(V(-0.2, 1, 0.18), V(0.3, 0.55, 0.22), 0.12, C.ink), ball(0.34, C.lime, -0.22, 2.12, 0, 2), soft(0.3, 0.17, 0.5, C.ink, 0.02, 2.02, 0), soft(0.72, 0.66, 0.66, '#d9a066', -1.05, 0.98, 0), box(0.74, 0.12, 0.68, C.pink, -1.05, 1.25, 0)], scene);
  const rw = [-0.62, 0.72].map((x) => { const g = group([wheel(0.33, 0.16, C.ink, 0, 0, 0), box(0.36, 0.08, 0.18, C.steel, 0, -0.04, 0)], rider); g.position.set(x, 0.33, 0); return g; }); spot('js', 0, 1, 6.2, 1.5, rider);
  // C++ hauls the heavy things
  const truck = group([soft(1.7, 1.9, 2, C.cobalt, 2.5, 0.5, 0, 0.2), box(0.1, 0.75, 1.6, C.ink, 3.36, 1.4, 0), box(4.6, 0.3, 1.9, C.ink, -0.4, 0.6, 0), box(4.5, 1.8, 1.9, C.mint, -0.5, 0.9, 0), box(4.6, 0.14, 2, C.lime, -0.5, 2.66, 0), box(0.12, 0.22, 0.4, C.white, 3.4, 0.8, 0.6), box(0.12, 0.22, 0.4, C.white, 3.4, 0.8, -0.6), ...[2.4, -0.9, -1.9].flatMap((x) => [wheel(0.46, 0.4, C.ink, x, 0.46, 0.82), wheel(0.46, 0.4, C.ink, x, 0.46, -0.82), wheel(0.2, 0.42, C.steel, x, 0.46, 0.83)])], scene); truck.scale.x = -1; truck.children[0] && ((truck.children[0] as THREE.Mesh).material = clayBack()); spot('cpp', 0, 1.6, 9, 2.6, truck);
  // SQLite: one person, one cart
  const cart = group([box(1.9, 0.75, 0.9, C.lime, 0, 0.55, 0), box(1.9, 0.12, 0.95, C.cobalt, 0, 1.3, 0), rod(0.05, 1.3, C.ink, -0.85, 1.4, -0.3), rod(0.05, 1.3, C.ink, 0.85, 1.4, -0.3), ...awning(2.1, C.cobalt, C.lime, 0, 2.75, -0.55), wheel(0.36, 0.1, C.ink, -0.5, 0.36, 0.5), wheel(0.36, 0.1, C.ink, 0.5, 0.36, 0.5), rod(0.16, 0.36, C.steel, 0.4, 1.4, 0.1), rod(0.1, 0.2, '#c9824a', -0.3, 1.4, 0.2), rod(0.1, 0.2, '#c9824a', -0.02, 1.4, 0.2)], scene); cart.position.set(18.6, 0, 3.9); spot('sqlite', 18.6, 1.3, 4, 1.35, cart);
  // DNS: a signpost that is confident and wrong
  scene.add(new THREE.Mesh(join([rod(0.09, 3.7, C.ink, -11.8, 0, 3.6), rod(0.24, 0.2, C.ink, -11.8, 0, 3.6)]), clay));
  const arms = [[2.95, C.cobalt], [2.3, C.pink]].map(([y, c], i) => { const g = group([soft(1.9, 0.5, 0.12, c as string, i ? -0.75 : 0.75, 0, 0, 0.05), paint(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 3).rotateX(Math.PI / 2).rotateZ(i ? Math.PI / 2 : -Math.PI / 2).translate(i ? -1.75 : 1.75, 0.25, 0), c as string)], scene); g.position.set(-11.8, y as number, 3.75); return g; }); spot('dns', -11.8, 2.4, 3.6, 1.6);
  // Docker's crane keeps restacking
  const hook = group([box(3.7, 1.55, 1.7, C.pink, 0, 0, 0), ...Array.from({ length: 9 }, (_, i) => box(0.12, 1.36, 0.06, '#ffffff', -1.62 + i * 0.405, 0.09, 0.86))], scene), cable = mesh([paint(new THREE.BoxGeometry(0.06, 1, 0.06).translate(0, -0.5, 0), C.ink)], scene);
  scene.add(new THREE.Mesh(join([box(0.4, 9, 0.4, C.steel, -19.2, 0, -7.6), box(9.6, 0.36, 0.4, C.steel, -15, 8.8, -7.4), between(V(-19.2, 6.6, -7.6), V(-16.6, 8.8, -7.5), 0.1, C.steel)]), clay));
  const boats = [[-26, -16, 1], [-7, -30, 1.3], [-40, -34, 1.5]].map(([x, z, s], i) => { const h = new THREE.SphereGeometry(1, 12, 6, 0, 6.3, 1.57, 1.57).scale(2.4, 0.85, 0.75), g = group([paint(h, [C.cobalt, C.pink, C.leaf][i]), box(4.5, 0.12, 1.3, C.lime, 0, 0, 0), box(1.1, 0.75, 0.8, C.lime, -0.7, 0.1, 0), rod(0.05, 2.6, C.wood, 0.5, 0, 0), ...(i === 1 ? [paint(new THREE.ConeGeometry(1.1, 2.4, 3).scale(1, 1, 0.05).translate(1.1, 1.5, 0), C.white)] : [])], scene); g.position.set(x, -1.1, z); g.scale.setScalar(s); return g; });
  const birds = [0, 1, 2, 3, 4].map(() => { const g = new THREE.Group(), w = [-1, 1].map((s) => { const m = new THREE.Group(), a = new THREE.BufferGeometry(); a.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.2, s * 0.95, 0.12, -0.1, 0, 0, -0.16, 0, 0, 0.2, s * 0.5, 0.2, 0.12, s * 0.95, 0.12, -0.1], 3)); m.add(new THREE.Mesh(a, gull)); g.add(m); return m; }); g.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 5).scale(1, 0.8, 2.4), gull)); g.scale.setScalar(0.85); scene.add(g); return { g, w }; });
  const clouds = [[-24, 15.5, -70, 0.8], [8, 17, -84, 1], [38, 14.5, -74, 0.85], [-58, 17.5, -90, 1.1]].map(([x, y, z, s]) => { const m = mesh([ball(2.6, C.white, 0, 0, 0, 2), ball(2, C.white, 2.8, -0.3, 0.4, 2), ball(1.7, C.white, -2.7, -0.5, 0.2, 2), ball(1.3, C.white, 4.6, -0.8, 0, 2)], scene, cloudMat); m.position.set(x, y, z); m.scale.set(s * 1.25, s * 0.62, s * 0.6); return m; });
  // People out for a walk. Umbrellas go up when it rains
  const folk = [[C.pink, C.ink, '#8d5a3b', C.cobalt], [C.leaf, '#e9e4d4', '#a56d47', C.pink], [C.cobalt, C.leaf, '#6f452c', C.mint], ['#a8325c', C.cobalt, '#c08a5e', C.lime], [C.mint, C.wood, '#8d5a3b', C.pink]].map(([top, low, skin, um], i) => {
    const g = group([soft(0.46, 0.72, 0.32, top, 0, 0.62, 0, 0.14), ball(0.21, skin, 0, 1.56, 0, 2), paint(new THREE.SphereGeometry(0.225, 10, 6, 0, 6.3, 0, 1.45).translate(i % 2 ? 0 : -0.03, 1.6, 0), i === 3 ? '#cfd6da' : '#1c1a22'), ...(i % 2 ? [soft(0.52, 0.42, 0.38, low, 0, 0.42, 0, 0.1)] : []), ...(i === 2 ? [soft(0.26, 0.42, 0.2, C.pink, -0.3, 0.78, 0, 0.06)] : [])], scene);
    const legs = [-0.1, 0.1].map((z) => { const l = group([soft(0.15, 0.62, 0.15, low, 0, -0.6, 0, 0.05), soft(0.26, 0.1, 0.16, C.ink, 0.04, -0.62, 0, 0.04)], g); l.position.set(0, 0.64, z); return l; });
    const umb = group([paint(new THREE.SphereGeometry(0.72, 10, 5, 0, 6.3, 0, 1.2).scale(1, 0.62, 1).translate(0, 1.72, 0), um), rod(0.022, 1.2, C.ink, 0, 1, 0.12), between(V(0, 1.2, 0.16), V(0.12, 1.1, 0.2), 0.06, top)], g);
    return { g, legs, umb, x: -12 + i * 7.5, d: i % 2 ? -1 : 1, v: 0.85 + i * 0.13, z: [3.95, 4.35, 2.75, 4.2, 4.5][i], stop: rand(4, 14) };
  });
  // The shop dog. Remembers everyone who has petted it
  const dog = new THREE.Group(); scene.add(dog); dog.position.set(9.7, 0, 4); mesh([soft(1.05, 0.62, 0.55, '#c98d55', 0, 0.34, 0, 0.22), box(0.14, 0.42, 0.14, '#c98d55', -0.36, 0, 0.16), box(0.14, 0.42, 0.14, '#c98d55', -0.36, 0, -0.16), box(0.14, 0.42, 0.14, '#c98d55', 0.36, 0, 0.16), box(0.14, 0.42, 0.14, '#c98d55', 0.36, 0, -0.16)], dog);
  const head = group([soft(0.62, 0.54, 0.54, '#c98d55', 0, -0.2, 0, 0.18), soft(0.3, 0.22, 0.3, C.lime, 0, -0.17, 0.32, 0.08), ball(0.07, C.ink, 0, 0.02, 0.48), ball(0.055, C.ink, -0.15, 0.13, 0.27), ball(0.055, C.ink, 0.15, 0.13, 0.27), soft(0.17, 0.4, 0.12, C.wood, -0.33, -0.08, 0, 0.05), soft(0.17, 0.4, 0.12, C.wood, 0.33, -0.08, 0, 0.05), soft(0.6, 0.12, 0.52, C.pink, 0, -0.3, 0)], dog); head.position.set(-0.55, 0.98, 0.1);
  const tail = group([soft(0.12, 0.52, 0.12, '#c98d55', 0, 0, 0, 0.05)], dog); tail.position.set(0.5, 0.75, 0); let love = 0, pets = Number(store.get('sm-pets')) || 0; const dogSpot = spot('dog', 9.6, 0.7, 4.1, 0.95, dog);
  // My own shutter opens just after the page's does
  const slats = group(Array.from({ length: 12 }, (_, i) => box(5.02, 0.17, 0.09, i % 2 ? '#b7c4ce' : '#9cabb7', 7.2, i * 0.18 - 2.2, 1.83)), scene); slats.position.y = 2.56;

  const boards = new Labels([...signs.map(({ text, light }) => ({ text, light })), { text: 'C++', light: false }, { text: 'SQLite' }, { text: 'JS' }, { text: 'you' }, { text: 'docker', light: true }, { text: 'home', light: true }, { text: '127.0.0.1', light: true }], signs.length + 8, scene, '"Shrikhand"');
  // Festoon lights along the street
  const beads = 46, string = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 7, 5), bulb, beads), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); scene.add(string); string.frustumCulled = false;
  for (let i = 0; i < beads; i++) { const u = i / (beads - 1), x = -8 + u * 33; string.setMatrixAt(i, M.makeTranslation(x, 4.62 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.75, 4.4)); }
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Array.from({ length: 260 }, () => { let x, y; do { x = rand(-90, 90); y = rand(8, 66); } while (Math.abs(x - 4) < 42 && y > 36 && y < 64); return [x, y, -150]; }).flat()), 3)); const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#dfeaff', size: 2, sizeAttenuation: false, transparent: true, fog: false })); scene.add(stars);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(5.2, 40), new THREE.MeshBasicMaterial({ color: '#fff', fog: false, transparent: true })); disc.position.set(-6, 14, -160); scene.add(disc);
  // Rain falls in the shader, so 700 drops cost one draw call
  const drops = 700, dp = new Float32Array(drops * 6), ds = new Float32Array(drops * 2); for (let i = 0; i < drops; i++) { const x = rand(-30, 32), z = rand(-14, 11), s = Math.random(); dp.set([x, 0, z, x + 0.06, 0.85, z], i * 6); ds.set([s, s], i * 2); }
  const rainGeo = new THREE.BufferGeometry(); rainGeo.setAttribute('position', new THREE.BufferAttribute(dp, 3)); rainGeo.setAttribute('seed', new THREE.BufferAttribute(ds, 1));
  const rainMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, o: { value: 0 } }, vertexShader: 'attribute float seed; uniform float t; void main(){ vec3 p = position; float h = fract(seed*7.3 - t*(1.05+seed*.5)); p.y += h*17.; p.x += h*1.3; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float o; void main(){ gl_FragColor = vec4(.93,.97,1.,o*.5); }' });
  const rain = new THREE.LineSegments(rainGeo, rainMat); rain.frustumCulled = false; scene.add(rain);
  const rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.8, 1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.4, depthWrite: false }), 26), ring = Array.from({ length: 26 }, () => ({ x: 0, z: 0, t: Math.random() })); rings.frustumCulled = false; scene.add(rings);
  const steam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.35, depthWrite: false }), 6); steam.frustumCulled = false; scene.add(steam);
  const shades = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#0a1c2b', transparent: true, opacity: 0.24, depthWrite: false }), 3); shades.frustumCulled = false; scene.add(shades);

  /* ---------- Sky: colours slide from one to the next ---------- */
  const K = (h: string) => new THREE.Color(h);
  const look = { sun: K('#fff'), si: 0, dir: V(1, 1, 1), top: K('#fff'), low: K('#fff'), hi: 1, fog: K('#fff'), lamp: 0, sea: K('#fff'), glint: K('#fff'), rain: 0, stars: 0, disc: K('#fff'), dy: 14, dx: -6 };
  let settled = 0;
  const target = (): Light => { const p = LIGHT[phase()]; if (!raining()) return p; const r = LIGHT.rain, n = phase() === 'night'; return n ? { ...p, si: 0.3, lamp: 1, fog: '#2a4562' } : { ...r, lamp: phase() === 'day' ? 0.65 : 0.9 }; };
  function tint(k: number) {
    const g = target(), ph = phase(), wet = raining() ? 1 : 0; look.sun.lerp(K(g.sun), k); look.top.lerp(K(g.top), k); look.low.lerp(K(g.low), k); look.fog.lerp(K(g.fog), k); look.sea.lerp(K(g.sea), k); look.glint.lerp(K(g.glint), k); look.dir.lerp(V(...g.dir), k);
    const f = (a: number, b: number) => a + (b - a) * k; look.si = f(look.si, g.si); look.hi = f(look.hi, g.hi); look.lamp = f(look.lamp, g.lamp); look.rain = f(look.rain, wet); look.stars = f(look.stars, ph === 'night' && !wet ? 1 : 0);
    look.dy = f(look.dy, { dawn: 6, day: 130, sunset: 6, night: 21 }[ph]); look.dx = f(look.dx, { dawn: -50, day: -10, sunset: -44, night: 52 }[ph]); look.disc.lerp(K({ dawn: '#fff0dc', day: '#fffbe9', sunset: '#ffd58a', night: '#eaf1ff' }[ph]), k);
    sun.color.copy(look.sun); sun.intensity = look.si; sun.position.copy(look.dir).add(V(3, 0, 0)); sun.target.position.set(3, 0, 0); hemi.color.copy(look.top); hemi.groundColor.copy(look.low); hemi.intensity = look.hi; fog.color.copy(look.fog); cloudMat.color.copy(K('#ffffff')).lerp(look.fog, ph === 'day' && !wet ? 0.08 : 0.55); cloudMat.opacity = ph === 'night' ? 0.35 : 0.92;
    sea.uniforms.a.value.copy(look.sea); sea.uniforms.b.value.copy(look.glint); sea.uniforms.f.value.copy(look.fog); glow.color.set('#86a9bd').lerp(K('#ffd58c'), look.lamp); bulb.color.set('#f2efe2').lerp(K('#ffdf9b'), look.lamp); lamps.forEach((l) => (l.intensity = look.lamp * 26));
    disc.position.set(look.dx, look.dy, -160); disc.scale.setScalar(ph === 'night' ? 0.62 : 1); disc.material.color.copy(look.disc); disc.material.opacity = 1 - look.rain; disc.visible = look.rain < 0.98; stars.material.opacity = look.stars; stars.visible = look.stars > 0.02; rain.visible = rings.visible = look.rain > 0.02; rainMat.uniforms.o.value = look.rain;
    gl.shadowMap.needsUpdate = true;
  }

  /* ---------- Camera: straight on, like a photo of a shopfront. Dragging walks along the street ---------- */
  let W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 1.5), walk = 0, walkTo = 0, span = 36, mid = 4, near = 0, reach = 10, lookX = 0, lookY = 0, intro = 0;
  function frameUp() {
    const a = W / H, wide = a > 1.1; span = wide ? Math.min(44, Math.max(31, 21 * a)) : (14.5 + (W > 600 ? 5 : 0)) * (H < 620 ? 1.28 : 1); mid = wide ? 3.9 : 7.2; reach = wide ? 5 : 17; near = (span / 2) / (Math.tan((cam.fov * Math.PI) / 360) * a);
    cam.aspect = a;
  }
  const v0 = V();
  function aim() {
    const e = 1 - (1 - Math.min(1, intro)) ** 3; cam.position.set(mid + walk + lookX * 1.1 + (1 - e) * 2.4, 4.7 + lookY * 0.5, near * (0.72 + 0.28 * e) + 4); cam.rotation.set(0, -lookX * 0.012, 0); cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // Lens shift: keep the kerb on the bottom edge and the walls upright
    v0.set(mid + walk, -0.2, 10.4).project(cam); cam.setViewOffset(W, H, 0, ((v0.y + 1 - (W / H > 1.1 ? 0.02 : 124 / H)) * -H) / 2, W, H); cam.updateMatrixWorld();
  }
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; if (w === W && Math.abs(h - H) < 90 && h !== H && innerWidth < 1024) return;
    W = w; H = h; gl.setPixelRatio(dpr); gl.setSize(W, H, false); frameUp(); if (!running) { aim(); draw(); }
  }

  /* ---------- Talking ---------- */
  const sayBox = $('say'); let sayT = 0;
  const say = (who: string, text: string) => { sayBox.children[0].textContent = who; sayBox.children[1].textContent = text; sayBox.classList.add('on'); clearTimeout(sayT); sayT = window.setTimeout(() => sayBox.classList.remove('on'), 4200); };
  let dash = 0, spinV = 0, lift = 0, flick = '', flickT = 0;
  const met: Record<string, number> = {};
  const meet = (s: Spot) => {
    if (s.id === 'dog') { pets++; store.set('sm-pets', String(pets)); love = 2.6; s.hop = 1; say('Shop dog', pets === 1 ? 'Wags. You are friends now.' : `Pet number ${pets}. The dog is keeping count.`); blip(520, 0.12); return; }
    if (s.id === 'me') { shut = shut > 0.5 ? 0 : 1; say('My shop', shut ? 'Fine, closed. Tap to reopen.' : 'Open again. Come in.'); hush('rattle'); return; }
    const c = crew.find((x) => x.id === s.id)!; const n = (met[s.id] = (met[s.id] ?? 0) + 1); say(c.shop, n === 2 ? 'Back already? You’re a regular now.' : n === 4 ? 'We should put your name on a chair.' : c.says); s.hop = 1; flick = s.id; flickT = 1.2; blip(note(crew.indexOf(c)), 0.14);
    if (s.id === 'js') dash = 1.6; if (s.id === 'dns') spinV = 16; if (s.id === 'docker') lift = 1;
  };

  /* ---------- One step ---------- */
  let clock = rand(0, 40), stroll = 0, shut = 1, shutAt = 1, rx = -20, tx = 60, rdir = 1, nextLine = 7, opened = false;
  const at = (i: number, x: number, y: number, z: number, s: number, text: string, ry = 0) => boards.set(i, M.compose(V(x, y, z), Q.setFromEuler(E.set(0, ry, 0)), V(s, s, 1)), text);
  function step(dt: number) {
    clock += dt; const t = clock; sea.uniforms.t.value = t; rainMat.uniforms.t.value = t; if (opened) intro = Math.min(1, intro + dt / 2.2);
    if (settled < 1) { settled = Math.min(1, settled + dt / 2); tint(1 - Math.exp(-dt * 3.4)); if (settled === 1) tint(1); }
    const k = 1 - Math.exp(-dt * 4); walk += (walkTo - walk) * k; shutAt += (shut - shutAt) * (1 - Math.exp(-dt * 3)); slats.scale.y = Math.max(0.02, shutAt);
    if (!touchedYet && opened) { stroll += dt; walkTo = Math.sin(stroll * 0.13) * (W / H <= 1.1 ? 6 : 2.4); } // a slow stroll until someone takes over
    const gust = 1 + look.rain * 1.6; palms.forEach((p, i) => { p.rotation.z = Math.sin(t * 1.1 * gust + i * 2) * 0.05 * gust; p.rotation.x = Math.cos(t * 0.9 + i) * 0.035 * gust; });
    dash = Math.max(0, dash - dt); rx += rdir * dt * (6.2 + dash * 7); if (Math.abs(rx - 4) > 34) { rdir = Math.random() < 0.25 ? -1 : 1; rx = 4 - rdir * 34; } rider.position.set(rx, Math.abs(Math.sin(t * 9)) * 0.05, 6.2); rider.scale.x = 1; rider.rotation.y = rdir > 0 ? 0 : Math.PI; rider.rotation.z = Math.min(0.5, dash) * 0.7; rw.forEach((w) => (w.rotation.z -= dt * 16));
    tx -= dt * 3.4; if (tx < -42) tx = 58; truck.position.set(tx, Math.abs(Math.sin(t * 6)) * 0.04, 9);
    spinV *= Math.exp(-dt * 1.3); arms.forEach((a, i) => { a.rotation.y += dt * spinV * (i ? -1 : 1); const home = Math.sin(t * 0.5 + i * 2) * 0.5; if (spinV < 0.6) a.rotation.y += (Math.round(a.rotation.y / 6.283) * 6.283 + home - a.rotation.y) * k * 0.6; });
    lift = Math.max(0, lift - dt * 0.4); const u = (Math.sin(t * 0.42) + 1) / 2, e = u * u * (3 - 2 * u); hook.position.set(-16.4 + e * 3.9, 1.6 + Math.sin(u * Math.PI) * 3.2 + lift * 1.5, -6.5); hook.rotation.z = Math.cos(t * 0.42) * 0.03; cable.position.set(hook.position.x, 8.8, -6.5); cable.scale.y = 7.25 - hook.position.y;
    folk.forEach((f, i) => { // walk, stop to look in a window, walk on
      f.stop -= dt; const go = f.stop > 0 || f.stop < -3.5; if (f.stop < -3.5) { f.stop = rand(6, 16); if (Math.random() < 0.25) f.d *= -1; }
      if (go) f.x += f.d * f.v * dt * (1 + look.rain * 0.7); if (f.x > 27) f.d = -1; if (f.x < -13) f.d = 1;
      f.g.position.set(f.x, go ? Math.abs(Math.sin(t * 5 * f.v + i)) * 0.045 : 0, f.z); f.g.rotation.y += ((go ? (f.d > 0 ? 0 : Math.PI) : Math.PI / 2) - f.g.rotation.y) * k; f.legs.forEach((l, j) => (l.rotation.z = go ? Math.sin(t * 5 * f.v + i + j * Math.PI) * 0.5 : 0)); f.umb.visible = look.rain > 0.3;
    });
    boats.forEach((b, i) => { b.position.y = -1.05 + Math.sin(t * 1.1 + i) * 0.14; b.rotation.z = Math.sin(t * 0.8 + i * 2) * 0.05; b.position.x += dt * [0.35, -0.5, 0.45][i]; if (b.position.x > 30) b.position.x = -60; if (b.position.x < -60) b.position.x = 30; });
    birds.forEach((b, i) => { const a = t * 0.24 + i * 0.5; b.g.position.set(-10 + Math.sin(a) * (17 + i), 11.5 + Math.sin(a * 2 + i) * 1.6 + i * 0.5, -12 + Math.cos(a) * 9); b.g.rotation.y = a + Math.PI / 2 + 0.2; const f = Math.sin(t * 5 + i * 1.3) * 0.42; b.w[0].rotation.z = -f; b.w[1].rotation.z = f; b.g.visible = look.stars < 0.5 && look.rain < 0.6; });
    clouds.forEach((c, i) => { c.position.x += dt * (0.5 + i * 0.1); if (c.position.x > 74) c.position.x = -84; });
    love = Math.max(0, love - dt); const fond = pets > 0 ? 1 : 0; tail.rotation.z = Math.sin(t * (6 + love * 9 + fond * 4)) * (0.25 + (love > 0 ? 0.5 : fond * 0.2)); head.rotation.y += (Math.max(-0.9, Math.min(0.9, lookX * 1.1)) - 0.25 - head.rotation.y) * k; head.rotation.z = Math.sin(t * 0.8) * 0.06 + (love ? 0.22 : 0);
    for (const s of spots) { s.hop = Math.max(0, s.hop - dt * 1.9); if (s.node && s.hop) s.node.position.y = Math.abs(Math.sin(s.hop * Math.PI * 2)) * 0.6 * s.hop; } dogSpot.node!.position.y = Math.abs(Math.sin(dogSpot.hop * 9)) * 0.4 * dogSpot.hop;
    flickT = Math.max(0, flickT - dt);
    // Signs, those on moving things included
    let n = 0; for (const s of signs) { const o = spots.find((x) => x.id === s.id)!, z = 1 + Math.sin(o.hop * Math.PI) * 0.16; at(n++, s.x, s.y, s.z, s.s * z * (flick === s.id && flickT && Math.sin(flickT * 40) > 0.5 ? 0.98 : 1), s.text); }
    at(n++, tx + 0.5, 1.8, 10.02, 2.4, 'C++'); at(n++, 18.6, 0.95 + cart.position.y, 4.37, 1.5, 'SQLite'); at(n++, rx + rdir * -0.45, 0.76 + rider.position.y, 6.46, 0.62, 'JS'); at(n++, rx - rdir * 1.05, 1.13 + rider.position.y, 6.56, 0.6, 'you');
    at(n++, hook.position.x, hook.position.y + 0.8, -5.56, 2.6, 'docker'); arms.forEach((a, i) => { const s = i ? -0.75 : 0.75, y = a.rotation.y; at(n++, -11.8 + Math.cos(y) * s + Math.sin(y) * 0.08, a.position.y + 0.25, 3.75 - Math.sin(y) * s + Math.cos(y) * 0.08, 1.4, i ? 'home' : '127.0.0.1', y); }); at(n, 0, -50, 0, 1, 'you'); boards.flush();
    if (look.rain > 0.02) { ring.forEach((r, i) => { r.t += dt * 1.7; if (r.t > 1) { r.t = 0; r.x = rand(-14, 24); r.z = rand(4.8, 10.6); } const s = r.t * 0.42; rings.setMatrixAt(i, M.compose(V(r.x, -0.08, r.z), Q.identity(), V(s, s, s * 0.7))); }); rings.instanceMatrix.needsUpdate = true; }
    for (let i = 0; i < 6; i++) { const q = (t * 0.45 + i / 6) % 1, x = i % 2 ? 11.55 : 14.05, s = 0.05 + q * 0.11; steam.setMatrixAt(i, M.compose(V(x + Math.sin(q * 6 + i) * 0.09, 1.1 + q * 0.9, 3.5), Q.identity(), V(s, s * (1 - q * 0.3), s))); } steam.instanceMatrix.needsUpdate = true;
    [[rx, 6.2, 1.3], [tx, 9, 3.2], [9.7, 4, 0.75]].forEach(([x, z, s], i) => shades.setMatrixAt(i, M.compose(V(x, i > 1 ? 0.03 : -0.09, z), Q.identity(), V(s, 1, s * 0.36)))); shades.instanceMatrix.needsUpdate = true;
    if ((nextLine -= dt) < 0 && opened) { nextLine = rand(13, 19); const c = pick(crew); say(c.shop, c.says); const s = spots.find((x) => x.id === c.id); if (s) s.hop = 1; if (c.id === 'dns') spinV = 9; }
    aim();
  }
  const draw = () => { gl.info.reset(); gl.render(scene, cam); };

  /* ---------- Loop: only while on screen, awake and wanted ---------- */
  let running = false, visible = true, raf = 0, last = 0, slow = 0, frames = 0, dead = false, touched = 0, touchedYet = false;
  const frame = (now: number) => {
    const gap = Math.max(0, now - last), idle = now - touched > 90000; if (idle && gap < 30) { raf = requestAnimationFrame(frame); return; }
    if (!idle) { slow += gap; if (++frames === 60) { if (slow / 60 > 34 && dpr > 0.7) { dpr = Math.max(0.7, dpr - 0.25); gl.setPixelRatio(dpr); gl.setSize(W, H, false); } slow = frames = 0; } }
    last = now; step(Math.min(0.05, gap / 1000)); draw(); raf = requestAnimationFrame(frame);
  };
  const sync = () => {
    const go = visible && !document.hidden && !dead && !calm() && !document.querySelector('dialog[open]'); if (go === running) return; running = go; cancelAnimationFrame(raf);
    root.dataset.running = String(go); if (go) { last = performance.now(); slow = frames = 0; raf = requestAnimationFrame(frame); }
  };
  const still = () => { opened = true; intro = 1; shut = shutAt = 0; settled = 1; tint(1); step(0); sayBox.classList.remove('on'); draw(); };
  addEventListener('sm:motion', () => { if (calm()) { sync(); still(); } else sync(); });
  addEventListener('sm:sky', () => { if (running) settled = 0; else { tint(1); settled = 1; draw(); } });
  addEventListener('sm:dialog', sync);
  addEventListener('sm:open', () => { opened = true; shut = 0; if (back) window.setTimeout(() => say('Shop dog', pets ? 'It’s you again! Tail at full speed.' : 'Has seen you before. Still waiting for a pet.'), 1800); }, { once: true });
  document.addEventListener('visibilitychange', () => { sync(); if (!document.hidden && running) { love = 2; say('Shop dog', 'You came back to this tab. Best day ever.'); } });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }).observe(host);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; sync(); root.dataset.hero = 'off'; });
  canvas.addEventListener('webglcontextrestored', () => { dead = false; root.dataset.hero = 'on'; gl.shadowMap.needsUpdate = true; sync(); draw(); });

  /* ---------- Hands on: swipe sideways to walk, tap to meet ---------- */
  const ray = new THREE.Raycaster(), nd = new THREE.Vector2(); let down: { x: number; w: number; t: number; moved: number } | null = null;
  const find = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); nd.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2); ray.setFromCamera(nd, cam); let best: Spot | undefined, score = 1; for (const s of spots) { const p = s.node ? s.at.clone().setX(s.node.position.x) : s.at, q = ray.ray.distanceToPoint(p) / s.r - (s.node ? 0.35 : 0); if (q < score && q < 1) { score = q; best = s; } } return best; };
  addEventListener('pointermove', (e) => { touched = performance.now(); if (e.pointerType === 'mouse' && visible) { lookX = (e.clientX / innerWidth) * 2 - 1; lookY = 1 - (e.clientY / innerHeight) * 2; if (!down && e.target === canvas) canvas.style.cursor = find(e) ? 'pointer' : 'grab'; } }, { passive: true });
  addEventListener('scroll', () => (touched = performance.now()), { passive: true });
  canvas.addEventListener('pointerdown', (e) => { if (calm()) return; touched = performance.now(); down = { x: e.clientX, w: walkTo, t: e.timeStamp, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => { if (!down) return; const d = e.clientX - down.x; down.moved = Math.max(down.moved, Math.abs(d)); if (down.moved > 6) { touchedYet = true; canvas.style.cursor = 'grabbing'; walkTo = Math.max(-reach, Math.min(reach, down.w - (d / W) * span * 1.2)); } });
  canvas.addEventListener('pointerup', (e) => { if (down && down.moved < 8 && e.timeStamp - down.t < 600) { const s = find(e); if (s) meet(s); } down = null; canvas.style.cursor = ''; }); canvas.addEventListener('pointercancel', () => (down = null));
  addEventListener('sm:crew', (e) => { const s = spots.find((x) => x.id === (e as CustomEvent).detail); if (!s) return; touchedYet = true; walkTo = Math.max(-reach, Math.min(reach, (s.node ?? { position: s.at }).position.x - mid)); if (!calm()) meet(s); });
  Object.assign(window, { __hero: (q?: number, skip = 0) => { if (skip) opened = true; if (skip) shut = 0; for (let i = 0; i < skip * 30; i++) step(1 / 30); if (q) { dpr = q; frames = -1e9; gl.setPixelRatio(q); gl.setSize(W, H, false); draw(); } return { calls: gl.info.render.calls, triangles: gl.info.render.triangles, running, dpr, hops: spots.filter((s) => s.hop > 1).length }; } });

  tint(1); settled = 1; size(); new ResizeObserver(size).observe(host);
  if (calm()) still(); else { step(0); draw(); }
  if (root.classList.contains('opened')) { opened = true; shut = 0; }
  root.dataset.hero = 'on'; touched = performance.now(); sync(); dispatchEvent(new Event('sm:hero'));
}
const gull = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide });
const cloudMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true });
const clayBack = () => { const m = clay.clone(); m.side = THREE.DoubleSide; return m; };
