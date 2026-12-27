import { $, calm, hush, root } from './lib';

/** Opens the shop: lock drops, shutter jumps, then rolls up into its drum while the street wakes behind it. */
const box = $('shutter'), metal = $('metal'), drum = $('drum'), rails = [...box.querySelectorAll<HTMLElement>('.rail')];
const rest = ['.top', 'main', 'footer', '.skip'].map((s) => document.querySelector<HTMLElement>(s)).filter((n) => n !== null);
let live: Animation[] = [], hurry = false;
const play = (n: Element, k: Keyframe[], o: KeyframeAnimationOptions) => { const a = n.animate(k, { fill: 'forwards', ...o }); if (hurry) a.playbackRate = 4; live.push(a); return a.finished.catch(() => {}); };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const faster = () => { hurry = true; live.forEach((a) => (a.playbackRate = 4)); wake?.(); };
let wake: (() => void) | undefined;

function done() { root.classList.remove('rolling', 'shut'); root.classList.add('opened'); live.forEach((a) => a.cancel()); live = []; hurry = false; for (const t of ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const) removeEventListener(t, faster); }

export async function openShutter(ready?: Promise<unknown>) {
  if (calm()) { done(); dispatchEvent(new Event('sm:open')); return; }
  for (const t of ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const) addEventListener(t, faster, { passive: true });
  // Wait for the street to be drawn, but never for long, and always long enough to read the name
  if (ready) await Promise.race([Promise.all([ready, wait(850)]), wait(3200), new Promise<void>((r) => (wake = r))]);
  root.classList.add('rolling');
  await play($('lock'), [{ transform: 'none' }, { transform: 'rotate(14deg)', offset: 0.2 }, { transform: 'rotate(-12deg)', offset: 0.4 }, { transform: 'translateY(-10px) rotate(20deg)', offset: 0.55 }, { transform: 'translateY(46vh) rotate(130deg)', opacity: 1, offset: 0.99 }, { transform: 'translateY(46vh) rotate(130deg)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.5,0,.9,.6)' });
  hush('rattle');
  await play(metal, [{ transform: 'none' }, { transform: 'translateY(-34px)', offset: 0.45, easing: 'ease-in' }, { transform: 'translateY(-13px)', offset: 0.75 }, { transform: 'translateY(-17px)' }], { duration: 340, easing: 'cubic-bezier(.2,.9,.3,1)' });
  hush('rattle'); dispatchEvent(new Event('sm:open'));
  // A real shutter does not glide. It catches, rattles and runs
  await play(metal, [{ transform: 'translateY(-17px)' }, { transform: 'translate(1px,-16vh)', offset: 0.2 }, { transform: 'translate(-1px,-20vh)', offset: 0.29 }, { transform: 'translate(1px,-52vh)', offset: 0.52 }, { transform: 'translate(-1px,-60vh)', offset: 0.6 }, { transform: 'translateY(calc(-100% - 4px))', offset: 0.93 }, { transform: 'translateY(calc(-100% - 40vh))' }], { duration: 1350, easing: 'linear' });
  await Promise.all([play(drum, [{ transform: 'none' }, { transform: 'translateY(-120%)' }], { duration: 300, easing: 'cubic-bezier(.5,0,.9,.4)' }), ...rails.map((r, i) => play(r, [{ transform: 'none' }, { transform: `translateX(${i ? 110 : -110}%)` }], { duration: 260 }))]);
  done();
}

/** Closing time, from the footer or the terminal */
export async function closeShutter() {
  if (root.classList.contains('shut')) return;
  root.classList.add('shut'); box.removeAttribute('aria-hidden'); rest.forEach((n) => (n.inert = true)); $('closed').hidden = true; $('lock').style.visibility = '';
  hush('rattle');
  if (!calm()) await play(metal, [{ transform: 'translateY(-101%)' }, { transform: 'none', offset: 0.6, easing: 'ease-out' }, { transform: 'translateY(-26px)', offset: 0.78, easing: 'ease-in' }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.6,0,.9,.6)' });
  $('closed').hidden = false; $('reopen').focus({ preventScroll: true });
}
$('reopen').onclick = async () => {
  $('closed').hidden = true; rest.forEach((n) => (n.inert = false)); box.setAttribute('aria-hidden', 'true');
  scrollTo({ top: 0, behavior: 'instant' }); live.forEach((a) => a.cancel()); live = []; document.getElementById('main')!.focus({ preventScroll: true });
  if (calm()) done(); else await openShutter();
};
