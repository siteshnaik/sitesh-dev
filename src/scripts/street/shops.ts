import * as THREE from 'three';
import { sitter } from './animals';
import { Bag, leaves, onStreet, V } from './build';
import { board, PLAIN, rng, SIGN } from './surfaces';
import { shell } from './town';

/**
 * The shops past the workshop, one per project. They are fetched after the first frame, and each is
 * only drawn while the walk is near it. Room space: x along the street, y up, minus z into the room.
 */
export interface Shop {
  group: THREE.Group;
  z: number;
  bulb: THREE.Vector3;
  step(t: number, dt: number, near: boolean, px: number): void;
  tap(): void;
}
type Mats = Record<string, THREE.Material>;
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  ONE = V(1, 1, 1);
const start = (z: number) => {
  const b = new Bag(),
    group = new THREE.Group();
  b.place = onStreet(z);
  return {
    b,
    group,
    put: (o: THREE.Object3D, x: number, y: number, zz: number, turn = 0) => {
      o.applyMatrix4(onStreet(z).multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, zz)));
      group.add(o);
    },
  };
};
const painted = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const flat = (map: THREE.Texture, w: number, h: number, glow = 0) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map,
      roughness: 0.7,
      emissive: '#fff',
      emissiveMap: map,
      emissiveIntensity: glow,
    }),
  );
  m.receiveShadow = true;
  return m;
};
const lampshade = (b: Bag, x: number, z: number, hex: string, y = 2.72) => {
  b.rod('rubber', '#2b3238', V(x, 3.5, z), V(x, y + 0.23, z), 0.012);
  b.turn(
    'enamel',
    hex,
    [
      [0.03, 0.26],
      [0.06, 0.24],
      [0.08, 0.16],
      [0.3, 0],
      [0.29, -0.01],
    ],
    x,
    y,
    z,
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
    x,
    y + 0.06,
    z,
    12,
  );
};

/** DigiPet: a counter, an exam table, and one patient who is happy to see you */
export function clinic(mats: Mats): Shop {
  const { b, group, put } = start(-35.65),
    r = rng(12),
    d = 5.6;
  shell(b, 1.15, 7.45, d, '#6f9fae', '#a9b7b8', 3.2);
  // Pale and blue floor tiles
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 10; j++)
      if ((i + j) % 2) b.box('enamel', '#6f9fae', 0.5, 0.012, 0.5, 1.5 + i * 0.52, 0.137, -0.3 - j * 0.52);
  // Counter with a register, a bell and a pot
  b.box('wood', '#dfe6e4', 2.5, 0.95, 0.6, 2.75, 0.12, -3.4);
  for (let i = 0; i < 5; i++) b.box('wood', '#2b6f86', 0.42, 0.72, 0.03, 1.77 + i * 0.49, 0.24, -3.08);
  b.box('wood', '#8a6a4c', 2.66, 0.07, 0.76, 2.75, 1.07, -3.4);
  b.add('cloth', new THREE.BoxGeometry(0.34, 0.03, 0.44).rotateY(0.2).translate(2.5, 1.17, -3.3), '#f4f2ea');
  b.add('cloth', new THREE.BoxGeometry(0.34, 0.034, 0.44).rotateY(0.2).translate(2.17, 1.17, -3.36), '#ece9dd');
  for (let i = 0; i < 7; i++)
    b.add(
      'flat',
      new THREE.BoxGeometry(0.26, 0.002, 0.008).rotateY(0.2).translate(2.5, 1.188, -3.45 + i * 0.05),
      '#6f86b0',
    );
  b.rod('enamel', '#27479a', V(2.6, 1.2, -3.2), V(2.72, 1.21, -3.32), 0.008);
  b.turn(
    'metal',
    '#d9c07a',
    [
      [0.075, 0],
      [0.075, 0.012],
      [0.06, 0.02],
      [0.05, 0.05],
      [0.012, 0.066],
      [0.012, 0.085],
      [0.001, 0.088],
    ],
    3.2,
    1.14,
    -3.2,
    20,
  );
  b.turn(
    'clay',
    '#a0644c',
    [
      [0.001, 0],
      [0.07, 0],
      [0.1, 0.16],
      [0.001, 0.16],
    ],
    1.72,
    1.14,
    -3.42,
    14,
  );
  leaves(b, V(1.72, 1.48, -3.42), V(0.2, 0.22, 0.2), 130, 5, 0.12);
  // Shelves of jars, boxes and tins
  for (const y of [1.55, 2.02, 2.5]) {
    b.box('wood', '#e6e8e2', 2.9, 0.045, 0.3, 2.75, y, -d + 0.24);
    let x = 1.42;
    while (x < 4.05) {
      const k = r(),
        w = 0.09 + r() * 0.09,
        h = 0.13 + r() * 0.17;
      if (k < 0.5) {
        b.turn(
          k < 0.25 ? 'enamel' : 'dark',
          ['#f4f2ea', '#2b6f86', '#6e3f2c', '#a9c9bb'][Math.floor(r() * 4)],
          [
            [0.001, 0],
            [w / 2, 0],
            [w / 2, h * 0.75],
            [w * 0.3, h * 0.85],
            [w * 0.3, h],
            [0.001, h],
          ],
          x + w / 2,
          y + 0.045,
          -d + 0.24,
          14,
        );
      } else if (k < 0.9) {
        b.box(
          'enamel',
          ['#f4f2ea', '#8fb3c4', '#1f7a6e', '#27479a', '#d8cfae'][Math.floor(r() * 5)],
          w,
          h,
          0.14,
          x + w / 2,
          y + 0.045,
          -d + 0.24,
        );
        b.box('flat', '#c9d2d4', w * 0.7, h * 0.3, 0.004, x + w / 2, y + 0.1, -d + 0.314);
      }
      x += w + 0.035 + r() * 0.05;
    }
  }
  // Steel exam table
  b.box('metal', '#cfd6da', 1.7, 0.05, 0.75, 5.35, 0.98, -2.5);
  b.box('metal', '#aeb7bc', 1.74, 0.035, 0.79, 5.35, 0.955, -2.5);
  b.box('cloth', '#8fb3c4', 1.1, 0.022, 0.62, 5.3, 1.03, -2.5);
  b.rod('metal', '#b9c0c4', V(5.35, 0.18, -2.5), V(5.35, 0.96, -2.5), 0.09, 0.09, 16);
  b.box('metal', '#8d979c', 1.05, 0.07, 0.55, 5.35, 0.13, -2.5);
  // Weighing scale, carrier, bench, bowls
  b.box('metal', '#c2c9cd', 0.62, 0.07, 0.42, 6.8, 0.14, -1.35);
  b.box('rubber', '#39444c', 0.54, 0.012, 0.36, 6.8, 0.21, -1.35);
  b.rod('metal', '#b9c0c4', V(7.08, 0.2, -1.35), V(7.08, 1.05, -1.35), 0.018);
  b.box('enamel', '#e8ebe8', 0.05, 0.18, 0.26, 7.06, 1.0, -1.35);
  b.box('wood', '#8a6a4c', 1.5, 0.06, 0.42, 6.5, 0.55, -d + 0.42);
  for (const x of [5.85, 7.15]) b.box('wood', '#6f553d', 0.07, 0.46, 0.38, x, 0.12, -d + 0.42);
  b.box('enamel', '#d9dcd2', 0.55, 0.13, 0.36, 6.35, 0.62, -d + 0.42);
  b.box('enamel', '#2b6f86', 0.55, 0.2, 0.36, 6.35, 0.75, -d + 0.42);
  for (let i = 0; i < 7; i++)
    b.rod(
      'metal',
      '#b9c0c4',
      V(6.17 + i * 0.06, 0.68, -d + 0.61),
      V(6.17 + i * 0.06, 0.92, -d + 0.61),
      0.006,
      0.006,
      5,
    );
  b.add('metal', new THREE.TorusGeometry(0.07, 0.012, 6, 14, Math.PI).translate(6.35, 0.95, -d + 0.42), '#8d979c');
  for (const [x, z, hex] of [
    [1.75, -1.05, '#27479a'],
    [2.08, -0.86, '#c2c9cd'],
  ] as const)
    b.turn(
      'enamel',
      hex,
      [
        [0.001, 0.02],
        [0.1, 0.02],
        [0.12, 0.09],
        [0.135, 0.09],
        [0.15, 0],
        [0.001, 0],
      ],
      x,
      0.14,
      z,
      20,
    );
  lampshade(b, 5.3, -2.3, '#2b6f86');
  lampshade(b, 2.8, -3, '#2b6f86');
  b.build(mats, group);
  // A poster in the manner of an old school chart
  put(
    flat(
      painted(420, 560, (g) => {
        g.fillStyle = '#efe9d6';
        g.fillRect(0, 0, 420, 560);
        g.strokeStyle = '#2b6f86';
        g.lineWidth = 6;
        g.strokeRect(18, 18, 384, 524);
        g.fillStyle = '#2b6f86';
        g.textAlign = 'center';
        g.font = `400 54px ${SIGN}`;
        g.fillText('Good dog', 210, 92);
        g.fillText('Good cat', 210, 520);
        g.fillStyle = '#5a4a3c';
        const paw = (x: number, y: number, s: number) => {
          g.beginPath();
          g.ellipse(x, y, 46 * s, 38 * s, 0, 0, 7);
          g.fill();
          for (const [a, c, k] of [
            [-52, -36, 0.3],
            [-20, -64, 0],
            [20, -64, 0],
            [52, -36, -0.3],
          ]) {
            g.beginPath();
            g.ellipse(x + a * s, y + c * s, 15 * s, 22 * s, k, 0, 7);
            g.fill();
          }
        };
        paw(210, 230, 1.15);
        paw(210, 395, 0.85);
      }),
      0.72,
      0.96,
    ),
    5.3,
    2.15,
    -d + 0.09,
  );
  // The patient
  const pup = sitter(mats, 'dog', '#b58f5f', '#8a673f', '#efe3cc');
  pup.g.scale.setScalar(1.75);
  put(pup.g, 5.32, 1.05, -2.5, -1.15);
  let wag = 0,
    tilt = 0;
  return {
    group,
    z: -39.95,
    bulb: V(5.1, 2.4, -1.9).applyMatrix4(onStreet(-35.65)),
    step(t, dt, near, px) {
      wag = Math.max(0.25, wag - dt * 0.5);
      if (near && wag < 0.5) wag = 0.5;
      tilt += (Math.sin(t * 0.5) * 0.25 + px * 0.5 - tilt) * Math.min(1, dt * 4);
      pup.tail.rotation.y = Math.sin(t * (6 + wag * 7)) * 0.55 * wag;
      pup.head.rotation.set(Math.sin(t * 0.37) * 0.16 + (wag > 1 ? 0.28 : 0), -tilt, Math.sin(t * 1.1) * 0.03);
    },
    tap() {
      wag = 2;
    },
  };
}

