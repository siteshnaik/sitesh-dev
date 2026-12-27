{
const $ = id => document.getElementById(id);
const root = document.documentElement;
const EMAIL = 'madkaikarsitesh@gmail.com';
const calm = () => root.classList.contains('calm');
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} }
};
const rand = (a, b) => a + Math.random() * (b - a);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ---------- Juice: confetti and (opt-in) sound ---------- */
let bits = 0;
function burst(x, y, n = 16, power = 170) {
  if (calm()) return;
  for (let i = 0; i < n && bits < 90; i++) {          // hard cap: never more than 90 pieces alive
    const b = el('span', 'bit'), a = rand(0, 6.28), d = rand(.35, 1) * power;
    b.style.background = `var(--${['hot', 'pop', 'zing', 'k', 'ink'][i % 5]})`;
    if (i % 2) b.style.borderRadius = '50%';
    document.body.append(b); bits++;
    const dx = x + Math.cos(a) * d, dy = y + Math.sin(a) * d, spin = rand(-400, 400);
    b.animate([
      { transform: `translate(${x}px,${y}px) scale(1.2)` },
      { transform: `translate(${dx}px,${dy}px) rotate(${spin}deg)`, offset: .45, easing: 'ease-in' },
      { transform: `translate(${dx}px,${dy + 220}px) rotate(${spin * 2}deg) scale(0)` }
    ], { duration: rand(650, 1150), easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => { b.remove(); bits--; };
  }
}
const burstAt = (node, n, p) => { const r = node.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, n, p); };
let sound = false, ac;
function blip(f = 440, t = .09) {
  if (!calm() && navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(8);
  if (!sound) return;
  ac ||= new AudioContext();
  const o = ac.createOscillator(), g = ac.createGain(), now = ac.currentTime;
  o.type = 'triangle'; o.frequency.setValueAtTime(f, now); o.frequency.exponentialRampToValueAtTime(f * 1.5, now + t);
  g.gain.setValueAtTime(.12, now); g.gain.exponentialRampToValueAtTime(.001, now + t);
  o.connect(g).connect(ac.destination); o.start(); o.stop(now + t);
}

const tune = (...f) => f.forEach((x, i) => setTimeout(() => blip(x, .16), i * 85));
function float(text, x, y) {
  if (calm() || bits > 90) return;
  const f = el('span', 'fl', text); document.body.append(f); bits++;
  x = Math.min(innerWidth - f.offsetWidth - 8, Math.max(8, x - f.offsetWidth / 2)); y = Math.max(50, y);
  f.animate([{ transform: `translate(${x}px,${y}px) scale(0)` }, { transform: `translate(${x}px,${y - 34}px) scale(1.25)`, offset: .2 }, { transform: `translate(${x}px,${y - 46}px) scale(1)`, offset: .7 }, { transform: `translate(${x}px,${y - 80}px) scale(0)` }], { duration: 950, easing: 'ease-out' }).onfinish = () => { f.remove(); bits--; };
}
function fireworks(times = 5) { for (let i = 0; i < times; i++) setTimeout(() => burst(rand(.15, .85) * innerWidth, rand(.15, .6) * innerHeight, 26, 260), i * 260); }

/* ---------- XP and levels. Everyone starts a little way in ---------- */
const LEVELS = [[0, 'Visitor'], [60, 'Curious visitor'], [160, 'Explorer'], [320, 'Insider'], [560, 'Contributor'], [900, 'Maintainer'], [1400, 'Root user']];
let xp = Math.max(15, parseInt(store.get('sm-xp')) || 0);
const levelOf = v => LEVELS.findLastIndex(l => v >= l[0]);
let level = levelOf(xp);
function drawXP() {
  const a = LEVELS[level][0], next = LEVELS[level + 1], f = next ? (xp - a) / (next[0] - a) : 1;
  $('cnt').textContent = level + 1; root.style.setProperty('--xp', f.toFixed(3));
  $('found').setAttribute('aria-label', `Level ${level + 1}, ${LEVELS[level][1]}. See your progress`);
  $('l-t').textContent = `Level ${level + 1}: ${LEVELS[level][1]}. ` + (next ? `${next[0] - xp} XP to ${next[1]}.` : `Top level, ${xp} XP.`);
}
function gain(v, x, y, label) {
  xp += v; store.set('sm-xp', xp);
  if (x != null) float(label || `+${v}`, x, y);
  const l = levelOf(xp);
  if (l > level) {
    level = l; const f = $('found'); f.classList.remove('bump'); void f.offsetWidth; f.classList.add('bump');
    burstAt(f, 30, 260); tune(440, 554, 659, 880); toast(`Level ${l + 1}! You are now: ${LEVELS[l][1]}`);
  }
  drawXP();
}
const gainAt = (node, v, label) => { const b = node.getBoundingClientRect(); gain(v, b.left + b.width / 2, b.top, label); };

/* ---------- Toast and secrets ---------- */
let toastT;
function toast(msg) { const T = $('toast'); if (T.showPopover) { if (T.matches(':popover-open')) T.hidePopover(); T.showPopover(); void T.offsetWidth; } $('toast').textContent = msg; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 3200); }
const SECRETS = {
  throw: ['Gravity tester', 'Throw a tool in the hero'],
  color: ['Interior designer', 'Repaint the whole site'],
  roles: ['Access granted', 'Try every DigiPet role'],
  game: ['Human sinkhole', 'Score 150 as the sinkhole'],
  copy: ['Smart recruiter', 'Copy my email'],
  sudo: ['Root access', 'Run the right command in the terminal'],
  jackpot: ['Full stack', 'Match three on the stack spinner'],
  bug: ['Debugger', 'Squash 3 of the bugs that wander in'],
  pop: ['Bubble wrap', 'Pop 10 floating shapes'],
  combo: ['Click storm', 'Reach a 25 click combo'],
  gravity: ['Physics breaker', 'Turn gravity upside down (ask the terminal)'],
  hire: ['The closer', 'Hold the big button all the way']
};
const keys = Object.keys(SECRETS);
const got = new Set((store.get('sm-found') || '').split(',').filter(k => keys.includes(k)));
function drawSecrets() {
  drawXP(); $('s-t').textContent = `Your progress: ${got.size}/${keys.length} secrets`;
  $('s-list').replaceChildren(...keys.map(k => {
    const li = el('li', got.has(k) ? 'got' : '');
    li.append(el('span', '', SECRETS[k][1]), el('b', '', got.has(k) ? SECRETS[k][0] : 'Locked'));
    return li;
  }));
}
function unlock(k) {
  if (got.has(k)) return;
  got.add(k); store.set('sm-found', [...got].join(',')); drawSecrets();
  const f = $('found'); f.classList.remove('bump'); void f.offsetWidth; f.classList.add('bump');
  burstAt(f, 18); tune(523, 659, 784);
  toast(got.size === keys.length ? 'Every secret found. You clearly read the whole page, so you should probably email me.' : `Secret found: ${SECRETS[k][0]} (${got.size}/${keys.length})`);
  if (got.size === keys.length) fireworks(8);
  setTimeout(() => gainAt(f, 40), 500);
}
drawSecrets();
$('found').onclick = () => $('secrets').showModal();
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }));

