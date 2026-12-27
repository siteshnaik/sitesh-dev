import * as THREE from 'three';
import { Bag, DEPTH, FRONT, house, leaves, onStreet, V, type House } from './build';
import { board, nameSign, rng } from './surfaces';

/** The street itself. Walk away from the visitor is towards minus z, and the sea is on the right. */
const white = '#f2f1ec',
  H: House[] = [
    {
      z: -8,
      len: 9,
      h: 6.3,
      wall: '#f3f1ea',
      trim: white,
      wood: '#27479a',
      roof: 'tiles',
      dado: '#5f7fb4',
      balcony: [0.7, 8.3, 3.62],
      awning: [1.1, 5.7, '#27479a'],
      holes: [
        { x: 3.4, y: 0.12, w: 4.2, h: 2.75, kind: 'shop' },
        { x: 7.3, y: 1, w: 1.05, h: 1.75, kind: 'window', arch: true },
        { x: 1.7, y: 3.95, w: 1, h: 1.75, kind: 'window', arch: true },
        { x: 4.5, y: 3.95, w: 1, h: 1.75, kind: 'window', arch: true },
        { x: 7.3, y: 3.95, w: 1, h: 1.75, kind: 'window', arch: true },
      ],
    },
    {
      z: -17.05,
      len: 8.5,
      h: 6.9,
      wall: '#7f9fc6',
      trim: white,
      wood: '#f0efe9',
      roof: 'flat',
      dado: '#5a789f',
      holes: [
        { x: 4.2, y: 0.12, w: 4.4, h: 2.8, kind: 'shop' },
        { x: 1.5, y: 4.15, w: 1.05, h: 1.85, kind: 'window' },
        { x: 4.25, y: 4.15, w: 1.05, h: 1.85, kind: 'window' },
        { x: 7, y: 4.15, w: 1.05, h: 1.85, kind: 'window' },
      ],
    },
    {
      z: -25.6,
      len: 10,
      h: 6.5,
      wall: '#a9c9bb',
      trim: white,
      wood: '#1f5a4c',
      roof: 'tiles',
      dado: '#7b9c8e',
      holes: [
        { x: 4.2, y: 0, w: 6.2, h: 3.45, kind: 'open' },
        { x: 8.7, y: 1, w: 1, h: 1.75, kind: 'window', arch: true },
        { x: 2, y: 4.72, w: 0.95, h: 1.2, kind: 'window' },
        { x: 5, y: 4.72, w: 0.95, h: 1.2, kind: 'window' },
        { x: 8, y: 4.72, w: 0.95, h: 1.2, kind: 'window' },
      ],
    },
    // DigiPet's clinic
    {
      z: -35.65,
      len: 8.6,
      h: 6.4,
      wall: '#f3f1ea',
      trim: white,
      wood: '#2b6f86',
      roof: 'flat',
      dado: '#6f9fae',
      holes: [
        { x: 4.3, y: 0, w: 6, h: 3.2, kind: 'open' },
        { x: 1.7, y: 4.15, w: 1, h: 1.75, kind: 'window', arch: true },
        { x: 4.3, y: 4.15, w: 1, h: 1.75, kind: 'window', arch: true },
        { x: 6.9, y: 4.15, w: 1, h: 1.75, kind: 'window', arch: true },
      ],
    },
    {
      z: -44.3,
      len: 7.6,
      h: 4.1,
      wall: '#a9c9bb',
      trim: white,
      wood: '#1f5a4c',
      roof: 'tiles',
      dado: '#7d5a50',
      awning: [0.7, 4.7, '#1f5a4c'],
      holes: [{ x: 2.7, y: 0.12, w: 3.4, h: 2.75, kind: 'shop' }],
    },
    // Apex Garage
    {
      z: -51.95,
      len: 10.4,
      h: 6.6,
      wall: '#a5a6c6',
      trim: white,
      wood: '#3c3f78',
      roof: 'flat',
      dado: '#80829f',
      holes: [
        { x: 5.2, y: 0, w: 7.6, h: 3.4, kind: 'open' },
        { x: 1.9, y: 4.6, w: 1, h: 1.35, kind: 'window' },
        { x: 5.2, y: 4.6, w: 1, h: 1.35, kind: 'window' },
        { x: 8.5, y: 4.6, w: 1, h: 1.35, kind: 'window' },
      ],
    },
    // Nonet
    {
      z: -62.4,
      len: 8.6,
      h: 6.9,
      wall: '#bcd6d8',
      trim: white,
      wood: '#27479a',
      roof: 'tiles',
      dado: '#86a9ad',
      balcony: [1.4, 7.2, 3.86],
      holes: [
        { x: 4.3, y: 0.75, w: 5.4, h: 2.35, kind: 'open' },
        { x: 2.6, y: 4.2, w: 1, h: 1.85, kind: 'window', arch: true },
        { x: 6, y: 4.2, w: 1, h: 1.85, kind: 'window', arch: true },
      ],
    },
    // The lantern-lit window
    {
      z: -71.05,
      len: 8.4,
      h: 6.2,
      wall: '#7f9fc6',
      trim: white,
      wood: '#f0efe9',
      roof: 'tiles',
      dado: '#5a789f',
      holes: [
        { x: 3.7, y: 0.95, w: 3.6, h: 2.15, kind: 'open' },
        { x: 7.2, y: 0.12, w: 1.1, h: 2.5, kind: 'window' },
        { x: 2.2, y: 4.1, w: 1, h: 1.6, kind: 'window' },
        { x: 6.2, y: 4.1, w: 1, h: 1.6, kind: 'window' },
      ],
    },
    {
      z: -79.5,
      len: 9,
      h: 6.7,
      wall: '#f3f1ea',
      trim: white,
      wood: '#3c3f78',
      roof: 'flat',
      holes: [
        { x: 4.5, y: 0.12, w: 4.4, h: 2.8, kind: 'shop' },
        { x: 2, y: 4.1, w: 1, h: 1.8, kind: 'window' },
        { x: 7, y: 4.1, w: 1, h: 1.8, kind: 'window' },
      ],
    },
  ];
