import * as THREE from 'three';
import { $, blip, calm, note, root } from '../lib';
import { raining, skyHour } from '../sky';
import { sitter } from './animals';
import { FRONT } from './build';
import { engine } from './engine';
import { dog, festoon, glow, gulls, palms, pigeons, rainfall } from './extras';
import { lightAt, sea, skyDome } from './light';
import { materials, world } from './materials';
import type { Shop } from './shops';
import { town, workshop } from './town';

/** Where the camera stands at each point of the walk. `ox` and `oy` slide the picture aside to leave room for words */
interface Pose {
  p: THREE.Vector3;
  t: THREE.Vector3;
  fov: number;
  ox: number;
  oy: number;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z),
  breathe = () => new Promise((r) => setTimeout(r));
const SOFT = [1, 0.85, 0.16, 1.1, 0.3, 0.1],
  SPOTS = [-28, -38.6, -49.7, -56, -65.8, -74.2],
  DAYLIGHT = new THREE.Color('#fff2dc'),
  ease = (x: number) => x * x * (3 - 2 * x),
  clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));

function poses(aspect: number, short: boolean): Pose[] {
  // The painted wall is 9 m wide. Stand far enough back for it to fit whatever the screen shape is
  const tall = aspect < 1,
    fov = tall ? 46 : 37,
    wide = tall ? 10.6 : clamp(9.5 * aspect, 13, 21),
    d = wide / (2 * Math.tan((fov * Math.PI) / 360) * aspect),
    side = tall ? -8.55 : -9.1 + wide * 0.23;
  const hero: Pose = {
    p: V(side + (tall ? 1.6 : 1.2), 1.8, -8 + d),
    t: V(side, tall ? 3.6 : 3.5, -8),
    fov,
    ox: 0,
    oy: tall ? (aspect < 0.62 ? 0.13 : 0.06) : short ? 0 : 0.07,
  };
  const f = tall ? 56 : 42,
    slim = aspect < 0.62,
    ox = tall ? 0 : 0.19,
    oy = tall ? (slim ? 0.2 : 0.12) : 0;
  const list: Pose[] = [
    hero,
    { p: V(-1.5, 1.5, -3.2), t: V(-4.1, tall ? 3 : 2.5, -15), fov: f + 4, ox: 0, oy: 0 },
    { p: V(-1, 1.45, -13.2), t: V(-4.3, tall ? 3 : 2.45, -24.5), fov: f + 4, ox: 0, oy: 0 },
    { p: V(1.9, 1.7, -23.6), t: V(-4.6, 1.9, -30.6), fov: f + 2, ox: tall ? 0 : 0.1, oy: tall ? 0.1 : 0 },
    {
      p: tall ? V(2.8, 1.7, -29.4) : V(2.1, 1.6, -28.3),
      t: V(-6.6, 1.95, -29.95),
      fov: tall ? (slim ? 62 : 55) : 43,
      ox,
      oy: oy - 0.07,
    },
  ];
  // Then, for every shop: a look down the road, and an arrival. Each row is the shop's place and how far to stand from it: [z, x, y, dz, look x, look y, lens, extra step back on tall screens, how far to slide the picture down so the sign clears the header]
  let from = -29.95;
  for (const [z, x, y, dz, tx, ty, lens, back, drop] of [
    [-39.95, 1.7, 1.6, 1.9, -7, 1.75, 42, 1.3, 0.07],
    [-50.45, -1.5, 1.5, 0.75, -4.6, 1.32, 40, 0.5, 0],
    [-57.15, 2.3, 1.45, 2.4, -7.2, 1.25, 45, 0.6, 0.13],
    [-66.75, -0.7, 1.8, 1, -5.6, 1.5, 42, 1.6, 0],
    [-74.75, -1.35, 1.7, 0.6, -5.6, 1.5, 44, 1.6, 0],
  ]) {
    list.push(
      { p: V(1.6, 1.6, (from + z) / 2 + 2.6), t: V(-2.3, tall ? 2.6 : 2.15, z - 7), fov: f + 5, ox: 0, oy: 0 },
      {
        p: V(x + (tall ? back : 0), y, z + dz * (tall ? 0.55 : 1)),
        t: V(tx, ty, z),
        fov: tall ? (slim ? 60 : 52) : lens,
        ox,
        oy: oy - drop,
      },
    );
    from = z;
  }
  return list;
}
/** Puts the camera anywhere, for close-ups while working on the street */
interface Free {
  p: [number, number, number];
  t: [number, number, number];
  f: number;
}
/** Poses that are places to stop. The others are on the way */
const HALTS = [0, 4, 6, 8, 10, 12, 14];