/* ---------- Theme and palette, with a circular wipe ---------- */
function wipe(from, change) {
  if (calm() || !document.startViewTransition || document.querySelector('dialog[open]')) return change();
  const r = from.getBoundingClientRect();
  root.style.setProperty('--vx', r.left + r.width / 2 + 'px'); root.style.setProperty('--vy', r.top + r.height / 2 + 'px');
  document.startViewTransition(change);
}
function toggleTheme() {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  wipe($('b-theme'), () => { root.dataset.theme = dark ? 'light' : 'dark'; store.set('sm-theme', root.dataset.theme); });
  blip(dark ? 520 : 260);
}
const syncBar = () => { document.querySelector('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--hot').trim(); };
function nextPalette() {
  wipe($('b-pal'), () => { root.dataset.pal = (+root.dataset.pal + 1) % 4; store.set('sm-pal', root.dataset.pal); syncBar(); });
  blip(380); unlock('color');
}
syncBar();
$('b-theme').onclick = toggleTheme;
$('b-pal').onclick = nextPalette;

/* ---------- Hero name: letters stretch toward the cursor ---------- */
let n = 0;
document.querySelectorAll('h1 .ln').forEach(l => {
  const chars = [...l.textContent]; l.textContent = '';
  chars.forEach(c => { const i = el('i', '', c); i.style.setProperty('--i', n++); l.append(i); });
});
const letters = [...document.querySelectorAll('h1 i')];
if (matchMedia('(hover: hover)').matches) {
  let boxes = null, queued = false, mx = 0, my = 0;
  const h1 = document.querySelector('h1');
  h1.addEventListener('pointerenter', () => { boxes = letters.map(l => [l.offsetLeft + l.offsetWidth / 2, l.offsetTop + l.offsetHeight / 2]); });
  h1.addEventListener('pointermove', e => {
    if (calm() || !boxes) return;
    const hr = $('hero').getBoundingClientRect();     // letters are offset from .hero
    mx = e.clientX - hr.left; my = e.clientY - hr.top;
    if (queued) return; queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!boxes) return;
      letters.forEach((l, i) => {
        const p = Math.max(0, 1 - Math.hypot(boxes[i][0] - mx, (boxes[i][1] - my) * 1.4) / 240);
        l.style.transform = p ? `scaleY(${1 + p * .34}) rotate(${(boxes[i][0] - mx) * p * .035}deg)` : '';
      });
    });
  });
  h1.addEventListener('pointerleave', () => { boxes = null; letters.forEach(l => l.style.transform = ''); });
}