export const LAMPS: [number, number][] = [
  [-3.35, -11.3],
  [3.7, -15.6],
  [-3.35, -21],
  [3.7, -36],
  [-3.35, -44.5],
  [3.7, -58],
  [-3.35, -62.2],
];
export const PALMS: [number, number, number, number][] = [
  [6.9, -13, 9.6, 0.4],
  [7.4, -21, 8.2, -0.5],
  [7, -38.5, 10.2, 0.6],
  [7.5, -47, 8.6, -0.3],
  [6.9, -56, 9.8, 0.5],
  [7.4, -67, 9, -0.4],
  [7, -80, 9.6, 0.3],
  [-15.6, -3.5, 8.6, 0.9],
];
export const WORKSHOP = { x: FRONT, z: -29.8 };

export function town(mats: Record<string, THREE.Material>, scene: THREE.Scene) {
  const b = new Bag(),
    r = rng(5);
  // Three groups of houses, so the ones behind the camera are never drawn
  for (const [from, to] of [
    [0, 3],
    [3, 6],
    [6, H.length],
  ]) {
    const row = new Bag();
    H.slice(from, to).forEach((h, i) => house(row, h, 100 + (from + i) * 17));
    row.build(mats, scene);
  }

  /* Ground */
  const slab = (x0: number, x1: number, z0: number, z1: number, y: number, hex: string) =>
    b.add(
      'stone',
      new THREE.BoxGeometry(x1 - x0, 0.6, z0 - z1).translate((x0 + x1) / 2, y - 0.3, (z0 + z1) / 2),
      hex,
      0,
      2.6,
    );
  slab(FRONT - 0.05, -3, -8, -120, 0.14, '#dcd8cc');
  slab(-22, -3, 24, -8, 0.14, '#dcd8cc');
  slab(3.2, 6.6, 24, -120, 0.14, '#d5d2c8');
  for (const x of [-3, 3.2]) b.box('plaster', '#c9c6bd', 0.16, 0.18, 144, x, 0, -48);
  for (const x of [-2.72, 2.92]) b.box('flat', '#cfd3d4', 0.09, 0.006, 144, x, 0.001, -48);
  // Sea wall, sand and rocks
  b.box('plaster', '#edebe4', 0.42, 0.62, 144, 6.75, 0.14, -48, 0);
  b.box('plaster', '#5f7fb4', 0.56, 0.12, 144, 6.75, 0.76, -48);
  for (let z = 20; z > -118; z -= 6) {
    b.box('plaster', '#f2f1ec', 0.62, 0.98, 0.62, 6.75, 0.12, z);
    b.turn(
      'plaster',
      '#f2f1ec',
      [
        [0.001, 0.34],
        [0.14, 0.3],
        [0.21, 0.16],
        [0.14, 0.03],
        [0.24, 0],
      ],
      6.75,
      1.1,
      z,
      12,
    );
  }
  {
    const g = new THREE.PlaneGeometry(26, 150, 30, 90).rotateX(-Math.PI / 2).translate(19, 0, -48),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i),
        z = p.getZ(i);
      p.setY(i, -0.35 - Math.max(0, x - 7) * 0.13 + Math.sin(x * 1.3 + z * 0.4) * 0.05 + Math.sin(z * 0.9) * 0.05);
    }
    g.computeVertexNormals();
    b.add('sand', g, '#cdbfa0', 0, 5);
  }
  // Two canoes with outriggers, pulled up on the sand
  for (const [x, z, a, hex] of [
    [11.5, -19, 0.25, '#3a6aa6'],
    [12.4, -44, -0.2, '#2f8274'],
  ] as const) {
    const m = new THREE.Matrix4().makeRotationY(a).setPosition(x, -0.62, z);
    b.place = m;
    const g = new THREE.SphereGeometry(1, 20, 8, 0, 6.2832, Math.PI / 2, Math.PI / 2).scale(0.5, 0.62, 3),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + (p.getZ(i) / 3) ** 2 * 0.42 + 0.5);
    g.computeVertexNormals();
    b.add('hull', g, hex);
    for (const s of [-0.9, 0.9]) b.rod('wood', '#8f7a63', V(0, 0.62, s), V(1.9, 0.25, s), 0.03);
    b.rod('wood', '#8f7a63', V(1.9, 0.2, -1.6), V(1.9, 0.2, 1.6), 0.09, 0.07);
    for (const s of [-1.3, 0, 1.3]) b.box('wood', '#a08c74', 0.86, 0.04, 0.2, 0, 0.6, s);
    b.place = new THREE.Matrix4();
  }

  /* Left of the painted wall: a garden behind a low wall */
  b.box('plaster', '#e9e6dd', 8.6, 1.5, 0.3, -18, 0.14, -7.6, 0);
  b.box('plaster', '#5f7fb4', 8.7, 0.12, 0.42, -18, 1.64, -7.6);
  leaves(b, V(-15.4, 2.6, -9.2), V(1.9, 1.5, 1.4), 900, 51, 0.34, undefined, 0.05);
  leaves(b, V(-19, 3.2, -10.5), V(3, 2.4, 2), 1100, 52, 0.4);
  leaves(b, V(-22, 5.4, -20), V(6, 5, 5), 1300, 53, 0.75);
  // Creeper climbing the far corner of the workshop, and one over the café balcony
  for (const [z, y, s, n, seed] of [
    [-35.35, 1.6, 0.62, 500, 61],
    [-35.4, 3.6, 0.8, 760, 62],
    [-35, 5.4, 1.1, 900, 63],
    [-33.8, 5.75, 0.9, 520, 64],
    [-16.9, 4.4, 0.7, 520, 65],
    [-16.5, 5.6, 0.9, 620, 66],
  ] as const)
    leaves(b, V(FRONT + 0.22, y, z), V(0.34, s * 1.15, s), n, seed, 0.17, undefined, 0.16);

  /* Things people leave out */
  const pot = (x: number, z: number, s: number, seed: number, flowers = 0.1) => {
    b.turn(
      'clay',
      '#a0644c',
      [
        [0.001, 0],
        [0.15 * s, 0],
        [0.22 * s, 0.34 * s],
        [0.25 * s, 0.35 * s],
        [0.25 * s, 0.42 * s],
        [0.2 * s, 0.42 * s],
        [0.18 * s, 0.36 * s],
        [0.001, 0.36 * s],
      ],
      x,
      0.14,
      z,
      16,
    );
    leaves(b, V(x, 0.14 + 0.78 * s, z), V(0.36 * s, 0.42 * s, 0.36 * s), 190, seed, 0.2 * s, undefined, flowers);
  };
  pot(-5.15, -7.45, 1.15, 71);
  pot(-5.9, -7.35, 0.85, 72, 0.3);
  pot(-13, -7.4, 1.2, 73, 0.2);
  pot(-4.2, -16.6, 1, 74);
  pot(-4.15, -25.3, 1.1, 75, 0.25);
  pot(-4.15, -36.05, 0.9, 76);
  pot(-4.1, -43.9, 1, 77);
  pot(-4.1, -52.3, 1.1, 78, 0.3);
  pot(-4.1, -71.5, 1, 79, 0.3);
  pot(-4.1, -76.4, 0.9, 80, 0.2);
  const bench = (x: number, z: number, turn: number) => {
    b.place = new THREE.Matrix4().makeRotationY(turn).setPosition(x, 0.14, z);
    for (let i = 0; i < 4; i++) {
      b.box('wood', '#1f5a4c', 1.7, 0.035, 0.1, 0, 0.44, -0.18 + i * 0.13);
      if (i < 3) b.box('wood', '#1f5a4c', 1.7, 0.1, 0.03, 0, 0.6 + i * 0.14, -0.29);
    }
    for (const s of [-0.72, 0.72]) {
      b.rod('iron', '#39444c', V(s, 0, 0.22), V(s, 0.44, 0.2), 0.022);
      b.rod('iron', '#39444c', V(s, 0, -0.26), V(s, 1, -0.31), 0.022);
      b.rod('iron', '#39444c', V(s, 0.66, -0.28), V(s, 0.64, 0.22), 0.02);
    }
    b.place = new THREE.Matrix4();
  };
  bench(5.6, -9.5, -Math.PI / 2);
  bench(5.6, -33, -Math.PI / 2);
  bench(5.6, -52, -Math.PI / 2);
  // Lamp posts
  for (const [x, z] of LAMPS) {
    const d = x < 0 ? 1 : -1;
    b.turn(
      'iron',
      '#39505a',
      [
        [0.2, 0],
        [0.2, 0.08],
        [0.13, 0.14],
        [0.12, 0.6],
        [0.075, 0.72],
        [0.06, 1.2],
        [0.075, 1.26],
        [0.05, 1.34],
        [0.04, 3.7],
        [0.07, 3.76],
        [0.03, 3.9],
      ],
      x,
      0.14,
      z,
      12,
    );
    b.add(
      'iron',
      new THREE.TorusGeometry(0.42, 0.02, 6, 14, Math.PI * 0.75)
        .rotateY(d > 0 ? 0 : Math.PI)
        .translate(x + d * 0.42, 3.7, z),
      '#39505a',
    );
    b.turn(
      'iron',
      '#39505a',
      [
        [0.02, 0.2],
        [0.07, 0.17],
        [0.17, 0.03],
        [0.17, 0],
      ],
      x + d * 0.72,
      3.68,
      z,
      12,
    );
    b.turn(
      'bulb',
      '#fff',
      [
        [0.001, 0.06],
        [0.11, 0],
        [0.13, -0.09],
        [0.08, -0.2],
        [0.001, -0.24],
      ],
      x + d * 0.72,
      3.68,
      z,
      12,
    );
  }
  // Poles and the cables every Indian street has
  const poles = [V(3.75, 0, -3.2), V(3.75, 0, -27), V(3.75, 0, -51), V(3.75, 0, -75)];
  for (const p of poles) {
    b.rod('wood', '#76685b', V(p.x, 0.1, p.z), V(p.x + 0.05, 7.6, p.z), 0.11, 0.08, 9);
    for (const y of [7.2, 6.7]) {
      b.box('wood', '#76685b', 1.5, 0.09, 0.1, p.x, y, p.z);
      for (const s of [-0.65, -0.3, 0.3, 0.65])
        b.turn(
          'enamel',
          '#e7ebea',
          [
            [0.001, 0.13],
            [0.03, 0.1],
            [0.045, 0.04],
            [0.03, 0],
          ],
          p.x + s,
          y + 0.09,
          p.z,
          8,
        );
    }
  }
  const cable = (a: THREE.Vector3, c: THREE.Vector3, sag: number, n = 18) => {
    const m = a.clone().add(c).multiplyScalar(0.5);
    m.y -= sag * 2;
    b.add('rubber', new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, c), n, 0.013, 4), '#2b3238');
  };
  for (let i = 0; i < 3; i++)
    for (const [s, y] of [
      [-0.65, 7.42],
      [-0.3, 7.42],
      [0.65, 7.42],
      [0.3, 6.92],
      [-0.65, 6.92],
    ])
      cable(V(poles[i].x + s, y, poles[i].z), V(poles[i + 1].x + s, y, poles[i + 1].z), 0.42 + r() * 0.3);
  for (const s of [-0.3, 0.65]) cable(V(3.75 + s, 7.42, -3.2), V(5 + s, 8.2, 26), 0.6);
  for (const [i, z, y] of [
    [0, -9, 6],
    [1, -26.2, 5.9],
    [1, -22, 6.6],
    [2, -51.2, 3.7],
    [2, -46, 3.9],
    [2, -56, 6.4],
    [3, -73, 6],
  ] as const)
    cable(V(poles[i].x - 0.65, 6.92, poles[i].z), V(FRONT + 0.05, y, z), 0.35);

  /* A scooter by the wall, and two more further along */
  for (const [x, z, a, body] of [
    [-3.9, -5.6, -0.62, '#8fb3ad'],
    [-3.75, -62.9, -0.35, '#8a3a34'],
    [5.4, -65, 0.5, '#4f6ea8'],
  ] as const) {
    b.place = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0.14, z);
    const tin = '#c4ccd0';
    const side = (pts: [number, number][], w: number, hex: string, bevel = 0.05) => {
      const s = new THREE.Shape();
      s.moveTo(pts[0][0], pts[0][1]);
      s.splineThru(pts.slice(1).map(([x, y]) => new THREE.Vector2(x, y)));
      b.add(
        'enamel',
        new THREE.ExtrudeGeometry(s, {
          depth: w,
          bevelEnabled: true,
          bevelSize: bevel,
          bevelThickness: bevel,
          bevelSegments: 3,
          curveSegments: 14,
        }).translate(0, 0, -w / 2),
        hex,
      );
    };
    side(
      [
        [-0.86, 0.34],
        [-0.9, 0.52],
        [-0.74, 0.74],
        [-0.4, 0.78],
        [-0.16, 0.66],
        [-0.12, 0.36],
        [-0.5, 0.26],
        [-0.86, 0.34],
      ],
      0.3,
      body,
      0.09,
    );
    side(
      [
        [-0.2, 0.24],
        [-0.2, 0.31],
        [0.3, 0.31],
        [0.36, 0.24],
        [-0.2, 0.24],
      ],
      0.32,
      body,
      0.03,
    );
    side(
      [
        [0.3, 0.26],
        [0.34, 0.5],
        [0.44, 0.98],
        [0.5, 0.98],
        [0.44, 0.5],
        [0.42, 0.26],
        [0.3, 0.26],
      ],
      0.42,
      body,
      0.03,
    );
    side(
      [
        [0.38, 0.4],
        [0.44, 0.56],
        [0.62, 0.6],
        [0.82, 0.44],
        [0.84, 0.3],
        [0.7, 0.42],
        [0.56, 0.46],
        [0.38, 0.4],
      ],
      0.14,
      body,
      0.05,
    );
    side(
      [
        [-0.8, 0.82],
        [-0.78, 0.9],
        [-0.4, 0.95],
        [-0.06, 0.88],
        [-0.06, 0.81],
        [-0.4, 0.84],
        [-0.8, 0.82],
      ],
      0.2,
      '#54362c',
      0.045,
    );
    for (const x of [-0.6, 0.62]) {
      b.add('rubber', new THREE.TorusGeometry(0.19, 0.055, 10, 26).translate(x, 0.24, 0), '#2a2e31');
      b.add('metal', new THREE.CylinderGeometry(0.15, 0.15, 0.07, 20).rotateX(Math.PI / 2).translate(x, 0.24, 0), tin);
      b.add(
        'metal',
        new THREE.CylinderGeometry(0.05, 0.05, 0.12, 12).rotateX(Math.PI / 2).translate(x, 0.24, 0),
        '#7f888d',
      );
    }
    b.rod('metal', tin, V(0.62, 0.24, 0.07), V(0.47, 1.02, 0.02), 0.022);
    b.rod('metal', tin, V(0.47, 1.08, -0.33), V(0.47, 1.08, 0.33), 0.018);
    for (const s of [-1, 1]) {
      b.rod('rubber', '#2a2e31', V(0.47, 1.08, s * 0.24), V(0.44, 1.07, s * 0.37), 0.024);
      b.rod('metal', tin, V(0.46, 1.1, s * 0.22), V(0.38, 1.36, s * 0.32), 0.007);
      b.add('metal', new THREE.SphereGeometry(0.06, 12, 8).scale(0.35, 1, 1).translate(0.38, 1.38, s * 0.33), tin);
    }
    side(
      [
        [0.4, 0.99],
        [0.4, 1.13],
        [0.52, 1.17],
        [0.6, 1.08],
        [0.56, 0.99],
        [0.4, 0.99],
      ],
      0.12,
      body,
      0.05,
    );
    b.add('metal', new THREE.SphereGeometry(0.075, 16, 10).scale(0.5, 1, 1).translate(0.64, 1.08, 0), '#eef3f4');
    b.rod('metal', tin, V(-0.3, 0.26, 0.17), V(-0.38, 0.01, 0.24), 0.014);
    b.place = new THREE.Matrix4();
  }

  /* The coconut seller's cart, by the sea wall */
  {
    b.place = new THREE.Matrix4().makeRotationY(0.16).setPosition(4.45, 0.14, -20.4);
    const green = ['#6f9a45', '#84a94f', '#5c8740', '#9ab35d'];
    for (const x of [-0.42, 0.42])
      for (const z of [-0.95, 0.95]) b.rod('wood', '#77604a', V(x, 0.3, z), V(x, 0.98, z), 0.035);
    for (let i = 0; i < 6; i++)
      b.box('wood', i % 2 ? '#2f7f86' : '#3a8d92', 0.17, 0.045, 2.3, -0.44 + i * 0.176, 0.8, 0);
    for (const x of [-0.53, 0.53]) for (const y of [0.86, 1.0]) b.box('wood', '#2b6f86', 0.035, 0.1, 2.34, x, y, 0);
    for (const z of [-1.16, 1.16]) b.box('wood', '#2b6f86', 1.08, 0.24, 0.035, 0, 0.86, z);
    b.box('enamel', '#f2efe4', 0.012, 0.2, 1.5, -0.553, 0.87, 0);
    for (let i = 0; i < 7; i++)
      b.box('enamel', i % 2 ? '#a93226' : '#2346a8', 0.016, 0.08, 0.12, -0.556, 0.93, -0.6 + i * 0.2);
    for (const x of [-0.56, 0.56]) {
      b.add(
        'rubber',
        new THREE.TorusGeometry(0.36, 0.028, 8, 34).rotateY(Math.PI / 2).translate(x, 0.39, 0.35),
        '#2a2e31',
      );
      b.add(
        'metal',
        new THREE.CylinderGeometry(0.045, 0.045, 0.09, 12).rotateZ(Math.PI / 2).translate(x, 0.39, 0.35),
        '#8b949b',
      );
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 6.283;
        b.rod(
          'metal',
          '#a9b1b6',
          V(x, 0.39, 0.35),
          V(x, 0.39 + Math.sin(a) * 0.35, 0.35 + Math.cos(a) * 0.35),
          0.006,
          0.006,
          5,
        );
      }
    }
    b.rod('metal', '#8b949b', V(-0.56, 0.39, 0.35), V(0.56, 0.39, 0.35), 0.018);
    for (const x of [-0.36, 0.36]) b.rod('wood', '#77604a', V(x, 0.82, 1.1), V(x, 0.95, 1.75), 0.024);
    b.rod('wood', '#77604a', V(-0.36, 0.95, 1.75), V(0.36, 0.95, 1.75), 0.024);
    const q = rng(77);
    for (let y = 0; y < 4; y++)
      for (let i = 0; i < 4 - y; i++)
        for (let k = 0; k < 7 - y; k++) {
          const s = 0.115 + q() * 0.02;
          b.add(
            'enamel',
            new THREE.SphereGeometry(s, 12, 9)
              .scale(1, 1.14, 1)
              .rotateX(q() * 1.4 - 0.7)
              .rotateZ(q() - 0.5)
              .translate(
                (i - (3 - y) / 2) * 0.235 + q() * 0.03,
                0.97 + y * 0.18,
                (k - (6 - y) / 2) * 0.245 - 0.12 + q() * 0.03,
              ),
            green[Math.floor(q() * 4)],
          );
        }
    // Parasol: eight panels, each sagging a little, on a pole through the cart
    b.rod('wood', '#8f7a63', V(0, 0.82, 0.92), V(0, 2.62, 0.72), 0.022);
    const top = V(0, 2.66, 0.7),
      R = 1.42;
    for (let i = 0; i < 8; i++) {
      const at = (a: number, k: number, sag: number) =>
          V(Math.cos(a) * R * k, -0.5 * k ** 1.3 - sag, Math.sin(a) * R * k).add(top),
        pos: number[] = [],
        a0 = (i / 8) * 6.283,
        da = 6.283 / 8;
      for (let j = 0; j < 5; j++)
        for (let m = 0; m < 4; m++) {
          const p = (jj: number, mm: number) =>
            at(a0 + (da * mm) / 4, jj / 5, Math.sin((mm / 4) * Math.PI) * (jj / 5) * 0.05);
          for (const v of [p(j, m), p(j + 1, m), p(j + 1, m + 1), p(j, m), p(j + 1, m + 1), p(j, m + 1)])
            pos.push(v.x, v.y, v.z);
        }
      for (let m = 0; m < 4; m++) {
        const p = (mm: number) => at(a0 + (da * mm) / 4, 1, Math.sin((mm / 4) * Math.PI) * 0.05),
          u = p(m),
          v = p(m + 1),
          d = Math.sin(((m + 0.5) / 4) * Math.PI) * 0.09 + 0.05;
        for (const w of [u, v, V(v.x, v.y - d, v.z), u, V(v.x, v.y - d, v.z), V(u.x, u.y - d, u.z)])
          pos.push(w.x, w.y, w.z);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      b.add('cloth', g, i % 2 ? '#f4f3ee' : '#a93a2e');
    }
    b.place = new THREE.Matrix4();
  }

  /* The church at the end, and the hill behind it */
  {
    const cz = -96,
      w = '#f4f3ee';
    const s = new THREE.Shape();
    s.moveTo(-6, 0);
    s.lineTo(6, 0);
    s.lineTo(6, 8.6);
    s.quadraticCurveTo(4.4, 9, 3.4, 10.6);
    s.quadraticCurveTo(1.6, 11.2, 0, 14);
    s.quadraticCurveTo(-1.6, 11.2, -3.4, 10.6);
    s.quadraticCurveTo(-4.4, 9, -6, 8.6);
    const hole = (x: number, y: number, ww: number, h: number) =>
      s.holes.push(
        new THREE.Path(
          new THREE.Shape([
            new THREE.Vector2(x - ww / 2, y),
            new THREE.Vector2(x + ww / 2, y),
            new THREE.Vector2(x + ww / 2, y + h * 0.8),
            new THREE.Vector2(x, y + h),
            new THREE.Vector2(x - ww / 2, y + h * 0.8),
          ]).getPoints(),
        ),
      );
    hole(0, 0.2, 2, 3.6);
    hole(-3.6, 4.6, 1, 2);
    hole(0, 5, 1.2, 2.3);
    hole(3.6, 4.6, 1, 2);
    b.add('plaster', new THREE.ExtrudeGeometry(s, { depth: 0.9, bevelEnabled: false }).translate(-1.5, 0, cz), w);
    b.box('plaster', '#8a94a0', 11.6, 9, 14, -1.5, 0, cz - 7.2);
    for (const y of [4, 8.4]) b.box('plaster', '#dfe3e6', 12.3, 0.28, 1.3, -1.5, y, cz + 0.6);
    for (const x of [-8.8, 5.8]) {
      b.box('plaster', w, 3.2, 11.4, 3.2, x, 0, cz + 0.2);
      for (const y of [4, 8.4, 11.2]) b.box('plaster', '#dfe3e6', 3.6, 0.28, 3.6, x, y, cz + 0.2);
      b.box('plaster', '#5d6b78', 0.95, 1.9, 0.1, x, 8.95, cz + 1.8);
      b.turn(
        'plaster',
        w,
        [
          [1.5, 0],
          [1.45, 0.6],
          [1.1, 1.3],
          [0.5, 1.8],
          [0.16, 2.1],
          [0.1, 2.7],
          [0.001, 2.8],
        ],
        x,
        11.4,
        cz + 0.2,
        14,
      );
    }
    b.box('plaster', w, 0.16, 1.5, 0.16, -1.5, 14, cz + 0.4);
    b.box('plaster', w, 0.8, 0.16, 0.16, -1.5, 14.75, cz + 0.4);
  }
  for (const [x, z, sx, sy, seed] of [
    [-30, -150, 60, 26, 81],
    [-75, -120, 50, 30, 82],
    [35, -230, 60, 17, 83],
    [-52, -60, 24, 15, 84],
  ] as const) {
    const g = new THREE.SphereGeometry(1, 60, 24, 0, 6.2832, 0, Math.PI / 2),
      p = g.attributes.position,
      q = rng(seed);
    void q;
    for (let i = 0; i < p.count; i++) {
      const a =
        Math.sin(p.getX(i) * 23 + seed) * Math.cos(p.getZ(i) * 19) * 0.05 +
        Math.sin(p.getX(i) * 57) * Math.sin(p.getZ(i) * 61 + p.getY(i) * 20) * 0.03;
      p.setXYZ(i, p.getX(i) * sx * (1 + a), p.getY(i) * sy * (1 + a * 2), p.getZ(i) * sx * 0.6 * (1 + a));
    }
    g.computeVertexNormals();
    b.add('leaf', g.translate(x, -2, z), '#6b8a7c');
  }
  leaves(b, V(-13, 5, -92), V(5, 5, 4), 900, 91, 0.9);
  leaves(b, V(9.5, 4, -99), V(4, 5, 5), 800, 92, 0.9);
  b.build(mats, scene);

  /* The name, painted on the end wall. Paint takes the same light, shadow and plaster bumps as the wall */
  const paint = (map: THREE.Texture) =>
    new THREE.MeshStandardMaterial({
      map,
      transparent: true,
      roughness: 0.82,
      normalMap: (mats.plaster as THREE.MeshStandardMaterial).normalMap,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
  const name = new THREE.Mesh(new THREE.PlaneGeometry(8, 5.86), paint(nameSign()));
  name.position.set(FRONT - DEPTH / 2, 4.02, -7.985);
  name.receiveShadow = true;
  scene.add(name);

  /* Signs. The hanging ones swing a little */
  const plank = (map: THREE.Texture, w: number, h: number) => {
    const g = new THREE.Group(),
      face = new THREE.MeshStandardMaterial({
        map,
        roughness: 0.55,
        emissive: '#ffffff',
        emissiveMap: map,
        emissiveIntensity: 0,
      }),
      m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), [mats.iron, mats.iron, mats.iron, mats.iron, face, face]);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return { g, face };
  };
  const faces: THREE.MeshStandardMaterial[] = [],
    swing: { g: THREE.Object3D; k: number; t: string }[] = [];
  const front = (z: number, x: number, y: number, w: number, h: number, map: THREE.Texture, out = 0.13) => {
    const p = plank(map, w, h);
    p.g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(onStreet(z), new THREE.Matrix4().makeTranslation(x, y, out)));
    scene.add(p.g);
    faces.push(p.face);
  };
  front(-17.05, 4.2, 3.32, 4.6, 0.62, board('MySQL Records', 1100, 150, '#f0efe9', '#27479a', '#27479a'));
  front(-25.6, 4.2, 3.9, 5.6, 0.72, board('Combustion Lab', 1200, 156, '#1f5a4c', '#f4f2ea', '#a9c9bb'));
  front(-35.65, 4.3, 3.62, 5.2, 0.66, board('DigiPet Clinic', 1200, 152, '#2b6f86', '#f4f2ea', '#cfe0ea'));
  front(-44.3, 2.7, 3.62, 3.4, 0.42, board('Pi Bakery', 900, 111, '#f0efe9', '#1f5a4c', '#1f5a4c'));
  front(-51.95, 5.2, 3.92, 6.2, 0.78, board('Apex Garage', 1200, 151, '#3c3f78', '#f4f2ea', '#a5a6c6'));
  front(-62.4, 4.3, 3.46, 4.8, 0.5, board('Nonet Electronics', 1200, 125, '#f0efe9', '#27479a', '#27479a'), 1.06);
  front(-79.5, 4.5, 3.28, 4.2, 0.55, board('PHP Stores', 1100, 144, '#3c3f78', '#f4f2ea', '#a5a6c6'));
  for (const [z, y, t, bg, fg] of [
    [-16.6, 3.1, 'Laravel Café', '#27479a', '#f4f2ea'],
    [-24.9, 3.2, 'MySQL', '#f0efe9', '#27479a'],
    [-44, 3, 'Pi Bakery', '#1f5a4c', '#f4f2ea'],
    [-51.6, 2.9, 'Linux', '#4b8f9a', '#f4f2ea'],
    [-70.7, 3.1, 'Docker', '#27479a', '#f4f2ea'],
    [-79.2, 3.1, 'PHP', '#3c3f78', '#f4f2ea'],
  ] as const) {
    const p = plank(board(t, 512, 288, bg, fg, fg), 1.05, 0.6),
      arm = new Bag();
    p.g.children[0].position.y = -0.42;
    p.g.position.set(FRONT + 0.78, y + 0.42, z);
    scene.add(p.g);
    faces.push(p.face);
    swing.push({ g: p.g, k: -z, t });
    arm.rod('iron', '#39505a', V(FRONT, y + 0.46, z), V(FRONT + 1.36, y + 0.46, z), 0.022);
    arm.rod('iron', '#39505a', V(FRONT, y + 0.95, z), V(FRONT + 1.1, y + 0.47, z), 0.014);
    arm.build(mats, scene);
  }
  return { faces, swing, name };
}

