import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

THREE.ColorManagement.enabled = false;

/** Colours are looked up by index, so a palette change is one uniform update. */
export const TONE = { white: 0, zing: 1, pop: 2, ink: 3, hot: 4, belt: 5, soft: 6, cream: 7 } as const;
const tones = { value: Array.from({ length: 8 }, () => new THREE.Color()) };

export function readPalette() {
  const css = getComputedStyle(document.documentElement);
  const v = (n: string) => css.getPropertyValue(n).trim();
  ['#ffffff', v('--zing'), v('--pop'), '#17130f', v('--hot'), '#4b423a', '#2b2520', '#f5e9da'].forEach((c, i) => tones.value[i].set(c));
}

const head = /* glsl */ `
  attribute float tone;
  varying float vTone; varying vec3 vN;
  void place(out vec4 p, float grow) {
    vec4 q = vec4(position, 1.); vec3 n = normal;
    #ifdef USE_INSTANCING
      q = instanceMatrix * q; n = mat3(instanceMatrix) * n;
    #endif
    float len = length(n); vN = len > .0001 ? n / len : vec3(0.); vTone = tone; q.xyz += vN * grow; p = projectionMatrix * modelViewMatrix * q;
  }`;

export const toon = new THREE.ShaderMaterial({
  uniforms: { tones },
  vertexShader: `${head} void main(){ place(gl_Position, 0.); }`,
  fragmentShader: /* glsl */ `
    uniform vec3 tones[8]; varying float vTone; varying vec3 vN;
    void main(){
      float d = dot(normalize(vN), normalize(vec3(-.45, .8, .55)));
      float s = d > .42 ? 1. : d > -.05 ? .87 : .74;
      gl_FragColor = vec4(tones[int(vTone + .5)] * s, 1.);
    }`,
});
export const flat = new THREE.ShaderMaterial({
  uniforms: { tones },
  vertexShader: `${head} void main(){ place(gl_Position, 0.); }`,
  fragmentShader: `uniform vec3 tones[8]; varying float vTone; void main(){ gl_FragColor = vec4(tones[int(vTone + .5)], 1.); }`,
});
export const outline = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  vertexShader: `${head} void main(){ place(gl_Position, .075); }`,
  fragmentShader: `void main(){ gl_FragColor = vec4(.09, .075, .06, 1.); }`,
});
export const shade = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: `${head} void main(){ place(gl_Position, 0.); }`,
  fragmentShader: `void main(){ gl_FragColor = vec4(.09, .075, .06, .2); }`,
});

const withTone = (g: THREE.BufferGeometry, tone: number) => {
  g.setAttribute('tone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(tone), 1));
  return g;
};
export const box = (w: number, h: number, d: number, tone: number, x = 0, y = 0, z = 0, r = 0.14, seg = r > 0.2 ? 3 : 1) =>
  withTone(new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01)).translate(x, y, z).toNonIndexed(), tone);
/** A coin with rounded edges, standing on its flat side */
export const puck = (r: number, h: number, tone: number, x = 0, y = 0, z = 0, b = Math.min(0.12, h / 2), seg = 32) => {
  const p: THREE.Vector2[] = [new THREE.Vector2(0.0001, -h / 2)];
  for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI / 2; p.push(new THREE.Vector2(r - b + Math.sin(a) * b, -h / 2 + b - Math.cos(a) * b)); }
  for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI / 2; p.push(new THREE.Vector2(r - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b)); }
  p.push(new THREE.Vector2(0.0001, h / 2));
  return withTone(new THREE.LatheGeometry(p, seg).translate(x, y, z).toNonIndexed(), tone);
};
export const rim = (r: number, t: number, tone: number, x: number, y: number, z: number) =>
  withTone(new THREE.TorusGeometry(r, t, 8, r > 1 ? 28 : 12).rotateX(Math.PI / 2).translate(x, y, z).toNonIndexed(), tone);

/** Merges parts into one outlined mesh */
export const solid = (parts: THREE.BufferGeometry[], to: THREE.Object3D) => {
  const g = mergeGeometries(parts.map((p) => { p.deleteAttribute('uv'); return p; }))!;
  to.add(new THREE.Mesh(g, toon), new THREE.Mesh(g, outline));
};

/** Instanced mesh whose tone is set per instance */
export class Batch {
  mesh: THREE.InstancedMesh; line?: THREE.InstancedMesh;
  private tone: THREE.InstancedBufferAttribute;
  constructor(geo: THREE.BufferGeometry, public count: number, mat: THREE.Material, scene: THREE.Object3D, edged = false) {
    this.tone = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
    geo.setAttribute('tone', this.tone);
    this.mesh = new THREE.InstancedMesh(geo, mat, count);
    this.mesh.frustumCulled = false; scene.add(this.mesh);
    if (edged) { this.line = new THREE.InstancedMesh(geo, outline, count); this.line.instanceMatrix = this.mesh.instanceMatrix; this.line.frustumCulled = false; scene.add(this.line); }
  }
  set(i: number, m: THREE.Matrix4, tone?: number) { this.mesh.setMatrixAt(i, m); if (tone != null && this.tone.array[i] !== tone) { this.tone.array[i] = tone; this.tone.needsUpdate = true; } }
  flush() { this.mesh.instanceMatrix.needsUpdate = true; }
}

/** All words in the scene share one texture */
export class Labels {
  mesh: THREE.InstancedMesh;
  private row: THREE.InstancedBufferAttribute; private index = new Map<string, number>();
  constructor(words: { text: string; light?: boolean }[], count: number, scene: THREE.Object3D) {
    const c = document.createElement('canvas'), H = 96, W = 384;
    c.width = W; c.height = H * words.length;
    const g = c.getContext('2d')!; g.textAlign = 'center'; g.textBaseline = 'middle';
    words.forEach(({ text, light }, i) => {
      let s = 84; do g.font = `850 ${s--}px Anybody, "Arial Black", sans-serif`; while (g.measureText(text).width > W - 16);
      g.fillStyle = light ? '#fff' : '#17130f'; g.fillText(text, W / 2, H * (i + 0.53)); this.index.set(text, i);
    });
    const tex = new THREE.CanvasTexture(c); tex.anisotropy = 4;
    this.row = new THREE.InstancedBufferAttribute(new Float32Array(count), 1);
    const geo = new THREE.PlaneGeometry(1, H / W); geo.setAttribute('row', this.row);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { map: { value: tex }, n: { value: words.length } },
      vertexShader: `attribute float row; uniform float n; varying vec2 vUv; void main(){ vUv = vec2(uv.x, 1. - (row + 1. - uv.y) / n); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
      fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); if (c.a < .02) discard; gl_FragColor = vec4(c.rgb / max(c.a, .001) * 1., c.a); }`,
    }), count);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; scene.add(this.mesh);
  }
  set(i: number, m: THREE.Matrix4, text: string) { this.mesh.setMatrixAt(i, m); const r = this.index.get(text)!; if (this.row.array[i] !== r) { this.row.array[i] = r; this.row.needsUpdate = true; } }
  flush() { this.mesh.instanceMatrix.needsUpdate = true; }
}
