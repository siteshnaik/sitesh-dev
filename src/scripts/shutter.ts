import { $, calm, hush, root } from './lib';

/** The shop shutter. It opens the site, and it is also how a visitor moves between the versions of it. */
const box = $('shutter'),
  metal = $('metal'),
  drum = $('drum'),
  glow = $('glow'),
  rails = [...box.querySelectorAll<HTMLElement>('.rail')];
const rest = [...document.body.children].filter(
  (n): n is HTMLElement => n instanceof HTMLElement && n !== box && n.tagName !== 'SCRIPT',
);
const SKIP = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
let live: Animation[] = [],
  hurry = false,
  wake: (() => void) | undefined;
const play = (n: Element, k: Keyframe[], o: KeyframeAnimationOptions) => {
  const a = n.animate(k, { fill: 'forwards', ...o });
  if (hurry) a.playbackRate = 5;
  live.push(a);
  return a.finished.catch(() => {});
};
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const faster = (e?: Event) => {
  if (e?.type === 'pointerdown' && grab(e as PointerEvent)) return;
  hurry = true;
  live.forEach((a) => (a.playbackRate = 5));
  wake?.();
};

/* ---------- Taking hold of it ---------- */
const lift = () => -new DOMMatrixReadOnly(getComputedStyle(metal).transform).m42;
const stopAll = () => {
  live.forEach((a) => a.cancel());
  live = [];
};
let held = false,
  letGo: Promise<void> = Promise.resolve();
/** Follows a finger or mouse. Let go near the top and it rolls up; let go low and it falls shut. A press without a pull is just a click */
function hold(e: PointerEvent, from: number, end: (open: boolean, moved: boolean) => void) {
  let release = () => {};
  held = true;
  letGo = new Promise((r) => (release = r));
  let y = from,
    moved = false,
    speed = 0,
    last = e.clientY,
    then = e.timeStamp;
  const move = (m: PointerEvent) => {
    if (m.pointerId !== e.pointerId) return;
    const d = m.clientY - e.clientY;
    if (!moved && Math.abs(d) < 6) return;
    if (!moved) {
      moved = true;
      stopAll();
    }
    speed = (m.clientY - last) / Math.max(1, m.timeStamp - then);
    last = m.clientY;
    then = m.timeStamp;
    y = Math.max(0, Math.min(innerHeight, from - d));
    metal.style.transform = `translateY(${-y}px)`;
    m.preventDefault();
  };
  const up = (m: PointerEvent) => {
    if (m.pointerId !== e.pointerId) return;
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', up);
    held = false;
    if (m.timeStamp - then > 90) speed = 0; // stopped before letting go
    end(speed < -0.5 || (speed < 0.5 && y > innerHeight * 0.45), moved);
    release();
  };
  addEventListener('pointermove', move, { passive: false });
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
}
/** Rolls up from wherever it was let go */
async function away(y: number) {
  hush('rattle');
  metal.style.transform = '';
  await play(metal, [{ transform: `translateY(${-y}px)` }, { transform: 'translateY(calc(-100% - 12px))' }], {
    duration: 120 + 520 * (1 - y / innerHeight),
    easing: 'cubic-bezier(.4,0,.8,.6)',
  });
  done();
}
async function fall(y: number) {
  hush('rattle');
  metal.style.transform = '';
  await play(
    metal,
    [
      { transform: `translateY(${-y}px)` },
      { transform: 'none', offset: 0.75, easing: 'ease-out' },
      { transform: 'translateY(-10px)', offset: 0.88, easing: 'ease-in' },
      { transform: 'none' },
    ],
    { duration: 160 + 420 * (y / innerHeight), easing: 'cubic-bezier(.5,0,.9,.6)' },
  );
}
/** During the opening, or on the closed shutter */
function grab(e: PointerEvent) {
  if (held || !(e.target as Element).closest?.('.metal')) return false;
  hold(e, lift(), (open, moved) => {
    if (!moved) {
      if (root.classList.contains('shut')) void reopen();
      else faster();
    } else if (open) {
      rolled = true;
      free();
      void away(lift());
    } else {
      rolled = true;
      void fall(lift()).then(() => shut());
    }
  });
  return true;
}
let rolled = false;
/** The handle that hangs under the header: pull it down with a pointer, or press it to do the same */
export function pullable(b: HTMLElement) {
  b.addEventListener('pointerdown', (e) => {
    if (e.button || calm()) return;
    root.classList.add('shut');
    $('closed').hidden = true;
    metal.style.transform = 'translateY(-100%)';
    hold(e, innerHeight, (open, moved) => {
      if (!moved) {
        metal.style.transform = '';
        root.classList.remove('shut');
        return;
      }
      if (open) void away(lift());
      else void fall(lift()).then(() => shut());
    });
  });
  b.addEventListener('click', (e) => {
    if (e.detail === 0 || lift() === 0) void closeShutter();
  });
}

