import * as THREE from 'three';

/**
 * Every surface on the street is painted here at start-up: no texture files are downloaded.
 * Noise becomes a height field, and the height field becomes both the colour and the normal map.
 */
export const rng = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
type Field = Float32Array;
const N = 512;

/** Value noise that repeats at its edges. fx and fy are cells across each side */
function noise(fx: number, fy: number, octaves: number, seed: number): Field {
  const out = new Float32Array(N * N),
    r = rng(seed);
  let amp = 0.5,
    sum = 0;
  for (let o = 0; o < octaves; o++) {
    const gx = Math.min(N, fx << o),
      gy = Math.min(N, fy << o),
      grid = Float32Array.from({ length: gx * gy }, r);
    sum += amp;
    for (let y = 0; y < N; y++) {
      const v = (y / N) * gy,
        y0 = v | 0,
        ty = v - y0,
        sy = ty * ty * (3 - 2 * ty),
        a = y0 * gx,
        b = ((y0 + 1) % gy) * gx;
      for (let x = 0; x < N; x++) {
        const u = (x / N) * gx,
          x0 = u | 0,
          x1 = (x0 + 1) % gx,
          tx = u - x0,
          sx = tx * tx * (3 - 2 * tx);
        const top = grid[a + x0] + (grid[a + x1] - grid[a + x0]) * sx,
          low = grid[b + x0] + (grid[b + x1] - grid[b + x0]) * sx;
        out[y * N + x] += (top + (low - top) * sy) * amp;
      }
    }
    amp *= 0.5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}
const texture = (data: Uint8Array, colour: boolean) => {
  const t = new THREE.DataTexture(data, N, N);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};
function surface(height: Field, strength: number, tone: (i: number) => [number, number, number]) {
  const c = new Uint8Array(N * N * 4),
    n = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x,
        dx = (height[y * N + ((x + 1) % N)] - height[y * N + ((x + N - 1) % N)]) * strength,
        dy = (height[((y + 1) % N) * N + x] - height[((y + N - 1) % N) * N + x]) * strength,
        l = 1 / Math.hypot(dx, dy, 1),
        t = tone(i);
      for (let k = 0; k < 3; k++) c[i * 4 + k] = Math.max(0, Math.min(255, t[k] * 255));
      n[i * 4] = (-dx * l * 0.5 + 0.5) * 255;
      n[i * 4 + 1] = (-dy * l * 0.5 + 0.5) * 255;
      n[i * 4 + 2] = (l * 0.5 + 0.5) * 255;
      c[i * 4 + 3] = n[i * 4 + 3] = 255;
    }
  return { map: texture(c, true), normalMap: texture(n, false) };
}
const step = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Lime plaster: trowel marks, rain streaks, and patches where old paint has let go */
export function plaster() {
  const low = noise(3, 3, 5, 11),
    fine = noise(48, 48, 3, 12),
    streak = noise(14, 1, 5, 13),
    peel = noise(7, 6, 5, 14),
    h = new Float32Array(N * N);
  for (let i = 0; i < h.length; i++) h[i] = low[i] * 0.9 + fine[i] * 0.32 - step(0.67, 0.69, peel[i]) * 0.1;
  return surface(h, 5, (i) => {
    const p = step(0.67, 0.69, peel[i]),
      c = 0.9 + (low[i] - 0.5) * 0.2 + (fine[i] - 0.5) * 0.07 - step(0.55, 0.85, streak[i]) * 0.1 - p * 0.03;
    return [c * (1 - p * 0.01), c * (1 - p * 0.02), c * (0.985 - p * 0.05)];
  });
}
/** Tarmac with loose stones, worn tracks and hairline cracks */
export function tarmac() {
  const grit = noise(170, 170, 2, 21),
    low = noise(3, 3, 4, 22),
    crack = noise(4, 4, 5, 23),
    h = new Float32Array(N * N);
  for (let i = 0; i < h.length; i++)
    h[i] = grit[i] * 0.55 + low[i] * 0.3 - (1 - step(0, 0.012, Math.abs(crack[i] - 0.5))) * 0.35;
  return surface(h, 3.4, (i) => {
    const c =
      0.46 + (grit[i] - 0.5) * 0.36 + (low[i] - 0.5) * 0.2 - (1 - step(0, 0.01, Math.abs(crack[i] - 0.5))) * 0.17;
    return [c, c * 1.0, c * 1.02];
  });
}
/** Cut stone laid in a running bond */
export function stone() {
  const low = noise(6, 6, 5, 31),
    fine = noise(80, 80, 2, 32),
    h = new Float32Array(N * N),
    shade = new Float32Array(N * N),
    r = rng(33),
    tones = Array.from({ length: 64 }, r),
    rows = 8,
    cols = 4;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x,
        row = ((y / N) * rows) | 0,
        u = ((x / N) * cols + (row % 2) * 0.5) % cols,
        v = ((y / N) * rows) % 1,
        uu = u % 1,
        edge = Math.min(Math.min(uu, 1 - uu) * 2, Math.min(v, 1 - v)),
        k = step(0.015, 0.09, edge);
      h[i] = k * 0.8 + low[i] * 0.35 * k + fine[i] * 0.14;
      shade[i] = 0.42 + k * (0.3 + tones[row * 4 + (u | 0)] * 0.13) + (low[i] - 0.5) * 0.2 + (fine[i] - 0.5) * 0.1;
    }
  return surface(h, 3.2, (i) => [shade[i], shade[i] * 0.975, shade[i] * 0.93]);
}
/** Painted wood: grain runs up and down */
export function wood() {
  const grain = noise(56, 2, 4, 41),
    low = noise(4, 3, 4, 42);
  const h = new Float32Array(N * N);
  for (let i = 0; i < h.length; i++) h[i] = grain[i] * 0.55 + low[i] * 0.2;
  return surface(h, 2.4, (i) => {
    const c = 0.88 + (grain[i] - 0.5) * 0.26 + (low[i] - 0.5) * 0.18;
    return [c, c, c];
  });
}
/** A lit room behind glass: curtains, a shelf line, a lamp. Shared by every window */
export function room() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d')!;
  const bg = g.createRadialGradient(128, 90, 10, 128, 128, 190);
  bg.addColorStop(0, '#fff');
  bg.addColorStop(0.45, '#d9d2c2');
  bg.addColorStop(1, '#6b6456');
  g.fillStyle = bg;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = 'rgba(40,30,20,.55)';
  g.fillRect(0, 172, 256, 6);
  for (const [x, w, h] of [
    [84, 16, 30],
    [106, 10, 42],
    [122, 20, 24],
    [150, 12, 36],
  ])
    g.fillRect(x, 172 - h, w, h);
  for (const side of [0, 1])
    for (let i = 0; i < 9; i++) {
      const x = side ? 256 - i * 9 - 9 : i * 9;
      g.fillStyle = i % 2 ? 'rgba(255,250,235,.62)' : 'rgba(200,190,170,.62)';
      g.fillRect(x, 0, 9, 256);
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
/** Soft round falloff for halos, pools of light and contact shadows */
export function falloff() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!,
    r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    r.addColorStop(t, `rgba(255,255,255,${((1 - t) ** 2.4).toFixed(3)})`);
  }
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/* ---------- Sign painting ---------- */
export const SIGN = 'Shrikhand, "Cooper Black", serif',
  PLAIN = '"Hanken Grotesk", sans-serif';
