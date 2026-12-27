import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './surfaces';

export type Geo = THREE.BufferGeometry;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Collects parts by material, in metres, and joins each material into one mesh, so a whole street costs a handful of draw calls */
export class Bag {
  private parts = new Map<string, Geo[]>();
  /** Where the next parts go: set once per building */
  place = new THREE.Matrix4();
  add(mat: string, g: Geo, hex: string, cap = 0, tile = mat === 'plaster' ? 5.2 : 3, ownUv = false) {
    const n = g.index ? g.toNonIndexed() : g;
    n.applyMatrix4(this.place);
    const p = n.attributes.position,
      m = n.attributes.normal,
      count = p.count,
      c = new THREE.Color(hex),
      col = new Float32Array(count * 3),
      caps = new Float32Array(count).fill(cap);
    for (let i = 0; i < count; i++) col.set([c.r, c.g, c.b], i * 3);
    if (!ownUv) {
      const uv = new Float32Array(count * 2);
      for (let i = 0; i < count; i++) {
        const x = Math.abs(m.getX(i)),
          y = Math.abs(m.getY(i)),
          z = Math.abs(m.getZ(i));
        const [u, v] =
          y > x && y > z ? [p.getX(i), p.getZ(i)] : x > z ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)];
        uv[i * 2] = u / tile;
        uv[i * 2 + 1] = v / tile;
      }
      n.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    }
    if (!n.getAttribute('color')) n.setAttribute('color', new THREE.BufferAttribute(col, 3));
    n.setAttribute('cap', new THREE.BufferAttribute(caps, 1));
    for (const k of Object.keys(n.attributes))
      if (!['position', 'normal', 'uv', 'color', 'cap'].includes(k)) n.deleteAttribute(k);
    const list = this.parts.get(mat) ?? [];
    list.push(n);
    this.parts.set(mat, list);
  }
  /** A box standing on y */
  box(mat: string, hex: string, w: number, h: number, d: number, x: number, y: number, z: number, cap = 0) {
    this.add(mat, new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), hex, cap);
  }
  rod(mat: string, hex: string, a: THREE.Vector3, b: THREE.Vector3, r: number, r2 = r, seg = 8) {
    const d = b.clone().sub(a),
      g = new THREE.CylinderGeometry(r2, r, d.length(), seg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), d.normalize()));
    const m = a.clone().add(b).multiplyScalar(0.5);
    this.add(mat, g.translate(m.x, m.y, m.z), hex);
  }
  /** A shape spun around a post: balusters, pots, lamp heads */
  turn(mat: string, hex: string, profile: [number, number][], x: number, y: number, z: number, seg = 10) {
    this.add(
      mat,
      new THREE.LatheGeometry(
        profile.map(([r, h]) => new THREE.Vector2(r, h)),
        seg,
      ).translate(x, y, z),
      hex,
    );
  }
  build(mats: Record<string, THREE.Material>, to: THREE.Object3D, cast = true) {
    for (const [k, list] of this.parts) {
      const m = new THREE.Mesh(mergeGeometries(list)!, mats[k]);
      m.name = k;
      m.castShadow = cast && k !== 'glass';
      m.receiveShadow = true;
      to.add(m);
    }
    this.parts.clear();
  }
}

/* ---------- Houses. Local space: x runs along the street, y up, z out of the front wall ---------- */
export interface Opening {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'window' | 'shop' | 'open';
  arch?: boolean;
}
export interface House {
  z: number;
  len: number;
  h: number;
  wall: string;
  trim: string;
  wood: string;
  roof: 'tiles' | 'flat';
  holes: Opening[];
  balcony?: [number, number, number];
  awning?: [number, number, string];
  dado?: string;
}
export const FRONT = -4.6,
  DEPTH = 9;
export const onStreet = (z: number, x = FRONT) => new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(x, 0, z);

