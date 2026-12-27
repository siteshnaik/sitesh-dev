import { $, blip, calm, root, setSound, soundOn, store } from './lib';

/* ---------- Dialogs ---------- */
export function openDialog(id: string) {
  const d = $<HTMLDialogElement>(id);
  if (!d || d.open) return;
  document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((o) => o.close());
  d.showModal();
  dispatchEvent(new Event('sm:dialog'));
}
document.querySelectorAll<HTMLDialogElement>('dialog').forEach((d) => {
  d.addEventListener('click', (e) => { if (e.target === d || (e.target as Element).closest('[data-close]')) d.close(); });
  d.addEventListener('close', () => dispatchEvent(new Event('sm:dialog')));
});
document.querySelectorAll<HTMLElement>('[data-open]').forEach((b) => b.addEventListener('click', () => openDialog(b.dataset.open!)));
$('b-menu').onclick = () => openDialog('d-menu');
$('b-settings').onclick = () => openDialog('d-settings');

/* ---------- Pause ---------- */
const drawPause = () => {
  const b = $('b-pause'), t = calm() ? 'Play motion' : 'Pause motion';
  b.querySelector('.lbl')!.textContent = t; b.title = t;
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

/* ---------- Theme and palette: the old look peels away. Any click or key skips the peel ---------- */
let peel: ViewTransition | undefined;
function restyle(change: () => void) {
  const apply = () => { change(); dispatchEvent(new Event('sm:theme')); };
  peel?.skipTransition();
  if (calm() || !document.startViewTransition || document.querySelector('dialog[open]:not(#d-settings)')) return apply();
  const t = (peel = document.startViewTransition(apply));
  t.ready.catch(() => {});
  t.finished.finally(() => { if (peel === t) peel = undefined; });
}
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => peel?.skipTransition(), { capture: true });

export const theme = () => root.dataset.theme || 'auto';
export function setTheme(t: string) {
  restyle(() => { if (t === 'auto') delete root.dataset.theme; else root.dataset.theme = t; });
  store.set('sm-theme', t); syncForm(); blip(t === 'dark' ? 260 : 520);
}
export function setPalette(p: number) {
  restyle(() => { root.dataset.pal = String(p); });
  store.set('sm-pal', String(p)); blip(380);
}
function syncForm() {
  document.querySelectorAll<HTMLInputElement>('input[name=pal]').forEach((i) => (i.checked = i.value === (root.dataset.pal || '0')));
  document.querySelectorAll<HTMLInputElement>('input[name=theme]').forEach((i) => (i.checked = i.value === theme()));
}
syncForm();
document.querySelectorAll<HTMLInputElement>('input[name=pal]').forEach((i) => (i.onchange = () => setPalette(+i.value)));
document.querySelectorAll<HTMLInputElement>('input[name=theme]').forEach((i) => (i.onchange = () => setTheme(i.value)));

export function toggleSound() {
  setSound(!soundOn());
  const b = $('b-sound');
  b.textContent = `Sound: ${soundOn() ? 'on' : 'off'}`; b.setAttribute('aria-pressed', String(soundOn())); blip(520);
  return soundOn();
}
$('b-sound').onclick = toggleSound;
$('b-forget').onclick = () => {
  try { Object.keys(localStorage).filter((k) => k.startsWith('sm-')).forEach((k) => localStorage.removeItem(k)); } catch { /* private mode */ }
  $('b-forget').textContent = 'Forgotten';
};
