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
export const tune = (...f: number[]) => f.forEach((x, i) => setTimeout(() => blip(x, 0.16), i * 85));

/** Confetti, only ever as a reward */
export function burst(node: Element, n = 18, power = 170) {
  if (calm()) return;
  const r = node.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const b = el('span', 'bit'), a = rand(0, 6.28), d = rand(0.35, 1) * power, s = rand(-400, 400);
    b.style.background = `var(--${['pop', 'zing', 'k', 'hot'][i % 4]})`;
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