/** The bakery's cable box: a Raspberry Pi answering for the whole street. Lookups run down the wires, and trackers fall out at the bottom */
export function cabinet(mats: Mats): Shop {
  const z0 = -44.3,
    { b, group, put } = start(z0),
    x = 6.15,
    w = 1.15,
    h = 1.75,
    y = 0.2,
    green = '#3d5c50',
    r = rng(4);
  b.box('stone', '#c9c6bd', w + 0.2, 0.2, 0.62, x, 0.1, 0.3);
  b.box('enamel', green, w, h, 0.05, x, y + 0.08, 0.06);
  for (const s of [-1, 1]) b.box('enamel', green, 0.05, h, 0.44, x + (s * w) / 2, y + 0.08, 0.26);
  b.box('enamel', green, w + 0.1, 0.05, 0.52, x, y + 0.05, 0.27);
  b.add('enamel', new THREE.BoxGeometry(w + 0.16, 0.06, 0.62).rotateX(0.12).translate(x, y + h + 0.11, 0.28), green);
  // Doors folded back against the wall and out towards the street
  for (const s of [-1, 1]) {
    const g = new THREE.BoxGeometry(0.56, h - 0.05, 0.035)
      .translate(s * 0.28, 0, 0)
      .rotateY(s * -0.62)
      .translate(x + (s * w) / 2, y + 0.08 + h / 2, 0.48);
    b.add('enamel', g, '#466859');
    for (let i = 0; i < 6; i++)
      b.add(
        'dark',
        new THREE.BoxGeometry(0.34, 0.018, 0.012)
          .translate(s * 0.28, 0.5 + i * 0.05, -0.02)
          .rotateY(s * -0.62)
          .translate(x + (s * w) / 2, y + 0.08 + h / 2, 0.48),
        '#26352f',
      );
  }
  // Hinges, a latch, streaks of rust and a warning plate: the doors have been out here for years
  for (const s of [-1, 1]) {
    const door = (mat: string, hex: string, dw: number, dh: number, dx: number, dy: number, dd = 0.008) =>
      b.add(
        mat,
        new THREE.BoxGeometry(dw, dh, dd)
          .translate(s * dx, dy, 0.02)
          .rotateY(s * -0.62)
          .translate(x + (s * w) / 2, y + 0.08 + h / 2, 0.48),
        hex,
      );
    for (const dy of [-0.62, 0, 0.62]) door('metal', '#8f9a97', 0.05, 0.13, 0.035, dy, 0.03);
    for (const [dw, dh, dx, dy] of [
      [0.5, 0.012, 0.28, 0.8],
      [0.5, 0.012, 0.28, -0.8],
      [0.012, 1.6, 0.525, 0],
    ])
      door('enamel', '#2f4a40', dw, dh, dx, dy);
    for (let i = 0; i < 9; i++)
      door(
        'enamel',
        i % 2 ? '#6b4a35' : '#57483a',
        0.008 + r() * 0.014,
        0.05 + r() * 0.2,
        0.08 + r() * 0.42,
        -0.62 - r() * 0.1,
        0.003,
      );
    for (let i = 0; i < 7; i++) door('dark', '#22312b', 0.3, 0.02, 0.28, 0.42 - i * 0.055);
  }
  b.box('wood', '#b9a27d', w - 0.1, h - 0.1, 0.02, x, y + 0.13, 0.1);
  // The Pi, drawn larger than life so it can be recognised
  const px = x - 0.1,
    py = 1.36,
    k = 2.3,
    P = (bx: number, by: number, bw: number, bh: number, bd: number, mat: string, hex: string) =>
      b.add(
        mat,
        new THREE.BoxGeometry(bw * k, bh * k, bd * k).translate(px + bx * k, py + by * k, 0.125 + (bd / 2) * k),
        hex,
      );
  P(0, 0, 0.17, 0.112, 0.004, 'enamel', '#1f7a4c');
  P(-0.02, 0.004, 0.03, 0.03, 0.01, 'metal', '#aeb7bc');
  P(-0.022, -0.028, 0.022, 0.026, 0.008, 'dark', '#1a1e22');
  P(0.024, 0.01, 0.02, 0.02, 0.008, 'dark', '#1a1e22');
  P(-0.015, 0.048, 0.1, 0.01, 0.017, 'dark', '#20262b');
  for (let i = 0; i < 20; i++)
    for (const j of [0, 1]) P(-0.0625 + i * 0.005, 0.0455 + j * 0.005, 0.0018, 0.0018, 0.024, 'metal', '#d9c07a');
  for (const j of [0.034, 0.001]) P(0.076, j, 0.034, 0.028, 0.03, 'metal', '#c8cfd3');
  P(0.074, -0.035, 0.036, 0.03, 0.027, 'metal', '#b7bfc4');
  for (const i of [-0.05, -0.02, 0.005]) P(i, -0.054, 0.016, 0.011, 0.008, 'metal', '#b7bfc4');
  for (const [i, j] of [
    [-0.077, 0.048],
    [0.052, 0.048],
    [-0.077, -0.048],
    [0.052, -0.048],
  ])
    b.add(
      'metal',
      new THREE.TorusGeometry(0.005 * k, 0.002 * k, 6, 12).translate(px + i * k, py + j * k, 0.136),
      '#d9c07a',
    );
  // Switch, plug block and the wiring
  b.box('enamel', '#4a5a66', 0.72, 0.12, 0.17, x - 0.1, 0.84, 0.19);
  for (let i = 0; i < 8; i++) b.box('dark', '#14181b', 0.05, 0.042, 0.006, x - 0.38 + i * 0.075, 0.865, 0.277);
  b.box('enamel', '#e8e6de', 0.5, 0.09, 0.09, x + 0.05, 0.42, 0.15);
  for (let i = 0; i < 3; i++) b.box('rubber', '#30363b', 0.075, 0.075, 0.09, x - 0.08 + i * 0.13, 0.43, 0.22);
  const wire = (pts: [number, number, number][], hex: string, rad = 0.009) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => V(...p)));
    b.add('rubber', new THREE.TubeGeometry(c, 26, rad, 6), hex);
    return c;
  };
  const inn = [0, 1, 2, 3, 4, 5].map((i) =>
    wire(
      [
        [x - 0.42 + i * 0.035, 1.97, 0.16],
        [x - 0.5 + i * 0.03, 1.6 - i * 0.02, 0.19 + i * 0.012],
        [x - 0.5 + i * 0.02, 1.15, 0.24],
        [x - 0.42 + i * 0.05, 0.98, 0.31],
        [x - 0.38 + i * 0.075, 0.885, 0.285],
      ],
      ['#27479a', '#e8e6de', '#1f7a6e', '#27479a', '#c8b04a', '#e8e6de'][i],
    ),
  );
  const up = wire(
    [
      [x + 0.145, 0.885, 0.285],
      [x + 0.2, 0.98, 0.35],
      [x + 0.34, 1.12, 0.3],
      [x + 0.3, 1.24, 0.25],
      [px + 0.09 * k, py - 0.035 * k, 0.16],
    ],
    '#a93226',
    0.011,
  );
  wire(
    [
      [px - 0.05 * k, py - 0.06 * k, 0.14],
      [px - 0.12, 1.1, 0.2],
      [x - 0.3, 0.7, 0.24],
      [x - 0.08, 0.5, 0.24],
    ],
    '#22282d',
  );
  wire(
    [
      [x + 0.2, 0.44, 0.2],
      [x + 0.42, 0.4, 0.22],
      [x + 0.46, 0.9, 0.16],
      [x + 0.44, 1.92, 0.14],
    ],
    '#22282d',
    0.013,
  );
  // The house wires come in through a gland in the roof
  b.box('dark', '#1c2226', 0.3, 0.07, 0.1, x - 0.33, 1.95, 0.16);
  b.box('dark', '#1c2226', 0.09, 0.07, 0.08, x + 0.44, 1.95, 0.14);
  for (let i = 0; i < 4; i++)
    b.rod(
      'rubber',
      '#2b3238',
      V(x - 0.3 + i * 0.13, 2.02, 0.2),
      V(x - 0.34 + i * 0.16, 3.4 + r() * 0.2, 0.06),
      0.014,
      0.014,
      6,
    );
  b.build(mats, group);
  put(
    flat(
      painted(300, 170, (g) => {
        g.fillStyle = '#f4efdc';
        g.fillRect(0, 0, 300, 170);
        g.fillStyle = '#27479a';
        g.textAlign = 'center';
        g.font = `400 46px ${SIGN}`;
        g.fillText('Do not', 150, 70);
        g.fillText('unplug', 150, 128);
      }),
      0.24,
      0.136,
    ),
    x + 0.33,
    1.66,
    0.125,
    0,
  );
  put(
    flat(
      painted(300, 100, (g) => {
        g.fillStyle = '#f4f2ea';
        g.fillRect(0, 0, 300, 100);
        g.fillStyle = '#16264f';
        g.textAlign = 'center';
        g.font = `700 40px ${PLAIN}`;
        g.fillText('DNS, all houses', 150, 64);
      }),
      0.36,
      0.12,
    ),
    x - 0.1,
    0.7,
    0.125,
    0,
  );
  const plate = flat(
    painted(300, 300, (g) => {
      g.fillStyle = '#e9e4d2';
      g.fillRect(0, 0, 300, 300);
      g.strokeStyle = '#1f5a4c';
      g.lineWidth = 10;
      g.strokeRect(14, 14, 272, 272);
      g.fillStyle = '#1f5a4c';
      g.textAlign = 'center';
      g.font = `400 64px ${SIGN}`;
      g.fillText('Box 53', 150, 130);
      g.font = `700 34px ${PLAIN}`;
      g.fillText('Ask me for', 150, 190);
      g.fillText('directions', 150, 232);
    }),
    0.26,
    0.26,
  );
  put(plate, x - w / 2 - 0.25, 1.22, 0.7, 0.62);
  // Lookups: small lights that travel the wires
  const dot = new THREE.InstancedMesh(new THREE.SphereGeometry(0.015, 10, 8), new THREE.MeshBasicMaterial(), 14),
    led = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 8, 6), new THREE.MeshBasicMaterial(), 11),
    good = new THREE.Color('#9ff5d9').multiplyScalar(1.6),
    bad = new THREE.Color('#ff6a55').multiplyScalar(1.5),
    off = new THREE.Color('#20302a'),
    place = onStreet(z0);
  for (const m of [dot, led]) {
    m.frustumCulled = false;
    group.add(m);
  }
  for (let i = 0; i < 8; i++)
    led.setMatrixAt(i, place.clone().multiply(M.makeTranslation(x - 0.38 + i * 0.075, 0.935, 0.277)));
  for (const [i, lx] of [
    [8, -0.082],
    [9, -0.075],
    [10, -0.068],
  ])
    led.setMatrixAt(i, place.clone().multiply(M.makeTranslation(px + lx * k, py - 0.036 * k, 0.14)));
  const run = Array.from({ length: 14 }, (_, i) => ({
    a: i / 14,
    wire: i % 6,
    bad: i % 3 === 0,
    s: 0.24 + r() * 0.12,
  }));
  let rush = 0;
  const p = V();
  return {
    group,
    z: -50.45,
    bulb: V(x - 0.1, 2.05, 1.05).applyMatrix4(place),
    step(t, dt) {
      rush = Math.max(0, rush - dt);
      run.forEach((q, i) => {
        q.a += dt * q.s * (rush ? 2.6 : 1);
        if (q.a >= 1) {
          q.a = 0;
          q.wire = Math.floor(r() * 6);
          q.bad = r() < 0.42;
        }
        const a = q.a;
        let s = 1;
        if (a < 0.55) inn[q.wire].getPoint(a / 0.55, p);
        else if (!q.bad) up.getPoint((a - 0.55) / 0.45, p);
        else {
          const f = (a - 0.55) / 0.45;
          inn[q.wire].getPoint(1, p);
          p.z += f * 0.28;
          p.y -= f * f * 0.75;
          s = 1 - f;
        }
        dot.setMatrixAt(i, M.compose(p, Q.identity(), ONE.clone().multiplyScalar(s)).premultiply(place));
        dot.setColorAt(i, q.bad ? bad : good);
      });
      for (let i = 0; i < 11; i++)
        led.setColorAt(i, i === 8 ? bad : Math.sin(t * (9 + i * 1.7) + i * 4) > (rush ? -0.4 : 0.2) ? good : off);
      dot.instanceMatrix.needsUpdate = dot.instanceColor!.needsUpdate = led.instanceColor!.needsUpdate = true;
    },
    tap() {
      rush = 3;
    },
  };
}

