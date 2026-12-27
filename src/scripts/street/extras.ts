import * as THREE from 'three';
import { Bag, crown, FRONT, V } from './build';
import { limb } from './animals';
import { falloff, rng } from './surfaces';
import { LAMPS, PALMS } from './town';

/** Everything that moves a little: palms, feast-day flags, gulls, lights, rain and a sleeping dog */
const FOLD = V(1.1, 1, 0.42),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  E = new THREE.Euler(),
  ONE = V(1, 1, 1);

export function palms(mats: Record<string, THREE.Material>, scene: THREE.Scene) {
  const b = new Bag(),
    tops: THREE.Vector3[] = [];
  PALMS.forEach(([x, z, h, lean], i) => {
    const top = V(x + lean * 1.8, h, z + lean * 0.9),
      curve = new THREE.QuadraticBezierCurve3(V(x, -0.2, z), V(x - lean * 0.9, h * 0.45, z), top),
      n = 26,
      pos: THREE.Vector3[] = curve.getPoints(n),
      g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pos), n * 2, 1, 9),
      p = g.attributes.position;
    // Ringed bark, wider at the foot
    for (let s = 0; s <= n * 2; s++) {
      const t = s / (n * 2),
        c = new THREE.CatmullRomCurve3(pos).getPointAt(t),
        r = (0.13 + 0.15 * Math.exp(-t * 9) + 0.05 * (1 - t)) * (s % 2 ? 1.07 : 0.95);
      for (let k = 0; k <= 9; k++) {
        const j = s * 10 + k;
        p.setXYZ(j, c.x + (p.getX(j) - c.x) * r, c.y + (p.getY(j) - c.y) * r, c.z + (p.getZ(j) - c.z) * r);
      }
    }
    g.computeVertexNormals();
    b.add('wood', g, i % 2 ? '#8d8374' : '#7f7668', 0, 0.8);
    for (let k = 0; k < 6; k++)
      b.add(
        'enamel',
        new THREE.IcosahedronGeometry(0.15, 1)
          .scale(1, 1.15, 1)
          .translate(
            top.x + Math.cos(k * 1.05) * 0.24,
            top.y - 0.2 - (k % 2) * 0.12,
            top.z + Math.sin(k * 1.05) * 0.24,
          ),
        k % 3 ? '#6f8a3c' : '#a4833f',
      );
    tops.push(top);
  });
  b.build(mats, scene);
  const heads = [0, 1].map((v) => {
    const m = new THREE.InstancedMesh(crown(31 + v * 7), mats.leaf, PALMS.length / 2);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    scene.add(m);
    return m;
  });
  // One more crown stands behind the visitor. Only its shadow is seen, moving over the painted name
  const ghost = new THREE.Mesh(
    crown(77),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }),
  );
  ghost.castShadow = true;
  ghost.frustumCulled = false;
  ghost.scale.setScalar(1.05);
  scene.add(ghost);
  return (t: number, wind: number, sun: THREE.Vector3) => {
    tops.forEach((p, i) => {
      const a = Math.sin(t * 0.8 + i * 1.9) * 0.05 * wind,
        c = Math.sin(t * 1.3 + i * 2.7) * 0.035 * wind;
      heads[i % 2].setMatrixAt(i >> 1, M.compose(p, Q.setFromEuler(E.set(a, i * 1.3 + c, a * 0.7 + 0.03 * wind)), ONE));
    });
    heads.forEach((h) => (h.instanceMatrix.needsUpdate = true));
    ghost.position.set(-12.4, 6.7, -8).addScaledVector(sun, 7.5);
    ghost.rotation.set(
      Math.sin(t * 0.7) * 0.07 * wind,
      0.4 + Math.sin(t * 0.45) * 0.05,
      Math.sin(t * 0.9 + 1) * 0.07 * wind,
    );
  };
}

