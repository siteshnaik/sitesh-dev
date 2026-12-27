import { $, blip, calm } from '../lib';

/** One booking, five desks. An owner's slip is stamped all the way; anyone else is turned away at the third. */
const roles = [...document.querySelectorAll<HTMLButtonElement>('[data-role]')],
  desks = [...document.querySelectorAll<HTMLButtonElement>('[data-desk]')];
const NAMES: Record<string, string> = { O: 'Owner', C: 'Clinic', A: 'Admin' },
  POLICY = 2,
  LAST = desks.length - 1;
let role = 'O',
  at = 0,
  touched = false;
const refused = () => role !== 'O' && at >= POLICY,
  ended = () => refused() || at === LAST;

function show(speak = false) {
  desks.forEach((b, i) => {
    const li = b.parentElement!,
      stamp = b.querySelector('.stamp')!,
      bad = refused() && i === POLICY;
    li.classList.toggle('hit', i <= at);
    li.classList.toggle('bad', bad);
    b.setAttribute('aria-pressed', String(i === at));
    if (i === POLICY) stamp.textContent = role === 'O' ? 'Allowed' : 'Refused';
  });
  document.querySelectorAll<HTMLElement>('[data-about]').forEach((d, i) => (d.hidden = i !== at));
  $('step').textContent = ended() ? 'Send another' : 'Pass it on';
  $('as').textContent = NAMES[role];
  if (speak)
    $('res').textContent = refused() ? '403. Only owners can book.' : at === LAST ? '201. Appointment booked.' : '';
}
function choose(r: string) {
  role = r;
  at = 0;
  roles.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.role === r)));
  document.querySelectorAll<HTMLElement>('[data-col]').forEach((c) => c.classList.toggle('on', c.dataset.col === r));
  show();
}
const next = () => {
  at = ended() ? 0 : at + 1;
};
roles.forEach(
  (b) =>
    (b.onclick = () => {
      touched = true;
      choose(b.dataset.role!);
      $('res').textContent = '';
      blip(360);
    }),
);
desks.forEach(
  (b, i) =>
    (b.onclick = () => {
      touched = true;
      at = role === 'O' ? i : Math.min(i, POLICY);
      show(true);
      blip(200 + at * 50, 0.08);
    }),
);
$('step').onclick = () => {
  touched = true;
  next();
  show(true);
  blip(refused() ? 120 : 220 + at * 60, 0.09, 'square');
};
choose('O');

// The slip travels by itself until someone takes over
let visible = false;
new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.4 }).observe($('roles'));
const auto = setInterval(() => {
  if (touched) return clearInterval(auto);
  if (
    !visible ||
    calm() ||
    document.hidden ||
    document.querySelector('dialog[open]') ||
    $('roles').contains(document.activeElement)
  )
    return;
  if (ended()) choose(role === 'O' ? 'C' : role === 'C' ? 'A' : 'O');
  else {
    next();
    show();
  }
}, 2400);