const fit = (g: CanvasRenderingContext2D, text: string, font: string, width: number, max: number) => {
  let s = max;
  do g.font = `${font.replace('$', `${s}`)}`;
  while (g.measureText(text).width > width && (s -= 2) > 8);
  return s;
};
/** Rubs paint away the way sun and rain do, more towards the bottom */
function weather(g: CanvasRenderingContext2D, w: number, h: number, seed: number, amount: number) {
  const r = rng(seed);
  g.save();
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < amount; i++) {
    const x = r() * w,
      y = h * r() ** 0.7,
      s = 1 + r() ** 5 * 13;
    g.globalAlpha = 0.25 + r() * 0.5;
    g.beginPath();
    g.ellipse(x, y, s * (0.5 + r()), s * 0.6, r() * 3, 0, 7);
    g.fill();
  }
  for (let i = 0; i < amount / 22; i++) {
    g.globalAlpha = 0.05 + r() * 0.12;
    g.fillRect(r() * w, r() * h * 0.7, 1 + r() * 5, 60 + r() * 320);
  }
  g.restore();
}
const finish = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 12;
  return t;
};

/** The name, painted straight onto the end wall of the first house */
export function nameSign() {
  const W = 2048,
    H = 1500,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  g.lineJoin = 'round';
  const word = (t: string, y: number, width: number, max: number) => {
    const s = fit(g, t, `400 $px ${SIGN}`, width, max),
      k = s * 0.055;
    for (let i = 14; i > 0; i--) {
      g.fillStyle = '#86aee0';
      g.fillText(t, W / 2 + (k * i) / 14 + k * 0.35, y + (k * i) / 14 + k * 0.35);
    } // cast shade
    g.strokeStyle = '#f4f2ea';
    g.lineWidth = s * 0.035;
    g.strokeText(t, W / 2, y);
    const f = g.createLinearGradient(0, y - s * 0.75, 0, y + s * 0.1);
    f.addColorStop(0, '#3a63da');
    f.addColorStop(0.52, '#1f3fae');
    f.addColorStop(0.53, '#18338f');
    f.addColorStop(1, '#22479f');
    g.fillStyle = f;
    g.fillText(t, W / 2, y);
  };
  word('Sitesh', 560, 1180, 470);
  word('Madkaikar', 1010, 1900, 470);
  // A painted ribbon with the job on it
  g.fillStyle = '#1d7a6c';
  g.beginPath();
  g.moveTo(330, 1150);
  g.lineTo(1718, 1150);
  g.lineTo(1660, 1222);
  g.lineTo(1718, 1294);
  g.lineTo(330, 1294);
  g.lineTo(388, 1222);
  g.closePath();
  g.fill();
  g.strokeStyle = '#f4f2ea';
  g.lineWidth = 5;
  g.stroke();
  g.fillStyle = '#f7f5ee';
  fit(g, 'Full-stack developer', `400 $px ${SIGN}`, 1120, 104);
  g.fillText('Full-stack developer', W / 2, 1254);
  // Scrolls either side, one brush stroke each
  g.strokeStyle = '#1d7a6c';
  g.lineCap = 'round';
  for (const d of [-1, 1]) {
    const x = W / 2 + d * 640;
    for (const [a, b] of [
      [14, 0],
      [9, 34],
    ]) {
      g.lineWidth = a;
      g.beginPath();
      g.moveTo(x, 330 + b);
      g.bezierCurveTo(x + d * 110, 250 + b, x + d * 230, 330 + b, x + d * 250, 420 + b);
      g.bezierCurveTo(x + d * 256, 480, x + d * 180, 480, x + d * 186, 424 + b);
      g.stroke();
    }
  }
  weather(g, W, H, 7, 1500);
  return finish(c);
}
/** A painted board */
export function board(text: string, w: number, h: number, bg: string, fg: string, line: string, small = '') {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = line;
  g.lineWidth = h * 0.028;
  g.strokeRect(h * 0.09, h * 0.09, w - h * 0.18, h - h * 0.18);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const s = fit(g, text, `400 $px ${SIGN}`, w - h * 0.62, h * (small ? 0.5 : 0.64)),
    y = h * (small ? 0.42 : 0.53);
  g.fillStyle = 'rgba(0,0,0,.28)';
  g.fillText(text, w / 2 + s * 0.05, y + s * 0.05);
  g.fillStyle = fg;
  g.fillText(text, w / 2, y);
  if (small) {
    fit(g, small, `600 $px ${PLAIN}`, w * 0.8, h * 0.15);
    g.fillText(small, w / 2, h * 0.78);
  }
  g.globalCompositeOperation = 'source-atop';
  const r = rng(text.length * 97 + w);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '20,24,30'},${r() * 0.09})`;
    g.fillRect(r() * w, r() * h, r() * 60, 1 + r() * 3);
  }
  return finish(c);
}