/** A coupé lofted from a list of cross-sections, front to +x */
function car(b: Bag) {
  const at = (list: [number, number][], x: number) => {
    let i = 1;
    while (i < list.length - 1 && list[i][0] < x) i++;
    const [a, p] = list[i - 1],
      [c, q] = list[i],
      f = Math.max(0, Math.min(1, (x - a) / (c - a))),
      s = f * f * (3 - 2 * f);
    return p + (q - p) * (s * 0.5 + f * 0.5);
  };
  const T: [number, number][] = [
      [-2.12, 0.72],
      [-2.04, 0.9],
      [-1.8, 0.955],
      [-1.25, 0.96],
      [-0.6, 0.93],
      [0.4, 0.92],
      [0.9, 0.89],
      [1.35, 0.84],
      [1.75, 0.74],
      [2, 0.62],
      [2.12, 0.5],
    ],
    W: [number, number][] = [
      [-2.12, 0.62],
      [-2.02, 0.78],
      [-1.7, 0.89],
      [-1.25, 0.935],
      [-0.7, 0.885],
      [0, 0.865],
      [0.7, 0.88],
      [1.28, 0.925],
      [1.7, 0.86],
      [2, 0.68],
      [2.12, 0.5],
    ];
  const loft = (
    mat: string,
    hex: string,
    x0: number,
    x1: number,
    n: number,
    ring: (x: number) => [number, number][],
  ) => {
    const pos: number[] = [],
      idx: number[] = [];
    let m = 0;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n,
        c = new THREE.CatmullRomCurve3(
          ring(x).map(([z, y]) => V(x, y, z)),
          false,
          'centripetal',
        ),
        pts = c.getPoints(30);
      m = pts.length;
      pts.forEach((p) => pos.push(p.x, p.y, p.z));
      if (i < n)
        for (let j = 0; j < m - 1; j++) {
          const o = i * m + j;
          idx.push(o, o + m, o + 1, o + 1, o + m, o + m + 1);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    b.add(mat, g, hex);
  };
  loft('paint', '#ffffff', -2.12, 2.12, 44, (x) => {
    const w = at(W, x),
      t = at(T, x);
    return [
      [w * 0.9, 0.24],
      [w * 0.985, 0.36],
      [w, 0.5],
      [w * 0.985, t - 0.2],
      [w * 0.93, t - 0.07],
      [w * 0.76, t - 0.005],
      [w * 0.4, t + 0.03],
      [0, t + 0.038],
      [-w * 0.4, t + 0.03],
      [-w * 0.76, t - 0.005],
      [-w * 0.93, t - 0.07],
      [-w * 0.985, t - 0.2],
      [-w, 0.5],
      [-w * 0.985, 0.36],
      [-w * 0.9, 0.24],
    ];
  });
  // Ends, floor and sills
  for (const [x, s] of [
    [-2.12, -1],
    [2.12, 1],
  ])
    b.add(
      s > 0 ? 'dark' : 'paint',
      new THREE.SphereGeometry(1, 20, 12)
        .scale(0.05, 0.15, at(W, x) * 0.97)
        .translate(x - s * 0.012, s > 0 ? 0.37 : 0.52, 0),
      s > 0 ? '#14181c' : '#fff',
    );
  b.box('dark', '#14181c', 3.9, 0.1, 1.5, 0, 0.2, 0);
  for (const s of [-1, 1]) b.box('dark', '#1a1f24', 1.75, 0.09, 0.05, 0, 0.22, s * 0.83);
  // Glasshouse, then the roof skin over it
  const roof: [number, number][] = [
      [-1.72, 0.96],
      [-1.3, 1.13],
      [-0.8, 1.27],
      [-0.35, 1.315],
      [0, 1.305],
      [0.35, 1.22],
      [0.72, 1.04],
      [1.02, 0.9],
    ],
    cab = (x: number, o = 0): [number, number][] => {
      const t = at(roof, x) + o,
        k = Math.max(0.001, (t - 0.9) / 0.42),
        w = 0.8 * Math.min(1, 0.72 + k * 0.4),
        top = w * (1 - 0.24 * k);
      return [
        [w, 0.88],
        [w * 0.985, 0.93],
        [(w + top) / 2, (t + 0.9) / 2 + 0.02],
        [top, t - 0.055],
        [top * 0.8, t - 0.01],
        [0, t + 0.018],
        [-top * 0.8, t - 0.01],
        [-top, t - 0.055],
        [-(w + top) / 2, (t + 0.9) / 2 + 0.02],
        [-w * 0.985, 0.93],
        [-w, 0.88],
      ];
    };
  loft('dark', '#1b252d', -1.72, 1.02, 30, (x) => cab(x));
  loft('paint', '#ffffff', -0.98, 0.16, 12, (x) => cab(x, 0.009).slice(3, 8));
  for (const s of [-1, 1]) {
    const line = (x: number) => {
      const c = cab(x, 0.012);
      return V(x, c[3][1], s * c[3][0]);
    };
    b.add(
      'paint',
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([-1.66, -1.3, -0.95, -0.5, 0, 0.3, 0.62, 0.98].map(line)),
        24,
        0.024,
        6,
      ),
      '#fff',
    );
    b.rod('paint', '#fff', V(-0.42, 0.93, s * 0.79), V(-0.5, 1.28, s * 0.6), 0.022);
  }
  // Wheels in dark arches
  for (const x of [-1.27, 1.28])
    for (const s of [-1, 1]) {
      b.add(
        'rubber',
        new THREE.CylinderGeometry(0.372, 0.372, 0.1, 30)
          .rotateX(Math.PI / 2)
          .translate(x, 0.35, s * (x > 0 ? 0.872 : 0.884)),
        '#0f1214',
      );
      b.add(
        'rubber',
        new THREE.TorusGeometry(0.255, 0.08, 12, 34).scale(1, 1, 1.3).translate(x, 0.335, s * 0.848),
        '#23282c',
      );
      b.add('metal', new THREE.TorusGeometry(0.215, 0.018, 8, 30).translate(x, 0.335, s * 0.938), '#d9dfe2');
      b.add(
        'dark',
        new THREE.CylinderGeometry(0.21, 0.21, 0.03, 26).rotateX(Math.PI / 2).translate(x, 0.335, s * 0.9),
        '#262c31',
      );
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.283 + (i % 2 ? 0.1 : -0.1);
        b.rod(
          'metal',
          '#cdd4d8',
          V(x + Math.cos(a) * 0.03, 0.335 + Math.sin(a) * 0.03, s * 0.942),
          V(x + Math.cos(a) * 0.21, 0.335 + Math.sin(a) * 0.21, s * 0.932),
          0.014,
          0.011,
          6,
        );
      }
      b.add('metal', new THREE.SphereGeometry(0.036, 12, 8).scale(1, 1, 0.5).translate(x, 0.335, s * 0.948), '#aeb7bc');
    }
  // Lights, mirrors, door seams, handles, splitter
  for (const s of [-1, 1]) {
    b.add(
      'bulb',
      new THREE.SphereGeometry(1, 16, 10)
        .scale(0.13, 0.034, 0.15)
        .rotateY(s * -0.55)
        .rotateZ(-0.36)
        .translate(1.87, 0.655, s * 0.56),
      '#fff',
    );
    b.add(
      'paint',
      new THREE.SphereGeometry(1, 14, 10).scale(0.06, 0.045, 0.085).translate(0.52, 0.98, s * 0.93),
      '#fff',
    );
    for (const x of [0.62, -0.52]) {
      const w = at(W, x);
      b.add(
        'dark',
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            V(x, 0.33, s * w * 0.972),
            V(x, 0.5, s * (w + 0.002)),
            V(x, 0.7, s * w * 0.99),
            V(x - 0.02, 0.88, s * w * 0.925),
          ]),
          12,
          0.0055,
          5,
        ),
        '#15191d',
      );
    }
    b.add('metal', new THREE.BoxGeometry(0.15, 0.018, 0.02).translate(-0.38, 0.74, s * 0.872), '#c8cfd3');
  }
  b.add('enamel', new THREE.BoxGeometry(0.03, 0.045, 1.28).translate(-2.105, 0.79, 0), '#a93226');
  b.box('dark', '#15191d', 0.2, 0.025, 1.35, 2.02, 0.19, 0);
  b.add('paint', new THREE.BoxGeometry(0.3, 0.022, 1.5).rotateZ(-0.12).translate(-1.95, 1.1, 0), '#fff');
  for (const s of [-0.55, 0.55]) b.box('dark', '#1a1f24', 0.12, 0.17, 0.03, -1.92, 0.93, s);
}

