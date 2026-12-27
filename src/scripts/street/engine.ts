import * as THREE from 'three';
import { Bag, V } from './build';

/** A cutaway V8 on a stand. The cranks, rods and pistons follow the real slider-crank geometry, so nothing slips. */
const CRANK = 0.11,
  ROD = 0.33,
  BANK = Math.PI / 4,
  GAP = 0.25,
  THROWS = [0, Math.PI / 2, (3 * Math.PI) / 2, Math.PI];

export function engine(mats: Record<string, THREE.Material>) {
  const g = new THREE.Group(),
    b = new Bag(),
    steel = '#c2c1bc',
    dark = '#3c444b',
    enamel = '#1d7a6c';
  const bank = (s: number, d: number, x = 0) =>
    V(Math.sin(BANK) * d * s + Math.cos(BANK) * x * s, Math.cos(BANK) * d - Math.sin(BANK) * x, 0);
  const tilted = (mat: string, hex: string, s: number, w: number, h: number, l: number, d: number, x = 0, z = 0) => {
    const p = bank(s, d, x);
    b.add(mat, new THREE.BoxGeometry(w, h, l).rotateZ(-BANK * s).translate(p.x, p.y, z), hex);
  };
  for (const s of [-1, 1]) {
    tilted('metal', steel, s, 0.34, 0.05, 1.16, 0.62);
    tilted('metal', '#d0cfca', s, 0.33, 0.15, 1.14, 0.72);
    tilted('enamel', enamel, s, 0.29, 0.09, 1.08, 0.84);
    tilted('enamel', enamel, s, 0.23, 0.07, 1.04, 0.91);
    for (const x of [-0.07, 0, 0.07]) tilted('metal', '#dcdad4', s, 0.016, 0.02, 0.92, 0.952, x);
    tilted('metal', '#8d9296', s, 0.045, 0.4, 1.1, 0.41, -0.15); // the inner wall. The outer one is cut away to show the pistons
    for (let i = 0; i < 5; i++) tilted('metal', steel, s, 0.05, 0.36, 0.03, 0.42, 0.13, (i - 2) * GAP);
    for (let i = 0; i < 6; i++) {
      const p = bank(s, 0.945, 0);
      b.add(
        'metal',
        new THREE.CylinderGeometry(0.014, 0.014, 0.03, 8).rotateZ(-BANK * s).translate(p.x, p.y, (i - 2.5) * 0.19),
        '#d8dde0',
      );
    }
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * GAP + s * 0.02,
        p = bank(s, 0.42),
        liner = new THREE.CylinderGeometry(0.112, 0.112, 0.36, 20, 1, true).rotateZ(-BANK * s).translate(p.x, p.y, z);
      b.add('clear', liner, '#cfe3ee');
      // Exhaust: down and back into one collector, blued by heat near the head
      const a = bank(s, 0.7, 0.17),
        c = new THREE.CatmullRomCurve3([
          V(a.x, a.y, z),
          V(a.x + s * 0.13, a.y + 0.02, z),
          V(a.x + s * 0.23, a.y - 0.16, z - 0.04),
          V(a.x + s * 0.19, a.y - 0.42, -0.42 - i * 0.05),
          V(a.x + s * 0.12, a.y - 0.5, -0.72),
        ]),
        t = new THREE.TubeGeometry(c, 22, 0.032, 9),
        n = t.toNonIndexed(),
        pos = n.attributes.position,
        col = new Float32Array(pos.count * 3),
        hot = new THREE.Color('#5d6fa8'),
        straw = new THREE.Color('#b59a74'),
        cold = new THREE.Color('#9aa1a6'),
        m = new THREE.Color();
      for (let k = 0; k < pos.count; k++) {
        const u = Math.min(1, Math.hypot(pos.getX(k) - a.x, pos.getY(k) - a.y, pos.getZ(k) - z) / 0.75);
        m.copy(hot)
          .lerp(straw, Math.min(1, u * 2.2))
          .lerp(cold, Math.max(0, u * 1.8 - 0.8));
        col.set([m.r, m.g, m.b], k * 3);
      }
      n.setAttribute('color', new THREE.BufferAttribute(col, 3));
      b.add('metal', n, '#fff');
      const w = bank(s, 0.95, 0);
      b.add(
        'rubber',
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            V(w.x, w.y, z),
            V(w.x * 0.8, w.y + 0.12, z * 0.8),
            V(s * 0.1, 0.98, 0.42),
            V(0.03 * s, 0.86, 0.55),
          ]),
          16,
          0.011,
          5,
        ),
        '#2a4fb0',
      );
    }
    const e = bank(s, 0.7, 0.17);
    b.rod(
      'metal',
      '#8f979c',
      V(e.x + s * 0.12, e.y - 0.5, -0.7),
      V(e.x + s * 0.1, e.y - 0.55, -1.25),
      0.055,
      0.055,
      14,
    );
  }
  // Sump, timing cover, distributor, inlet trumpets
  b.add('metal', new THREE.BoxGeometry(0.4, 0.2, 1.08).translate(0, -0.3, 0), dark);
  b.add('metal', new THREE.BoxGeometry(0.3, 0.1, 0.5).translate(0, -0.43, 0.15), dark);
  b.add('metal', new THREE.CylinderGeometry(0.2, 0.24, 0.05, 24).rotateX(Math.PI / 2).translate(0, 0.02, 0.59), steel);
  b.add('metal', new THREE.BoxGeometry(0.2, 0.07, 1.0).translate(0, 0.56, 0), steel);
  b.turn(
    'rubber',
    '#22282d',
    [
      [0.001, 0.12],
      [0.05, 0.1],
      [0.06, 0.02],
      [0.05, -0.05],
      [0.03, -0.3],
    ],
    0,
    0.8,
    0.55,
    12,
  );
  for (let i = 0; i < 4; i++)
    for (const s of [-1, 1]) {
      const z = (i - 1.5) * GAP;
      b.add(
        'metal',
        new THREE.LatheGeometry(
          [
            [0.045, -0.3],
            [0.046, -0.02],
            [0.056, 0.05],
            [0.082, 0.09],
            [0.088, 0.086],
          ].map(([r, h]) => new THREE.Vector2(r, h)),
          16,
        )
          .rotateZ(-s * 0.16)
          .translate(s * 0.075, 0.86, z),
        '#d5dade',
      );
    }
  // Stand on castors
  const blue = '#27479a';
  for (const z of [-0.45, 0.45]) {
    b.rod('enamel', blue, V(-0.42, -0.95, z), V(-0.2, -0.32, z), 0.03);
    b.rod('enamel', blue, V(0.42, -0.95, z), V(0.2, -0.32, z), 0.03);
    b.rod('enamel', blue, V(-0.5, -0.95, z), V(0.5, -0.95, z), 0.032);
  }
  for (const x of [-0.46, 0.46]) {
    b.rod('enamel', blue, V(x, -0.95, -0.62), V(x, -0.95, 0.62), 0.032);
    for (const z of [-0.58, 0.58])
      b.add(
        'rubber',
        new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14).rotateZ(Math.PI / 2).translate(x, -1.04, z),
        '#262b2f',
      );
  }
  b.build(mats, g);

  // The parts that move
  const crank = new THREE.Group();
  g.add(crank);
  const c = new Bag();
  c.add('metal', new THREE.CylinderGeometry(0.05, 0.05, 1.3, 16).rotateX(Math.PI / 2), '#c5ccd1');
  THROWS.forEach((a, i) => {
    const z = (i - 1.5) * GAP,
      x = Math.sin(a) * CRANK,
      y = Math.cos(a) * CRANK;
    c.add('metal', new THREE.CylinderGeometry(0.04, 0.04, 0.13, 14).rotateX(Math.PI / 2).translate(x, y, z), '#d9dfe3');
    for (const d of [-0.075, 0.075]) {
      c.add(
        'metal',
        new THREE.CylinderGeometry(0.115, 0.115, 0.024, 20, 1, false, -a + Math.PI / 2, Math.PI)
          .rotateX(Math.PI / 2)
          .translate(-x * 0.35, -y * 0.35, z + d),
        '#8b949a',
      );
      c.add('metal', new THREE.BoxGeometry(0.09, 0.2, 0.024).rotateZ(-a).translate(x * 0.4, y * 0.4, z + d), '#8b949a');
    }
  });
  c.add(
    'metal',
    new THREE.CylinderGeometry(0.15, 0.15, 0.05, 28).rotateX(Math.PI / 2).translate(0, 0, 0.68),
    '#59636a',
  );
  for (let i = 0; i < 5; i++)
    c.add(
      'metal',
      new THREE.BoxGeometry(0.03, 0.12, 0.02).translate(0, 0.075, 0.71).rotateZ((i * 6.283) / 5),
      '#c5ccd1',
    );
  c.add(
    'metal',
    new THREE.CylinderGeometry(0.27, 0.27, 0.05, 40).rotateX(Math.PI / 2).translate(0, 0, -0.66),
    '#7d868c',
  );
  for (let i = 0; i < 40; i++)
    c.add(
      'metal',
      new THREE.BoxGeometry(0.018, 0.02, 0.05).translate(0, 0.275, -0.66).rotateZ((i * 6.283) / 40),
      '#7d868c',
    );
  c.build(mats, crank);
  const fan = new THREE.Group();
  fan.position.set(0, 0.42, 0.72);
  g.add(fan);
  const f = new Bag();
  for (let i = 0; i < 6; i++)
    f.add(
      'enamel',
      new THREE.BoxGeometry(0.08, 0.22, 0.012)
        .rotateY(0.5)
        .translate(0, 0.14, 0)
        .rotateZ((i * 6.283) / 6),
      '#e9ecec',
    );
  f.add('metal', new THREE.CylinderGeometry(0.06, 0.06, 0.07, 16).rotateX(Math.PI / 2), '#59636a');
  f.build(mats, fan);
  const belt = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        [
          V(-0.15, 0, 0.685),
          V(0, -0.15, 0.685),
          V(0.15, 0, 0.685),
          V(0.066, 0.42, 0.685),
          V(0, 0.488, 0.685),
          V(-0.066, 0.42, 0.685),
        ],
        true,
        'catmullrom',
        0.35,
      ),
      48,
      0.014,
      6,
      true,
    ),
    mats.belt,
  );
  g.add(belt);
  const pg = new THREE.CylinderGeometry(0.102, 0.102, 0.11, 20),
    rg = new THREE.BoxGeometry(0.045, 1, 0.03),
    white = (x: THREE.BufferGeometry) => {
      x.setAttribute(
        'color',
        new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count * 3).fill(0.75), 3),
      );
      x.setAttribute('cap', new THREE.Float32BufferAttribute(new Float32Array(x.attributes.position.count), 1));
      return x;
    };
  const pistons = new THREE.InstancedMesh(white(pg), mats.metal, 8),
    rods = new THREE.InstancedMesh(white(rg), mats.metal, 8);
  pistons.frustumCulled = rods.frustumCulled = false;
  g.add(pistons, rods);
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    Z = V(0, 0, 1);
  const set = (turn: number) => {
    crank.rotation.z = -turn;
    fan.rotation.z = -turn * 1.6;
    for (let i = 0; i < 8; i++) {
      const t = i >> 1,
        s = i % 2 ? 1 : -1,
        phi = BANK * s,
        a = THROWS[t] + turn,
        z = (t - 1.5) * GAP + s * 0.02,
        k = CRANK * Math.sin(a - phi),
        d = CRANK * Math.cos(a - phi) + Math.sqrt(ROD * ROD - k * k),
        px = Math.sin(phi) * d,
        py = Math.cos(phi) * d,
        cx = Math.sin(a) * CRANK,
        cy = Math.cos(a) * CRANK;
      pistons.setMatrixAt(i, M.compose(V(px, py, z), Q.setFromAxisAngle(Z, -phi), V(1, 1, 1)));
      rods.setMatrixAt(
        i,
        M.compose(
          V((px + cx) / 2, (py + cy) / 2, z),
          Q.setFromAxisAngle(Z, -Math.atan2(px - cx, py - cy)),
          V(1, ROD, 1),
        ),
      );
    }
    pistons.instanceMatrix.needsUpdate = rods.instanceMatrix.needsUpdate = true;
  };
  set(0.4);
  return { group: g, set };
}