let flipGravity = () => false;
/* ---------- Hero tools: small circle physics that goes to sleep when settled ---------- */
{
  const hero = $('hero'), fills = ['#fff', 'var(--zing)', 'var(--pop)', 'var(--k)'];
  const size = [1.25, 1.05, 1.1, 1.15, 1, 1, 1.3, .85, .95, .85, .8];
  const balls = [...$('balls').children].map((node, i) => {
    node.style.background = fills[i % 4];
    if (i % 4 === 3) node.style.color = '#fff';
    if (i % 3 === 1) node.classList.add('sq');
    const eyes = el('span', 'eyes'); eyes.setAttribute('aria-hidden', 'true');
    eyes.style.animationDelay = -i * 1.37 + 's';
    const pup = [0, 1].map(() => { const w = el('b'), u = el('u'); w.append(u); eyes.append(w); return u; });
    node.append(eyes);
    return { node, pup, k: size[i], x: 0, y: 0, vx: 0, vy: 0, a: 0, r: 40, sx: 0, sy: 0 };
  });
  let W = 0, H = 0, raf = 0, visible = true, held = null, G = 1, still = 0, count = 0, last = 0, acc = 0;
  function measure() {
    W = hero.clientWidth; H = hero.clientHeight - 34;   // floor sits just above the tape
    const base = Math.max(31, Math.min(62, W / 23));
    balls.forEach(b => {
      b.r = base * b.k; const len = b.node.textContent.length;
      Object.assign(b.node.style, { width: b.r * 2 + 'px', height: b.r * 2 + 'px', fontSize: Math.min(b.r * .5, b.r * 1.5 / (len * .66)) + 'px', visibility: 'visible' });
      b.x = Math.min(Math.max(b.x, b.r), W - b.r); b.y = Math.min(b.y, H - b.r);
    });
  }
  function step() {
    for (const b of balls) {
      if (b === held) { b.vx = (b.tx - b.x) * .35; b.vy = (b.ty - b.y) * .35; }
      else { b.vy += .55 * G; b.vx *= .994; }
      b.x += b.vx; b.y += b.vy;
      b.a = (b.a + b.vx * .6) * .965;                 // roll, then gently self-right so text stays readable
    }
    for (let it = 0; it < 4; it++) {
      for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
        const p = balls[i], q = balls[j]; let dx = q.x - p.x, dy = q.y - p.y; const min = p.r + q.r;
        if (Math.abs(dx) >= min || Math.abs(dy) >= min) continue;
        const d = Math.hypot(dx, dy) || .01; if (d >= min) continue;
        dx /= d; dy /= d; const over = (min - d) / 2;
        p.x -= dx * over; p.y -= dy * over; q.x += dx * over; q.y += dy * over;
        const v = (q.vx - p.vx) * dx + (q.vy - p.vy) * dy;
        if (v < 0) { const f = v * (v < -2 ? 1.5 : 1) / 2; p.vx += dx * f; p.vy += dy * f; q.vx -= dx * f; q.vy -= dy * f; }
      }
      for (const b of balls) {
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * .6; }
        if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * .6; }
        if (G < 0 && b.y < b.r) { b.y = b.r; b.vy = b.vy < -2 ? -b.vy * .5 : Math.max(b.vy, 0); }
        if (b.y > H - b.r) { b.y = H - b.r; b.vy = b.vy > 2 ? -b.vy * .5 : Math.min(b.vy, 0); b.vx *= .985; }
      }
    }
    if (++count % 30 === 0) {                         // barely moved in half a second? count towards sleep
      let m = 0;
      for (const b of balls) { m = Math.max(m, Math.abs(b.x - b.sx) + Math.abs(b.y - b.sy)); b.sx = b.x; b.sy = b.y; }
      still = m < 2.5 ? still + 1 : 0;
    }
  }
  const paint = () => { for (const b of balls) b.node.style.transform = `translate3d(${(b.x - b.r).toFixed(1)}px,${(b.y - b.r).toFixed(1)}px,0) rotate(${b.a.toFixed(1)}deg)`; };
  function frame(t) {
    acc += Math.min(50, t - last); last = t;          // fixed 60Hz steps: same speed on 60Hz and 240Hz screens
    let moved = false;
    while (acc >= 16.6) { step(); acc -= 16.6; moved = true; }
    if (moved) paint();
    raf = !held && (still >= 2 || count > 1200) || !visible ? 0 : requestAnimationFrame(frame);
  }
  function wake() {
    still = 0; count = 0;
    if (calm()) { for (let i = 0; i < 500; i++) step(); balls.forEach(b => b.a = 0); paint(); return; }
    if (!raf && visible) { last = performance.now(); acc = 0; raf = requestAnimationFrame(frame); }
  }
  balls.forEach((b, i) => {
    let px, py, downT, moved;
    b.node.addEventListener('pointerdown', e => {
      if (calm()) return;
      held = b; downT = e.timeStamp; moved = 0; px = e.clientX; py = e.clientY; b.tx = b.x; b.ty = b.y;
      b.node.setPointerCapture(e.pointerId); b.node.classList.add('held'); wake();
    });
    b.node.addEventListener('pointermove', e => {
      if (held !== b) return;
      b.tx += e.clientX - px; b.ty += e.clientY - py; moved += Math.abs(e.clientX - px) + Math.abs(e.clientY - py); px = e.clientX; py = e.clientY;
    });
    const drop = e => {
      if (held !== b) return;
      held = null; b.node.classList.remove('held');
      if (e.type === 'pointerup' && moved < 6 && e.timeStamp - downT < 400) { b.vy = -17; b.vx = rand(-6, 6); burst(e.clientX, e.clientY, 10, 110); }
      const s = Math.hypot(b.vx, b.vy); if (s > 34) { b.vx *= 34 / s; b.vy *= 34 / s; }
      if (e.type === 'pointerup') { blip(240 + i * 40); if (moved > 40) { unlock('throw'); gain(3, e.clientX, e.clientY, 'Yeet +3'); } }
      wake();
    };
    ['pointerup', 'pointercancel'].forEach(t => b.node.addEventListener(t, drop));
  });
  $('shake').onclick = e => {
    balls.forEach(b => { b.vy = -rand(11, 23); b.vx = rand(-11, 11); }); blip(200, .2); burstAt(e.currentTarget, 14); wake();
  };
  flipGravity = () => { G = -G; balls.forEach(b => { b.vx = rand(-6, 6); }); wake(); unlock('gravity'); return G < 0; };
  setInterval(() => {                                  // someone always gets bored and hops
    if (!visible || calm() || held || document.hidden) return;
    const b = balls[Math.random() * balls.length | 0]; b.vy = -rand(6, 11) * G; b.vx = rand(-4, 4); wake();
  }, 3800);
  let ex = 0, ey = 0, lookQ = false;
  hero.addEventListener('pointermove', e => {
    if (calm()) return;
    const h = hero.getBoundingClientRect(); ex = e.clientX - h.left; ey = e.clientY - h.top;
    if (e.pointerType === 'mouse' && !held && Math.hypot(e.movementX, e.movementY) > 16)      // fast swipes bat them around
      for (const b of balls) if (Math.hypot(b.x - ex, b.y - ey) < b.r + 12) { b.vx += Math.max(-9, Math.min(9, e.movementX * .22)); b.vy += Math.max(-9, Math.min(9, e.movementY * .22)) - 2; wake(); }
    if (lookQ) return; lookQ = true;
    requestAnimationFrame(() => { lookQ = false; for (const b of balls) { const a = Math.atan2(ey - b.y, ex - b.x) - b.a * Math.PI / 180, t = `translate(${(Math.cos(a) * 45).toFixed()}%,${(Math.sin(a) * 45).toFixed()}%)`; b.pup[0].style.transform = b.pup[1].style.transform = t; } });
  });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; hero.classList.toggle('off', !visible); if (visible && still < 2 && count) wake(); }).observe(hero);
  let hw = 0, hh = 0;
  const ro = new ResizeObserver(() => { if (hero.clientWidth !== hw || hero.clientHeight !== hh) { hw = hero.clientWidth; hh = hero.clientHeight; measure(); wake(); } });
  measure();
  balls.forEach((b, i) => { b.x = b.r + (W - b.r * 2) * ((i * 4 % 11 + .5) / 11); b.y = calm() ? H - 60 - i * 70 : -80 - i * 85; });
  ro.observe(hero);
}

