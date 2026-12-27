import * as THREE from 'three';
import { Bag, crown, FRONT, V } from './build';
import { falloff, rng } from './surfaces';
import { LAMPS, PALMS } from './town';

/** Everything that moves a little: palms, feast-day flags, gulls, lights, rain and a sleeping dog */
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), ONE = V(1, 1, 1);

export function palms(mats: Record<string, THREE.Material>, scene: THREE.Scene) {
  const b = new Bag(), tops: THREE.Vector3[] = [];
  PALMS.forEach(([x, z, h, lean], i) => {
    const top = V(x + lean * 1.8, h, z + lean * 0.9), curve = new THREE.QuadraticBezierCurve3(V(x, -0.2, z), V(x - lean * 0.9, h * 0.45, z), top), n = 26, pos: THREE.Vector3[] = curve.getPoints(n), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pos), n * 2, 1, 9), p = g.attributes.position;
    // Ringed bark, wider at the foot
    for (let s = 0; s <= n * 2; s++) { const t = s / (n * 2), c = new THREE.CatmullRomCurve3(pos).getPointAt(t), r = (0.13 + 0.15 * Math.exp(-t * 9) + 0.05 * (1 - t)) * (s % 2 ? 1.07 : 0.95); for (let k = 0; k <= 9; k++) { const j = s * 10 + k; p.setXYZ(j, c.x + (p.getX(j) - c.x) * r, c.y + (p.getY(j) - c.y) * r, c.z + (p.getZ(j) - c.z) * r); } }
    g.computeVertexNormals(); b.add('wood', g, i % 2 ? '#8d8374' : '#7f7668', 0, 0.8); for (let k = 0; k < 6; k++) b.add('enamel', new THREE.IcosahedronGeometry(0.15, 1).scale(1, 1.15, 1).translate(top.x + Math.cos(k * 1.05) * 0.24, top.y - 0.2 - (k % 2) * 0.12, top.z + Math.sin(k * 1.05) * 0.24), k % 3 ? '#6f8a3c' : '#a4833f'); tops.push(top);
  });
  b.build(mats, scene);
  const heads = [0, 1].map((v) => { const m = new THREE.InstancedMesh(crown(31 + v * 7), mats.leaf, PALMS.length / 2); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m; });
  // One more crown stands behind the visitor. Only its shadow is seen, moving over the painted name
  const ghost = new THREE.Mesh(crown(77), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); ghost.castShadow = true; ghost.frustumCulled = false; ghost.scale.setScalar(1.05); scene.add(ghost);
  return (t: number, wind: number, sun: THREE.Vector3) => {
    tops.forEach((p, i) => { const a = Math.sin(t * 0.8 + i * 1.9) * 0.05 * wind, c = Math.sin(t * 1.3 + i * 2.7) * 0.035 * wind; heads[i % 2].setMatrixAt(i >> 1, M.compose(p, Q.setFromEuler(E.set(a, i * 1.3 + c, a * 0.7 + 0.03 * wind)), ONE)); }); heads.forEach((h) => (h.instanceMatrix.needsUpdate = true));
    ghost.position.set(-12.4, 6.7, -8).addScaledVector(sun, 7.5); ghost.rotation.set(Math.sin(t * 0.7) * 0.07 * wind, 0.4 + Math.sin(t * 0.45) * 0.05, Math.sin(t * 0.9 + 1) * 0.07 * wind);
  };
}

