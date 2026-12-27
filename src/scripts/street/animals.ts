import * as THREE from 'three';
import { Bag, V } from './build';

export type Path = [number, number, number, number, number][];
/** A soft tube with a different width and height at every point: enough to model an animal without a model file */
export function limb(b: Bag, hex: string, path: Path, seg = 14, back = '') {
  const c = new THREE.CatmullRomCurve3(path.map(([x, y, z]) => V(x, y, z))),
    n = path.length * 5,
    pos: number[] = [],
    idx: number[] = [],
    up = V(0, 1, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      p = c.getPoint(t),
      d = c.getTangent(t),
      side = d.clone().cross(up).normalize(),
      top = side.clone().cross(d).normalize(),
      k = t * (path.length - 1),
      a = path[Math.floor(k)],
      q = path[Math.min(path.length - 1, Math.floor(k) + 1)],
      f = k % 1,
      s = f * f * (3 - 2 * f),
      cap =
        Math.sqrt(Math.max(0.0004, 1 - Math.max(0, 1 - i / 2.5) ** 2)) *
        Math.sqrt(Math.max(0.0004, 1 - Math.max(0, 1 - (n - i) / 2.5) ** 2)),
      w = (a[3] + (q[3] - a[3]) * s) * cap,
      h = (a[4] + (q[4] - a[4]) * s) * cap;
    for (let j = 0; j < seg; j++) {
      const r = (j / seg) * 6.2832,
        v = p
          .clone()
          .addScaledVector(side, Math.cos(r) * w)
          .addScaledVector(top, Math.sin(r) * h);
      pos.push(v.x, v.y, v.z);
      if (i < n) {
        const o = i * seg + j,
          o2 = i * seg + ((j + 1) % seg);
        idx.push(o, o2, o + seg, o2, o2 + seg, o + seg);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // Fur: darker along the back, paler underneath, uneven all over
  if (back) {
    const n = g.attributes.normal,
      a = new THREE.Color(hex),
      d = new THREE.Color(back),
      col: number[] = [],
      c = new THREE.Color();
    for (let i = 0; i < n.count; i++) {
      const x = pos[i * 3],
        y = pos[i * 3 + 1],
        z = pos[i * 3 + 2],
        m = Math.sin(x * 90 + z * 40) * Math.sin(z * 110 - x * 30 + y * 70);
      c.copy(a)
        .lerp(d, Math.min(1, Math.max(0, -n.getY(i) * 0.85 + 0.12 + m * 0.2)))
        .multiplyScalar(0.94 + m * 0.1);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  }
  b.add('cloth', g, hex);
}

/** A dog or cat sitting up, facing +x. The head is its own group, so it can turn */
export function sitter(
  mats: Record<string, THREE.Material>,
  kind: 'cat' | 'dog',
  fur: string,
  back: string,
  pale: string,
) {
  const g = new THREE.Group(),
    b = new Bag(),
    head = new THREE.Group(),
    h = new Bag(),
    tail = new THREE.Group(),
    tb = new Bag(),
    dog = kind === 'dog';
  limb(
    b,
    fur,
    !dog
      ? [
          [-0.105, 0.05, 0, 0.062, 0.05],
          [-0.08, 0.1, 0, 0.088, 0.085],
          [-0.04, 0.165, 0, 0.08, 0.082],
          [0.01, 0.225, 0, 0.066, 0.068],
          [0.04, 0.268, 0, 0.054, 0.054],
          [0.055, 0.3, 0, 0.044, 0.044],
        ]
      : [
          [-0.1, 0.05, 0, 0.06, 0.05],
          [-0.075, 0.11, 0, 0.088, 0.085],
          [-0.03, 0.19, 0, 0.074, 0.078],
          [0.02, 0.275, 0, 0.056, 0.06],
          [0.045, 0.34, 0, 0.042, 0.043],
          [0.062, 0.385, 0, 0.036, 0.036],
        ],
    16,
    back,
  );
  limb(
    b,
    pale,
    !dog
      ? [
          [0.075, 0.27, 0, 0.026, 0.02],
          [0.078, 0.22, 0, 0.036, 0.022],
          [0.06, 0.16, 0, 0.034, 0.02],
          [0.035, 0.11, 0, 0.02, 0.012],
        ]
      : [
          [0.045, 0.32, 0, 0.026, 0.02],
          [0.062, 0.26, 0, 0.034, 0.022],
          [0.05, 0.19, 0, 0.034, 0.02],
          [0.03, 0.13, 0, 0.02, 0.012],
        ],
    10,
  );
  for (const s of [-1, 1]) {
    limb(
      b,
      fur,
      [
        [0.03, dog ? 0.22 : 0.19, s * 0.036, 0.024, 0.026],
        [0.062, 0.12, s * 0.037, 0.018, 0.018],
        [0.078, 0.03, s * 0.037, 0.016, 0.016],
      ],
      10,
      back,
    );
    limb(
      b,
      pale,
      [
        [0.066, 0.018, s * 0.037, 0.018, 0.016],
        [0.095, 0.014, s * 0.037, 0.021, 0.013],
        [0.118, 0.011, s * 0.037, 0.014, 0.009],
      ],
      10,
    );
    limb(
      b,
      fur,
      [
        [-0.1, 0.075, s * 0.058, 0.03, 0.045],
        [-0.05, 0.085, s * 0.07, 0.034, 0.062],
        [0.004, 0.06, s * 0.074, 0.026, 0.045],
        [0.03, 0.03, s * 0.074, 0.016, 0.02],
      ],
      12,
      back,
    );
    limb(
      b,
      pale,
      [
        [-0.02, 0.014, s * 0.082, 0.018, 0.012],
        [0.06, 0.013, s * 0.08, 0.019, 0.012],
        [0.085, 0.011, s * 0.079, 0.012, 0.008],
      ],
      8,
    );
  }
  const tp: Path = dog
    ? [
        [0, 0, 0, 0.022, 0.022],
        [-0.07, -0.006, 0.02, 0.019, 0.019],
        [-0.13, 0.02, 0.05, 0.015, 0.015],
        [-0.16, 0.06, 0.07, 0.007, 0.007],
      ]
    : [
        [0, 0, 0, 0.02, 0.02],
        [-0.06, -0.008, 0.04, 0.018, 0.018],
        [-0.05, -0.012, 0.12, 0.017, 0.017],
        [0.04, -0.012, 0.16, 0.016, 0.016],
        [0.12, -0.008, 0.15, 0.009, 0.009],
      ];
  limb(tb, fur, tp, 10, back);
  tail.position.set(-0.115, 0.035, 0);
  tb.build(mats, tail);
  // Head
  const m = dog ? 0.115 : 0.066;
  limb(
    h,
    fur,
    dog
      ? [
          [-0.062, 0.004, 0, 0.032, 0.034],
          [-0.03, 0.014, 0, 0.056, 0.055],
          [0.012, 0.012, 0, 0.056, 0.053],
          [0.045, -0.004, 0, 0.036, 0.034],
          [0.085, -0.014, 0, 0.026, 0.024],
          [m, -0.016, 0, 0.02, 0.018],
        ]
      : [
          [-0.056, 0, 0, 0.034, 0.034],
          [-0.024, 0.006, 0, 0.056, 0.05],
          [0.012, 0.004, 0, 0.056, 0.046],
          [0.04, -0.006, 0, 0.036, 0.032],
          [m, -0.012, 0, 0.02, 0.018],
        ],
    18,
    back,
  );
  limb(
    h,
    pale,
    [
      [0.02, -0.03, 0, 0.026, 0.014],
      [m - 0.012, -0.024, 0, 0.021, 0.014],
      [m + 0.004, -0.02, 0, 0.012, 0.01],
    ],
    10,
  );
  h.add(
    'rubber',
    new THREE.SphereGeometry(dog ? 0.0105 : 0.0062, 10, 8)
      .scale(0.8, 0.8, 1.2)
      .translate(m + 0.007, dog ? -0.004 : -0.006, 0),
    dog ? '#1c1715' : '#8a5a58',
  );
  for (const s of [-1, 1]) {
    if (dog)
      limb(
        h,
        back,
        [
          [-0.02, 0.05, s * 0.04, 0.02, 0.008],
          [-0.024, 0.042, s * 0.066, 0.026, 0.008],
          [-0.012, 0.004, s * 0.074, 0.024, 0.007],
          [0, -0.035, s * 0.07, 0.01, 0.005],
        ],
        8,
      );
    else {
      const c = new THREE.ConeGeometry(0.026, 0.056, 10, 1)
        .scale(0.6, 1, 1)
        .rotateX(s * 0.24)
        .translate(-0.014, 0.066, s * 0.034);
      h.add('cloth', c, back);
      h.add(
        'cloth',
        new THREE.ConeGeometry(0.017, 0.04, 8, 1)
          .scale(0.4, 1, 1)
          .rotateX(s * 0.24)
          .translate(-0.003, 0.062, s * 0.034),
        '#b89a92',
      );
    }
    const ex = dog ? 0.047 : 0.041,
      ey = dog ? 0.022 : 0.012,
      ez = s * (dog ? 0.03 : 0.028),
      er = dog ? 0.0085 : 0.0125;
    h.add('enamel', new THREE.SphereGeometry(er, 12, 10).translate(ex, ey, ez), dog ? '#2b1c12' : '#a9c258');
    if (!dog)
      h.add(
        'rubber',
        new THREE.SphereGeometry(er * 0.8, 10, 8).scale(0.5, 0.95, 0.42).translate(ex + er * 0.68, ey, ez + s * 0.002),
        '#0b0d0c',
      );
  }
  h.build(mats, head);
  head.position.set(0.07, dog ? 0.425 : 0.335, 0);
  if (!dog) head.scale.setScalar(1.12);
  b.build(mats, g);
  g.add(head, tail);
  return { g, head, tail };
}