/** Apex Garage: ten colours for ten cars */
export function garage(mats: Mats): Shop {
  const { b, group, put } = start(-51.95),
    d = 5.6,
    r = rng(8),
    paint = mats.paint as THREE.MeshStandardMaterial;
  shell(b, 1.25, 9.15, d, '#6f72a0', '#a3a6a8', 3.4);
  for (let i = 0; i < 15; i++)
    b.box('enamel', i % 2 ? '#f0efe9' : '#20262e', 0.52, 0.01, 0.26, 1.55 + i * 0.52, 0.14, -0.42);
  for (let i = 0; i < 15; i++)
    b.box('enamel', i % 2 ? '#20262e' : '#f0efe9', 0.52, 0.01, 0.26, 1.55 + i * 0.52, 0.14, -0.68);
  // Rims on the back wall, a tool chest, tyres, a jack
  const rim = (x: number, y: number, n: number, hex: string) => {
    const z = -d + 0.17;
    b.add('metal', new THREE.TorusGeometry(0.29, 0.035, 8, 30).translate(x, y, z), hex);
    b.add(
      'dark',
      new THREE.CylinderGeometry(0.28, 0.28, 0.05, 26).rotateX(Math.PI / 2).translate(x, y, z - 0.03),
      '#20262e',
    );
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283;
      b.rod('metal', hex, V(x, y, z + 0.03), V(x + Math.cos(a) * 0.28, y + Math.sin(a) * 0.28, z), 0.026, 0.017, 6);
    }
    b.add('metal', new THREE.SphereGeometry(0.05, 12, 8).translate(x, y, z + 0.03), '#8d979c');
  };
  rim(2.2, 2.3, 5, '#d5dbde');
  rim(3.1, 2.3, 7, '#c9b27a');
  rim(4, 2.3, 10, '#aeb7bc');
  rim(4.9, 2.3, 6, '#d5dbde');
  b.box('enamel', '#8a3a34', 1.5, 0.95, 0.55, 6.9, 0.25, -d + 0.5);
  for (let i = 0; i < 5; i++)
    for (const s of [-0.37, 0.37]) {
      b.box('enamel', '#9c463f', 0.69, 0.15, 0.02, 6.9 + s, 0.3 + i * 0.176, -d + 0.79);
      b.box('metal', '#d0d6d9', 0.44, 0.018, 0.03, 6.9 + s, 0.41 + i * 0.176, -d + 0.81);
    }
  b.box('metal', '#aeb7bc', 1.56, 0.03, 0.6, 6.9, 1.2, -d + 0.5);
  b.box('wood', '#c8c2ae', 1.9, 1, 0.04, 7.4, 1.6, -d + 0.08);
  for (let i = 0; i < 10; i++) {
    const l = 0.22 + r() * 0.3,
      x = 6.62 + i * 0.17;
    b.rod('metal', '#c2c9cd', V(x, 2.45 - l, -d + 0.13), V(x, 2.45, -d + 0.13), 0.011);
    b.box('metal', '#c2c9cd', 0.05, 0.05, 0.02, x, 2.43, -d + 0.13);
  }
  for (const [x, z, n] of [
    [1.72, -4.9, 4],
    [8.6, -4.6, 3],
  ])
    for (let i = 0; i < n; i++)
      b.add(
        'rubber',
        new THREE.TorusGeometry(0.27, 0.11, 10, 30)
          .rotateX(Math.PI / 2)
          .translate(x + r() * 0.05, 0.24 + i * 0.205, z + r() * 0.05),
        '#2b3034',
      );
  b.add('rubber', new THREE.TorusGeometry(0.27, 0.11, 10, 30).rotateY(0.9).translate(8.45, 0.5, -1.4), '#2b3034');
  // Strip lights
  for (const x of [3.4, 7]) {
    b.box('enamel', '#e8e8e2', 2.2, 0.06, 0.16, x, 3.22, -2.4);
    b.add(
      'bulb',
      new THREE.CylinderGeometry(0.028, 0.028, 2.1, 10).rotateZ(Math.PI / 2).translate(x, 3.18, -2.4),
      '#fff',
    );
  }
  b.build(mats, group);
  put(flat(board('Mind the paint', 700, 180, '#f0efe9', '#3c3f78', '#3c3f78'), 1.3, 0.33), 3.55, 1.55, -d + 0.09);
  const body = new THREE.Group(),
    c = new Bag();
  car(c);
  c.build(mats, body);
  const stand = new THREE.Group();
  {
    const s = new Bag();
    s.turn(
      'enamel',
      '#5a616b',
      [
        [0.001, 0.11],
        [2.28, 0.11],
        [2.34, 0.08],
        [2.34, 0],
        [0.001, 0],
      ],
      0,
      0,
      0,
      60,
    );
    s.add('metal', new THREE.TorusGeometry(2.31, 0.014, 6, 80).rotateX(Math.PI / 2).translate(0, 0.105, 0), '#cdd4d8');
    s.build(mats, stand);
  }
  body.position.y = 0.11;
  stand.add(body);
  const turn = new THREE.Group();
  turn.add(stand);
  put(turn, 5.15, 0.13, -2.72);
  const COLOURS = [
    '#2458b8',
    '#1f7a6e',
    '#c9ccd0',
    '#8a2f2a',
    '#20242b',
    '#e4e0d4',
    '#3c3f78',
    '#5b8a3a',
    '#a7b8c8',
    '#6b3f63',
  ].map((x) => new THREE.Color(x));
  let n = 0,
    spin = 0;
  paint.color.copy(COLOURS[0]);
  stand.rotation.y = -0.75;
  return {
    group,
    z: -57.15,
    bulb: V(4.6, 2.75, -1.5).applyMatrix4(onStreet(-51.95)),
    step(_t, dt) {
      spin = Math.max(0, spin - dt * 0.8);
      stand.rotation.y += dt * (0.13 + spin * 1.5);
      paint.color.lerp(COLOURS[n], Math.min(1, dt * 4));
    },
    tap() {
      n = (n + 1) % COLOURS.length;
      spin = 1;
    },
  };
}