function done() {
  metal.style.transform = '';
  root.classList.remove('rolling', 'shut', 'entering');
  root.classList.add('opened');
  live.forEach((a) => a.cancel());
  live = [];
  hurry = false;
  SKIP.forEach((t) => removeEventListener(t, faster));
}

export async function openShutter(ready?: Promise<unknown>) {
  rolled = false;
  if (calm()) {
    done();
    dispatchEvent(new Event('sm:open'));
    return;
  }
  SKIP.forEach((t) => addEventListener(t, faster, { passive: true }));
  // Give the street a moment to be drawn, but never hold the page for it: a still is waiting behind the shutter
  if (ready) await Promise.race([Promise.all([ready, wait(420)]), wait(1100), new Promise<void>((r) => (wake = r))]);
  root.classList.add('rolling');
  hush('rattle');
  // Someone tugs at it, light gets in, then it runs
  void play(
    glow,
    [
      { opacity: 0 },
      { opacity: 0.5, offset: 0.14 },
      { opacity: 0.35, offset: 0.22 },
      { opacity: 1, offset: 0.42 },
      { opacity: 0.8, offset: 0.7 },
      { opacity: 0 },
    ],
    { duration: 1500 },
  );
  if (held) await letGo;
  if (rolled) return;
  await play(
    metal,
    [
      { transform: 'none' },
      { transform: 'translate(1px,-9px)', offset: 0.18 },
      { transform: 'translate(-1px,-3px)', offset: 0.3 },
      { transform: 'translate(1px,-15px)', offset: 0.46 },
      { transform: 'translate(0,-8px)', offset: 0.6, easing: 'ease-out' },
      { transform: 'translateY(-7vh)', offset: 0.86 },
      { transform: 'translateY(-6.4vh)' },
    ],
    { duration: 560 },
  );
  dispatchEvent(new Event('sm:open'));
  if (held) await letGo;
  if (rolled) return;
  hush('rattle');
  await play(
    metal,
    [
      { transform: 'translateY(-6.4vh)', easing: 'cubic-bezier(.5,0,.9,.7)' },
      { transform: 'translate(1px,-24vh)', offset: 0.27 },
      { transform: 'translate(-1px,-28vh)', offset: 0.35 },
      { transform: 'translate(1px,-62vh)', offset: 0.65 },
      { transform: 'translate(0,-69vh)', offset: 0.72 },
      { transform: 'translateY(calc(-100% - 12px))' },
    ],
    { duration: 900, easing: 'linear' },
  );
  if (held) await letGo;
  if (rolled) return;
  await Promise.all([
    play(drum, [{ transform: 'none' }, { transform: 'translateY(-130%)' }], {
      duration: 240,
      easing: 'cubic-bezier(.5,0,.9,.4)',
    }),
    ...rails.map((r, i) =>
      play(r, [{ transform: 'none' }, { transform: `translateX(${i ? 120 : -120}%)` }], { duration: 220 }),
    ),
  ]);
  done();
}

/** Down and staying down: the page behind rests until the visitor opens up again */
function shut() {
  SKIP.forEach((t) => removeEventListener(t, faster));
  root.classList.add('shut');
  root.classList.remove('rolling');
  box.removeAttribute('aria-hidden');
  rest.forEach((n) => (n.inert = true));
  $('closed').hidden = false;
  $('reopen').focus({ preventScroll: true });
}
function free() {
  $('closed').hidden = true;
  rest.forEach((n) => (n.inert = false));
  box.setAttribute('aria-hidden', 'true');
}
/** Pulls the shutter down. With `card`, it stays shut until the visitor opens it again */
export async function closeShutter(card = true) {
  if (root.classList.contains('shut')) return;
  if (calm() && !card) return;
  root.classList.add('shut');
  if (card) {
    box.removeAttribute('aria-hidden');
    rest.forEach((n) => (n.inert = true));
  }
  $('closed').hidden = true;
  hush('rattle');
  if (!calm())
    await play(
      metal,
      [
        { transform: 'translateY(-101%)' },
        { transform: 'none', offset: 0.68, easing: 'ease-out' },
        { transform: 'translateY(-18px)', offset: 0.82, easing: 'ease-in' },
        { transform: 'none' },
      ],
      { duration: card ? 900 : 620, easing: 'cubic-bezier(.6,0,.9,.6)' },
    );
  if (card) shut();
}
// Coming back with the browser's Back button must never land on a closed shutter
addEventListener('pageshow', (e) => {
  if (e.persisted && $('closed').hidden) done();
});
async function reopen() {
  free();
  stopAll();
  document.getElementById('main')?.focus({ preventScroll: true });
  if (calm()) done();
  else await openShutter();
}
$('reopen').onclick = () => void reopen();
metal.addEventListener('pointerdown', (e) => {
  if (root.classList.contains('shut') && !$('closed').hidden) grab(e);
});