/* ---------- Skill chips ---------- */
document.querySelectorAll('.chips').forEach(c => c.append(...c.dataset.c.split('|').map(s => el('button', 'chip', s))));
$('stack').addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { burstAt(c, 12, 130); blip(300 + Math.random() * 400); gain(2); } });

/* ---------- DigiPet role demo ---------- */
{
  const perms = [['Find a nearby clinic', 'OCA'], ['Request an appointment', 'O'], ['Update a treatment note', 'C'], ['Manage user accounts', 'A']];
  const tabs = [...$('roles').children], tried = new Set(['O']);
  const tags = perms.map(([name]) => { const r = el('div', 'perm'), s = el('span', 'sw'); r.append(el('span', '', name), s); $('perms').append(r); return s; });
  const show = i => {
    $('roles').style.setProperty('--at', i);
    tabs.forEach((t, j) => t.setAttribute('aria-pressed', j === i));
    perms.forEach(([, who], j) => { const on = who.includes('OCA'[i]); tags[j].classList.toggle('on', on); tags[j].textContent = on ? 'Allowed' : 'Denied'; });
  };
  tabs.forEach((t, i) => t.onclick = () => { show(i); blip(320 + i * 90); tried.add('OCA'[i]); if (tried.size === 3) unlock('roles'); });
  show(0);
}