/** Nonet: nine keys and a knob on the counter, old sets on the shelves behind */
export function electronics(mats: Mats, play: (key: number) => void): Shop {
  const { b, group, put } = start(-62.4),
    d = 3.4,
    r = rng(21);
  shell(b, 1.25, 7.35, 5.6, '#4c6f8f', '#8c9490', 3.1, 1);
  // A wall of shelves just behind the counter
  b.box('wood', '#5b4636', 5.9, 3.3, 0.06, 4.3, 0.1, -d);
  for (const y of [0.95, 1.62, 2.3]) b.box('wood', '#7a5f49', 5.7, 0.05, 0.62, 4.3, y, -d + 0.32);
  for (const x of [1.45, 3.35, 5.25, 7.15]) b.box('wood', '#7a5f49', 0.05, 2.4, 0.62, x, 0.6, -d + 0.32);
  const tv = (x: number, y: number, w: number, hex: string) => {
    const h = w * 0.78,
      z = -d + 0.36;
    b.box('enamel', hex, w, h, 0.4, x, y, z);
    b.add(
      'screen',
      new THREE.SphereGeometry(1, 18, 12, 0, 6.2832, 0, Math.PI / 2)
        .rotateX(Math.PI / 2)
        .scale(w * 0.34, h * 0.38, 0.05)
        .translate(x - w * 0.1, y + h * 0.52, z + 0.2),
      '#fff',
      0,
      w * 0.7,
    );
    for (const k of [0.3, 0.55])
      b.add(
        'metal',
        new THREE.CylinderGeometry(w * 0.045, w * 0.05, 0.03, 14)
          .rotateX(Math.PI / 2)
          .translate(x + w * 0.38, y + h * (1 - k), z + 0.21),
        '#cdbf9a',
      );
    for (let i = 0; i < 4; i++)
      b.box('dark', '#20262b', w * 0.12, 0.008, 0.01, x + w * 0.38, y + h * 0.12 + i * 0.022, z + 0.202);
  };
  const radio = (x: number, y: number, w: number, hex: string) => {
    const h = w * 0.55,
      z = -d + 0.38;
    b.box('wood', hex, w, h, 0.26, x, y, z);
    b.add(
      'dark',
      new THREE.CylinderGeometry(h * 0.36, h * 0.36, 0.02, 24)
        .rotateX(Math.PI / 2)
        .translate(x - w * 0.24, y + h / 2, z + 0.135),
      '#2c3338',
    );
    for (let i = 0; i < 6; i++)
      b.add(
        'metal',
        new THREE.TorusGeometry(h * (0.06 + i * 0.055), 0.003, 5, 22).translate(x - w * 0.24, y + h / 2, z + 0.147),
        '#8b949a',
      );
    b.box('bulb', '#fff', w * 0.38, h * 0.2, 0.01, x + w * 0.2, y + h * 0.58, z + 0.135);
    for (const k of [0.1, 0.3])
      b.add(
        'metal',
        new THREE.CylinderGeometry(h * 0.09, h * 0.1, 0.035, 14)
          .rotateX(Math.PI / 2)
          .translate(x + w * k, y + h * 0.24, z + 0.145),
        '#d9c07a',
      );
    b.rod('metal', '#b9c0c4', V(x + w * 0.42, y + h, z), V(x + w * 0.42 + 0.16, y + h + 0.34, z), 0.005);
  };
  const speaker = (x: number, y: number, w: number, h: number) => {
    const z = -d + 0.36;
    b.box('wood', '#3c2d24', w, h, 0.34, x, y, z);
    for (const [k, q] of [
      [0.3, 0.4],
      [0.76, 0.2],
    ]) {
      b.add(
        'dark',
        new THREE.CylinderGeometry(w * q * 0.98, w * q, 0.02, 24)
          .rotateX(Math.PI / 2)
          .translate(x, y + h * k, z + 0.175),
        '#1c2125',
      );
      b.add(
        'rubber',
        new THREE.ConeGeometry(w * q * 0.8, 0.05, 24, 1, true).rotateX(-Math.PI / 2).translate(x, y + h * k, z + 0.17),
        '#444c52',
      );
      b.add(
        'metal',
        new THREE.SphereGeometry(w * q * 0.26, 12, 8).scale(1, 1, 0.5).translate(x, y + h * k, z + 0.17),
        '#8b949a',
      );
    }
  };
  tv(2, 1, 0.68, '#d8cfae');
  tv(2.95, 1, 0.56, '#7d2f2b');
  tv(4.3, 1.67, 0.74, '#4b8f9a');
  tv(6.6, 1, 0.7, '#e8e6de');
  radio(2.05, 1.67, 0.8, '#8a5a3a');
  radio(6, 1.67, 0.86, '#6f4630');
  radio(4.75, 1, 0.68, '#4a6a5c');
  radio(3.75, 1, 0.6, '#8a5a3a');
  radio(3, 2.35, 0.62, '#4a6a5c');
  speaker(2.95, 1.67, 0.42, 0.58);
  speaker(5.6, 1, 0.42, 0.58);
  speaker(6.85, 1.67, 0.38, 0.56);
  tv(6.1, 2.35, 0.6, '#d8cfae');
  speaker(4.3, 2.35, 0.44, 0.5);
  radio(1.95, 2.35, 0.66, '#7d2f2b');
  radio(5.2, 2.35, 0.6, '#d8cfae');
  for (let i = 0; i < 6; i++)
    b.box(
      'enamel',
      ['#d8cfae', '#8fb3c4', '#e8e6de'][Math.floor(r() * 3)],
      0.42,
      0.24,
      0.3,
      1.8 + i * 0.95,
      0.62,
      -d + 0.34,
    );
  // The counter in the window, and the pad's plinth
  b.box('wood', '#3f5f80', 5.6, 0.85, 0.9, 4.3, 0.1, -0.85);
  b.box('wood', '#8a6a4c', 5.7, 0.07, 1.05, 4.3, 0.95, -0.85);
  b.box('cloth', '#27479a', 1.9, 0.012, 0.9, 4.35, 1.02, -0.86);
  for (const [x, hex] of [
    [2, '#c9ccd0'],
    [2.35, '#2b3238'],
  ] as const) {
    b.add('enamel', new THREE.BoxGeometry(0.24, 0.05, 0.24).translate(x, 1.05, -0.72), hex);
    for (let i = 0; i < 4; i++)
      b.add(
        'enamel',
        new THREE.BoxGeometry(0.08, 0.035, 0.08).translate(x - 0.05 + (i % 2) * 0.1, 1.09, -0.77 + (i >> 1) * 0.1),
        i === 1 ? '#1f7a6e' : '#f0efe9',
      );
  }
  const coil = new THREE.CatmullRomCurve3(
    Array.from({ length: 60 }, (_, i) =>
      V(6.1 + i * 0.012, 1.06 + Math.sin(i * 0.9) * 0.025, -0.75 + Math.cos(i * 0.9) * 0.025),
    ),
  );
  b.add('rubber', new THREE.TubeGeometry(coil, 140, 0.006, 5), '#27479a');
  lampshade(b, 4.35, -1.15, '#f0efe9', 2.5);
  b.build(mats, group);
  // The macro pad, a few times life size and tilted to be seen
  const pad = new THREE.Group(),
    pb = new Bag(),
    rounded = (w: number, h: number, dd: number, rad: number, hex: string, y: number, mat = 'enamel', x = 0, z = 0) => {
      const s = new THREE.Shape(),
        a = w / 2 - rad,
        c = dd / 2 - rad;
      s.absarc(a, c, rad, 0, Math.PI / 2);
      s.absarc(-a, c, rad, Math.PI / 2, Math.PI);
      s.absarc(-a, -c, rad, Math.PI, Math.PI * 1.5);
      s.absarc(a, -c, rad, Math.PI * 1.5, Math.PI * 2);
      const g = new THREE.ExtrudeGeometry(s, {
        depth: h,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.012,
        bevelSegments: 3,
        curveSegments: 6,
      })
        .rotateX(-Math.PI / 2)
        .translate(x, y, z);
      pb.add(mat, g, hex);
    };
  rounded(1.06, 0.1, 0.86, 0.09, '#eeece6', 0);
  rounded(0.74, 0.006, 0.74, 0.05, '#cfd4d6', 0.115, 'enamel', -0.12);
  pb.turn(
    'metal',
    '#c4ccd0',
    [
      [0.001, 0.13],
      [0.085, 0.13],
      [0.095, 0.12],
      [0.095, 0],
      [0.001, 0],
    ],
    0.4,
    0.12,
    -0.27,
    40,
  );
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 6.283;
    pb.rod(
      'metal',
      '#9aa3a8',
      V(0.4 + Math.cos(a) * 0.097, 0.13, -0.27 + Math.sin(a) * 0.097),
      V(0.4 + Math.cos(a) * 0.097, 0.235, -0.27 + Math.sin(a) * 0.097),
      0.004,
      0.004,
      4,
    );
  }
  pb.add('bulb', new THREE.BoxGeometry(0.02, 0.006, 0.3).translate(0.4, 0.125, 0.16), '#fff');
  pb.build(mats, pad);
  {
    const kb = new Bag(),
      hold = new THREE.Group();
    pb.place = new THREE.Matrix4();
    const s = new THREE.Shape(),
      a = 0.072,
      rad = 0.025;
    s.absarc(a, a, rad, 0, Math.PI / 2);
    s.absarc(-a, a, rad, Math.PI / 2, Math.PI);
    s.absarc(-a, -a, rad, Math.PI, Math.PI * 1.5);
    s.absarc(a, -a, rad, Math.PI * 1.5, Math.PI * 2);
    kb.add(
      'enamel',
      new THREE.ExtrudeGeometry(s, {
        depth: 0.05,
        bevelEnabled: true,
        bevelSize: 0.014,
        bevelThickness: 0.018,
        bevelSegments: 4,
        curveSegments: 6,
      }).rotateX(-Math.PI / 2),
      '#fff',
    );
    kb.build(mats, hold);
    const src = hold.children[0] as THREE.Mesh;
    const keys = new THREE.InstancedMesh(
      src.geometry,
      new THREE.MeshStandardMaterial({ roughness: 0.4, envMapIntensity: 1.1 }),
      9,
    );
    keys.castShadow = true;
    keys.receiveShadow = true;
    keys.frustumCulled = false;
    keys.name = 'keys';
    pad.add(keys);
  }
  const keys = pad.getObjectByName('keys') as THREE.InstancedMesh,
    down = new Float32Array(9),
    idle = ['#f4f2ea', '#f4f2ea', '#8fb3c4', '#f4f2ea', '#f4f2ea', '#f4f2ea', '#27479a', '#f4f2ea', '#1f7a6e'].map(
      (x) => new THREE.Color(x),
    ),
    hot = new THREE.Color('#ffd98a').multiplyScalar(1.4),
    c = new THREE.Color();
  pad.scale.setScalar(1.22);
  pad.rotation.x = 0.52;
  const hold = new THREE.Group();
  hold.add(pad);
  put(hold, 4.35, 1.26, -0.86, 0);
  const TUNE = [0, 4, 8, 4, 2, 4, 6, 3];
  let beat = 0,
    wait = 0,
    quick = 0;
  const press = (i: number) => {
    down[i] = 1;
    play(i);
  };
  return {
    group,
    z: -66.75,
    bulb: V(4.35, 2.2, -0.3).applyMatrix4(onStreet(-62.4)),
    step(t, dt, near) {
      quick = Math.max(0, quick - dt);
      wait -= dt;
      if (wait <= 0) {
        wait = quick ? 0.13 : near ? 0.42 : 0.9;
        if (dt) press(quick ? beat % 9 : TUNE[beat % 8]);
        beat++;
      }
      for (let i = 0; i < 9; i++) {
        down[i] = Math.max(0, down[i] - dt * 3.2);
        keys.setMatrixAt(
          i,
          M.compose(
            V(-0.36 + (i % 3) * 0.24, 0.13 - Math.min(1, down[i] * 1.6) * 0.035, -0.24 + Math.floor(i / 3) * 0.24),
            Q.identity(),
            ONE,
          ),
        );
        keys.setColorAt(i, c.copy(idle[i]).lerp(hot, down[i] ** 2));
      }
      keys.instanceMatrix.needsUpdate = keys.instanceColor!.needsUpdate = true;
      (mats.screen as THREE.MeshStandardMaterial).emissiveIntensity =
        0.75 + Math.sin(t * 37) * 0.05 + Math.sin(t * 3.1) * 0.08;
    },
    tap() {
      quick = 1.4;
    },
  };
}