const outline = (o: Opening, grow = 0) => {
  const s = new THREE.Path(),
    l = o.x - o.w / 2 - grow,
    r = o.x + o.w / 2 + grow,
    b = o.y - (grow && o.y > 0.3 ? grow : 0),
    t = o.y + o.h + grow;
  s.moveTo(l, b);
  s.lineTo(r, b);
  if (o.arch) {
    const rise = o.w * 0.28;
    s.lineTo(r, t - rise);
    s.quadraticCurveTo(o.x + o.w * 0.3, t + rise * 0.12, o.x, t + rise * 0.12);
    s.quadraticCurveTo(o.x - o.w * 0.3, t + rise * 0.12, l, t - rise);
  } else {
    s.lineTo(r, t);
    s.lineTo(l, t);
  }
  s.lineTo(l, b);
  return s;
};
const slats = (
  b: Bag,
  hex: string,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  dir: 1 | -1,
  ajar: number,
) => {
  // One louvred leaf, hinged at x and swung open against the wall
  const parts: Geo[] = [],
    add = (bw: number, bh: number, bd: number, px: number, py: number, tilt = 0) =>
      parts.push(new THREE.BoxGeometry(bw, bh, bd).rotateX(tilt).translate(px, py, 0));
  add(0.07, h, 0.05, 0.035, h / 2);
  add(0.07, h, 0.05, w - 0.035, h / 2);
  for (const p of [0.05, h * 0.5, h - 0.05]) add(w, 0.1, 0.05, w / 2, p);
  for (let i = 1; i < h / 0.085; i++) {
    const p = i * 0.085;
    if (Math.abs(p - h / 2) > 0.09 && p > 0.12 && p < h - 0.12) add(w - 0.12, 0.012, 0.075, w / 2, p, 0.7);
  }
  for (const g of parts) {
    if (dir < 0) {
      g.scale(-1, 1, 1);
      flip(g);
    }
    g.rotateY(-dir * ajar).translate(x, y, z);
    b.add('wood', g, hex);
  }
};
const flip = (g: Geo) => {
  const i = g.index!;
  for (let k = 0; k < i.count; k += 3) {
    const a = i.getX(k);
    i.setX(k, i.getX(k + 1));
    i.setX(k + 1, a);
  }
};

