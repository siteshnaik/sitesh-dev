import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

THREE.ColorManagement.enabled = false;
export type Geo = THREE.BufferGeometry;
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/** Every part carries its own colour, so a whole street merges into one draw call */
export const paint = (g: Geo, hex: string): Geo => {
  const n = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hex), a = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; }
  n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv'); return n;
};
export const box = (w: number, h: number, d: number, c: string, x = 0, y = 0, z = 0) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c);
export const soft = (w: number, h: number, d: number, c: string, x = 0, y = 0, z = 0, r = 0.12) => paint(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)).translate(x, y + h / 2, z), c);
export const rod = (r: number, h: number, c: string, x = 0, y = 0, z = 0, r2 = r, n = 10) => paint(new THREE.CylinderGeometry(r2, r, h, n).translate(x, y + h / 2, z), c);
export const ball = (r: number, c: string, x = 0, y = 0, z = 0, d = 1) => paint(new THREE.IcosahedronGeometry(r, d).translate(x, y, z), c);
export const wheel = (r: number, w: number, c: string, x: number, y: number, z: number) => paint(new THREE.CylinderGeometry(r, r, w, 14).rotateX(Math.PI / 2).translate(x, y, z), c);
export const between = (a: THREE.Vector3, b: THREE.Vector3, r: number, c: string, r2 = r) => {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), d.clone().normalize())); const m = a.clone().add(b).multiplyScalar(0.5); return paint(g.translate(m.x, m.y, m.z), c);
};
/** A window or doorway with a round top */
export const arch = (w: number, h: number, d: number, c: string, x: number, y: number, z: number) => {
  const s = new THREE.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
  return paint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 9 }).translate(x, y, z), c);
};
/** Sloped tile roof with ridges */
export const roof = (w: number, h: number, d: number, c: string, dark: string, x: number, y: number, z: number): Geo[] => {
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.lineTo(-d / 2, 0);
  const out = [paint(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x - w / 2, y, z), c)], a = Math.atan2(h, d / 2), l = Math.hypot(h, d / 2);
  for (let i = 0; i <= w / 0.55; i++) out.push(paint(new THREE.BoxGeometry(0.14, 0.12, l).rotateX(a).translate(x - w / 2 + 0.1 + i * 0.55, y + h / 2 + 0.04, z + d / 4), i % 3 ? c : dark));
  out.push(box(w + 0.1, 0.18, 0.3, dark, x, y + h - 0.06, z)); return out;
};
export const awning = (w: number, a: string, b: string, x: number, y: number, z: number): Geo[] => {
  const n = Math.max(4, Math.round(w / 0.48)), s = w / n;
  return Array.from({ length: n }, (_, i) => [paint(new THREE.BoxGeometry(s, 0.07, 1.25).rotateX(0.5).translate(x - w / 2 + s * (i + 0.5), y, z + 0.55), i % 2 ? a : b), paint(new THREE.CylinderGeometry(s / 2, s / 2, 0.06, 10, 1, false, -Math.PI / 2, Math.PI).rotateX(Math.PI / 2).translate(x - w / 2 + s * (i + 0.5), y - 0.31, z + 1.09), i % 2 ? a : b)]).flat();
};
export const clay = new THREE.MeshLambertMaterial({ vertexColors: true });
export const join = (parts: Geo[]) => mergeGeometries(parts)!;
export const mesh = (parts: Geo[], to: THREE.Object3D, mat: THREE.Material = clay) => { const m = new THREE.Mesh(join(parts), mat); to.add(m); return m; };
export const group = (parts: Geo[], to: THREE.Object3D) => { const g = new THREE.Group(); mesh(parts, g); to.add(g); return g; };
