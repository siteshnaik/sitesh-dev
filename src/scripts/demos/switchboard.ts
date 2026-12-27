import { $, blip, calm, pick, store, tune } from '../lib';

/** Twenty seconds at the switchboard. A call holds its line until it is answered, cut off, or gets through. */
const TRACKERS = ['ads.net', 'spy-pixel', 'telemetry', 'pop-ups', 'clickstats'],
  FRIENDS = ['git push', 'email', 'cat video', 'homework', 'updates', 'weather', 'cricket'];
const board = $('board'),
  msg = $('g-msg'),
  start = $('g-start'),
  jacks = [...document.querySelectorAll<HTMLButtonElement>('.jack')],
  timers = new Map<HTMLButtonElement, number>();
let on = false,
  played = false,
  cut = 0,
  leaks = 0,
  wrong = 0,
  left = 20,
  tick = 0,
  spawn = 0;
const hud = () => {
  $('g-hit').textContent = String(cut);
  $('g-leak').textContent = String(leaks);
  $('g-time').textContent = String(left);
};
const name = (j: HTMLButtonElement, text: string) => {
  j.querySelector('span')!.textContent = text;
  j.setAttribute('aria-label', `Line ${jacks.indexOf(j) + 1}, ${text || 'no call'}`);
};
const clear = (j: HTMLButtonElement) => {
  clearTimeout(timers.get(j));
  timers.delete(j);
  delete j.dataset.call;
  delete j.dataset.end;
  name(j, '');
  j.disabled = !on;
};
const finish = (j: HTMLButtonElement, end: string, text: string) => {
  clearTimeout(timers.get(j));
  delete j.dataset.call;
  j.dataset.end = end;
  name(j, text);
  timers.set(
    j,
    window.setTimeout(() => clear(j), 620),
  );
};

function call(show = false) {
  const free = jacks.filter((j) => !timers.has(j));
  if (!free.length) return;
  const j = pick(free),
    bad = Math.random() < 0.62;
  j.dataset.call = bad ? 'tracker' : 'friend';
  name(j, pick(bad ? TRACKERS : FRIENDS));
  timers.set(
    j,
    window.setTimeout(
      () => {
        if (show) return finish(j, bad ? 'cut' : 'ok', bad ? 'Cut off' : 'Through');
        if (bad) {
          leaks++;
          hud();
          blip(110, 0.2);
        }
        finish(j, bad ? 'leak' : 'ok', 'Through');
      },
      show ? 1500 : 1500 + left * 55,
    ),
  );
}
jacks.forEach(
  (j) =>
    (j.onclick = () => {
      if (!on || !j.dataset.call) return;
      if (j.dataset.call === 'tracker') {
        cut++;
        finish(j, 'cut', 'Cut off');
        blip(300 + (cut % 8) * 40, 0.1);
      } else {
        wrong++;
        finish(j, 'wrong', 'Oops');
        blip(110, 0.25);
      }
      hud();
    }),
);
function stop(done: boolean) {
  if (!on) return;
  on = false;
  clearInterval(tick);
  clearTimeout(spawn);
  jacks.forEach(clear);
  start.hidden = false;
  start.textContent = 'Another shift';
  if (!done) {
    msg.textContent = 'You left the board, so the round stopped.';
    return;
  }
  const score = Math.max(0, cut * 10 - leaks * 5 - wrong * 10),
    best = Math.max(score, Number(store.get('sm-best-street')) || 0);
  store.set('sm-best-street', String(best));
  const verdict = !cut
    ? 'The trackers send their thanks.'
    : leaks + wrong === 0
      ? 'Not one mistake. The Pi is worried.'
      : cut > leaks
        ? 'Good shift.'
        : 'The Pi would like its job back.';
  msg.textContent = `${verdict} ${cut} cut off, ${leaks} got through${wrong ? `, ${wrong} wrong number${wrong > 1 ? 's' : ''}` : ''}: ${score} points. Best: ${best}.`;
  tune(392, 523);
  start.focus({ preventScroll: true });
}
start.onclick = () => {
  played = true;
  jacks.forEach(clear);
  on = true;
  cut = leaks = wrong = 0;
  left = 20;
  jacks.forEach(clear);
  start.hidden = true;
  msg.textContent = 'Press the lines with trackers on them.';
  hud();
  jacks[0].focus({ preventScroll: true });
  const next = () => {
    if (!on) return;
    call();
    spawn = window.setTimeout(next, 330 + left * 18);
  };
  next();
  tick = window.setInterval(() => {
    left--;
    hud();
    if (left <= 0) stop(true);
  }, 1000);
};
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop(false);
});
let seen = false;
new IntersectionObserver(([e]) => {
  seen = e.isIntersecting;
  if (!seen) stop(false);
}).observe(board);
// While nobody plays, the Pi handles a call now and then
setInterval(() => {
  if (!on && !played && seen && !calm() && !document.hidden && !document.querySelector('dialog[open]')) call(true);
}, 900);