/** A room behind an open shopfront: floor, painted walls, beams and a rolled-up shutter. x runs along the street, minus z goes in */
export function shell(b: Bag, x0: number, x1: number, d: number, dado: string, floor: string, top: number, sill = 0) {
  const m = (x0 + x1) / 2,
    w = x1 - x0;
  b.box('plaster', floor, w, 0.06, d + 0.3, m, 0.08, -d / 2 + 0.1);
  b.box('plaster', '#d9dcd2', w, 3.7, 0.1, m, 0, -d, 0);
  b.box('plaster', dado, w, 1.25, 0.03, m, 0.1, -d + 0.07);
  for (const x of [x0, x1]) {
    b.box('plaster', '#d9dcd2', 0.1, 3.7, d, x, 0, -d / 2);
    b.box('plaster', dado, 0.03, 1.25, d, x + (x === x0 ? 0.06 : -0.06), 0.1, -d / 2);
  }
  b.box('wood', '#8b8172', w, 0.08, d, m, 3.62, -d / 2);
  for (let i = 0; i < w - 0.5; i++) b.box('wood', '#6f6456', 0.1, 0.16, d, x0 + 0.55 + i * 1.04, 3.46, -d / 2);
  if (sill) return;
  const l = w - 0.1;
  b.add(
    'metal',
    new THREE.CylinderGeometry(0.15, 0.15, l, 18).rotateZ(Math.PI / 2).translate(m, top - 0.03, -0.55),
    '#7d878c',
  );
  for (let i = 0; i < 4; i++)
    b.add(
      'metal',
      new THREE.CylinderGeometry(0.045, 0.045, l - 0.1, 8)
        .rotateZ(Math.PI / 2)
        .translate(m, top - 0.15 - i * 0.075, -0.4),
      i % 2 ? '#747e83' : '#8d979b',
    );
}