/** Paper flags for the village feast, strung over the road with small bulbs between them */
export function festoon(mats: Record<string, THREE.Material>, scene: THREE.Scene) {
  const lines = [[-13.5, 5.7], [-21.5, 6.2], [-31, 5.6], [-41, 5.8], [-49.5, 6.2], [-59, 5.8]] as const, per = 24, n = lines.length * per, shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.Float32BufferAttribute([-0.13, 0, 0, 0.13, 0, 0, 0, -0.34, 0], 3)); shape.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  const flags = new THREE.InstancedMesh(shape, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), n), bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), mats.bulb, n), at: { p: THREE.Vector3; a: number }[] = [], b = new Bag(), hex = ['#27479a', '#f4f2ea', '#2f8f83', '#cfe0ea', '#a93226', '#f4f2ea'];
  lines.forEach(([z, y], l) => { const a = V(FRONT + 0.2, y, z - (l % 2)), c = V(6.7, y + 0.5, z + 1.4), m = a.clone().add(c).multiplyScalar(0.5); m.y -= 1.5; const curve = new THREE.QuadraticBezierCurve3(a, m, c); b.add('rubber', new THREE.TubeGeometry(curve, 24, 0.009, 4), '#39444c'); b.rod('wood', '#76685b', V(6.75, 0.8, z + 1.4), V(6.75, y + 0.6, z + 1.4), 0.05, 0.04); for (let i = 0; i < per; i++) { const u = (i + 0.5) / per, p = curve.getPoint(u), d = curve.getTangent(u); at.push({ p, a: Math.atan2(-d.z, d.x) }); const k = l * per + i; flags.setColorAt(k, new THREE.Color(hex[(i + l) % 6])); bulbs.setMatrixAt(k, M.makeTranslation(p.x + d.x * 0.22, p.y - 0.06, p.z + d.z * 0.22)); } });
  b.build(mats, scene); flags.frustumCulled = bulbs.frustumCulled = false; flags.castShadow = true; scene.add(flags, bulbs);
  return (t: number, wind: number) => { at.forEach(({ p, a }, i) => flags.setMatrixAt(i, M.compose(p, Q.setFromEuler(E.set(Math.sin(t * 2.6 + i * 0.7) * 0.4 * wind + 0.12, a, 0, 'YXZ')), ONE))); flags.instanceMatrix.needsUpdate = true; };
}

export function gulls(scene: THREE.Scene) {
  const n = 9, g = new THREE.BufferGeometry(), wing = (s: number) => [0, 0, 0.16, s * 0.5, 0, 0.1, 0, 0, -0.14, s * 0.5, 0, 0.1, s * 1.05, 0, -0.12, 0, 0, -0.14]; g.setAttribute('position', new THREE.Float32BufferAttribute([...wing(1), ...wing(-1)], 3));
  const flap = { value: 0 }, m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { flap, ink: { value: new THREE.Color('#e8eef0') } }, vertexShader: 'uniform float flap; void main(){ vec3 p = position; float i = float(gl_InstanceID); p.y += abs(p.x) * (.12 + .42 * sin(flap * (4. + i * .2) + i * 2.1) * smoothstep(-.3, .5, sin(flap * .4 + i))); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(p, 1.); }', fragmentShader: 'uniform vec3 ink; void main(){ gl_FragColor = vec4(ink, 1.);\n#include <colorspace_fragment>\n }' }), n); m.frustumCulled = false; scene.add(m);
  const ink = (m.material as THREE.ShaderMaterial).uniforms.ink.value as THREE.Color;
  return (t: number, tone: THREE.Color) => { flap.value = t; ink.copy(tone); for (let i = 0; i < n; i++) { const a = t * (0.09 + (i % 3) * 0.02) + i * 0.8, r = 12 + (i % 4) * 5; m.setMatrixAt(i, M.compose(V(24 + Math.cos(a) * r, 10 + (i % 5) * 1.7 + Math.sin(t * 0.5 + i), -52 + Math.sin(a) * r * 1.4), Q.setFromEuler(E.set(0, -a + Math.PI, 0.25)), ONE)); } m.instanceMatrix.needsUpdate = true; };
}

