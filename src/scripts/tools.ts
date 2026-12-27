import { crew } from '../data/site';
import { $, blip, calm, note, root, soundOn, store, tune } from './lib';
import { toggleSound } from './shell';
import { raining, setRain, setSky, skyChoice, skyHour } from './sky';

/** The controls over the street: stops, light and rain, X-ray, and a line of text for whoever was just clicked. */

/* ---------- Someone on the street says something ---------- */
let quiet = 0;
export function hear(text: string) {
  const p = $('hear');
  p.textContent = text;
  clearTimeout(quiet);
  quiet = window.setTimeout(() => (p.textContent = ''), 2600 + text.length * 45);
}
addEventListener('sm:hear', (e) => hear((e as CustomEvent<string>).detail));
const KEEPERS: Record<string, string> = {
  'Laravel Café': 'laravel',
  MySQL: 'mysql',
  'Pi Bakery': 'pi',
  Linux: 'linux',
  Docker: 'docker',
  PHP: 'php',
};
addEventListener('sm:sign', (e) => {
  const c = crew.find((k) => k.id === KEEPERS[(e as CustomEvent<string>).detail]);
  if (c) hear(`${c.shop}: “${c.says}”`);
});
let glasses = 0;
export function chai() {
  glasses++;
  tune(note(0), note(2), note(4));
  return [
    'One cutting chai. No charge.',
    'Another one? It’s a long street.',
    'Third glass. We should talk business.',
    'You may not sleep tonight. Good, more code.',
  ][Math.min(glasses, 4) - 1];
}
addEventListener('sm:chai', () => hear(chai()));
export function pet() {
  const n = (Number(store.get('sm-pets')) || 0) + 1;
  store.set('sm-pets', String(n));
  return n === 1
    ? 'The dog opens one eye, approves, and goes back to sleep.'
    : `Pet number ${n}. The dog is keeping count.`;
}
addEventListener('sm:pet', () => hear(pet()));

/* ---------- Light and rain ---------- */
const hour = $<HTMLInputElement>('hour'),
  wet = $<HTMLInputElement>('c-rain');
