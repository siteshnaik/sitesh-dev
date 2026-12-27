export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const root = document.documentElement;
export const calm = () => root.classList.contains('calm');
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
export const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
export function el(tag: string, cls = '', text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

/* Sound is off until asked for, and never plays while motion is paused */
let on = false;
let ac: AudioContext | undefined;
export const soundOn = () => on;
export function setSound(v: boolean) { on = v; if (v) { ac ||= new AudioContext(); void ac.resume(); } }
export function blip(f = 440, t = 0.09, type: OscillatorType = 'triangle') {
  if (!on || !ac || calm()) return;
  const o = ac.createOscillator(), g = ac.createGain(), now = ac.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(f, now);
  o.frequency.exponentialRampToValueAtTime(type === 'sine' ? f * 0.5 : f * 1.5, now + t);
  g.gain.setValueAtTime(0.1, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + t);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(now + t);
}
/** Every sound on the street comes from one scale, so any mix of clicks still sounds like music */
export const note = (i: number) => 261.6 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16][((i % 8) + 8) % 8] / 12);
export const tune = (...f: number[]) => f.forEach((x, i) => setTimeout(() => blip(x, 0.16), i * 85));

/** Soft filtered noise: the shutter's rattle, or a hush of rain */
export function hush(kind: 'rattle' | 'rain') {
  if (!on || !ac || calm()) return;
  const n = kind === 'rattle' ? 0.9 : 2.2, b = ac.createBuffer(1, ac.sampleRate * n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) { const t = i / ac.sampleRate; d[i] = (Math.random() * 2 - 1) * (kind === 'rattle' ? Math.max(0, Math.sin(t * 150)) ** 6 * (1 - t / n) : Math.sin((t / n) * Math.PI)); }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = kind === 'rattle' ? 'bandpass' : 'lowpass'; f.frequency.value = kind === 'rattle' ? 1700 : 900; g.gain.value = kind === 'rattle' ? 0.35 : 0.05;
  s.connect(f).connect(g).connect(ac.destination); s.start();
}

/** Confetti, only ever as a reward */
export function burst(node: Element, n = 18, power = 170) {
  if (calm()) return;
  const r = node.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const b = el('span', 'bit'), a = rand(0, 6.28), d = rand(0.35, 1) * power, s = rand(-400, 400);
    b.style.background = `var(--${['pop', 'zing', 'cob', 'hot'][i % 4]})`;
    if (i % 2) b.style.borderRadius = '50%';
    document.body.append(b);
    const dx = x + Math.cos(a) * d, dy = y + Math.sin(a) * d;
    b.animate([
      { transform: `translate(${x}px,${y}px) scale(1.2)` },
      { transform: `translate(${dx}px,${dy}px) rotate(${s}deg)`, offset: 0.45, easing: 'ease-in' },
      { transform: `translate(${dx}px,${dy + 220}px) rotate(${s * 2}deg) scale(0)` },
    ], { duration: rand(650, 1150), easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => b.remove();
  }
}