/** Curved clay tiles in overlapping rows. Each tile has its own shade of baked earth */
export function tiles(b: Bag, x0: number, x1: number, eave: THREE.Vector2, ridge: THREE.Vector2, seed: number) {
  const r = rng(seed),
    pitch = 0.3,
    run = ridge.clone().sub(eave),
    l = run.length(),
    rows = Math.ceil(l / 0.4),
    cols = Math.round((x1 - x0) / pitch),
    up = new THREE.Vector2(-run.y, run.x).normalize();
  if (up.y < 0) up.negate();
  const pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    base = ['#9c5a44', '#8d4c39', '#a8674d', '#7c4537', '#94604c'].map((h) => new THREE.Color(h)),
    seg = 4;
  for (let c = 0; c < cols; c++)
    for (let j = 0; j < rows; j++) {
      const t = base[Math.floor(r() * base.length)].clone().multiplyScalar(0.78 + r() * 0.42),
        a = j / rows,
        z = Math.min(1, (j + 1.12) / rows),
        lift = 0.05 + r() * 0.012;
      const at = (k: number, s: number, high: number): [THREE.Vector3, THREE.Vector3] => {
        const th = (k / seg) * Math.PI,
          cx = x0 + (c + 0.5) * pitch - Math.cos(th) * pitch * 0.5,
          up2 = Math.sin(th) * 0.085 + high,
          q = eave.clone().addScaledVector(run, s).addScaledVector(up, up2),
          n = V(-Math.cos(th), Math.sin(th) * up.y, Math.sin(th) * up.x).normalize();
        return [V(cx, q.y, q.x), n];
      };
      for (let k = 0; k < seg; k++) {
        const [p1, n1] = at(k, a, lift),
          [p2, n2] = at(k + 1, a, lift),
          [p3, n3] = at(k + 1, z, 0),
          [p4, n4] = at(k, z, 0),
          face =
            run.x < 0
              ? [
                  [p1, n1],
                  [p2, n2],
                  [p3, n3],
                  [p1, n1],
                  [p3, n3],
                  [p4, n4],
                ]
              : [
                  [p1, n1],
                  [p3, n3],
                  [p2, n2],
                  [p1, n1],
                  [p4, n4],
                  [p3, n3],
                ];
        for (const [p, n] of face) {
          pos.push(p.x, p.y, p.z);
          nor.push(n.x, n.y, n.z);
          col.push(t.r, t.g, t.b);
        }
      }
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  b.add('clay', g, '#fff');
  // Boards under the tiles, so no daylight shows between them
  const mid = eave.clone().add(ridge).multiplyScalar(0.5);
  b.add(
    'wood',
    new THREE.BoxGeometry(x1 - x0, 0.07, l)
      .rotateX(Math.atan2(-run.y, run.x) + (run.x > 0 ? 0 : Math.PI))
      .translate((x0 + x1) / 2, mid.y - 0.01, mid.x),
    '#5e4334',
  );
}

export function house(b: Bag, o: House, seed: number) {
  b.place = onStreet(o.z);
  const r = rng(seed),
    rise = o.roof === 'tiles' ? 2.7 : 0,
    lime = '#f2f1ec';
  // Front wall with real holes in it, so every window has depth
  const wall = new THREE.Shape([
    new THREE.Vector2(0, 0),
    new THREE.Vector2(o.len, 0),
    new THREE.Vector2(o.len, o.h),
    new THREE.Vector2(0, o.h),
  ]);
  o.holes.forEach((h) => wall.holes.push(outline(h)));
  b.add(
    'plaster',
    new THREE.ExtrudeGeometry(wall, { depth: 0.32, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -0.32),
    o.wall,
    o.h,
  );
  for (const x of [0.25, o.len]) {
    const s = new THREE.Shape([
      new THREE.Vector2(-DEPTH, 0),
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0, o.h),
      new THREE.Vector2(-DEPTH / 2, o.h + rise),
      new THREE.Vector2(-DEPTH, o.h),
    ]);
    b.add(
      'plaster',
      new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(x, 0, 0),
      o.wall,
    );
  }
  // Plinth, corner pilasters, string course and cornice
  const gaps = o.holes.filter((h) => h.y < 0.3).sort((p, q) => p.x - q.x);
  let from = 0;
  for (const h of [...gaps, null]) {
    const to = h ? h.x - h.w / 2 : o.len;
    if (to - from > 0.05) b.box('plaster', o.dado ?? '#a9a69c', to - from, 0.5, 0.08, (from + to) / 2, 0, 0.04);
    if (h) from = h.x + h.w / 2;
  }
  for (const x of [0.19, o.len - 0.19]) b.box('plaster', lime, 0.42, o.h, 0.13, x, 0, 0.045, o.h);
  if (o.h > 5) b.box('plaster', lime, o.len, 0.16, 0.14, o.len / 2, 3.62, 0.07);
  for (const [y, d, h] of [
    [o.h - 0.42, 0.12, 0.12],
    [o.h - 0.3, 0.2, 0.14],
    [o.h - 0.16, 0.3, 0.16],
  ])
    b.box('plaster', lime, o.len, h, d, o.len / 2, y, d / 2);
  if (o.roof === 'flat') {
    const p = new THREE.Shape();
    p.moveTo(0, 0);
    p.lineTo(o.len, 0);
    p.lineTo(o.len, 0.75);
    p.lineTo(o.len * 0.68, 0.75);
    p.quadraticCurveTo(o.len * 0.62, 0.78, o.len * 0.6, 1.1);
    p.quadraticCurveTo(o.len * 0.5, 1.75, o.len * 0.4, 1.1);
    p.quadraticCurveTo(o.len * 0.38, 0.78, o.len * 0.32, 0.75);
    p.lineTo(0, 0.75);
    b.add(
      'plaster',
      new THREE.ExtrudeGeometry(p, { depth: 0.3, bevelEnabled: false, curveSegments: 8 }).translate(0, o.h, -0.3),
      o.wall,
    );
    b.box('plaster', lime, o.len, 0.09, 0.42, o.len / 2, o.h + 0.75, -0.15);
    b.box('plaster', '#8f8c84', o.len, 0.1, DEPTH, o.len / 2, o.h - 0.2, -DEPTH / 2);
  } else {
    tiles(b, -0.35, o.len + 0.35, new THREE.Vector2(0.75, o.h - 0.12), new THREE.Vector2(-DEPTH / 2, o.h + rise), seed);
    tiles(
      b,
      -0.35,
      o.len + 0.35,
      new THREE.Vector2(-DEPTH - 0.6, o.h - 0.1),
      new THREE.Vector2(-DEPTH / 2, o.h + rise),
      seed + 1,
    );
    for (let x = -0.3; x < o.len + 0.3; x += 0.42)
      b.turn(
        'clay',
        '#8d4c39',
        [
          [0.001, 0],
          [0.13, 0.02],
          [0.13, 0.1],
          [0.001, 0.19],
        ],
        x,
        o.h + rise - 0.02,
        -DEPTH / 2,
        6,
      );
    for (let x = 0.2; x < o.len; x += 0.62)
      b.add(
        'wood',
        new THREE.BoxGeometry(0.09, 0.12, 1).rotateX(Math.atan2(rise, DEPTH / 2)).translate(x, o.h - 0.05, 0.3),
        '#6a5546',
      );
    b.add('wood', new THREE.BoxGeometry(o.len + 0.7, 0.13, 0.04).translate(o.len / 2, o.h - 0.17, 0.76), o.wood);
  }
  for (const h of o.holes) {
    if (h.kind === 'open') continue;
    const ring = new THREE.Shape(outline(h, 0.13).getPoints(8));
    ring.holes.push(outline(h));
    b.add('plaster', new THREE.ExtrudeGeometry(ring, { depth: 0.08, bevelEnabled: false, curveSegments: 6 }), lime);
    const lit = r(),
      glow = h.kind === 'shop' ? 0.75 : lit > 0.3 ? 0.55 + lit * 0.45 : 0.05;
    const pane = (x: number, y: number, w: number, hh: number) => {
      const g = new THREE.PlaneGeometry(w, hh).translate(x, y + hh / 2, -0.2);
      b.add('glass', g, `rgb(${[glow, glow, glow].map((v) => Math.round(v * 255)).join(',')})`, 0, 1, true);
    };
    if (h.kind === 'window') {
      pane(h.x, h.y, h.w, h.h);
      b.box('plaster', lime, h.w + 0.42, 0.1, 0.24, h.x, h.y - 0.16, 0.1);
      for (const x of [-h.w / 2 + 0.035, 0, h.w / 2 - 0.035])
        b.box('wood', '#eeeee9', 0.055, h.h, 0.06, h.x + x, h.y, -0.17);
      for (const t of [0.02, 0.36, 0.7]) b.box('wood', '#eeeee9', h.w, 0.05, 0.055, h.x, h.y + h.h * t, -0.17);
      // Curtains, drawn back by different amounts
      for (const s of [-1, 1]) {
        const w = h.w * (0.2 + r() * 0.14),
          g = new THREE.PlaneGeometry(w, h.h * 0.94, 8, 1),
          p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 46) * 0.012);
        g.computeVertexNormals();
        b.add('cloth', g.translate(h.x + s * (h.w / 2 - w / 2), h.y + h.h * 0.47, -0.185), '#e9e4d6');
      }
      const high = h.h - (h.arch ? h.w * 0.22 : 0.02);
      slats(b, o.wood, h.w / 2, high, h.x - h.w / 2, h.y + 0.01, 0.06, -1, 0.08 + r() * 0.5);
      slats(b, o.wood, h.w / 2, high, h.x + h.w / 2, h.y + 0.01, 0.06, 1, 0.08 + r() * 0.5);
    } else {
      // Shopfront: panelled doors either side of a glazed middle
      const leaf = Math.min(0.62, h.w / 5),
        mid = h.w - leaf * 2;
      pane(h.x, 0.55, mid, h.h - 0.55);
      b.box('wood', o.wood, mid, 0.62, 0.1, h.x, 0, -0.16);
      for (const s of [-1, 1]) {
        const x = h.x + s * (h.w / 2 - leaf / 2);
        b.box('wood', o.wood, leaf, h.h, 0.07, x, 0, -0.16);
        for (const [y, ph] of [
          [0.15, 0.6],
          [0.95, 0.75],
          [1.85, h.h - 2],
        ]) {
          b.box('wood', o.wood, leaf - 0.2, ph, 0.04, x, y, -0.11);
        }
        b.turn(
          'metal',
          '#c9b27a',
          [
            [0.001, 0],
            [0.03, 0.01],
            [0.03, 0.05],
            [0.001, 0.06],
          ],
          x - s * leaf * 0.36,
          1.05,
          -0.1,
          8,
        );
      }
      const n = Math.max(2, Math.round(mid / 0.8));
      for (let i = 0; i <= n; i++)
        b.box('wood', o.wood, 0.06, h.h - 0.5, 0.08, h.x - mid / 2 + (mid / n) * i, 0.55, -0.16);
      b.box('wood', o.wood, mid, 0.07, 0.08, h.x, h.h - 0.75, -0.16);
      b.box('stone', '#d5d2c8', h.w + 0.3, 0.14, 0.5, h.x, 0.1, 0.22);
    }
  }
  if (o.balcony) {
    const [x0, x1, y] = o.balcony,
      w = x1 - x0,
      m = (x0 + x1) / 2;
    b.box('plaster', lime, w, 0.16, 1.05, m, y, 0.52);
    b.box('plaster', lime, w + 0.1, 0.06, 1.13, m, y + 0.13, 0.55);
    for (const x of [x0 + 0.25, m, x1 - 0.25]) {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.lineTo(0.85, 0);
      s.quadraticCurveTo(0.2, -0.08, 0.08, -0.62);
      s.lineTo(0, -0.62);
      b.add(
        'plaster',
        new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: false, curveSegments: 6 })
          .rotateY(-Math.PI / 2)
          .translate(x + 0.09, y, 0),
        lime,
      );
    }
    const rail: [number, number][] = [
        [0.02, 0],
        [0.034, 0.05],
        [0.02, 0.14],
        [0.042, 0.3],
        [0.02, 0.5],
        [0.034, 0.62],
        [0.02, 0.7],
      ],
      post = (x: number, z: number) => b.turn('wood', o.wood, rail, x, y + 0.19, z, 6);
    for (let x = x0 + 0.1; x < x1 - 0.05; x += 0.15) post(x, 0.98);
    for (const x of [x0 + 0.05, x1 - 0.05]) {
      for (let z = 0.15; z < 0.95; z += 0.15) post(x, z);
      b.box('wood', o.wood, 0.07, 0.07, 1, x, y + 0.88, 0.5);
    }
    b.box('wood', o.wood, w, 0.07, 0.09, m, y + 0.88, 0.98);
  }
  if (o.awning) {
    // Striped canvas on a frame, with a scalloped edge
    const [x0, x1, hex] = o.awning,
      n = Math.round((x1 - x0) / 0.34),
      s = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const c = i % 2 ? hex : '#f4f3ee',
        x = x0 + s * (i + 0.5);
      b.add(
        'cloth',
        new THREE.PlaneGeometry(s, 1.62, 1, 4).translate(0, -0.81, 0).rotateX(-1.02).translate(x, 3.36, 0.06),
        c,
      );
      b.add('cloth', new THREE.CircleGeometry(s / 2, 8, Math.PI, Math.PI).translate(x, 2.51, 1.44), c);
      b.add('cloth', new THREE.PlaneGeometry(s, 0.06).translate(x, 2.53, 1.44), c);
    }
    for (const x of [x0, x1]) b.rod('metal', '#8b949b', V(x, 2.55, 0), V(x, 2.52, 1.42), 0.018);
  }
}