/* ---------- Sinkhole game: only runs while a round is on ---------- */
{
  const board = $('board'), bad = ['ad-tracker', 'telemetry', 'spy.pixel', 'malware.biz', 'popup-ads'], good = ['git push', 'email', 'cat video', 'homework', 'updates'];
  let on = false, score, combo, hits, leaks, left, spawnT, clockT, lane = 0;
  const hud = () => { $('g-score').textContent = `Score ${score}`; $('g-combo').textContent = `Combo x${combo}`; $('g-time').textContent = `${left}s`; };
  function spawn() {
    if (!on) return;
    const gold = Math.random() < .07, isBad = !gold && Math.random() < .64, p = el('button', 'pk ' + (gold ? 'gold' : isBad ? 'bad' : 'ok'), gold ? 'bonus +40' : (isBad ? bad : good)[Math.random() * 5 | 0]);
    lane = (lane + 1 + (Math.random() * 3 | 0)) % 5; p.style.top = 10 + lane * 57 + 'px';
    board.append(p);
    const run = p.animate([{ transform: 'translateX(-130px)' }, { transform: `translateX(${board.clientWidth}px)` }], { duration: (2300 + left * 85) * (gold ? .7 : 1) });
    run.onfinish = () => { p.remove(); if (on && isBad) { leaks++; combo = 1; hud(); board.classList.remove('hurt'); void board.offsetWidth; board.classList.add('hurt'); } };
    p.addEventListener('pointerdown', () => hit());
    p.addEventListener('click', e => { if (e.detail === 0) hit(); });   // keyboard
    function hit() {
      if (!on || !p.isConnected) return;
      const at = p.getBoundingClientRect(), say = t => float(t, at.left + at.width / 2, at.top);
      if (gold) { score += 40; say('+40'); burstAt(p, 24, 180); tune(660, 880, 1100); }
      else if (isBad) { say(`+${5 * combo}`); score += 5 * combo; hits++; combo = Math.min(5, combo + 1); burstAt(p, 9, 90); blip(300 + combo * 90); }
      else { say('-10'); score = Math.max(0, score - 10); combo = 1; blip(110, .2); }
      run.cancel(); p.remove(); hud();
    }
    spawnT = setTimeout(spawn, 330 + left * 15);
  }
  function stop(done) {
    if (!on) return;
    on = false; clearTimeout(spawnT); clearInterval(clockT); board.querySelectorAll('.pk').forEach(p => p.remove());
    $('cover').hidden = false; $('g-start').textContent = 'Go again';
    if (!done) { $('g-msg').textContent = 'Round stopped because you left. The network remembers.'; return; }
    const best = Math.max(score, +store.get('sm-best') || 0); store.set('sm-best', best);
    $('g-msg').replaceChildren(el('b', '', score), `${hits} blocked, ${leaks} leaked. Your best is ${best}.`);
    gainAt(board, Math.max(5, score / 5 | 0), `+${Math.max(5, score / 5 | 0)} XP`);
    if (score >= 150) { burstAt(board, 40, 280); unlock('game'); }
    $('g-start').focus({ preventScroll: true });
  }
  $('g-start').onclick = () => {
    on = true; score = hits = leaks = 0; combo = 1; left = 20; $('cover').hidden = true; hud(); spawn();
    clockT = setInterval(() => { left--; hud(); if (left <= 0) stop(true); }, 1000);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(false); });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) stop(false); }).observe(board);
}

/* ---------- Sound, pause and party switches ---------- */
function toggleSound() { sound = !sound; $('b-sound').textContent = `Sound ${sound ? 'on' : 'off'}`; $('b-sound').setAttribute('aria-pressed', sound); tune(440, 660, 880); }
$('b-sound').onclick = toggleSound;
const tapes = [];
const drawCalm = () => { $('b-calm').textContent = calm() ? 'Play animations' : 'Pause animations'; tapes.forEach(t => t.sync()); };
function toggleCalm() { const c = root.classList.toggle('calm'); store.set('sm-calm', c ? '1' : '0'); drawCalm(); return c; }
$('b-calm').onclick = toggleCalm;
let partying = false;
function party() {                                      // colour changes stay under 2 per second, so it's safe for photosensitive visitors
  if (partying || calm()) return;
  partying = true; const was = root.dataset.pal; let i = 0;
  tune(523, 659, 784, 1046); fireworks(8);
  const t = setInterval(() => { root.dataset.pal = (+root.dataset.pal + 1) % 4; if (++i > 7) { clearInterval(t); root.dataset.pal = was; partying = false; syncBar(); } }, 650);
}
let typed = [];
const KONAMI = 'ArrowUp,ArrowUp,ArrowDown,ArrowDown,ArrowLeft,ArrowRight,ArrowLeft,ArrowRight,b,a';
addEventListener('keydown', e => { typed = [...typed, e.key].slice(-10); if (typed.join() === KONAMI) party(); });

/* ---------- Headings: letters bounce in every time they come on screen ---------- */
function split(node, perLetter) {
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 1) return walk(c);
    if (c.nodeType !== 3) return;
    c.replaceWith(...c.textContent.split(/(\s+)/).filter(Boolean).map(w => {
      if (!w.trim()) return w;
      const o = el('span', 'w'); if (perLetter) o.append(...[...w].map(x => el('span', 'l', x))); else o.textContent = w; return o;
    }));
  });
  walk(node);
}
split(document.querySelector('.big'), false); document.querySelector('.big').classList.remove('up');
const heads = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting || calm()) return;
  e.target.querySelectorAll('.l').forEach((l, i) => l.animate([{ transform: 'translateY(60%) rotate(18deg) scale(.3)' }, { transform: 'none' }], { duration: 620, delay: i * 26, fill: 'backwards', easing: 'cubic-bezier(.34,1.56,.64,1)' }));
}), { threshold: .2 });
document.querySelectorAll('h2.up, h3.up').forEach(h => { h.setAttribute('aria-label', h.textContent); h.classList.remove('up'); split(h, true); heads.observe(h); });

