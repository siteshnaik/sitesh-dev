import { $, calm, hush, root } from './lib';

/** The shop shutter. It opens the site, and it is also how a visitor moves between the versions of it. */
const box = $('shutter'), metal = $('metal'), drum = $('drum'), glow = $('glow'), rails = [...box.querySelectorAll<HTMLElement>('.rail')];
const rest = [...document.body.children].filter((n): n is HTMLElement => n instanceof HTMLElement && n !== box && n.tagName !== 'SCRIPT');
const SKIP = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
let live: Animation[] = [], hurry = false, wake: (() => void) | undefined;
const play = (n: Element, k: Keyframe[], o: KeyframeAnimationOptions) => { const a = n.animate(k, { fill: 'forwards', ...o }); if (hurry) a.playbackRate = 5; live.push(a); return a.finished.catch(() => {}); };
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const faster = () => { hurry = true; live.forEach((a) => (a.playbackRate = 5)); wake?.(); };

function done() { root.classList.remove('rolling', 'shut', 'entering'); root.classList.add('opened'); live.forEach((a) => a.cancel()); live = []; hurry = false; SKIP.forEach((t) => removeEventListener(t, faster)); }

export async function openShutter(ready?: Promise<unknown>) {
  if (calm()) { done(); dispatchEvent(new Event('sm:open')); return; }
  SKIP.forEach((t) => addEventListener(t, faster, { passive: true }));
  // Give the street a moment to be drawn, but never hold the page for it: a still is waiting behind the shutter
  if (ready) await Promise.race([Promise.all([ready, wait(420)]), wait(1100), new Promise<void>((r) => (wake = r))]);
  root.classList.add('rolling'); hush('rattle');
  // Someone tugs at it, light gets in, then it runs
  void play(glow, [{ opacity: 0 }, { opacity: 0.5, offset: 0.14 }, { opacity: 0.35, offset: 0.22 }, { opacity: 1, offset: 0.42 }, { opacity: 0.8, offset: 0.7 }, { opacity: 0 }], { duration: 1500 });
  await play(metal, [{ transform: 'none' }, { transform: 'translate(1px,-9px)', offset: 0.18 }, { transform: 'translate(-1px,-3px)', offset: 0.3 }, { transform: 'translate(1px,-15px)', offset: 0.46 }, { transform: 'translate(0,-8px)', offset: 0.6, easing: 'ease-out' }, { transform: 'translateY(-7vh)', offset: 0.86 }, { transform: 'translateY(-6.4vh)' }], { duration: 560 });
  hush('rattle'); dispatchEvent(new Event('sm:open'));
  await play(metal, [{ transform: 'translateY(-6.4vh)', easing: 'cubic-bezier(.5,0,.9,.7)' }, { transform: 'translate(1px,-24vh)', offset: 0.27 }, { transform: 'translate(-1px,-28vh)', offset: 0.35 }, { transform: 'translate(1px,-62vh)', offset: 0.65 }, { transform: 'translate(0,-69vh)', offset: 0.72 }, { transform: 'translateY(calc(-100% - 12px))' }], { duration: 900, easing: 'linear' });
  await Promise.all([play(drum, [{ transform: 'none' }, { transform: 'translateY(-130%)' }], { duration: 240, easing: 'cubic-bezier(.5,0,.9,.4)' }), ...rails.map((r, i) => play(r, [{ transform: 'none' }, { transform: `translateX(${i ? 120 : -120}%)` }], { duration: 220 }))]);
  done();
}

/** Pulls the shutter down. With `card`, it stays shut until the visitor opens it again */
export async function closeShutter(card = true) {
  if (root.classList.contains('shut')) return;
  if (calm() && !card) return;
  root.classList.add('shut'); if (card) { box.removeAttribute('aria-hidden'); rest.forEach((n) => (n.inert = true)); } $('closed').hidden = true; hush('rattle');
  if (!calm()) await play(metal, [{ transform: 'translateY(-101%)' }, { transform: 'none', offset: 0.68, easing: 'ease-out' }, { transform: 'translateY(-18px)', offset: 0.82, easing: 'ease-in' }, { transform: 'none' }], { duration: card ? 900 : 620, easing: 'cubic-bezier(.6,0,.9,.6)' });
  if (card) { $('closed').hidden = false; $('reopen').focus({ preventScroll: true }); }
}
// Coming back with the browser's Back button must never land on a closed shutter
addEventListener('pageshow', (e) => { if (e.persisted && $('closed').hidden) done(); });
$('reopen').onclick = async () => {
  $('closed').hidden = true; rest.forEach((n) => (n.inert = false)); box.setAttribute('aria-hidden', 'true');
  scrollTo({ top: 0, behavior: 'instant' }); live.forEach((a) => a.cancel()); live = []; document.getElementById('main')!.focus({ preventScroll: true });
  if (calm()) done(); else await openShutter();
};