/** Leaves: bent blades scattered over a ball. Used for shrubs, creepers and trees */
export function leaves(
  b: Bag,
  at: THREE.Vector3,
  size: THREE.Vector3,
  n: number,
  seed: number,
  leaf = 0.2,
  tones = ['#3f6b3a', '#55803f', '#2f5936', '#6b8f4a'],
  flowers = 0,
) {
  const r = rng(seed),
    pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    q = new THREE.Quaternion(),
    e = new THREE.Euler();
  for (let i = 0; i < n; i++) {
    const d = V(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1).normalize(),
      k = 0.55 + 0.45 * r(),
      p = at.clone().add(V(d.x * size.x * k, d.y * size.y * k, d.z * size.z * k)),
      bloom = r() < flowers,
      l = leaf * (0.6 + r() * 0.8) * (bloom ? 0.62 : 1),
      w = l * (bloom ? 0.8 : 0.42);
    q.setFromEuler(e.set(r() * 6, r() * 6, r() * 6));
    const c = new THREE.Color(bloom ? '#f7f6f0' : tones[Math.floor(r() * tones.length)]).multiplyScalar(
        0.55 + 0.5 * k * (0.6 + 0.4 * d.y) + r() * 0.2,
      ),
      up = d
        .clone()
        .add(V(0, 0.5, 0))
        .normalize();
    const pt = [V(0, 0, 0), V(w / 2, l * 0.45, l * 0.12), V(0, l, 0), V(-w / 2, l * 0.45, l * 0.12)].map((v) =>
      v.applyQuaternion(q).add(p),
    );
    for (const j of [0, 1, 2, 0, 2, 3]) {
      pos.push(pt[j].x, pt[j].y, pt[j].z);
      nor.push(up.x, up.y, up.z);
      col.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  b.add('leaf', g, '#fff');
}
/** The crown of a coconut palm: arching ribs, each with two rows of hanging leaflets */
export function crown(seed: number, detail = 26) {
  const r = rng(seed),
    pos: number[] = [],
    nor: number[] = [],
    col: number[] = [],
    fronds = 17;
  for (let f = 0; f < fronds; f++) {
    const a = (f / fronds) * 6.283 * 2.4 + r() * 0.3,
      lift = 0.95 - (f / fronds) * 1.45 + r() * 0.15,
      len = 2.9 + r() * 0.8,
      dir = V(Math.cos(a), 0, Math.sin(a)),
      side = V(-dir.z, 0, dir.x);
    const rib = (t: number) =>
        dir
          .clone()
          .multiplyScalar(t * len * (0.55 + 0.45 * Math.cos(lift * 0.7)))
          .add(V(0, len * (lift * t - 0.95 * t * t) * 0.72, 0)),
      tone = new THREE.Color(['#3c6a35', '#4f7d3c', '#2f5a33', '#6d8a48'][f % 4]).multiplyScalar(f > 13 ? 0.8 : 1);
    const tri = (p: THREE.Vector3[], n: THREE.Vector3, k: number) => {
      for (const v of p) {
        pos.push(v.x, v.y, v.z);
        nor.push(n.x, n.y, n.z);
        col.push(tone.r * k, tone.g * k, tone.b * k);
      }
    };
    for (let i = 1; i < detail; i++) {
      const t = i / detail,
        p = rib(t),
        q = rib(t + 0.025),
        l = (0.32 + Math.sin(Math.min(1, t * 1.15) * 3.0) * 0.62) * (1 - t * 0.25);
      for (const s of [-1, 1]) {
        const tip = p
          .clone()
          .addScaledVector(side, s * l * 0.82)
          .addScaledVector(dir, l * 0.5)
          .add(V(0, -l * (0.42 + r() * 0.3), 0));
        tri([p, q, tip], V(side.x * s * 0.35, 0.9, side.z * s * 0.35).normalize(), 0.75 + r() * 0.45);
      }
    }
    for (let i = 0; i < 8; i++) {
      const p = rib(i / 8),
        q = rib((i + 1) / 8),
        w = 0.045 * (1 - i / 9);
      tri([p.clone().addScaledVector(side, w), q, p.clone().addScaledVector(side, -w)], V(0, 1, 0), 1.25);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