/* ---------- Floating shapes you can pop. They grow back ---------- */
{
  const spots = [[5, 7], [62, 4], [90, 9], [28, 94], [80, 93]], radii = ['50%', '22%', '50% 50% 50% 0', '50%', '30% 70%'], cols = ['hot', 'zing', 'pop'];
  let popped = 0;
  const live = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('off', !e.isIntersecting)));
  document.querySelectorAll('.band').forEach((band, n) => {
    const mine = cols.filter(c => !band.classList.contains(c));
    spots.forEach(([x, y], i) => {
      const s = el('span', 'shape'); s.setAttribute('aria-hidden', 'true');
      s.style.cssText = `left:${x}%;top:${y}%;--s:${22 + (i * 13 + n * 7) % 24}px;--t:${4 + (i + n) % 4}s;--dx:${24 + i * 6}px;--r:${radii[(i + n) % 5]};--c:var(--${mine[(i + n) % mine.length]})`;
      s.onclick = e => {
        e.stopPropagation(); burst(e.clientX, e.clientY, 14, 120); blip(500 + popped * 30 % 500); gain(4, e.clientX, e.clientY);
        s.hidden = true; if (++popped === 10) unlock('pop');
        setTimeout(() => { s.hidden = false; s.animate([{ scale: 0 }, { scale: 1 }], { duration: 500, easing: 'cubic-bezier(.34,1.56,.64,1)' }); }, 3500);
      };
      band.append(s);
    });
    live.observe(band);
  });
}

/* ---------- Tapes: scroll faster and they race, scroll up and they reverse ---------- */
document.querySelectorAll('.tape').forEach((tape, i) => {
  const track = el('div'), words = tape.dataset.t.split('|');
  for (let k = 0; k < 6; k++) track.append(...words.map(w => el('span', '', w)));
  tape.append(track);
  const a = track.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }], { duration: 60000, iterations: Infinity });
  a.currentTime = 60000 * 500;                         // head start, so it can also run backwards
  const t = { a, on: false, sync() { t.on && !calm() ? a.play() : a.pause(); } };
  tapes.push(t); t.sync();
  new IntersectionObserver(([e]) => { t.on = e.isIntersecting; t.sync(); }).observe(tape);
});
let lastY = scrollY, slowT;
addEventListener('scroll', () => {
  const d = scrollY - lastY; lastY = scrollY; if (calm() || !d) return;
  const rate = Math.sign(d) * Math.min(9, 1 + Math.abs(d) / 9);
  tapes.forEach(t => { if (t.on) t.a.updatePlaybackRate(rate); });
  clearTimeout(slowT); slowT = setTimeout(() => tapes.forEach(t => { if (t.on) t.a.updatePlaybackRate(Math.sign(rate)); }), 160);
}, { passive: true });
drawCalm();

/* ---------- Every click answers back, and streaks build a combo ---------- */
{
  let chain = 0, last = 0;
  const cheers = { 5: 'Nice', 10: 'On fire', 15: 'Unstoppable', 20: 'Are you ok?', 25: 'CLICK STORM' };
  document.addEventListener('click', e => {
    if (!e.detail || e.target.closest('.pk, dialog, input')) return;
    chain = e.timeStamp - last < 700 ? chain + 1 : 1; last = e.timeStamp;
    if (!calm() && bits < 90) {
      const g = el('span', 'ring'), at = `translate(${e.clientX}px,${e.clientY}px)`; document.body.append(g); bits++;
      g.animate([{ transform: at + ' scale(.1)', opacity: 1 }, { transform: at + ` scale(${1 + Math.min(chain, 20) * .08})`, opacity: 0 }], { duration: 450, easing: 'ease-out' }).onfinish = () => { g.remove(); bits--; };
    }
    if (chain > 1) blip(260 + Math.min(chain, 25) * 28, .06);
    if (cheers[chain]) { burst(e.clientX, e.clientY, chain + 8, 160); gain(chain, e.clientX, e.clientY, `${cheers[chain]} +${chain}`); }
    else if (chain > 2) gain(1, e.clientX, e.clientY, `x${chain}`);
    if (chain === 25) unlock('combo');
  });
}

/* ---------- Mouse only: cursor ring, magnetic buttons, tilting cards ---------- */
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const c = el('div', 'cur'); document.body.append(c);
  let x = 0, y = 0, tx = 0, ty = 0, id = 0;
  const glide = () => {
    x += (tx - x) * .22; y += (ty - y) * .22; c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
    id = Math.abs(tx - x) + Math.abs(ty - y) > .3 ? requestAnimationFrame(glide) : 0;      // stops when it catches up
  };
  addEventListener('pointermove', e => {
    if (calm()) return;
    tx = e.clientX; ty = e.clientY; if (!c.style.opacity) { x = tx; y = ty; c.style.opacity = 1; }
    c.classList.toggle('big', !!e.target.closest?.('a, button, .shape, .balls li')); if (!id) id = requestAnimationFrame(glide);
  }, { passive: true });
  document.querySelectorAll('.btn:not(.hire), .tool').forEach(b => {
    b.style.transition = 'transform .22s var(--spring), box-shadow .22s var(--spring), translate .3s var(--spring)';
    b.addEventListener('pointermove', e => { if (calm()) return; const q = b.getBoundingClientRect(); b.style.translate = `${((e.clientX - q.left - q.width / 2) * .18).toFixed(1)}px ${((e.clientY - q.top - q.height / 2) * .18).toFixed(1)}px`; });
    b.addEventListener('pointerleave', () => b.style.translate = '');
  });
  document.querySelectorAll('.toy').forEach(t => {
    t.style.transition = 'transform .35s ease-out';
    t.addEventListener('pointermove', e => { if (calm()) return; const q = t.getBoundingClientRect(); t.style.transform = `perspective(1100px) rotateY(${(((e.clientX - q.left) / q.width - .5) * 7).toFixed(2)}deg) rotateX(${((.5 - (e.clientY - q.top) / q.height) * 7).toFixed(2)}deg)`; });
    t.addEventListener('pointerleave', () => t.style.transform = '');
  });
}

