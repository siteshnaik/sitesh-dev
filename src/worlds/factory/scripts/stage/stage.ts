import * as THREE from 'three';
import { readPalette } from '../factory/toon';
import { calm, root } from '../lib';

/**
 * Every small scene below the hero shares one renderer. It draws the scene that fills most of the
 * screen and copies the picture onto that section's own canvas, so the others keep their last frame.
 */
export interface Mini {
  scene: THREE.Scene;
  /** Points the camera must keep in view */
  bounds: THREE.Vector3[];
  /** Camera direction: height and side angle, in radians */
  tilt: [number, number];
  step(dt: number): void;
  /** Jump to a finished, composed pose. Used when motion is paused. */
  settle(): void;
  tap?(ray: THREE.Ray): void;
}
type Build = (narrow: boolean) => Mini;
interface Slot { canvas: HTMLCanvasElement; build: Build; mini?: Mini; narrow?: boolean; cam: THREE.PerspectiveCamera; w: number; h: number; seen: number }

let gl: THREE.WebGLRenderer | undefined, active: Slot | undefined, raf = 0, last = 0, dead = false;
const slots: Slot[] = [];
const dpr = () => Math.min(devicePixelRatio || 1, innerWidth < 768 ? 1.5 : 1.75);
let scale = 1, slow = 0, frames = 0;

function fit(s: Slot) {
  const { cam, mini } = s, [el, side] = mini!.tilt;
  cam.aspect = s.w / s.h; cam.updateProjectionMatrix();
  const box = new THREE.Box3().setFromPoints(mini!.bounds), aim = box.getCenter(new THREE.Vector3());
  const dir = new THREE.Vector3(Math.sin(side) * Math.cos(el), Math.sin(el), Math.cos(side) * Math.cos(el));
  let d = 40;
  for (let i = 0; i < 20; i++) {
    cam.position.copy(aim).addScaledVector(dir, d); cam.lookAt(aim); cam.updateMatrixWorld();
    const n = mini!.bounds.map((p) => p.clone().project(cam)), ys = n.map((p) => p.y), hi = Math.max(...ys), lo = Math.min(...ys);
    d *= Math.max(...n.map((p) => Math.abs(p.x)), (hi - lo) / 2) / 0.96;
    aim.y += ((hi + lo) / 2) * d * Math.tan((cam.fov * Math.PI) / 360) * 0.9;
  }
}

function paint(s: Slot) {
  if (!gl || dead || !s.mini) return;
  const r = dpr() * scale, w = Math.round(s.w * r), h = Math.round(s.h * r);
  gl.setSize(w, h, false);
  if (s.canvas.width !== w || s.canvas.height !== h) { s.canvas.width = w; s.canvas.height = h; }
  gl.render(s.mini.scene, s.cam);
  const c = s.canvas.getContext('2d')!; c.clearRect(0, 0, w, h); c.drawImage(gl.domElement, 0, 0);
}

function size(s: Slot) {
  const w = s.canvas.clientWidth, h = s.canvas.clientHeight; if (!w || !h) return;
  const narrow = w / h < 1.5; if (s.mini && w === s.w && h === s.h) return;
  if (!s.mini || s.narrow !== narrow) { s.mini?.scene.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); s.mini = s.build(narrow); s.narrow = narrow; if (calm()) s.mini.settle(); }
  s.w = w; s.h = h; fit(s); paint(s);
}

const frame = (now: number) => {
  raf = requestAnimationFrame(frame); if (!active?.mini) return;
  const gap = Math.max(0, now - last); last = now; slow += gap;
  if (++frames === 60) { if (slow / 60 > 34 && scale > 0.6) scale -= 0.2; slow = frames = 0; }
  active.mini.step(Math.min(0.05, gap / 1000)); paint(active);
};
function sync() {
  const best = slots.filter((s) => s.mini && s.seen > 0.15).sort((a, b) => b.seen - a.seen)[0];
  active = best;
  const go = !!best && !calm() && !document.hidden && !dead && !document.querySelector('dialog[open]');
  root.dataset.stage = go ? best.canvas.id : '';
  if (go && !raf) { last = performance.now(); slow = frames = 0; raf = requestAnimationFrame(frame); }
  if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
}

export function show(canvas: HTMLCanvasElement, build: Build) {
  if (!gl) {
    gl = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    gl.outputColorSpace = THREE.LinearSRGBColorSpace; readPalette();
    gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; sync(); });
    gl.domElement.addEventListener('webglcontextrestored', () => { dead = false; slots.forEach(paint); sync(); });
    // The palette is shared with the hero, which reads it on the same event
    addEventListener('sm:theme', () => { readPalette(); slots.forEach(paint); });
    addEventListener('sm:motion', () => { if (calm()) slots.forEach((s) => { s.mini?.settle(); paint(s); }); sync(); });
    addEventListener('sm:dialog', sync); document.addEventListener('visibilitychange', sync);
  }
  const s: Slot = { canvas, build, cam: new THREE.PerspectiveCamera(20, 1, 1, 400), w: 0, h: 0, seen: 0 };
  slots.push(s); size(s); new ResizeObserver(() => size(s)).observe(canvas);
  new IntersectionObserver(([e]) => { s.seen = e.intersectionRatio * Math.min(1, e.intersectionRect.height / (innerHeight * 0.3)); sync(); }, { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] }).observe(canvas);
  const ray = new THREE.Raycaster();
  canvas.addEventListener('click', (e) => {
    if (!s.mini?.tap || calm()) return; const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), s.cam); s.mini.tap(ray.ray);
  });
  return { slot: s, repaint: () => { if (calm()) s.mini?.settle(); paint(s); } };
}

/** For tests: draws every scene n seconds later and reports its cost */
Object.assign(window, { __stage: (n = 0) => slots.map((s) => { for (let i = 0; i < n * 30; i++) s.mini?.step(1 / 30); paint(s); return { id: s.canvas.id, calls: gl!.info.render.calls, triangles: gl!.info.render.triangles }; }) });

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const ease = (dt: number, k: number) => 1 - Math.exp(-dt * k);
/** Index of the object whose centre is nearest the ray, if it is within reach */
export function nearest(ray: THREE.Ray, at: THREE.Vector3[], reach: number) {
  let best = -1, d = reach; at.forEach((p, i) => { const q = ray.distanceToPoint(p); if (q < d) { d = q; best = i; } }); return best;
}