/** Halos round the bulbs and pools of light on the ground. Cheap, and they sell the night better than real lights */
export function glow(scene: THREE.Scene) {
  const map = falloff(), add = { map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false } as const, pool = new THREE.MeshBasicMaterial({ ...add, color: '#ffb866' }), halo = new THREE.SpriteMaterial({ ...add, color: '#ffc37a' }), pools = new THREE.Group(), halos = new THREE.Group();
  const lay = (x: number, y: number, z: number, w: number, d: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), pool); m.position.set(x, y, z); pools.add(m); };
  for (const [x, z] of LAMPS) { const d = x < 0 ? 1 : -1; lay(x + d * 0.7, 0.165, z, 6.5, 6.5); const s = new THREE.Sprite(halo); s.position.set(x + d * 0.72, 3.74, z); s.scale.setScalar(2.4); halos.add(s); }
  for (const z of [-11.4, -21.2, -39.4, -47.8, -56.4, -65.5, -75]) lay(-3.1, 0.17, z, 4.6, 5.6); lay(-2.6, 0.168, -29.8, 7.5, 8); scene.add(pools, halos);
  // Contact shadow under anything that stands on the ground, where the sun's shadow is too coarse to help
  const shade = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, color: '#0d1420', opacity: 0.5 }), under = (x: number, y: number, z: number, w: number, d: number, a = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), shade); m.position.set(x, y, z); m.rotation.y = a; scene.add(m); };
  under(-3.9, 0.155, -5.6, 2.6, 1.1, -0.62); under(-6.6, 0.15, -29.95, 2.3, 2.6); under(-5.15, 0.15, -7.45, 0.9, 0.9); under(-1.9, 0.02, 60, 1, 1);
  return (lamp: number, sun: number) => { pool.opacity = lamp * 0.42; halo.opacity = lamp * 0.75; pools.visible = halos.visible = lamp > 0.02; shade.opacity = 0.28 + 0.3 * (1 - sun); };
}

export function rainfall(scene: THREE.Scene, n: number) {
  const r = rng(3), pos = new Float32Array(n * 6), end = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = r(), y = r(), z = r(); pos.set([x, y, z, x, y, z], i * 6); end.set([0, 1], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const u = { t: { value: 0 }, eye: { value: V() }, amount: { value: 0 }, ink: { value: new THREE.Color() } }, m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'uniform float t; uniform vec3 eye; attribute float end; varying float a; void main(){ vec3 b = vec3(22., 13., 26.), p = position; float s = 13. + position.x * 5.; vec3 q = p * b; q.y -= t * s; q.x -= t * 1.4; q = mod(q - eye, b) + eye - b * vec3(.5, .4, .72); q += end * vec3(.05, .46, 0.); a = (1. - end) * smoothstep(.6, 2.5, distance(q, eye)); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }',
    fragmentShader: 'uniform vec3 ink; uniform float amount; varying float a; void main(){ gl_FragColor = vec4(ink, a * .5 * amount);\n#include <colorspace_fragment>\n }' })); m.frustumCulled = false; scene.add(m);
  return (t: number, amount: number, eye: THREE.Vector3, tone: THREE.Color) => { m.visible = amount > 0.02; u.t.value = t; u.amount.value = amount; u.eye.value.copy(eye); u.ink.value.copy(tone).lerp(new THREE.Color('#ffffff'), 0.4); };
}