export async function start(canvas: HTMLCanvasElement, walk: HTMLElement) {
  const lite = matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency || 8) < 4;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(40, 1, 0.2, 900),
    fog = new THREE.FogExp2('#cfe0ea', 0.006);
  scene.fog = fog;
  await breathe();
  const { mats, tar } = await materials(breathe);

  /* Build the place */
  const road = new THREE.Mesh(new THREE.PlaneGeometry(6.3, 150).rotateX(-Math.PI / 2).translate(0.1, 0, -48), tar);
  {
    const p = road.geometry.attributes.position,
      uv = road.geometry.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 2.6, p.getZ(i) / 2.6);
  }
  road.receiveShadow = true;
  scene.add(road);
  const { faces, swing } = town(mats, scene);
  await breathe();
  const shop = workshop(mats, scene),
    v8 = engine(mats);
  v8.group.position.copy(shop.stand);
  v8.group.rotation.y = Math.PI / 2 - 0.98;
  v8.group.scale.setScalar(1.22);
  v8.group.position.y += 0.23;
  scene.add(v8.group);
  await breathe();
  const sway = palms(mats, scene),
    flags = festoon(mats, scene),
    birds = gulls(scene),
    lights = glow(scene),
    rain = rainfall(scene, lite ? 900 : 2200),
    sleeper = dog(mats, scene),
    flock = pigeons(mats, scene);
  await breathe();
  // A cat on the scooter. It has seen the cursor and has opinions about it
  const cat = sitter(mats, 'cat', '#7a8088', '#4a5058', '#e9e6de');
  cat.g.scale.setScalar(1.35);
  cat.g.position.set(-4.23, 1.1, -5.83);
  cat.g.rotation.y = -1.45;
  scene.add(cat.g);
  const shops: Shop[] = [];
  let stall: ReturnType<typeof import('./shops').chai> | undefined;
  const dome = skyDome(),
    water = sea();
  scene.add(dome.mesh, water.mesh);

  /* Light it */
  const sun = new THREE.DirectionalLight('#fff', 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 14, far: 78 });
  sun.shadow.bias = -0.0032;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 1.6;
  scene.add(sun, sun.target);
  const wallLamp = new THREE.SpotLight('#ffdfb8', 0, 26, 0.6, 1, 1.6);
  wallLamp.position.set(-8.6, 0.3, -1.6);
  wallLamp.target.position.set(-9.1, 4.3, -8);
  const bulb = new THREE.PointLight('#ffe3c4', 0, 13, 1.5);
  bulb.position.copy(shop.bulb);
  const near = new THREE.PointLight('#ffdfc0', 0, 15, 1.5);
  scene.add(wallLamp, wallLamp.target, bulb, near);
  const fill = new THREE.HemisphereLight('#ffffff', '#8b8474', 0.4);
  scene.add(fill);
  const pmrem = new THREE.PMREMGenerator(renderer),
    skyOnly = new THREE.Scene(),
    envDome = skyDome();
  skyOnly.add(envDome.mesh);
  let env: THREE.WebGLRenderTarget | undefined;
  const target = skyHour;
  let dusk = 0,
    hour = target(),
    wet = raining() ? 1 : 0,
    lit = lightAt(hour, wet),
    envKey = '';
  function relight() {
    lit = lightAt(hour, wet);
    const u = [dome.u, envDome.u];
    for (const s of u) {
      (['zenith', 'horizon', 'glow', 'cloud'] as const).forEach((k) => s[k].value.copy(lit[k]));
      s.disc.value.copy(lit.disc);
      s.stars.value = lit.stars;
      s.night.value = lit.lamp;
      s.cover.value = wet;
    }
    envDome.u.sharp.value = 0;
    envDome.u.stars.value = 0;
    water.u.deep.value.copy(lit.sea);
    (['zenith', 'horizon', 'glow'] as const).forEach((k) => water.u[k].value.copy(lit[k]));
    water.u.disc.value
      .copy(lit.disc)
      .setY(lit.disc.y * 0.42)
      .normalize();
    water.u.spark.value = (1 - wet * 0.9) * (1 - lit.lamp * 0.6);
    fog.color.copy(lit.horizon);
    fog.density = 0.0062 + wet * 0.0095;
    sun.color.copy(lit.sun);
    sun.intensity = lit.power;
    renderer.toneMappingExposure = lit.exposure;
    scene.environmentIntensity = lit.sky;
    fill.intensity = 0.35 * lit.sky;
    fill.color.copy(lit.zenith).lerp(lit.horizon, 0.6);
    world.wet.value = wet;
    world.lamp.value = lit.lamp;
    (mats.bulb as THREE.MeshStandardMaterial).emissiveIntensity = 0.12 + lit.lamp * 5;
    wallLamp.intensity = lit.lamp * 74;
    dusk = lit.lamp;
    faces.forEach((f) => (f.emissiveIntensity = lit.lamp * 0.42));
    lights(lit.lamp, clamp(lit.power / 6));
    const key = `${hour.toFixed(1)}|${wet.toFixed(1)}`;
    if (key !== envKey) {
      envKey = key;
      const next = pmrem.fromScene(skyOnly, 0.02, 0.1, 10);
      scene.environment = next.texture;
      env?.dispose();
      env = next;
    }
  }

  /* The mirror under the wet road */
  const mirror = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 0 }),
    eye2 = new THREE.PerspectiveCamera(),
    FLIP = new THREE.Matrix4().makeScale(1, -1, 1),
    BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  eye2.matrixAutoUpdate = false;
  world.mirror.value = mirror.texture;
  const plane = new THREE.Plane(),
    cut = new THREE.Vector4(),
    q = new THREE.Vector4();
  let useMirror = !lite;
  function drawMirror() {
    eye2.matrixWorld.copy(FLIP).multiply(camera.matrixWorld).multiply(FLIP);
    eye2.matrixWorldInverse.copy(eye2.matrixWorld).invert();
    const P = eye2.projectionMatrix.copy(camera.projectionMatrix),
      e = P.elements;
    e[9] *= -1;
    world.mirrorMatrix.value.copy(BIAS).multiply(P).multiply(eye2.matrixWorldInverse);
    // Bend the near plane onto the road so nothing below it is drawn (Lengyel's oblique clipping)
    plane.set(V(0, 1, 0), -0.02).applyMatrix4(eye2.matrixWorldInverse);
    cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    q.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    cut.multiplyScalar(2 / cut.dot(q));
    e[2] = cut.x;
    e[6] = cut.y;
    e[10] = cut.z + 1;
    e[14] = cut.w;
    eye2.projectionMatrixInverse.copy(P).invert();
    road.visible = false;
    renderer.setRenderTarget(mirror);
    renderer.clear();
    renderer.render(scene, eye2);
    renderer.setRenderTarget(null);
    road.visible = true;
  }

  /* Size, scroll and pointer */
  let path = poses(1.6, false),
    W = 1,
    H = 1,
    dpr = 1,
    seen = true,
    arrive: number[] = [1],
    stay: number[] = [1];
  const cap = Math.min(devicePixelRatio || 1, lite ? 1.5 : 1.75);
  dpr = cap;
  const stops = [...walk.querySelectorAll<HTMLElement>('.stop')];
  const size = () => {
    W = canvas.clientWidth || 1;
    H = canvas.clientHeight || 1;
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    mirror.setSize(Math.ceil(W * dpr * 0.5), Math.ceil(H * dpr * 0.5));
    path = poses(W / H, H < 460);
    const top = walk.getBoundingClientRect().top;
    arrive = stops.map((s) => Math.max(1, s.getBoundingClientRect().top - top));
    stay = stops.map((s) => Math.max(1, s.offsetHeight - H));
  };
  /** Scroll position to a place on the walk, and how long the visitor has stood there (0 to 1) */
  const progress = (): [number, number] => {
    const y = scrollY - (walk.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(canvas).top) || 0));
    let from = 0;
    for (let i = 0; i < arrive.length; i++) {
      const a = HALTS[i],
        b = HALTS[i + 1];
      if (y < arrive[i]) {
        const f = clamp((y - from) / Math.max(1, arrive[i] - from));
        return [a + f * (b - a), i ? clamp(1 - f * 3) : 0];
      }
      from = arrive[i] + stay[i];
      if (y < from || i === arrive.length - 1) return [b, clamp((y - arrive[i]) / stay[i])];
    }
    return [0, 0];
  };
  /** With motion off the camera stands at the nearest stop */
  const nearest = () => {
    const [p] = progress();
    return HALTS.reduce((a, b) => (Math.abs(b - p) < Math.abs(a - p) ? b : a));
  };
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  walk.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'mouse') {
        mouse.x = (e.clientX / innerWidth) * 2 - 1;
        mouse.y = (e.clientY / innerHeight) * 2 - 1;
      }
    },
    { passive: true },
  );

  const A = V(0, 0, 0),
    B = V(0, 0, 0),
    ray = new THREE.Raycaster(),
    nudge = swing.map(() => 0),
    touch = world.touch.value,
    splash = world.splash.value;
  let free: Free | undefined,
    over = false,
    u = 0,
    push = 0,
    turn = 0.6,
    revs = 0,
    wantRev = 0;
  const spline = (get: (p: Pose) => THREE.Vector3, k: number, f: number, out: THREE.Vector3) => {
    const at = (i: number) => get(path[clamp(i, 0, path.length - 1)]),
      [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)],
      f2 = f * f,
      f3 = f2 * f;
    for (const x of ['x', 'y', 'z'] as const)
      out[x] =
        0.5 *
        (2 * b[x] +
          (c[x] - a[x]) * f +
          (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * f2 +
          (3 * b[x] - a[x] - 3 * c[x] + d[x]) * f3);
    return out;
  };
  function look(t: number) {
    const k = Math.min(path.length - 2, Math.floor(u)),
      f = Math.min(1, u - k),
      a = path[k],
      b = path[k + 1],
      e = ease(f);
    spline((p) => p.p, k, f, A);
    spline((p) => p.t, k, f, B);
    if (push) A.lerp(B, push * 0.09);
    const halt = HALTS.reduce((m, h) => (Math.abs(h - u) < Math.abs(m - u) ? h : m)),
      away = Math.abs(u - halt),
      stand = Math.max(0, 1 - away * 2),
      drift = calm() ? 0 : 1;
    A.x += (mouse.sx * 0.28 + Math.sin(t * 0.23) * 0.09) * drift;
    A.y +=
      (-mouse.sy * 0.12 + Math.sin(t * 0.31) * 0.035) * drift + Math.abs(Math.sin(u * 9)) * 0.035 * (1 - stand) * drift;
    B.x += mouse.sx * 0.1 * drift;
    if (free) {
      A.set(...free.p);
      B.set(...free.t);
    }
    camera.position.copy(A);
    camera.lookAt(B);
    camera.fov = a.fov + (b.fov - a.fov) * e;
    camera.aspect = W / H;
    const ox = a.ox + (b.ox - a.ox) * e,
      oy = a.oy + (b.oy - a.oy) * e;
    camera.setViewOffset(W, H, ox * W, oy * H, W, H);
    if (free) {
      camera.fov = free.f;
      camera.clearViewOffset();
    }
    camera.updateMatrixWorld();
    // The sun's shadow covers only what is near, so it stays sharp. It moves in whole steps to stop the edges crawling
    const cx = A.x + (B.x - A.x) * 0.35 - 2,
      cz = A.z + (B.z - A.z) * (u < 1 ? 0.62 : 0.5),
      g = 0.5;
    sun.target.position.set(Math.round(cx / g) * g, 2, Math.round(cz / g) * g);
    sun.position.copy(sun.target.position).addScaledVector(lit.dir, 45);
    sun.target.updateMatrixWorld();
    // Two lights follow the visitor. Out on the road one is a street lamp; at a shop it becomes the daylight bouncing in, and the other is the shop's own bulb
    const here = Math.max(0, HALTS.indexOf(halt < 4 ? 4 : halt) - 1),
      room = halt < 4 && u < 2.6 ? 0 : 1 - clamp((away - 0.5) / 0.45),
      inside = u < 4 ? clamp((u - 2.6) / 0.7) : room,
      dim = Math.abs(inside * 2 - 1);
    if (inside > 0.5) near.position.set(Math.min(A.x - 0.6, -1.4), 2.5, SPOTS[here]);
    else near.position.set(u < 1.2 ? -2.9 : 3, 3.4, u < 1.2 ? -5.2 : A.z - 5);
    near.intensity = (inside > 0.5 ? (dusk * 24 + (1 - dusk) * 30) * SOFT[here] : dusk * 34) * dim;
    near.color.set('#ffdfc0').lerp(DAYLIGHT, inside > 0.5 ? 1 - dusk : 0);
    const lamp = u < 4 ? 1 : clamp(1.35 - away * 1.45);
    bulb.position.copy(here && shops[here - 1] ? shops[here - 1].bulb : shop.bulb);
    bulb.intensity = (11 + dusk * 9) * lamp * (here === 5 ? 0.25 : here === 2 ? 0.1 : 1);
    if (stall) stall.group.visible = u > 3.5 && A.z > -52;
  }
  function pose(t: number, dt: number) {
    world.t.value = dome.u.t.value = water.u.t.value = t;
    const wind = 1 + wet * 1.1;
    sway(t, wind, lit.dir);
    flags(t, wind);
    birds(t, lit.cloud);
    rain(t, wet, camera.position, lit.horizon);
    sleeper(t);
    flock(t, dt, u > 1.3);
    splash.z += dt;
    if (u < 3) {
      cat.head.rotation.set(
        Math.sin(t * 0.7) * 0.03,
        -mouse.sx * 0.95 - 0.1 + Math.sin(t * 0.3) * 0.08,
        -mouse.sy * 0.45,
        'YXZ',
      );
      cat.tail.rotation.set(Math.sin(t * 1.6) * 0.12, Math.sin(t * 0.8) * 0.3, 0);
    }
    touch.w += ((over && dt ? 1 : 0) - touch.w) * Math.min(1, dt * 4);
    shops.forEach((s, i) => {
      const near = Math.abs(A.z - s.z) < 17 && u > 4.05,
        on = Math.abs(u - HALTS[i + 2]) < 0.6;
      s.group.visible = near;
      if (near) s.step(t, dt, on, mouse.sx);
    });
    stall?.step(t, dt, HALTS.filter((h) => h && u > h - 0.5).length, camera);
    shop.fan.rotation.y = t * 2.4;
    revs += ((u > 3 && u < 5 ? 1 : 0.35) + wantRev - revs) * Math.min(1, dt * 2.4);
    wantRev = Math.max(0, wantRev - dt * 2.2);
    turn += dt * revs * 3.1;
    v8.set(turn);
    swing.forEach(({ g, k }, i) => {
      nudge[i] *= Math.exp(-dt * 1.1);
      g.rotation.x = Math.sin(t * 1.4 + k) * 0.035 * wind + Math.sin(t * 6) * nudge[i];
    });
  }

  let since = 0,
    ticks = 0,
    frames = 0,
    clock = 20,
    last = 0,
    running = false,
    slow = 0,
    fast = 0,
    info = { calls: 0, triangles: 0 };
  /* X-ray: the left part of the picture is drawn again as bare triangles, up to a line the visitor can drag */
  let split = 0;
  const wire = new THREE.MeshBasicMaterial({ wireframe: true, color: '#9fd4ff', transparent: true, opacity: 0.34 }),
    NAVY = new THREE.Color('#0a1734'),
    soft = [dome.mesh, water.mesh, rain.mesh, lights.group];
  addEventListener('sm:xray', (e) => {
    split = (e as CustomEvent<number>).detail;
    if (!running) draw();
  });
  function draw() {
    look(clock);
    renderer.shadowMap.needsUpdate = calm() || !lite ? frames % 2 === 0 || calm() : frames % 6 === 0;
    world.hasMirror.value = useMirror && wet > 0.02 ? 1 : 0;
    renderer.info.autoReset = false;
    renderer.info.reset();
    if (world.hasMirror.value) drawMirror();
    const line = Math.round(split * W);
    if (line) {
      renderer.setScissorTest(true);
      renderer.setScissor(line, 0, Math.max(1, W - line), H);
    }
    if (line < W) renderer.render(scene, camera);
    shown = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
    if (line) {
      const was = soft.map((o) => o.visible),
        tone = fog.color.clone(),
        thick = fog.density;
      soft.forEach((o) => (o.visible = false));
      fog.color.copy(NAVY);
      fog.density = 0.022;
      scene.background = NAVY;
      scene.overrideMaterial = wire;
      renderer.setScissor(0, 0, line, H);
      renderer.shadowMap.enabled = false;
      renderer.render(scene, camera);
      renderer.shadowMap.enabled = true;
      scene.overrideMaterial = null;
      scene.background = null;
      fog.color.copy(tone);
      fog.density = thick;
      soft.forEach((o, i) => (o.visible = was[i]));
      renderer.setScissorTest(false);
    }
    info = shown;
    frames++;
  }
  let shown = info;
  const settle = (dt: number) => {
    const h = target(),
      r = raining() ? 1 : 0;
    let gap = h - hour;
    if (gap < -12) gap += 24;
    if (gap > 12) gap -= 24;
    const moving = Math.abs(gap) > 0.004 || Math.abs(r - wet) > 0.002;
    if (!moving) return false;
    const k = 1 - Math.exp(-dt * 2.6);
    hour = (hour + (Math.abs(gap) < 0.02 ? gap : gap * k) + 24) % 24;
    wet = Math.abs(r - wet) < 0.01 ? r : wet + (r - wet) * k;
    relight();
    return true;
  };
  function tick(now: number) {
    if (!running) return;
    requestAnimationFrame(tick);
    const raw = Math.max(0, now - last),
      dt = Math.min(0.05, raw / 1000);
    last = now;
    clock += dt;
    settle(dt);
    const [goal, wait] = progress(),
      ease7 = 1 - Math.exp(-dt * 7);
    u += (goal - u) * ease7;
    push += (wait - push) * ease7;
    feel();
    ticks++;
    if (now - since > 500) {
      if (split)
        dispatchEvent(
          new CustomEvent('sm:stats', { detail: { fps: Math.round((ticks * 1000) / (now - since)), ...info, dpr } }),
        );
      since = now;
      ticks = 0;
    }
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3);
    mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3);
    pose(clock, dt);
    draw();
    // Drop sharpness, then the mirror, when a machine cannot keep up. Climb back only after a long calm spell
    if (raw < 250) {
      if (raw > 24) {
        slow++;
        fast = 0;
      } else {
        fast++;
        slow = Math.max(0, slow - 0.5);
      }
      if (slow > 40) {
        slow = 0;
        if (dpr > 0.8) {
          dpr = Math.max(0.75, dpr * 0.84);
          size();
        } else useMirror = false;
      } else if (fast > 900 && dpr < cap) {
        fast = 0;
        dpr = Math.min(cap, dpr * 1.1);
        size();
      }
    }
  }
  const still = () => {
    if (running) return;
    hour = target();
    wet = raining() ? 1 : 0;
    relight();
    u = nearest();
    push = 0;
    look(clock);
    pose(clock, 0);
    draw();
  };
  const update = () => {
    const go = seen && !calm() && !document.hidden && !document.querySelector('dialog[open]');
    if (go && !running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(tick);
    } else if (!go) running = false;
    if (calm() && seen) still();
    root.dataset.running = String(running);
  };

  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    update();
  }).observe(canvas);
  new ResizeObserver(() => {
    size();
    if (!running) {
      look(clock);
      draw();
    }
  }).observe(canvas);
  document.addEventListener('visibilitychange', update);
  for (const t of ['sm:motion', 'sm:dialog'] as const) addEventListener(t, update);
  addEventListener('sm:sky', () => {
    if (!running) still();
  });
  addEventListener(
    'scroll',
    () => {
      if (calm() && seen) {
        if (nearest() !== u) still();
      }
    },
    { passive: true },
  );
  /* What the visitor touches: windows light up, curtains and signs stir, puddles ring */
  const ndc = new THREE.Vector2(),
    aim = (e: { clientX: number; clientY: number }) => {
      const r = canvas.getBoundingClientRect();
      ndc.set(((e.clientX - r.left) / W) * 2 - 1, 1 - ((e.clientY - r.top) / H) * 2);
    },
    hear = (text: string) => dispatchEvent(new CustomEvent('sm:hear', { detail: text })),
    hit = V(0, 0, 0);
  const cross = (axis: 'x' | 'y', at: number) => {
    const o = ray.ray.origin,
      d = ray.ray.direction,
      k = (at - o[axis]) / d[axis];
    return k > 0 && Number.isFinite(k) ? hit.copy(o).addScaledVector(d, k) : null;
  };
  /** Whatever answers a click under the pointer. The cursor turns into a hand over the same things */
  const close = (p: THREE.Vector3, r: number) => ray.ray.distanceToPoint(p) < r && p.distanceTo(camera.position) < 16;
  function under(): (() => void) | undefined {
    const i = swing.findIndex(({ g }) => close(hit.set(g.position.x, g.position.y - 0.4, g.position.z), 0.42));
    if (i >= 0)
      return () => {
        nudge[i] = 0.5;
        blip(note(i), 0.18);
        dispatchEvent(new CustomEvent('sm:sign', { detail: swing[i].t }));
      };
    if (u < 2 && close(hit.copy(cat.g.position).setY(1.4), 0.4))
      return () => {
        hear('The cat has seen your cursor. It isn’t impressed.');
        blip(620, 0.3, 'sine');
      };
    if (close(hit.set(-5.35, 0.3, -31.55), 0.5)) return () => dispatchEvent(new Event('sm:pet'));
    if (stall?.group.visible && close(stall.hit, 1.3))
      return () => {
        stall?.pour();
        dispatchEvent(new Event('sm:chai'));
      };
  }
  let stirred = false;
  function feel() {
    if (!stirred) return;
    ray.setFromCamera(ndc, camera);
    walk.style.cursor = under() ? 'pointer' : '';
    const w = cross('x', FRONT);
    over = !!w && w.y > 0.2 && w.y < 7 && w.z < -8 && w.z > -90;
    if (over) touch.set(hit.x, hit.y, hit.z, touch.w);
    swing.forEach(({ g }, i) => {
      if (nudge[i] < 0.08 && ray.ray.distanceToPoint(hit.set(g.position.x, g.position.y - 0.4, g.position.z)) < 0.42)
        nudge[i] = 0.3;
    });
  }
  const wetAt = () => {
    const w = cross('y', 0);
    if (w && Math.abs(w.x) < 3.1) splash.set(w.x, w.z, 0, 0);
  };
  walk.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      aim(e);
      stirred =
        e.target === canvas ||
        (e.target as Element).classList.contains('hero') ||
        !(e.target as Element).closest('.enamel');
      if (wet > 0.3 && splash.z > 0.45) {
        ray.setFromCamera(ndc, camera);
        wetAt();
      }
    },
    { passive: true },
  );
  walk.addEventListener('pointerleave', () => {
    over = stirred = false;
  });
  walk.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a, button, input, .enamel, .tools')) return;
    aim(e);
    ray.setFromCamera(ndc, camera);
    wetAt();
    const act = under();
    if (act) return act();
    const here = HALTS.findIndex((h) => h && Math.abs(h - u) < 0.6) - 1;
    if (here === 0) {
      wantRev = 4;
      blip(90, 0.4, 'sawtooth');
    } else if (here > 0) shops[here - 1]?.tap();
  });
  addEventListener('sm:pour', () => stall?.pour());
  stops.forEach((s, i) => {
    for (const e of ['pointerenter', 'focus'])
      s.querySelector('.btn')?.addEventListener(e, () => {
        if (i) shops[i - 1]?.tap();
        else wantRev = 4;
      });
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    running = false;
    root.dataset.hero = 'off';
  });

  size();
  relight();
  u = calm() ? nearest() : progress()[0];
  look(clock);
  pose(clock, 0);
  await renderer.compileAsync(scene, camera);
  draw();
  root.dataset.hero = 'on';
  dispatchEvent(new Event('sm:hero'));
  update();
  /* The rest of the street arrives once the first view is on screen, a shop at a time so scrolling stays smooth */
  void (async () => {
    const s = await import('./shops');
    s.televisions(mats);
    const add = async (g: THREE.Group) => {
      await breathe();
      await renderer.compileAsync(g, camera, scene);
      g.visible = false;
      scene.add(g);
      await breathe();
    };
    for (const make of [
      s.clinic,
      s.cabinet,
      s.garage,
      (m: typeof mats) =>
        s.electronics(m, (k) => {
          if (Math.abs(u - 12) < 0.5) dispatchEvent(new CustomEvent('sm:key', { detail: k }));
        }),
    ]) {
      const one = make(mats);
      await add(one.group);
      shops.push(one);
    }
    const last = s.island(mats);
    await add(last.group);
    shops.push(last);
    stall = s.chai(mats);
    await add(stall.group);
    root.dataset.shops = 'on';
    if (!running) still();
  })().catch(console.error);
  // Used by the tests and the poster script
  (window as unknown as Record<string, unknown>).__hero = (
    o: { dpr?: number; at?: number; push?: number; time?: number; hour?: number; cam?: Free } = {},
  ) => {
    free = o.cam;
    if (o.dpr) {
      dpr = o.dpr;
      size();
    }
    if (o.time != null) clock = o.time;
    if (o.hour != null) {
      hour = o.hour;
      relight();
    }
    if (o.at != null) {
      running = false;
      u = o.at;
      push = o.push ?? 0;
      frames = 0;
      look(clock);
      pose(clock, 0);
      draw();
    }
    return { ...info, running, dpr, hour, wet, u, time: clock };
  };
}