/* ---------- Stack spinner ---------- */
{
  const items = ['Laravel', 'PHP', 'MySQL', 'Docker', 'Linux', 'Git'], reels = [...$('reels').children];
  const pick = () => items[Math.random() * items.length | 0];
  let dry = 0, busy = false;
  $('spin').onclick = async () => {
    if (busy) return; busy = true; reels.forEach(q => q.classList.remove('win')); $('s-msg').textContent = 'Spinning...';
    let out = [pick(), pick(), pick()];
    if (Math.random() < .12 || ++dry > 7) out = Array(3).fill(pick());     // never more than 8 spins without a jackpot
    await Promise.all(reels.map((q, i) => {
      const strip = q.firstElementChild, n = 12 + i * 7, h = q.clientHeight;
      if (calm()) { strip.firstElementChild.textContent = out[i]; return; }
      for (let k = 1; k < n; k++) strip.append(el('div', '', pick())); strip.append(el('div', '', out[i]));
      return strip.animate([{ transform: 'none' }, { transform: `translateY(${-n * h}px)` }], { duration: 800 + i * 620, easing: 'cubic-bezier(.15,.7,.2,1.03)', fill: 'forwards' }).finished
        .then(a => { strip.replaceChildren(el('div', '', out[i])); a.cancel(); blip(300 + i * 120); });
    }));
    const kinds = new Set(out).size;
    if (kinds === 1) {
      dry = 0; reels.forEach(q => q.classList.add('win')); $('s-msg').textContent = `Jackpot! ${out[0]}, ${out[0]} and more ${out[0]}.`;
      fireworks(5); tune(523, 659, 784, 1046, 1318); gainAt($('reels'), 60, 'JACKPOT +60'); unlock('jackpot');
    } else if (kinds === 2) { $('s-msg').textContent = 'Two of a kind. So close!'; gainAt($('reels'), 10); burstAt($('reels'), 14); }
    else { $('s-msg').textContent = `${out.join(' + ')}. I'd ship that.`; gainAt($('reels'), 5); }
    busy = false;
  };
}

/* ---------- A bug wanders in now and then. Squash it ---------- */
{
  let squashed = 0;
  const svg = '<svg viewBox="0 0 60 60" aria-hidden="true"><g stroke="#17130f" stroke-width="4" stroke-linecap="round" fill="none"><path d="M20 22 10 13M18 31H6M20 40 10 49M40 22l10-9M42 31h12M40 40l10 9M26 14l-5-8M34 14l5-8"/></g><ellipse cx="30" cy="33" rx="14" ry="17" fill="var(--zing)" stroke="#17130f" stroke-width="3"/><path d="M17 27a13 13 0 0 1 26 0z" fill="#17130f"/><path d="M30 28v21" stroke="#17130f" stroke-width="3"/><circle cx="25" cy="21" r="2.6" fill="#fff"/><circle cx="35" cy="21" r="2.6" fill="#fff"/></svg>';
  function visit() {
    setTimeout(visit, rand(14000, 30000));
    if (calm() || document.hidden || $('cover').hidden || document.querySelector('dialog[open], .bug')) return;
    const b = el('button', 'bug'); b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); b.innerHTML = svg;
    const y = rand(.25, .8) * innerHeight, w = innerWidth, back = Math.random() < .5, xs = [-70, w * .3, w * .45, w * .7, w + 10]; if (back) xs.reverse();
    document.body.append(b);
    const run = b.animate(xs.map((x, i) => ({ transform: `translate(${x}px,${y + (i % 2 ? -50 : 30)}px) rotate(${back ? -90 : 90}deg)` })), { duration: 9000 });
    run.onfinish = () => b.remove();
    b.onclick = e => { e.stopPropagation(); burst(e.clientX, e.clientY, 22, 170); blip(140, .2); gain(15, e.clientX, e.clientY, 'Bug fixed +15'); run.cancel(); b.remove(); if (++squashed === 3) unlock('bug'); };
  }
  setTimeout(visit, 9000);
}

/* ---------- Discovering sections earns XP; reaching the end earns a show ---------- */
{
  const seen = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; seen.unobserve(e.target); gainAt($('found'), 12, '+12 explorer'); if (e.target.id === 'contact') fireworks(4);
  }), { rootMargin: '-45% 0px -45% 0px' });
  document.querySelectorAll('main section[id]:not(#hero)').forEach(q => seen.observe(q));
}