/** "They think you're the sun": a whole island in a shop window. The lantern over it follows the visitor's cursor */
export function island(mats: Mats): Shop & { sun: THREE.PointLight } {
  const { b, group, put } = start(-71.05),
    r = rng(30);
  shell(b, 1.25, 6.25, 5.6, '#1f2c4a', '#3a3f48', 3.1, 1);
  // Backdrop, window seat, mullions and drawn curtains
  b.box('wood', '#16213f', 4.9, 3.2, 0.05, 3.7, 0.2, -2.1);
  b.box('wood', '#5b4636', 3.9, 0.1, 1.9, 3.7, 0.9, -1.05);
  for (const s of [-1, 1]) {
    const g = new THREE.PlaneGeometry(0.62, 2.3, 30, 1),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 34) * 0.045);
    g.computeVertexNormals();
    b.add('cloth', g.translate(3.7 + s * 1.58, 2.05, -0.42), '#6e2a27');
  }
  b.rod('metal', '#c9b27a', V(1.7, 3.08, -0.42), V(5.7, 3.08, -0.42), 0.02);
  for (const s of [-1, 1]) b.box('wood', '#f0efe9', 0.1, 2.25, 0.12, 3.7 + s * 1.82, 0.93, -0.1);
  b.box('wood', '#f0efe9', 3.75, 0.09, 0.2, 3.7, 0.9, -0.06);
  // A tray of dark water with the island in it
  const cx = 3.7,
    cz = -1.02,
    y = 1;
  b.box('dark', '#0c1c33', 2.7, 0.05, 1.45, cx, y, cz);
  for (const [w, dd, ox, oz] of [
    [2.8, 0.06, 0, 0.75],
    [2.8, 0.06, 0, -0.75],
    [0.06, 1.5, 1.38, 0],
    [0.06, 1.5, -1.38, 0],
  ])
    b.box('wood', '#3f2f24', w, 0.12, dd, cx + ox, y - 0.02, cz + oz);
  const height = (u: number, v: number) => {
    const q = Math.hypot(u / 1.02, v / 0.52),
      hill = Math.exp(-((u - 0.28) ** 2 * 5 + (v + 0.1) ** 2 * 16)) * 0.3;
    return (1 - q ** 3) * 0.1 + hill + Math.sin(u * 13) * Math.cos(v * 17) * 0.008 + (q > 0.86 ? -(q - 0.86) * 0.5 : 0);
  };
  {
    const rings = 22,
      seg = 72,
      pos: number[] = [],
      idx: number[] = [],
      col: number[] = [],
      grass = new THREE.Color('#44633a'),
      sand = new THREE.Color('#b8a578'),
      rock = new THREE.Color('#7a7368'),
      k = new THREE.Color();
    for (let i = 0; i <= rings; i++)
      for (let j = 0; j < seg; j++) {
        const a = (j / seg) * 6.283,
          q = (i / rings) * (1 + 0.1 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7)),
          u = Math.cos(a) * q * 1.06,
          v = Math.sin(a) * q * 0.56,
          h = height(u, v);
        pos.push(cx + u, y + 0.05 + h, cz + v);
        k.copy(grass)
          .lerp(rock, Math.max(0, Math.min(1, (h - 0.2) * 5)))
          .lerp(sand, Math.max(0, Math.min(1, (q - 0.8) * 7)))
          .multiplyScalar(0.85 + r() * 0.25);
        col.push(k.r, k.g, k.b);
        if (i < rings) {
          const o = i * seg + j,
            o2 = i * seg + ((j + 1) % seg);
          idx.push(o, o2, o + seg, o2, o2 + seg, o + seg);
        }
      }
    const m = new THREE.BufferGeometry();
    m.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    m.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    m.setIndex(idx);
    m.computeVertexNormals();
    b.add('sand', m, '#fff');
  }
  const spots: [number, number][] = [];
  while (spots.length < 26) {
    const u = r() * 1.7 - 0.85,
      v = r() * 0.8 - 0.4;
    if (
      Math.hypot(u / 1.02, v / 0.52) < 0.78 &&
      height(u, v) < 0.24 &&
      spots.every(([a, c]) => Math.hypot(a - u, c - v) > 0.125)
    )
      spots.push([u, v]);
  }
  spots.forEach(([u, v], i) => {
    const h = height(u, v),
      a = r() * 0.8 - 0.4,
      tall = i % 7 === 3,
      w = 0.062 + r() * 0.03,
      hh = tall ? 0.15 : 0.055 + r() * 0.03,
      gx = cx + u,
      gy = y + 0.05 + h - 0.012,
      gz = cz + v;
    b.add(
      'plaster',
      new THREE.BoxGeometry(w, hh, w * 0.85)
        .translate(0, hh / 2, 0)
        .rotateY(a)
        .translate(gx, gy, gz),
      '#efe9da',
    );
    b.add(
      'clay',
      new THREE.ConeGeometry(w * 0.86, tall ? 0.09 : 0.05, 4, 1)
        .rotateY(Math.PI / 4)
        .scale(1, 1, 0.9)
        .translate(0, hh + (tall ? 0.045 : 0.025), 0)
        .rotateY(a)
        .translate(gx, gy, gz),
      i % 3 ? '#8a3a2b' : '#6f2f25',
    );
    b.add(
      'bulb',
      new THREE.BoxGeometry(w * 0.28, hh * 0.36, 0.004)
        .translate(w * 0.12, hh * 0.5, w * 0.43)
        .rotateY(a)
        .translate(gx, gy, gz),
      '#fff',
    );
  });
  for (let i = 0; i < 46; i++) {
    const u = r() * 1.8 - 0.9,
      v = r() * 0.9 - 0.45,
      h = height(u, v);
    if (Math.hypot(u / 1.02, v / 0.52) < 0.84 && h > 0.05 && spots.every(([a, c]) => Math.hypot(a - u, c - v) > 0.07)) {
      const s = 0.03 + r() * 0.025;
      b.add(
        'leaf',
        new THREE.ConeGeometry(s, s * 3, 7).translate(cx + u, y + 0.05 + h + s * 1.4, cz + v),
        ['#2f5936', '#3f6b3a', '#476b34'][i % 3],
      );
    }
  }
  // On the hill: a ring of stones round a golden ball. They really do worship you
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.283,
      u = 0.28 + Math.cos(a) * 0.11,
      v = -0.1 + Math.sin(a) * 0.075;
    b.box('stone', '#b9b4a6', 0.018, 0.075, 0.014, cx + u, y + 0.03 + height(u, v), cz + v);
  }
  b.add('bulb', new THREE.SphereGeometry(0.034, 16, 12).translate(cx + 0.28, y + 0.42, cz - 0.1), '#fff');
  b.rod('stone', '#b9b4a6', V(cx + 0.28, y + 0.3, cz - 0.1), V(cx + 0.28, y + 0.4, cz - 0.1), 0.014);
  for (const [u, v, a] of [
    [-1.12, 0.42, 0.5],
    [0.98, 0.5, -0.4],
    [1.16, 0.05, 1],
  ]) {
    b.add(
      'hull',
      new THREE.SphereGeometry(0.05, 12, 6, 0, 6.2832, Math.PI / 2, Math.PI / 2)
        .scale(0.5, 0.5, 1.4)
        .rotateY(a)
        .translate(cx + u, y + 0.085, cz + v),
      '#f0efe9',
    );
    b.rod('wood', '#8f7a63', V(cx + u, y + 0.07, cz + v), V(cx + u, y + 0.2, cz + v), 0.003);
    b.add(
      'cloth',
      new THREE.PlaneGeometry(0.06, 0.09).rotateY(a).translate(cx + u + 0.03, y + 0.145, cz + v),
      '#f4f2ea',
    );
  }
  b.build(mats, group);
  // The lantern
  const lantern = new THREE.Group(),
    l = new Bag();
  l.rod('metal', '#c9b27a', V(0, 0.2, 0), V(0, 1.4, 0), 0.007);
  l.turn(
    'metal',
    '#c9b27a',
    [
      [0.001, 0.2],
      [0.03, 0.19],
      [0.05, 0.15],
      [0.115, 0.12],
      [0.12, 0.105],
      [0.001, 0.1],
    ],
    0,
    0,
    0,
    8,
  );
  l.turn(
    'metal',
    '#c9b27a',
    [
      [0.001, -0.14],
      [0.09, -0.14],
      [0.105, -0.115],
      [0.105, -0.1],
      [0.001, -0.1],
    ],
    0,
    0,
    0,
    8,
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.283 + 0.39;
    l.rod(
      'metal',
      '#c9b27a',
      V(Math.cos(a) * 0.1, -0.11, Math.sin(a) * 0.1),
      V(Math.cos(a) * 0.108, 0.11, Math.sin(a) * 0.108),
      0.006,
      0.006,
      5,
    );
  }
  l.build(mats, lantern);
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 20, 14).scale(1, 1.25, 1),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd88f').multiplyScalar(2.2) }),
  );
  lantern.add(flame);
  const sun = new THREE.PointLight('#ffc778', 5, 4.5, 1.6);
  lantern.add(sun);
  sun.position.y = -0.05;
  const rail = new THREE.Group();
  rail.add(lantern);
  put(rail, cx, 1.98, cz + 0.12);
  let x = -0.35,
    flash = 0;
  return {
    group,
    sun,
    z: -74.75,
    bulb: V(3.7, 2.7, 0.9).applyMatrix4(onStreet(-71.05)),
    step(t, dt, near, px) {
      flash = Math.max(0, flash - dt);
      const to = near && px ? px * 1.05 : Math.sin(t * 0.35) * 0.8;
      x += (to - x) * (dt ? Math.min(1, dt * 2.6) : 1);
      lantern.position.x = x;
      lantern.position.y = Math.sin(t * 0.9) * 0.015;
      lantern.rotation.z = Math.sin(t * 1.3) * 0.03 + (to - x) * 0.18;
      sun.intensity = 5.2 + Math.sin(t * 11) * 0.16 + Math.sin(t * 7.3) * 0.18 + flash * 9;
    },
    tap() {
      flash = 1;
    },
  };
}

