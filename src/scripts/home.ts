import { $, calm, root, store } from './lib';
import { land, travel } from '../worlds/shared/travel';
import { closeShutter, openShutter, pullable } from './shutter';
import { terminal } from './terminal';
import './tools';

/* ---------- The shutter goes up as soon as the street is drawn ---------- */
store.set('sm-visits', String((Number(store.get('sm-visits')) || 0) + 1));
land();
if (!root.classList.contains('opened'))
  void openShutter(new Promise((r) => addEventListener('sm:hero', r, { once: true })));
pullable($('b-pull'));
$('b-close').onclick = () => void closeShutter();

/* ---------- Old versions of the site: only ever opened on purpose ---------- */
const worlds: Record<string, () => void> = {};
document.querySelectorAll<HTMLAnchorElement>('a[data-world]').forEach((a) => {
  worlds[a.dataset.world!] = () => {
    document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
    void travel(a.href);
  };
  a.addEventListener('click', (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    worlds[a.dataset.world!]();
  });
});
terminal(worlds);

/* ---------- CSS loops rest while their section is off screen ---------- */
const seen = new IntersectionObserver((es) =>
  es.forEach((e) =>
    e.target.getAnimations({ subtree: true }).forEach((a) => {
      if (a instanceof CSSAnimation) {
        if (e.isIntersecting) a.play();
        else a.pause();
      }
    }),
  ),
);
document.querySelectorAll('main > section, footer').forEach((s) => seen.observe(s));

/* ---------- Nav highlight ---------- */
const links = [...document.querySelectorAll<HTMLAnchorElement>('.links a[href^="#"]')];
const spy = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (e.isIntersecting)
        links.forEach((a) =>
          a.hash === `#${e.target.id}` ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'),
        );
    }),
  { rootMargin: '-45% 0px -54% 0px' },
);
document.querySelectorAll('main > section[id], #hero, #work').forEach((s) => spy.observe(s));

/* ---------- The plate leaves as the walk starts, so nothing stands between the visitor and the street ---------- */
const plate = $('plate');
const hang = () => {
  const h = innerHeight,
    f = root.dataset.hero === 'off' ? 0 : Math.min(1, Math.max(0, (scrollY - h * 0.03) / (h * 0.13)));
  plate.style.opacity = f ? String(1 - f) : '';
  plate.style.translate = f && !calm() ? `0 ${f * 40}px` : '';
  plate.style.pointerEvents = f > 0.8 ? 'none' : '';
};
addEventListener('scroll', hang, { passive: true });
hang();

/* ---------- The street: loaded after the page is readable ---------- */
const startStreet = async () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) throw new Error('no webgl2');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const { start } = await import('./street/scene');
    await start($<HTMLCanvasElement>('street'), $('walk'));
  } catch (e) {
    root.dataset.hero = 'off';
    dispatchEvent(new Event('sm:hero'));
    if (!(e instanceof Error && e.message === 'no webgl2')) console.error(e);
  }
};
if ('requestIdleCallback' in window) requestIdleCallback(startStreet, { timeout: 1200 });
else setTimeout(startStreet, 200);

/* ---------- For whoever opened the console ---------- */
console.log('%cHello, neighbour.', 'font: 400 26px "Rozha One", Georgia, serif; color: #2346a8');
console.log(
  'You looked behind the shop, so you probably build things too.\n\nNo model files, no textures: every house, dog and cable is made in code.\nTry  __hero({ at: 10 })  to stand at the garage, or press X-ray on the page.\n\nHow it was built: https://siteshnaik.github.io/sitesh-dev/built/\nThe code: https://github.com/siteshnaik/sitesh-dev',
);