/* ---------- Hold to hire ---------- */
{
  const b = $('hire'), label = b.lastElementChild; let a = null, beeps = 0;
  const start = () => {
    if (b.classList.contains('done') || b.classList.contains('go')) return;
    b.classList.add('go'); label.textContent = 'Keep holding...'; let f = 200; beeps = setInterval(() => blip(f += 45, .07), 110);
    a = b.firstElementChild.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 1500, easing: 'ease-in', fill: 'forwards' });
    a.onfinish = () => {
      clearInterval(beeps); b.classList.remove('go'); b.classList.add('done'); label.textContent = 'Hired! Now email me';
      fireworks(9); burstAt(b, 40, 380); tune(523, 659, 784, 1046, 1318, 1568); gainAt(b, 50, '+50'); unlock('hire');
      setTimeout(() => { b.classList.remove('done'); a.cancel(); label.textContent = 'Hold to hire me'; }, 6000);
    };
  };
  const end = () => { if (!b.classList.contains('go')) return; clearInterval(beeps); b.classList.remove('go'); a.cancel(); label.textContent = 'So close! Hold longer'; };
  b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); start(); });
  ['pointerup', 'pointercancel', 'blur', 'keyup'].forEach(t => b.addEventListener(t, end));
  b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } });
  b.addEventListener('contextmenu', e => e.preventDefault());
}

/* ---------- Contact ---------- */
$('copy').onclick = async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(EMAIL); b.textContent = 'Copied!'; burstAt(b, 30, 220); blip(520, .16); unlock('copy'); setTimeout(() => b.textContent = 'Copy email', 1800); }
  catch { toast(`Copy was blocked by the browser. It's ${EMAIL}`); }
};
$('pdf').onclick = () => print();

/* ---------- Terminal ---------- */
{
  const go = id => () => { $('term').close(); $(id).scrollIntoView(); return ''; };
  const cmds = {
    help: () => 'about      who I am\nskills     what I use\nwork       jump to projects\ncontact    jump to contact\nresume     save as PDF\ntheme      light or dark\ncolor      repaint the site\nsound      toggle sound effects\ncalm       toggle animations\ngravity    flip it\nparty      you know what this does\nclear      clean up\n\nThere may also be one that needs sudo.',
    about: () => 'Sitesh Madkaikar, full-stack developer from Goa, India.\nB.E. Information Technology, Goa College of Engineering.\nLaravel/PHP backends, relational databases, Linux and Raspberry Pi.',
    skills: () => 'PHP, Laravel, C/C++\nMySQL, SQLite, relational design\nJavaScript, HTML5/CSS3, Bootstrap, Blade\nLinux CLI, Docker, Raspberry Pi, Git, DNS',
    work: go('work'), contact: go('contact'),
    resume: () => { $('term').close(); setTimeout(() => print(), 50); return ''; },
    theme: () => { toggleTheme(); return 'Theme switched.'; },
    color: () => { nextPalette(); return 'Fresh paint.'; },
    sound: () => { toggleSound(); return `Sound ${sound ? 'on' : 'off'}.`; },
    gravity: () => { $('term').close(); flipGravity(); $('hero').scrollIntoView(); return 'Gravity flipped.'; },
    party: () => { $('term').close(); party(); return calm() ? 'Party needs animations. Type calm to turn them back on.' : 'Party over. Worth it.'; },
    calm: () => { const c = toggleCalm(); return `Animations ${c ? 'off' : 'on'}.`; },
    clear: () => { $('log').replaceChildren(); return ''; },
    whoami: () => 'guest. Possibly a recruiter. Hopefully a recruiter.',
    ls: () => 'about  skills  work  contact  resume.pdf  definitely_not_a_secret.sh',
    'rm -rf /': () => 'Nice try. This is a static site.',
    sudo: () => 'sudo what? Maybe: sudo hire sitesh',
    'sudo hire sitesh': () => { unlock('sudo'); return `Permission granted. Excellent decision.\nNext step: ${EMAIL}`; }
  };
  const print_ = (t, c) => { if (!t) return; $('log').append(el('div', c, t)); $('log').scrollTop = 1e6; };
  const run = raw => {
    const c = raw.trim().toLowerCase().replace(/\s+/g, ' '); if (!c) return;
    print_('$ ' + raw.trim(), 'c');
    print_(Object.hasOwn(cmds, c) ? cmds[c]() : `${c}: command not found. Try help.`);
  };
  const open = () => { if (document.querySelector('dialog[open]')) return; if (!$('log').children.length) print_('Welcome. Type help, or tap a command below.'); $('term').showModal(); $('t-in').focus(); };
  $('t-form').onsubmit = e => { e.preventDefault(); run($('t-in').value); $('t-in').value = ''; };
  $('quick').append(...['help', 'about', 'skills', 'resume', 'sound', 'calm', 'sudo'].map(c => { const b = el('button', 'tool', c); b.onclick = () => run(c); return b; }));
  $('b-term').onclick = open;
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('term').open ? $('term').close() : open(); } });
}

/* ---------- Nav highlight, clock, year ---------- */
const links = [...document.querySelectorAll('nav a')];
const spy = new IntersectionObserver(es => es.forEach(e => {
  const l = links.find(a => a.hash === '#' + e.target.id); if (!l) return;
  if (e.isIntersecting) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
}), { rootMargin: '-45% 0px -54% 0px' });
links.forEach(a => spy.observe(document.querySelector(a.hash)));
const tick = () => { $('clock').textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', timeZone: 'Asia/Kolkata' }) + ' IST'; };
tick(); setInterval(tick, 1000);
$('year').textContent = new Date().getFullYear();
}
