import { $, blip, calm, note, root, setSound, soundOn, store } from './lib';

/* ---------- Dialogs ---------- */
export function openDialog(id: string) {
  const d = $<HTMLDialogElement>(id);
  if (!d || d.open) return;
  document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((o) => o.close());
  d.showModal();
  dispatchEvent(new Event('sm:dialog'));
}
document.querySelectorAll<HTMLDialogElement>('dialog').forEach((d) => {
  d.addEventListener('click', (e) => {
    if (e.target === d || (e.target as Element).closest('[data-close]')) d.close();
  });
  d.addEventListener('close', () => dispatchEvent(new Event('sm:dialog')));
});
document
  .querySelectorAll<HTMLElement>('[data-open]')
  .forEach((b) => b.addEventListener('click', () => openDialog(b.dataset.open!)));
$('b-menu').onclick = () => openDialog('d-menu');
$('b-settings').onclick = () => openDialog('d-settings');

/* ---------- Pause ---------- */
const drawPause = () => {
  const b = $('b-pause'),
    t = calm() ? 'Play motion' : 'Pause motion';
  b.querySelector('.lbl')!.textContent = t;
  b.title = t;
};
export function toggleCalm() {
  const c = root.classList.toggle('calm');
  store.set('sm-calm', c ? '1' : '0');
  drawPause();
  dispatchEvent(new Event('sm:motion'));
  return c;
}
$('b-pause').onclick = toggleCalm;
drawPause();

/* ---------- Theme: the old look rolls up. Any click or key skips it ---------- */
let peel: ViewTransition | undefined;
function restyle(change: () => void) {
  const apply = () => {
    change();
    dispatchEvent(new Event('sm:theme'));
  };
  peel?.skipTransition();
  if (calm() || !document.startViewTransition || document.querySelector('dialog[open]:not(#d-settings)'))
    return apply();
  const t = (peel = document.startViewTransition(apply));
  t.ready.catch(() => {});
  t.finished.finally(() => {
    if (peel === t) peel = undefined;
  });
}
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => peel?.skipTransition(), { capture: true });

export const theme = () => root.dataset.theme || 'auto';
export function setTheme(t: string) {
  restyle(() => {
    if (t === 'auto') delete root.dataset.theme;
    else root.dataset.theme = t;
  });
  store.set('sm-theme', t);
  syncForm();
  blip(t === 'dark' ? 260 : 520);
}
function syncForm() {
  document.querySelectorAll<HTMLInputElement>('input[name=theme]').forEach((i) => (i.checked = i.value === theme()));
}
syncForm();
document.querySelectorAll<HTMLInputElement>('input[name=theme]').forEach((i) => (i.onchange = () => setTheme(i.value)));

export function toggleSound() {
  setSound(!soundOn());
  const b = $('b-sound');
  b.textContent = `Sound: ${soundOn() ? 'on' : 'off'}`;
  b.setAttribute('aria-pressed', String(soundOn()));
  blip(520);
  dispatchEvent(new Event('sm:sound'));
  return soundOn();
}
$('b-sound').onclick = toggleSound;
$('b-forget').onclick = () => {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('sm-'))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* private mode */
  }
  $('b-forget').textContent = 'Forgotten';
};

/* ---------- Tiles: a few turn by themselves, and any you touch turn too ---------- */
const turn = (t: HTMLElement) => {
  t.dataset.r = String(Number(t.dataset.r) + 1);
  t.style.setProperty('--r', t.dataset.r);
};
document.querySelectorAll<HTMLElement>('.tiles').forEach((wall) => {
  const cells = [...wall.children] as HTMLElement[];
  let seen = false;
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(wall);
  wall.addEventListener('pointerover', (e) => {
    if (e.target !== wall && !calm()) {
      turn(e.target as HTMLElement);
      blip(note(cells.indexOf(e.target as HTMLElement)), 0.06);
    }
  });
  setInterval(() => {
    if (seen && !calm() && !document.hidden)
      for (let i = 0; i < 3; i++) turn(cells[Math.floor(Math.random() * cells.length)]);
  }, 700);
});
