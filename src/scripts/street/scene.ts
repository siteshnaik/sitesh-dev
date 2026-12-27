import * as THREE from 'three';
import { $, blip, calm, note, root } from '../lib';
import { goaHour, HOURS, phase, raining, skyChoice } from '../sky';
import { engine } from './engine';
import { dog, festoon, glow, gulls, palms, pigeons, rainfall } from './extras';
import { lightAt, sea, skyDome } from './light';
import { materials, world } from './materials';
import { town, workshop } from './town';

/** Where the camera stands at each point of the walk. `ox` and `oy` slide the picture aside to leave room for words */
interface Pose { p: THREE.Vector3; t: THREE.Vector3; fov: number; ox: number; oy: number }
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), breathe = () => new Promise((r) => setTimeout(r));
const DAYLIGHT = new THREE.Color('#fff2dc'), ease = (x: number) => x * x * (3 - 2 * x), clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

function poses(aspect: number, short: boolean): Pose[] {
  // The painted wall is 9 m wide. Stand far enough back for it to fit whatever the screen shape is
  const tall = aspect < 1, fov = tall ? 46 : 37, wide = tall ? 10.6 : clamp(9.5 * aspect, 13, 21), d = wide / (2 * Math.tan((fov * Math.PI) / 360) * aspect), side = tall ? -8.55 : -9.1 + wide * 0.23;
  const hero: Pose = { p: V(side + (tall ? 1.6 : 1.2), 1.8, -8 + d), t: V(side, tall ? 3.6 : 3.5, -8), fov, ox: 0, oy: tall ? (aspect < 0.62 ? 0.13 : 0.06) : short ? 0 : 0.07 };
  const f = tall ? 56 : 42;
  return [hero, { p: V(-1.5, 1.5, -3.2), t: V(-4.1, tall ? 3 : 2.5, -15), fov: f + 4, ox: 0, oy: 0 }, { p: V(-1, 1.45, -13.2), t: V(-4.3, tall ? 3 : 2.45, -24.5), fov: f + 4, ox: 0, oy: 0 }, { p: V(1.9, 1.7, -23.6), t: V(-4.6, 1.9, -30.6), fov: f + 2, ox: tall ? 0 : 0.1, oy: tall ? 0.1 : 0 }, { p: tall ? V(2.8, 1.7, -29.4) : V(2.1, 1.6, -28.3), t: V(-6.6, 1.95, -29.95), fov: tall ? (aspect < 0.62 ? 62 : 55) : 43, ox: tall ? 0 : 0.19, oy: tall ? (aspect < 0.62 ? 0.2 : 0.12) : 0 }];
}