/** The chai stall on the sea side. It pours a glass for each stop on the walk, and one more whenever you ask */
export function chai(mats: Mats) {
  const group = new THREE.Group(),
    b = new Bag(),
    hex = '#2f6f7c',
    at = new THREE.Matrix4().makeRotationY(-Math.PI / 2 - 0.12).setPosition(4.9, 0.14, -43.4);
  b.place = at;
  // Counter with painted panels, posts and a tin roof
  b.box('wood', hex, 2.2, 0.86, 0.85, 0, 0.06, 0);
  for (let i = 0; i < 4; i++) {
    b.box('wood', '#e8e2cf', 0.44, 0.6, 0.02, -0.78 + i * 0.52, 0.18, 0.43);
    b.add(
      'enamel',
      new THREE.CircleGeometry(0.13, 20).translate(-0.78 + i * 0.52, 0.48, 0.443),
      i % 2 ? '#a93226' : '#27479a',
    );
  }
  b.box('metal', '#c2c9cd', 2.36, 0.045, 1, 0, 0.92, 0);
  for (const x of [-1.05, 1.05])
    for (const z of [-0.42, 0.42]) b.rod('wood', '#6f5a46', V(x, 0.9, z), V(x, 2.42 + z * -0.3, z), 0.03);
  for (let i = 0; i < 20; i++)
    b.add(
      'metal',
      new THREE.CylinderGeometry(0.07, 0.07, 1.65, 6, 1, true)
        .scale(1, 1, 0.45)
        .rotateX(Math.PI / 2 + 0.3)
        .translate(-1.24 + i * 0.13, 2.47, 0.1),
      i % 2 ? '#a7aeb0' : '#8f989b',
    );
  for (let i = 0; i < 9; i++)
    b.add(
      'cloth',
      new THREE.CircleGeometry(0.14, 8, Math.PI, Math.PI).translate(-1.12 + i * 0.28, 2.24, 0.88),
      i % 2 ? '#f4f3ee' : hex,
    );
  b.box('wood', '#6f5a46', 2.6, 0.05, 0.03, 0, 2.23, 0.87);
  // Stove, kettle, jars of biscuits
  b.box('metal', '#6d767b', 0.6, 0.12, 0.5, -0.62, 0.965, -0.08);
  b.turn(
    'metal',
    '#c9a878',
    [
      [0.001, 0],
      [0.16, 0],
      [0.19, 0.05],
      [0.18, 0.14],
      [0.12, 0.22],
      [0.07, 0.24],
      [0.07, 0.26],
      [0.02, 0.28],
      [0.02, 0.31],
      [0.001, 0.32],
    ],
    -0.62,
    1.09,
    -0.08,
    26,
  );
  b.rod('metal', '#c9a878', V(-0.46, 1.18, -0.08), V(-0.31, 1.34, -0.08), 0.028, 0.014);
  b.add('metal', new THREE.TorusGeometry(0.14, 0.011, 6, 20, Math.PI).translate(-0.62, 1.34, -0.08), '#8a6f4c');
  b.turn(
    'metal',
    '#c2c9cd',
    [
      [0.001, 0],
      [0.13, 0],
      [0.14, 0.14],
      [0.15, 0.15],
      [0.14, 0.15],
      [0.13, 0.02],
      [0.001, 0.02],
    ],
    -0.18,
    0.965,
    -0.2,
    22,
  );
  for (const [x, h] of [
    [0.42, 0.26],
    [0.66, 0.3],
    [0.9, 0.26],
  ]) {
    b.turn(
      'clear',
      '#dfeaf0',
      [
        [0.001, 0],
        [0.095, 0],
        [0.095, h],
        [0.07, h + 0.02],
      ],
      x,
      0.965,
      -0.25,
      18,
    );
    b.turn(
      'enamel',
      '#a93226',
      [
        [0.075, 0],
        [0.08, 0.03],
        [0.001, 0.035],
      ],
      x,
      0.985 + h,
      -0.25,
      18,
    );
    for (let i = 0; i < 9; i++)
      b.add(
        'clay',
        new THREE.CylinderGeometry(0.06, 0.06, 0.018, 12)
          .rotateZ(0.1)
          .translate(x + ((i * 7) % 3) * 0.006, 0.985 + i * 0.022, -0.25),
        i % 2 ? '#c79a5f' : '#a87843',
      );
  }
  for (const [x, z] of [
    [-0.55, 1.15],
    [0.55, 1.3],
  ]) {
    b.turn(
      'wood',
      '#7a5f49',
      [
        [0.001, 0.42],
        [0.17, 0.42],
        [0.17, 0.38],
        [0.001, 0.38],
      ],
      x,
      0,
      z,
      18,
    );
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094;
      b.rod(
        'wood',
        '#6f5a46',
        V(x + Math.cos(a) * 0.17, 0, z + Math.sin(a) * 0.17),
        V(x + Math.cos(a) * 0.1, 0.39, z + Math.sin(a) * 0.1),
        0.016,
      );
    }
  }
  b.rod('rubber', '#2b3238', V(0, 2.4, 0.1), V(0, 2.05, 0.1), 0.007);
  b.turn(
    'bulb',
    '#fff',
    [
      [0.001, 0.08],
      [0.03, 0.05],
      [0.055, -0.02],
      [0.03, -0.08],
      [0.001, -0.09],
    ],
    0,
    2,
    0.1,
    14,
  );
  b.build(mats, group);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.4, 0.04), [
    mats.iron,
    mats.iron,
    mats.iron,
    mats.iron,
    new THREE.MeshStandardMaterial({ map: board('Chai', 600, 160, '#a93226', '#f4f2ea', '#f4f2ea'), roughness: 0.5 }),
    mats.iron,
  ]);
  sign.castShadow = true;
  sign.applyMatrix4(at.clone().multiply(new THREE.Matrix4().makeRotationX(-0.12).setPosition(0, 2.6, 0.86)));
  group.add(sign);
  // Glasses: a clear shell with tea that rises
  const N = 8,
    shellG = new THREE.LatheGeometry(
      [
        [0.028, 0],
        [0.036, 0.09],
        [0.034, 0.09],
        [0.026, 0.006],
      ].map(([a, y]) => new THREE.Vector2(a, y)),
      12,
    ),
    tea = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.0325, 0.026, 1, 12).translate(0, 0.5, 0),
      new THREE.MeshStandardMaterial({ color: '#a8683a', roughness: 0.25 }),
      N,
    ),
    cups = new THREE.InstancedMesh(
      shellG,
      new THREE.MeshStandardMaterial({
        color: '#dfeaf0',
        roughness: 0.05,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
        envMapIntensity: 2,
      }),
      N,
    ),
    fill = new Float32Array(N),
    spot = (i: number) => V(-0.06 + (i % 4) * 0.13, 0.965, 0.14 + Math.floor(i / 4) * 0.13);
  for (const m of [tea, cups]) {
    m.frustumCulled = false;
    group.add(m);
  }
  for (let i = 0; i < N; i++) cups.setMatrixAt(i, M.makeTranslation(spot(i)).premultiply(at));
  // Steam
  const steam = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.16, 0.16),
    new THREE.MeshBasicMaterial({
      map: painted(64, 64, (g) => {
        const q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        q.addColorStop(0, 'rgba(255,255,255,.5)');
        q.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = q;
        g.fillRect(0, 0, 64, 64);
      }),
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
    9,
  );
  steam.frustumCulled = false;
  group.add(steam);
  let extra = 0;
  const spout = V(-0.3, 1.38, -0.08).applyMatrix4(at);
  return {
    group,
    hit: V(0, 1.2, 0).applyMatrix4(at),
    pour: () => ++extra,
    step(t: number, dt: number, stops: number, eye: THREE.Camera) {
      for (let i = 0; i < N; i++) {
        const want = i < stops + extra ? 1 : 0;
        fill[i] += (want - fill[i]) * (dt ? Math.min(1, dt * 1.8) : 1);
        tea.setMatrixAt(
          i,
          M.compose(spot(i).add(V(0, 0.008, 0)), Q.identity(), V(1, Math.max(0.0001, fill[i] * 0.072), 1)).premultiply(
            at,
          ),
        );
      }
      tea.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 9; i++) {
        const a = (t * 0.32 + i / 9) % 1;
        steam.setMatrixAt(
          i,
          M.compose(
            V(spout.x + Math.sin(t + i) * 0.05 * a, spout.y + a * 0.62, spout.z + a * 0.12),
            eye.quaternion,
            V(1, 1, 1).multiplyScalar(a < 0.02 ? 0.0001 : (0.35 + a * 1.5) * (1 - a * 0.7)),
          ),
        );
      }
      steam.instanceMatrix.needsUpdate = true;
    },
  };
}
/** What old television sets show when nobody has tuned them */
export function televisions(mats: Mats) {
  const t = painted(128, 128, (g) => {
    ['#e9e6dd', '#c8b04a', '#4b9fae', '#4f8a52', '#8f4f8a', '#a93226', '#27479a', '#1a1e26'].forEach((c, i) => {
      g.fillStyle = c;
      g.fillRect(i * 16, 0, 16, 128);
    });
    g.fillStyle = 'rgba(0,0,0,.28)';
    for (let y = 0; y < 128; y += 4) g.fillRect(0, y, 128, 2);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  mats.screen = new THREE.MeshStandardMaterial({
    color: '#0c1114',
    roughness: 0.15,
    emissive: '#fff',
    emissiveMap: t,
    emissiveIntensity: 0.8,
  });
}