/** A soft tube with a different width and height at every point: enough to model an animal without a model file */
function limb(b: Bag, hex: string, path: [number, number, number, number, number][], seg = 14) {
  const c = new THREE.CatmullRomCurve3(path.map(([x, y, z]) => V(x, y, z))), n = path.length * 5, pos: number[] = [], idx: number[] = [], up = V(0, 1, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = c.getPoint(t), d = c.getTangent(t), side = d.clone().cross(up).normalize(), top = side.clone().cross(d).normalize(), k = t * (path.length - 1), a = path[Math.floor(k)], q = path[Math.min(path.length - 1, Math.floor(k) + 1)], f = k % 1, s = f * f * (3 - 2 * f), cap = Math.sqrt(Math.max(0.0004, 1 - Math.max(0, 1 - i / 2.5) ** 2)) * Math.sqrt(Math.max(0.0004, 1 - Math.max(0, 1 - (n - i) / 2.5) ** 2)), w = (a[3] + (q[3] - a[3]) * s) * cap, h = (a[4] + (q[4] - a[4]) * s) * cap;
    for (let j = 0; j < seg; j++) { const r = (j / seg) * 6.2832, v = p.clone().addScaledVector(side, Math.cos(r) * w).addScaledVector(top, Math.sin(r) * h); pos.push(v.x, v.y, v.z); if (i < n) { const o = i * seg + j, o2 = i * seg + ((j + 1) % seg); idx.push(o, o2, o + seg, o2, o2 + seg, o + seg); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); b.add('cloth', g, hex);
}
/** The dog outside my shop. It lies there all day and raises its head when someone walks up */
export function dog(mats: Record<string, THREE.Material>, scene: THREE.Scene) {
  const g = new THREE.Group(), head = new THREE.Group(), b = new Bag(), fur = '#a88560', pale = '#dcc19a', dark = '#7d5a3a';
  limb(b, fur, [[-0.36, 0.13, 0, 0.1, 0.1], [-0.24, 0.15, 0, 0.145, 0.135], [-0.02, 0.15, 0, 0.13, 0.13], [0.16, 0.17, 0, 0.125, 0.15], [0.26, 0.24, 0, 0.09, 0.11], [0.31, 0.33, 0, 0.068, 0.078]]);
  for (const s of [-1, 1]) { limb(b, fur, [[-0.3, 0.15, s * 0.09, 0.07, 0.1], [-0.18, 0.12, s * 0.15, 0.06, 0.09], [-0.1, 0.05, s * 0.16, 0.04, 0.045], [0.02, 0.035, s * 0.16, 0.034, 0.03], [0.08, 0.035, s * 0.155, 0.036, 0.03]]); limb(b, fur, [[0.17, 0.16, s * 0.08, 0.05, 0.08], [0.2, 0.06, s * 0.095, 0.04, 0.045], [0.34, 0.036, s * 0.09, 0.031, 0.032]]); limb(b, pale, [[0.32, 0.036, s * 0.09, 0.033, 0.033], [0.44, 0.034, s * 0.085, 0.036, 0.03]]); }
  limb(b, fur, [[-0.38, 0.1, 0, 0.035, 0.035], [-0.5, 0.05, 0.06, 0.028, 0.028], [-0.54, 0.04, 0.2, 0.022, 0.022], [-0.46, 0.035, 0.3, 0.014, 0.014]]); b.build(mats, g);
  limb(b, fur, [[-0.07, 0.0, 0, 0.066, 0.068], [0.0, 0.025, 0, 0.076, 0.074], [0.07, 0.01, 0, 0.056, 0.054], [0.13, -0.012, 0, 0.036, 0.034]]); limb(b, pale, [[0.09, -0.018, 0, 0.038, 0.03], [0.175, -0.018, 0, 0.03, 0.026]]);
  b.add('rubber', new THREE.SphereGeometry(0.016, 10, 8).scale(0.8, 0.8, 1.2).translate(0.185, 0.0, 0), '#241f1c'); for (const s of [-1, 1]) { b.add('rubber', new THREE.SphereGeometry(0.0105, 10, 8).translate(0.066, 0.043, s * 0.045), '#1c1715'); limb(b, dark, [[-0.03, 0.07, s * 0.05, 0.03, 0.012], [-0.02, 0.115, s * 0.075, 0.03, 0.01], [0.01, 0.105, s * 0.1, 0.016, 0.008]], 8); } b.build(mats, head); head.position.set(0.33, 0.39, 0); g.add(head);
  g.position.set(-4.05, 0.14, -30.95); g.rotation.y = 0.55; g.scale.setScalar(1.35); scene.add(g);
  return (t: number, near: number) => { g.scale.y = 1.35 * (1 + Math.sin(t * 1.9) * 0.012); head.rotation.z = -0.75 * (1 - near) + Math.sin(t * 0.6) * 0.05; head.position.y = 0.39 - 0.16 * (1 - near); head.rotation.y = near * Math.max(-0.4, Math.sin(t * 0.37) * 0.55); };
}