/** Paper flags for the village feast, strung over the road with small bulbs between them */
export function festoon(mats: Record<string, THREE.Material>, scene: THREE.Scene) {
  const lines = [
      [-13.5, 5.7],
      [-21.5, 6.2],
      [-31, 5.6],
      [-41, 5.8],
      [-49.5, 6.2],
      [-59, 5.8],
    ] as const,
    per = 24,
    n = lines.length * per,
    shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute([-0.13, 0, 0, 0.13, 0, 0, 0, -0.34, 0], 3));
  shape.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  const flags = new THREE.InstancedMesh(
      shape,
      new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }),
      n,
    ),
    bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), mats.bulb, n),
    at: { p: THREE.Vector3; a: number }[] = [],
    b = new Bag(),
    hex = ['#27479a', '#f4f2ea', '#2f8f83', '#cfe0ea', '#a93226', '#f4f2ea'];
  lines.forEach(([z, y], l) => {
    const a = V(FRONT + 0.2, y, z - (l % 2)),
      c = V(6.7, y + 0.5, z + 1.4),
      m = a.clone().add(c).multiplyScalar(0.5);
    m.y -= 1.5;
    const curve = new THREE.QuadraticBezierCurve3(a, m, c);
    b.add('rubber', new THREE.TubeGeometry(curve, 24, 0.009, 4), '#39444c');
    b.rod('wood', '#76685b', V(6.75, 0.8, z + 1.4), V(6.75, y + 0.6, z + 1.4), 0.05, 0.04);
    for (let i = 0; i < per; i++) {
      const u = (i + 0.5) / per,
        p = curve.getPoint(u),
        d = curve.getTangent(u);
      at.push({ p, a: Math.atan2(-d.z, d.x) });
      const k = l * per + i;
      flags.setColorAt(k, new THREE.Color(hex[(i + l) % 6]));
      bulbs.setMatrixAt(k, M.makeTranslation(p.x + d.x * 0.22, p.y - 0.06, p.z + d.z * 0.22));
    }
  });
  b.build(mats, scene);
  flags.frustumCulled = bulbs.frustumCulled = false;
  flags.castShadow = true;
  scene.add(flags, bulbs);
  return (t: number, wind: number) => {
    at.forEach(({ p, a }, i) =>
      flags.setMatrixAt(
        i,
        M.compose(p, Q.setFromEuler(E.set(Math.sin(t * 2.6 + i * 0.7) * 0.4 * wind + 0.12, a, 0, 'YXZ')), ONE),
      ),
    );
    flags.instanceMatrix.needsUpdate = true;
  };
}

export function gulls(scene: THREE.Scene) {
  const n = 9,
    g = new THREE.BufferGeometry(),
    wing = (s: number) => [0, 0, 0.16, s * 0.5, 0, 0.1, 0, 0, -0.14, s * 0.5, 0, 0.1, s * 1.05, 0, -0.12, 0, 0, -0.14];
  g.setAttribute('position', new THREE.Float32BufferAttribute([...wing(1), ...wing(-1)], 3));
  const flap = { value: 0 },
    m = new THREE.InstancedMesh(
      g,
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: { flap, ink: { value: new THREE.Color('#e8eef0') } },
        vertexShader:
          'uniform float flap; void main(){ vec3 p = position; float i = float(gl_InstanceID); p.y += abs(p.x) * (.12 + .42 * sin(flap * (4. + i * .2) + i * 2.1) * smoothstep(-.3, .5, sin(flap * .4 + i))); gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(p, 1.); }',
        fragmentShader:
          'uniform vec3 ink; void main(){ gl_FragColor = vec4(ink, 1.);\n#include <colorspace_fragment>\n }',
      }),
      n,
    );
  m.frustumCulled = false;
  scene.add(m);
  const ink = (m.material as THREE.ShaderMaterial).uniforms.ink.value as THREE.Color;
  return (t: number, tone: THREE.Color) => {
    flap.value = t;
    ink.copy(tone);
    for (let i = 0; i < n; i++) {
      const a = t * (0.09 + (i % 3) * 0.02) + i * 0.8,
        r = 12 + (i % 4) * 5;
      m.setMatrixAt(
        i,
        M.compose(
          V(24 + Math.cos(a) * r, 10 + (i % 5) * 1.7 + Math.sin(t * 0.5 + i), -52 + Math.sin(a) * r * 1.4),
          Q.setFromEuler(E.set(0, -a + Math.PI, 0.25)),
          ONE,
        ),
      );
    }
    m.instanceMatrix.needsUpdate = true;
  };
}