export async function start(canvas: HTMLCanvasElement, walk: HTMLElement) {
  const lite = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) < 4;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.2, 900), fog = new THREE.FogExp2('#cfe0ea', 0.006); scene.fog = fog;
  await breathe(); const { mats, tar } = await materials(breathe);

  /* Build the place */
  const road = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 150).rotateX(-Math.PI / 2).translate(0.1, 0, -48), tar); { const p = road.geometry.attributes.position, uv = road.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.6, p.getZ(i) / 2.6); } road.receiveShadow = true; scene.add(road);
  const { faces, swing } = town(mats, scene); await breathe(); const shop = workshop(mats, scene), v8 = engine(mats); v8.group.position.copy(shop.stand); v8.group.rotation.y = Math.PI / 2 - 0.98; v8.group.scale.setScalar(1.22); v8.group.position.y += 0.23; scene.add(v8.group); await breathe();
  const sway = palms(mats, scene), flags = festoon(mats, scene), birds = gulls(scene), lights = glow(scene), rain = rainfall(scene, lite ? 900 : 2200), sleeper = dog(mats, scene), flock = pigeons(mats, scene); await breathe();
  const dome = skyDome(), water = sea(); scene.add(dome.mesh, water.mesh);

  /* Light it */
  const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 14, far: 78 }); sun.shadow.bias = -0.0032; sun.shadow.normalBias = 0.05; sun.shadow.radius = 1.6; scene.add(sun, sun.target);
  const wallLamp = new THREE.SpotLight('#ffdfb8', 0, 26, 0.6, 1, 1.6); wallLamp.position.set(-8.6, 0.3, -1.6); wallLamp.target.position.set(-9.1, 4.3, -8); const bulb = new THREE.PointLight('#ffd9a0', 0, 13, 1.5); bulb.position.copy(shop.bulb); const near = new THREE.PointLight('#ffd6a4', 0, 15, 1.5); scene.add(wallLamp, wallLamp.target, bulb, near);
  const fill = new THREE.HemisphereLight('#ffffff', '#8b8474', 0.4); scene.add(fill);
  const pmrem = new THREE.PMREMGenerator(renderer), skyOnly = new THREE.Scene(), envDome = skyDome(); skyOnly.add(envDome.mesh); let env: THREE.WebGLRenderTarget | undefined;
  const target = () => (skyChoice() === 'live' ? goaHour() : HOURS[phase()]); let dusk = 0, hour = target(), wet = raining() ? 1 : 0, lit = lightAt(hour, wet), envKey = '';
  function relight() {
    lit = lightAt(hour, wet); const u = [dome.u, envDome.u]; for (const s of u) { (['zenith', 'horizon', 'glow', 'cloud'] as const).forEach((k) => s[k].value.copy(lit[k])); s.disc.value.copy(lit.disc); s.stars.value = lit.stars; s.night.value = lit.lamp; s.cover.value = wet; } envDome.u.sharp.value = 0; envDome.u.stars.value = 0;
    water.u.deep.value.copy(lit.sea); (['zenith', 'horizon', 'glow'] as const).forEach((k) => water.u[k].value.copy(lit[k])); water.u.disc.value.copy(lit.disc).setY(lit.disc.y * 0.42).normalize(); water.u.spark.value = (1 - wet * 0.9) * (1 - lit.lamp * 0.6);
    fog.color.copy(lit.horizon); fog.density = 0.0062 + wet * 0.0095; sun.color.copy(lit.sun); sun.intensity = lit.power; renderer.toneMappingExposure = lit.exposure; scene.environmentIntensity = lit.sky; fill.intensity = 0.35 * lit.sky; fill.color.copy(lit.zenith).lerp(lit.horizon, 0.6);
    world.wet.value = wet; world.lamp.value = lit.lamp; (mats.bulb as THREE.MeshStandardMaterial).emissiveIntensity = 0.12 + lit.lamp * 5; wallLamp.intensity = lit.lamp * 74; bulb.intensity = 11 + lit.lamp * 11; dusk = lit.lamp; faces.forEach((f) => (f.emissiveIntensity = lit.lamp * 0.42)); lights(lit.lamp, clamp(lit.power / 6));
    const key = `${hour.toFixed(1)}|${wet.toFixed(1)}`; if (key !== envKey) { envKey = key; const next = pmrem.fromScene(skyOnly, 0.02, 0.1, 10); scene.environment = next.texture; env?.dispose(); env = next; }
  }

  /* The mirror under the wet road */
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 }), eye2 = new THREE.PerspectiveCamera(), FLIP = new THREE.Matrix4().makeScale(1, -1, 1), BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); eye2.matrixAutoUpdate = false; world.mirror.value = mirror.texture;
  const plane = new THREE.Plane(), cut = new THREE.Vector4(), q = new THREE.Vector4(); let useMirror = !lite;
  function drawMirror() {
    eye2.matrixWorld.copy(FLIP).multiply(camera.matrixWorld).multiply(FLIP); eye2.matrixWorldInverse.copy(eye2.matrixWorld).invert(); const P = eye2.projectionMatrix.copy(camera.projectionMatrix), e = P.elements; e[9] *= -1; world.mirrorMatrix.value.copy(BIAS).multiply(P).multiply(eye2.matrixWorldInverse);
    // Bend the near plane onto the road so nothing below it is drawn (Lengyel's oblique clipping)
    plane.set(V(0, 1, 0), -0.02).applyMatrix4(eye2.matrixWorldInverse); cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); q.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cut.multiplyScalar(2 / cut.dot(q)); e[2] = cut.x; e[6] = cut.y; e[10] = cut.z + 1; e[14] = cut.w; eye2.projectionMatrixInverse.copy(P).invert();
    road.visible = false; renderer.setRenderTarget(mirror); renderer.clear(); renderer.render(scene, eye2); renderer.setRenderTarget(null); road.visible = true;
  }

  /* Size, scroll and pointer */
  let path = poses(1.6, false), W = 1, H = 1, dpr = 1, seen = true, stopAt = 1, tail = 1; const cap = Math.min(devicePixelRatio || 1, lite ? 1.5 : 1.75); dpr = cap;
  const stop = $('work');
  const size = () => { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; renderer.setPixelRatio(dpr); renderer.setSize(W, H, false); mirror.setSize(Math.ceil(W * dpr * 0.5), Math.ceil(H * dpr * 0.5)); path = poses(W / H, H < 460); const top = walk.getBoundingClientRect().top + scrollY; stopAt = Math.max(1, stop.getBoundingClientRect().top + scrollY - top); tail = Math.max(1, walk.offsetHeight - stopAt - H); };
  const progress = () => { const top = walk.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(canvas).top) || 0), y = scrollY - top; return y < stopAt ? clamp(y / stopAt) * 4 : 4 + clamp((y - stopAt) / tail) * 0.35; };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 }; walk.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });

  const A = V(0, 0, 0), B = V(0, 0, 0), ray = new THREE.Raycaster(), nudge = swing.map(() => 0); let u = 0, turn = 0.6, revs = 0, wantRev = 0;
  const spline = (get: (p: Pose) => THREE.Vector3, k: number, f: number, out: THREE.Vector3) => { const at = (i: number) => get(path[clamp(i, 0, 4)]), [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)], f2 = f * f, f3 = f2 * f; for (const x of ['x', 'y', 'z'] as const) out[x] = 0.5 * (2 * b[x] + (c[x] - a[x]) * f + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * f2 + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * f3); return out; };
  function look(t: number) {
    const k = Math.min(3, Math.floor(u)), f = Math.min(1, u - k), push = Math.max(0, u - 4), a = path[k], b = path[k + 1], e = ease(f);
    spline((p) => p.p, k, f, A); spline((p) => p.t, k, f, B); if (push) A.lerp(B, push * 0.28);
    const stand = Math.max(0, 1 - Math.min(Math.abs(u), Math.abs(u - 4)) * 2), drift = calm() ? 0 : 1; A.x += (mouse.sx * 0.28 + Math.sin(t * 0.23) * 0.09) * drift; A.y += (-mouse.sy * 0.12 + Math.sin(t * 0.31) * 0.035) * drift + Math.abs(Math.sin(u * 9)) * 0.035 * (1 - stand) * drift; B.x += mouse.sx * 0.1 * drift;
    camera.position.copy(A); camera.lookAt(B); camera.fov = a.fov + (b.fov - a.fov) * e; camera.aspect = W / H; const ox = a.ox + (b.ox - a.ox) * e, oy = a.oy + (b.oy - a.oy) * e; camera.setViewOffset(W, H, ox * W, oy * H, W, H); camera.updateMatrixWorld();
    // The sun's shadow covers only what is near, so it stays sharp. It moves in whole steps to stop the edges crawling
    const cx = A.x + (B.x - A.x) * 0.35 - 2, cz = A.z + (B.z - A.z) * (u < 1 ? 0.62 : 0.5), g = 0.5; sun.target.position.set(Math.round(cx / g) * g, 2, Math.round(cz / g) * g); sun.position.copy(sun.target.position).addScaledVector(lit.dir, 45); sun.target.updateMatrixWorld();
    near.position.set(-2.9, 3.4, u < 1.2 ? -5.2 : u < 2.6 ? -15 : -21); if (u > 1.2 && u < 2.6) near.position.x = 3;
    // At the workshop the same light becomes the daylight that bounces in from the road
    const inside = clamp((u - 2.7) * 3); near.intensity = dusk * 34 * (1 - inside * 0.2) + inside * (1 - dusk) * 32; near.color.set('#ffd6a4').lerp(DAYLIGHT, inside * (1 - dusk)); if (inside) near.position.set(-2.7, 2.5, -28);
  }
  function pose(t: number, dt: number) {
    world.t.value = dome.u.t.value = water.u.t.value = t; const wind = 1 + wet * 1.1; sway(t, wind, lit.dir); flags(t, wind); birds(t, lit.cloud); rain(t, wet, camera.position, lit.horizon); sleeper(t); flock(t, dt, u > 1.45); shop.fan.rotation.y = t * 2.4;
    revs += ((u > 3 ? 1 : 0.35) + wantRev - revs) * Math.min(1, dt * 2.4); wantRev = Math.max(0, wantRev - dt * 2.2); turn += dt * revs * 3.1; v8.set(turn); swing.forEach(({ g, k }, i) => { nudge[i] *= Math.exp(-dt * 1.1); g.rotation.x = Math.sin(t * 1.4 + k) * 0.035 * wind + Math.sin(t * 6) * nudge[i]; });
  }

  let frames = 0, clock = 20, last = 0, running = false, slow = 0, fast = 0, info = { calls: 0, triangles: 0 };
  function draw() { look(clock); renderer.shadowMap.needsUpdate = calm() || !lite ? frames % 2 === 0 || calm() : frames % 6 === 0; world.hasMirror.value = useMirror && wet > 0.02 ? 1 : 0; renderer.info.autoReset = false; renderer.info.reset(); if (world.hasMirror.value) drawMirror(); renderer.render(scene, camera); info = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; frames++; }
  const settle = (dt: number) => {
    const h = target(), r = raining() ? 1 : 0; let gap = h - hour; if (gap < -12) gap += 24; if (gap > 12) gap -= 24; const moving = Math.abs(gap) > 0.004 || Math.abs(r - wet) > 0.002;
    if (!moving) return false; const k = 1 - Math.exp(-dt * 2.6); hour = (hour + (Math.abs(gap) < 0.02 ? gap : gap * k) + 24) % 24; wet = Math.abs(r - wet) < 0.01 ? r : wet + (r - wet) * k; relight(); return true;
  };
  function tick(now: number) {
    if (!running) return; requestAnimationFrame(tick); const raw = Math.max(0, now - last), dt = Math.min(0.05, raw / 1000); last = now; clock += dt; settle(dt);
    const goal = progress(); u += (goal - u) * (1 - Math.exp(-dt * 7)); mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3); pose(clock, dt); draw();
    // Drop sharpness, then the mirror, when a machine cannot keep up. Climb back only after a long calm spell
    if (raw < 250) { if (raw > 24) { slow++; fast = 0; } else { fast++; slow = Math.max(0, slow - 0.5); } if (slow > 40) { slow = 0; if (dpr > 0.8) { dpr = Math.max(0.75, dpr * 0.84); size(); } else useMirror = false; } else if (fast > 900 && dpr < cap) { fast = 0; dpr = Math.min(cap, dpr * 1.1); size(); } }
  }
  const still = () => { if (running) return; hour = target(); wet = raining() ? 1 : 0; relight(); u = progress() < 2 ? 0 : 4; pose(clock, 0); draw(); };
  const update = () => { const go = seen && !calm() && !document.hidden && !document.querySelector('dialog[open]'); if (go && !running) { running = true; last = performance.now(); requestAnimationFrame(tick); } else if (!go) running = false; if (calm() && seen) still(); root.dataset.running = String(running); };

  new IntersectionObserver(([e]) => { seen = e.isIntersecting; update(); }).observe(canvas); new ResizeObserver(() => { size(); if (!running) { look(clock); draw(); } }).observe(canvas); document.addEventListener('visibilitychange', update); for (const t of ['sm:motion', 'sm:dialog'] as const) addEventListener(t, update); addEventListener('sm:sky', () => { if (!running) still(); }); addEventListener('scroll', () => { if (calm() && seen) { const n = progress() < 2 ? 0 : 4; if (n !== u) still(); } }, { passive: true });
  canvas.addEventListener('click', (e) => { const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / W) * 2 - 1, 1 - ((e.clientY - r.top) / H) * 2), camera); const i = swing.findIndex(({ g }) => ray.intersectObject(g, true).length); if (i >= 0) { nudge[i] = 0.5; blip(note(i), 0.18); } else if (u > 3.4) { wantRev = 4; blip(90, 0.4, 'sawtooth'); } });
  for (const e of ['pointerenter', 'focus']) stop.querySelector('.btn')!.addEventListener(e, () => { wantRev = 4; });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); running = false; root.dataset.hero = 'off'; });

  size(); relight(); u = calm() ? (progress() < 2 ? 0 : 4) : progress(); pose(clock, 0); look(clock); await renderer.compileAsync(scene, camera); draw();
  root.dataset.hero = 'on'; dispatchEvent(new Event('sm:hero')); update();
  // Used by the tests and the poster script
  (window as unknown as Record<string, unknown>).__hero = (o: { dpr?: number; at?: number; time?: number; hour?: number } = {}) => { if (o.dpr) { dpr = o.dpr; size(); } if (o.time != null) clock = o.time; if (o.hour != null) { hour = o.hour; relight(); } if (o.at != null) { running = false; u = o.at; frames = 0; pose(clock, 0); draw(); } return { ...info, running, dpr, hour, wet, u, time: clock }; };
}