const clock = (h: number) =>
  `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
const showSky = () => {
  const h = skyHour(),
    live = skyChoice() === 'live';
  if (document.activeElement !== hour || live) hour.value = String(h);
  $('hour-out').textContent = `${clock(h)}${live ? ' (now)' : ''}`;
  hour.setAttribute('aria-valuetext', clock(h));
  wet.checked = raining();
  $('now').textContent = live ? `${clock(h)} in Goa` : clock(h);
};
hour.oninput = () => setSky(hour.value);
wet.onchange = () => setRain(wet.checked);
$('b-live').onclick = () => {
  setSky('live');
  blip(note(3));
};
showSky();
setInterval(showSky, 5000);
addEventListener('sm:sky', showSky);

/* ---------- Sound: the street's own noise is only fetched once someone asks for it ---------- */
const ears = $<HTMLInputElement>('c-sound');
let playing = false;
ears.onchange = () => toggleSound();
addEventListener('sm:sound', () => {
  ears.checked = soundOn();
  if (playing || !soundOn()) return;
  playing = true;
  void import('./ambience').then((m) => m.ambience());
});

/* ---------- X-ray ---------- */
const NOTES: Record<string, string> = {
  hero: 'No model files are downloaded. Every house, palm and cat is made from numbers in the code.',
  work: 'Parts that share a material are joined into one mesh. That’s how a street this full needs so few draw calls.',
  clinic: 'The dog is a handful of tubes. Each has a short list of widths and heights along a curve.',
  'cable-box': 'All the moving lookups are one instanced mesh: 14 dots for the price of one.',
  'apex-garage':
    'The car is 45 cross-sections joined together. Its paint reflects a small blurred copy of the live sky.',
  nonet: 'Turn on the rain and the street is drawn a second time, upside down, to put reflections in the road.',
  lantern:
    'Two lights walk with you. Each is a street lamp until you reach a shop, then it becomes the daylight bouncing in.',
};
let split = 0.5,
  on = false,
  here = 'hero',
  run = 0;
const line = $('x-line'),
  tell = (v: number) => {
    dispatchEvent(new CustomEvent('sm:xray', { detail: v }));
  };
const put = (v: number) => {
  split = Math.max(0, Math.min(1, v));
  line.style.left = `${Math.max(3, Math.min(97, split * 100))}%`;
  line.setAttribute('aria-valuenow', String(Math.round(split * 100)));
  line.setAttribute('aria-valuetext', `${Math.round(split * 100)}% of the view in X-ray`);
  tell(split);
};
export function xray(want = !on) {
  on = want;
  cancelAnimationFrame(run);
  $('b-xray').setAttribute('aria-pressed', String(on));
  $('readout').hidden = line.hidden = !on;
  $('x-note').textContent = NOTES[here];
  if (!on) {
    tell(0);
    return on;
  }
  if (calm()) {
    put(0.5);
    return on;
  }
  // The line sweeps across once, then waits in the middle to be dragged
  const t0 = performance.now(),
    step = (now: number) => {
      const k = Math.max(0, Math.min(1, (now - t0) / 1100));
      put(
        k < 0.55
          ? 0.94 * (1 - (1 - k / 0.55) ** 3)
          : 0.94 - 0.44 * ((k - 0.55) / 0.45) ** 2 * (3 - 2 * ((k - 0.55) / 0.45)),
      );
      if (k < 1) run = requestAnimationFrame(step);
    };
  run = requestAnimationFrame(step);
  return on;
}
$('b-xray').onclick = () => {
  xray();
  blip(on ? 880 : 440, 0.2, 'sine');
};
line.addEventListener('pointerdown', (e) => {
  cancelAnimationFrame(run);
  line.setPointerCapture(e.pointerId);
});
line.addEventListener('pointermove', (e) => {
  if (line.hasPointerCapture(e.pointerId)) put(e.clientX / document.documentElement.clientWidth);
});
line.addEventListener('keydown', (e) => {
  const d = (
    { ArrowLeft: -0.05, ArrowDown: -0.05, ArrowRight: 0.05, ArrowUp: 0.05, Home: -1, End: 1 } as Record<string, number>
  )[e.key];
  if (d) {
    e.preventDefault();
    cancelAnimationFrame(run);
    put(split + d);
  }
});
addEventListener('sm:stats', (e) => {
  const s = (e as CustomEvent<{ fps: number; calls: number; triangles: number }>).detail;
  $('x-fps').textContent = String(s.fps);
  $('x-calls').textContent = String(s.calls);
  $('x-tris').textContent = s.triangles.toLocaleString('en-GB');
});

/* ---------- Which stop is this? ---------- */
const stops = [...document.querySelectorAll<HTMLElement>('.stop')],
  links = [...document.querySelectorAll<HTMLAnchorElement>('#p-stops li a')];
const seen = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (!e.isIntersecting) return;
      const i = stops.indexOf(e.target as HTMLElement);
      here = i < 0 ? 'hero' : i ? stops[i].id : 'work';
      root.dataset.stop = here;
      $('x-note').textContent = NOTES[here];
      links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    }),
  { rootMargin: '-45% 0px -54% 0px' },
);
[$('hero'), ...stops].forEach((s) => seen.observe(s));
$('p-stops').addEventListener('click', (e) => {
  if ((e.target as Element).closest('a')) $('p-stops').hidePopover();
});

/* ---------- Phones keep the other controls inside the Street menu ---------- */
document.querySelectorAll<HTMLElement>('[data-press]').forEach(
  (b) =>
    (b.onclick = () => {
      $('p-stops').hidePopover();
      if (b.dataset.press === 'b-xray') xray();
      else $('p-light').showPopover();
    }),
);
/* Touch has no hover, so say once that things here answer a tap */
let told = !matchMedia('(hover: none)').matches;
new MutationObserver(() => {
  if (told || root.dataset.stop !== 'work') return;
  told = true;
  setTimeout(() => hear('Things on this street answer a tap. Try the dog.'), 1200);
}).observe(root, { attributeFilter: ['data-stop'] });