/** Halos round the bulbs and pools of light on the ground. Cheap, and they sell the night better than real lights */
export function glow(scene: THREE.Scene) {
  const map = falloff(),
    add = { map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false } as const,
    pool = new THREE.MeshBasicMaterial({ ...add, color: '#ffb866' }),
    halo = new THREE.SpriteMaterial({ ...add, color: '#ffc37a' }),
    pools = new THREE.Group(),
    halos = new THREE.Group();
  const lay = (x: number, y: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), pool);
    m.position.set(x, y, z);
    pools.add(m);
  };
  for (const [x, z] of LAMPS) {
    const d = x < 0 ? 1 : -1;
    lay(x + d * 0.7, 0.165, z, 6.5, 6.5);
    const s = new THREE.Sprite(halo);
    s.position.set(x + d * 0.72, 3.74, z);
    s.scale.setScalar(2.4);
    halos.add(s);
  }
  for (const z of [-11.4, -21.2, -40, -47.2, -57.2, -66.7, -74.8, -84]) lay(-3.1, 0.17, z, 4.6, 5.6);
  lay(-2.6, 0.168, -29.8, 7.5, 8);
  // Contact shadow under anything that stands on the ground, where the sun's shadow is too coarse to help
  const shade = new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      color: '#0d1420',
      opacity: 0.5,
    }),
    under = (x: number, y: number, z: number, w: number, d: number, a = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), shade);
      m.position.set(x, y, z);
      m.rotation.y = a;
      scene.add(m);
    };
  under(-3.9, 0.155, -5.6, 2.6, 1.1, -0.62);
  under(-6.6, 0.15, -29.95, 2.3, 2.6);
  under(-5.15, 0.15, -7.45, 0.9, 0.9);
  under(-1.9, 0.02, 60, 1, 1);
  const group = new THREE.Group();
  group.add(pools, halos);
  scene.add(group);
  return Object.assign(
    (lamp: number, sun: number) => {
      pool.opacity = lamp * 0.42;
      halo.opacity = lamp * 0.75;
      pools.visible = halos.visible = lamp > 0.02;
      shade.opacity = 0.28 + 0.3 * (1 - sun);
    },
    { group },
  );
}

export function rainfall(scene: THREE.Scene, n: number) {
  const r = rng(3),
    pos = new Float32Array(n * 6),
    end = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = r(),
      y = r(),
      z = r();
    pos.set([x, y, z, x, y, z], i * 6);
    end.set([0, 1], i * 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('end', new THREE.BufferAttribute(end, 1));
  const u = { t: { value: 0 }, eye: { value: V() }, amount: { value: 0 }, ink: { value: new THREE.Color() } },
    m = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: u,
        vertexShader:
          'uniform float t; uniform vec3 eye; attribute float end; varying float a; void main(){ vec3 b = vec3(22., 13., 26.), p = position; float s = 13. + position.x * 5.; vec3 q = p * b; q.y -= t * s; q.x -= t * 1.4; q = mod(q - eye, b) + eye - b * vec3(.5, .4, .72); q += end * vec3(.05, .46, 0.); a = (1. - end) * smoothstep(.6, 2.5, distance(q, eye)); gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }',
        fragmentShader:
          'uniform vec3 ink; uniform float amount; varying float a; void main(){ gl_FragColor = vec4(ink, a * .5 * amount);\n#include <colorspace_fragment>\n }',
      }),
    );
  m.frustumCulled = false;
  scene.add(m);
  return Object.assign(
    (t: number, amount: number, eye: THREE.Vector3, tone: THREE.Color) => {
      m.visible = amount > 0.02;
      u.t.value = t;
      u.amount.value = amount;
      u.eye.value.copy(eye);
      u.ink.value.copy(tone).lerp(new THREE.Color('#ffffff'), 0.4);
    },
    { mesh: m },
  );
}