/** The workshop: bench, tools, tyres, a lamp and a ceiling fan around the engine */
export function workshop(mats: Record<string, THREE.Material>, scene: THREE.Scene) {
  const b = new Bag(),
    r = rng(9);
  b.place = onStreet(-25.6);
  const x0 = 1.05,
    x1 = 7.35,
    d = 5.6;
  shell(b, x0, x1, d, '#7ea395', '#8c9490', 3.45);
  // Bench along the back
  b.box('wood', '#9a8468', 4.4, 0.1, 0.85, 3.5, 0.98, -d + 0.55);
  for (const x of [1.45, 5.55])
    for (const z of [-d + 0.22, -d + 0.88]) b.box('wood', '#7d6a52', 0.1, 0.9, 0.1, x, 0.1, z);
  b.box('wood', '#7d6a52', 4.2, 0.05, 0.7, 3.5, 0.4, -d + 0.55);
  for (const [x, hex] of [
    [1.9, '#27479a'],
    [2.6, '#8b949a'],
    [3.4, '#5d6f63'],
    [4.6, '#27479a'],
  ] as const)
    b.box('enamel', hex, 0.5, 0.36, 0.42, x, 0.45, -d + 0.55);
  // Vice
  b.box('enamel', '#27479a', 0.26, 0.12, 0.26, 5.2, 1.08, -d + 0.75);
  b.box('enamel', '#27479a', 0.22, 0.2, 0.1, 5.2, 1.18, -d + 0.68);
  b.box('enamel', '#27479a', 0.22, 0.2, 0.08, 5.2, 1.18, -d + 0.92);
  b.rod('metal', '#b9c0c4', V(5.2, 1.24, -d + 0.95), V(5.2, 1.24, -d + 1.2), 0.02);
  b.rod('metal', '#b9c0c4', V(5.06, 1.24, -d + 1.18), V(5.34, 1.24, -d + 1.18), 0.009);
  // Pegboard with spanners in order of size
  b.box('wood', '#c8c2ae', 3.5, 1.25, 0.04, 3.2, 1.5, -d + 0.08);
  for (let i = 0; i < 11; i++) {
    const l = 0.24 + i * 0.032,
      x = 1.72 + i * 0.17,
      top = 2.6,
      z = -d + 0.13;
    b.box('metal', '#c2c9cd', 0.026 + i * 0.0012, l, 0.016, x, top - l, z);
    b.add(
      'metal',
      new THREE.TorusGeometry(0.028 + i * 0.0015, 0.011, 6, 14, 4.6).rotateZ(-0.75).translate(x, top + 0.02, z),
      '#c2c9cd',
    );
    b.add('metal', new THREE.TorusGeometry(0.025 + i * 0.0014, 0.01, 6, 14).translate(x, top - l - 0.02, z), '#c2c9cd');
  }
  for (let i = 0; i < 7; i++) {
    const x = 3.75 + i * 0.16,
      z = -d + 0.14;
    b.rod('metal', '#c2c9cd', V(x, 2.02, z), V(x, 2.32, z), 0.009);
    b.rod('enamel', ['#27479a', '#1d7a6c', '#7d2f2b'][i % 3], V(x, 2.32, z), V(x, 2.52, z), 0.022, 0.018);
  }
  b.add('metal', new THREE.TorusGeometry(0.17, 0.013, 6, 26).translate(4.25, 1.75, -d + 0.12), '#8b949a');
  b.add(
    'metal',
    new THREE.CylinderGeometry(0.15, 0.15, 0.008, 26).rotateX(Math.PI / 2).translate(3.55, 1.78, -d + 0.12),
    '#5d666b',
  );
  // Drawers on wheels, tyres, drum, cans
  b.box('enamel', '#1d5f8a', 0.75, 0.95, 0.5, 6.7, 0.22, -d + 0.6);
  for (let i = 0; i < 5; i++) {
    b.box('enamel', '#2873a3', 0.69, 0.155, 0.02, 6.7, 0.27 + i * 0.175, -d + 0.86);
    b.box('metal', '#d0d6d9', 0.42, 0.02, 0.03, 6.7, 0.38 + i * 0.175, -d + 0.88);
  }
  const tyre = (x: number, y: number, z: number, t = 0) => {
    const g = new THREE.TorusGeometry(0.29, 0.115, 12, 34)
      .scale(1, 1, 0.95)
      .rotateX(Math.PI / 2 - t)
      .translate(x, y, z);
    b.add('rubber', g, '#30353a');
  };
  for (let i = 0; i < 4; i++) tyre(1.65 + r() * 0.05, 0.25 + i * 0.215, -1.5 + r() * 0.05);
  tyre(2.02, 0.5, -0.92, 1.25);
  b.turn(
    'enamel',
    '#27479a',
    [
      [0.001, 0],
      [0.29, 0],
      [0.3, 0.02],
      [0.285, 0.05],
      [0.285, 0.28],
      [0.3, 0.3],
      [0.285, 0.32],
      [0.285, 0.57],
      [0.3, 0.59],
      [0.285, 0.61],
      [0.285, 0.86],
      [0.3, 0.88],
      [0.27, 0.87],
      [0.001, 0.87],
    ],
    6.85,
    0.12,
    -2.2,
    26,
  );
  for (const [x, z, hex] of [
    [6.35, -1.3, '#1d7a6c'],
    [6.72, -1.15, '#5d6f63'],
  ] as const) {
    b.box('enamel', hex, 0.3, 0.42, 0.16, x, 0.12, z);
    b.box('enamel', hex, 0.2, 0.03, 0.03, x, 0.6, z);
    for (const s of [-0.09, 0.09]) b.box('enamel', hex, 0.03, 0.08, 0.03, x + s, 0.53, z);
  }
  for (const [x, h, hex] of [
    [2.4, 0.2, '#27479a'],
    [2.62, 0.16, '#1d7a6c'],
    [2.8, 0.24, '#e9ecec'],
    [4.4, 0.18, '#7d2f2b'],
    [4.62, 0.22, '#c2c9cd'],
  ] as const)
    b.turn(
      'enamel',
      hex,
      [
        [0.001, 0],
        [0.065, 0],
        [0.065, h],
        [0.05, h + 0.02],
        [0.02, h + 0.03],
        [0.018, h + 0.06],
        [0.001, h + 0.06],
      ],
      x,
      1.08,
      -d + 0.45,
      14,
    );
  // Work lamp over the engine
  b.rod('rubber', '#2b3238', V(4.35, 3.5, -2), V(4.35, 2.95, -2), 0.012);
  b.turn(
    'enamel',
    '#d9dbd2',
    [
      [0.03, 0.26],
      [0.06, 0.24],
      [0.08, 0.16],
      [0.3, 0],
      [0.29, -0.01],
    ],
    4.35,
    2.72,
    -2,
    24,
  );
  b.turn(
    'bulb',
    '#fff',
    [
      [0.001, -0.1],
      [0.05, -0.08],
      [0.07, -0.02],
      [0.04, 0.08],
      [0.001, 0.1],
    ],
    4.35,
    2.78,
    -2,
    14,
  );
  b.build(mats, scene);
  const fan = new THREE.Group(),
    f = new Bag();
  f.turn(
    'enamel',
    '#e7e6df',
    [
      [0.001, -0.08],
      [0.1, -0.07],
      [0.12, 0],
      [0.08, 0.07],
      [0.015, 0.09],
      [0.015, 0.34],
    ],
    0,
    0,
    0,
    16,
  );
  for (let i = 0; i < 3; i++)
    f.add(
      'enamel',
      new THREE.BoxGeometry(0.62, 0.012, 0.13)
        .rotateX(0.2)
        .translate(0.42, 0, 0)
        .rotateY((i * 6.283) / 3),
      '#e7e6df',
    );
  f.build(mats, fan);
  fan.position.set(2.3, 3.12, -3.4).applyMatrix4(onStreet(-25.6));
  scene.add(fan);
  return {
    fan,
    bulb: V(4.35, 2.5, -1.7).applyMatrix4(onStreet(-25.6)),
    stand: V(4.35, 1.23, -2).applyMatrix4(onStreet(-25.6)),
  };
}