/** The workshop dog, asleep in the shade. One continuous body from rump to nose, curled round on itself */
export function dog(mats: Record<string, THREE.Material>, scene: THREE.Scene) {
  const g = new THREE.Group(),
    b = new Bag(),
    fur = '#93826c',
    back = '#4c4037',
    pale = '#cdb898',
    dark = '#3d2e23',
    ring = (a: number, r: number, y: number, w: number, h: number): [number, number, number, number, number] => [
      Math.cos(a) * r,
      y,
      Math.sin(a) * r,
      w,
      h,
    ];
  limb(
    b,
    fur,
    [
      ring(-0.5, 0.17, 0.11, 0.09, 0.1),
      ring(0, 0.19, 0.14, 0.14, 0.145),
      ring(0.7, 0.21, 0.15, 0.125, 0.14),
      ring(1.5, 0.22, 0.155, 0.125, 0.145),
      ring(2.3, 0.22, 0.16, 0.13, 0.15),
      ring(3, 0.23, 0.15, 0.115, 0.13),
      ring(3.5, 0.27, 0.13, 0.07, 0.078),
      ring(3.95, 0.31, 0.125, 0.084, 0.088),
      ring(4.3, 0.32, 0.105, 0.072, 0.07),
      ring(4.62, 0.33, 0.07, 0.04, 0.038),
      ring(4.92, 0.34, 0.058, 0.032, 0.03),
    ],
    20,
    back,
  );
  limb(
    b,
    fur,
    [
      ring(-0.3, 0.27, 0.06, 0.036, 0.036),
      ring(-0.6, 0.26, 0.035, 0.03, 0.03),
      ring(-1, 0.22, 0.03, 0.026, 0.026),
      ring(-1.4, 0.2, 0.026, 0.014, 0.014),
    ],
    10,
    back,
  );
  for (const [a, r] of [
    [-0.95, 0.13],
    [3.1, 0.06],
    [3.7, 0.08],
  ] as const)
    limb(
      b,
      pale,
      [
        ring(a, r + 0.07, 0.05, 0.034, 0.03),
        ring(a - 0.7, r + 0.06, 0.034, 0.03, 0.026),
        ring(a - 1.3, r + 0.07, 0.03, 0.03, 0.024),
      ],
      10,
    );
  for (const k of [-1, 1]) {
    const e = (a: number, r: number, y: number, w: number): [number, number, number, number, number] => {
      const [x, , z] = ring(a, r, 0, 0, 0);
      return [x, y, z, w, 0.012];
    };
    limb(
      b,
      dark,
      [
        e(3.86, 0.31 + k * 0.05, 0.185, 0.03),
        e(3.93, 0.31 + k * 0.085, 0.18, 0.034),
        e(4.05, 0.31 + k * 0.105, 0.13, 0.026),
        e(4.1, 0.31 + k * 0.105, 0.09, 0.012),
      ],
      8,
    );
    {
      const [x, , z] = ring(4.4, 0.32 + k * 0.045, 0, 0, 0);
      b.add('rubber', new THREE.SphereGeometry(0.012, 8, 6).scale(1.5, 0.35, 1.5).translate(x, 0.112, z), '#1c1512');
    }
  }
  {
    const [x, y, z] = ring(5.0, 0.342, 0.066, 0, 0);
    b.add('rubber', new THREE.SphereGeometry(0.015, 10, 8).translate(x, y, z), '#1c1715');
  }
  b.build(mats, g);
  g.position.set(-5.35, 0.14, -31.55);
  g.rotation.y = -1.15;
  g.scale.setScalar(1.3);
  scene.add(g);
  return (t: number) => {
    const breath = Math.sin(t * 1.5);
    g.scale.set(1.3 + breath * 0.006, 1.3 + breath * 0.026, 1.3 + breath * 0.006);
  };
}

/** Pigeons pick at the road until you walk up to them, then the whole flock leaves */
export function pigeons(mats: Record<string, THREE.Material>, scene: THREE.Scene) {
  const n = 9,
    r = rng(33),
    at = Array.from({ length: n }, () => ({
      x: -0.9 + r() * 2.9,
      z: -11.2 - r() * 3.4,
      a: r() * 6.28,
      f: 0,
      late: r() * 0.35,
      side: 2 + r() * 5,
    }));
  const parts = new THREE.Group(),
    b = new Bag();
  limb(
    b,
    '#8d98a3',
    [
      [-0.19, 0.12, 0, 0.03, 0.01],
      [-0.1, 0.13, 0, 0.045, 0.035],
      [0.02, 0.14, 0, 0.058, 0.06],
      [0.085, 0.19, 0, 0.032, 0.036],
      [0.115, 0.235, 0, 0.026, 0.027],
      [0.16, 0.228, 0, 0.007, 0.006],
    ],
    10,
    '#4d5a68',
  );
  for (const s of [-0.02, 0.02]) b.rod('clay', '#a4574a', V(0.02, 0, s), V(0.02, 0.09, s), 0.005);
  b.build(mats, parts);
  const bodies = parts.children.map((c) => {
    const m = c as THREE.Mesh,
      i = new THREE.InstancedMesh(m.geometry, m.material, n);
    i.castShadow = true;
    i.frustumCulled = false;
    scene.add(i);
    return i;
  });
  const wing = new THREE.BufferGeometry();
  wing.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0.07, 0, 0, -0.08, 0, 0, 0, 0, 0.17, 0, 0, 0.17, -0.08, 0, 0, -0.1, 0, 0.3], 3),
  );
  wing.computeVertexNormals();
  const wings = new THREE.InstancedMesh(
    wing,
    new THREE.MeshStandardMaterial({ color: '#75818d', side: THREE.DoubleSide, roughness: 0.9 }),
    n * 2,
  );
  wings.castShadow = true;
  wings.frustumCulled = false;
  scene.add(wings);
  const own = new THREE.Matrix4(),
    side = new THREE.Matrix4();
  return (t: number, dt: number, scared: boolean) => {
    at.forEach((p, i) => {
      p.f = dt ? Math.min(1 + p.late, Math.max(0, p.f + (scared ? dt : -dt) / 2)) : scared ? 1 + p.late : 0;
      const f = Math.max(0, Math.min(1, p.f - (scared ? p.late : 0))),
        up = f > 0 && f < 1,
        peck = up || f ? 0 : -0.55 * Math.max(0, Math.sin(t * (1.3 + p.late) + i * 2)) ** 6;
      M.compose(
        V(p.x + p.side * f * 1.6, 0.02 + 9 * f ** 1.35, p.z - 9 * f),
        Q.setFromEuler(E.set(0, p.a * (1 - Math.min(1, f * 6)) + 0.9 * Math.min(1, f * 6), up ? 0.4 : peck)),
        f >= 1 ? V(0, 0, 0) : ONE,
      );
      bodies.forEach((m) => m.setMatrixAt(i, M));
      for (const s of [0, 1]) {
        const beat = up ? Math.sin(t * 34 + i) * 0.95 : -1.42;
        own.makeRotationX(-beat).setPosition(-0.02, 0.175, 0.045);
        if (!up) own.scale(FOLD);
        if (s) own.premultiply(side.makeScale(1, 1, -1));
        wings.setMatrixAt(i * 2 + s, own.premultiply(M));
      }
    });
    for (const m of [...bodies, wings]) m.instanceMatrix.needsUpdate = true;
  };
}
