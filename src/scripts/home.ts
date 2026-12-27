import { person } from '../data/site';
import { $, blip, burst, calm, el, hush, note, pick, root, store, tune } from './lib';
import { openDialog, setTheme, toggleCalm, toggleSound } from './shell';
import { closeShutter, openShutter } from './shutter';
import { land, travel } from '../worlds/shared/travel';
import { phase, PHASES, raining, setRain, setSky, skyChoice } from './sky';

/* ---------- The shutter goes up as soon as the street is drawn ---------- */
store.set('sm-visits', String((Number(store.get('sm-visits')) || 0) + 1));
land();
if (!root.classList.contains('opened')) void openShutter(new Promise((r) => addEventListener('sm:hero', r, { once: true })));

/* ---------- Old versions of the site: only ever opened on purpose ---------- */
const worlds: Record<string, () => void> = {};
document.querySelectorAll<HTMLAnchorElement>('a[data-world]').forEach((a) => {
  worlds[a.dataset.world!] = () => { document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close()); void travel(a.href); };
  a.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); worlds[a.dataset.world!](); });
});

/* ---------- Arrivals: media frames rise, once each ---------- */
const arrive = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); arrive.unobserve(e.target); }
}), { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('.rise').forEach((n) => arrive.observe(n));

/* ---------- CSS loops rest while their section is off screen ---------- */
const seen = new IntersectionObserver((es) => es.forEach((e) => e.target.getAnimations({ subtree: true }).forEach((a) => {
  if (a instanceof CSSAnimation) { if (e.isIntersecting) a.play(); else a.pause(); }
})));
document.querySelectorAll('main section, footer').forEach((s) => seen.observe(s));

/* ---------- Nav highlight, clock ---------- */
const links = [...document.querySelectorAll<HTMLAnchorElement>('.links a[href^="#"]')];
const spy = new IntersectionObserver((es) => es.forEach((e) => {
  const id = ({ sinkhole: 'digipet', query: 'digipet', more: 'work' } as Record<string, string>)[e.target.id] ?? e.target.id;
  const l = links.find((a) => a.hash === `#${id}`);
  if (e.isIntersecting) { links.forEach((a) => a.removeAttribute('aria-current')); l?.setAttribute('aria-current', 'true'); }
}), { rootMargin: '-45% 0px -54% 0px' });
document.querySelectorAll('main section[id]').forEach((s) => spy.observe(s));
const tick = () => { $('now').textContent = skyChoice() !== 'live' ? `${phase()[0].toUpperCase()}${phase().slice(1)} in Goa` : `${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })} in Goa`; };
tick(); setInterval(tick, 5000); addEventListener('sm:sky', tick);

/* ---------- DigiPet: roles and the request walk ---------- */
{
  const roles = [...document.querySelectorAll<HTMLButtonElement>('[data-role]')], items = [...document.querySelectorAll('.steps li')];
  const names: Record<string, string> = { O: 'owner', C: 'clinic', A: 'admin' };
  let role = 'O', at = 0, touched = false;
  const show = () => {
    const blocked = role !== 'O' && at >= 2;
    items.forEach((li, i) => {
      li.className = i === at ? (blocked ? 'on no' : 'on') : i < at ? 'done' : '';
      li.querySelector('button')!.setAttribute('aria-expanded', String(i === at));
    });
    $('step').textContent = blocked || at === items.length - 1 ? 'Send it again' : 'Next stop';
  };
  const say = () => { $('res').textContent = role !== 'O' && at >= 2 ? '403. Wrong key, wrong door.' : at === items.length - 1 ? '201. Appointment booked.' : ''; };
  const setRole = (r: string) => {
    role = r; at = 0; dispatchEvent(new CustomEvent('sm:role', { detail: 'OCA'.indexOf(r) })); $('as').textContent = names[r];
    roles.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.role === r)));
    document.querySelectorAll<HTMLElement>('.perms li').forEach((li) => {
      const ok = li.dataset.who!.includes(r), tag = li.querySelector('b')!;
      tag.classList.toggle('ok', ok); tag.textContent = ok ? 'Allowed' : 'Denied';
    });
    show();
  };
  const next = () => { const end = at === items.length - 1 || (role !== 'O' && at >= 2); at = end ? 0 : at + 1; show(); };
  roles.forEach((b) => (b.onclick = () => { touched = true; setRole(b.dataset.role!); $('res').textContent = ''; blip(360); }));
  items.forEach((li, i) => (li.querySelector('button')!.onclick = () => { touched = true; at = role !== 'O' ? Math.min(i, 2) : i; show(); say(); }));
  $('step').onclick = () => { touched = true; next(); say(); blip(300 + at * 70); };
  // Plays by itself until someone takes over
  let visible = false;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.4 }).observe($('roles'));
  const auto = setInterval(() => {
    if (touched) return clearInterval(auto);
    if (!visible || calm() || document.hidden || document.querySelector('dialog[open]') || $('roles').contains(document.activeElement)) return;
    if (at === items.length - 1 || (role !== 'O' && at >= 2)) setRole(role === 'O' ? 'C' : role === 'C' ? 'A' : 'O'); else next();
  }, 2600);
}

/* ---------- Sinkhole game ---------- */
{
  const board = $('board'), bad = ['ad-tracker', 'telemetry', 'spy.pixel', 'malware.biz', 'popup-ads'], good = ['git push', 'email', 'cat video', 'homework', 'updates'];
  let on = false, score = 0, combo = 1, hits = 0, leaks = 0, left = 20, spawnT = 0, clockT = 0, lane = 0;
  const hud = () => { $('g-score').textContent = `Score ${score}`; $('g-combo').textContent = `Combo x${combo}`; $('g-time').textContent = `${left}s`; };
  const spawn = () => {
    if (!on) return;
    const gold = Math.random() < 0.07, isBad = !gold && Math.random() < 0.64;
    const p = el('button', `pk ${gold ? 'gold' : isBad ? 'bad' : 'ok'}`, gold ? 'bonus +40' : pick(isBad ? bad : good));
    lane = (lane + 1 + Math.floor(Math.random() * 3)) % 5; p.style.top = `${12 + lane * 62}px`;
    board.append(p);
    const run = p.animate([{ transform: 'translateX(-130px)' }, { transform: `translateX(${board.clientWidth}px)` }], { duration: (2600 + left * 90) * (gold ? 0.75 : 1) });
    run.onfinish = () => { p.remove(); if (on && isBad) { leaks++; combo = 1; hud(); } };
    const hit = () => {
      if (!on || !p.isConnected) return;
      if (gold) { score += 40; tune(660, 880, 1100); } else if (isBad) { score += 5 * combo; hits++; combo = Math.min(5, combo + 1); blip(300 + combo * 90); } else { score = Math.max(0, score - 10); combo = 1; blip(110, 0.2); }
      if (gold || isBad) burst(p, 7, 80);
      run.cancel(); p.remove(); hud();
    };
    p.addEventListener('pointerdown', hit);
    p.addEventListener('click', (e) => { if (e.detail === 0) hit(); });
    spawnT = window.setTimeout(spawn, 360 + left * 16);
  };
  const stop = (done: boolean) => {
    if (!on) return;
    on = false; clearTimeout(spawnT); clearInterval(clockT); board.querySelectorAll('.pk').forEach((p) => p.remove());
    $('cover').hidden = false; $('g-start').textContent = 'Go again';
    if (!done) { $('g-msg').textContent = 'Round stopped because you left. The network remembers.'; return; }
    const best = Math.max(score, Number(store.get('sm-best')) || 0); store.set('sm-best', String(best));
    $('g-msg').replaceChildren(el('b', '', String(score)), `${hits} blocked, ${leaks} leaked. Your best is ${best}.`);
    $('g-start').focus({ preventScroll: true });
  };
  $('g-start').onclick = () => {
    on = true; score = hits = leaks = 0; combo = 1; left = 20; $('cover').hidden = true; hud(); spawn();
    clockT = window.setInterval(() => { left--; hud(); if (left <= 0) stop(true); }, 1000);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(false); });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) stop(false); }).observe(board);
}

/* ---------- Skills: press one to meet the worker; one hops now and then ---------- */
{
  const chips = [...document.querySelectorAll<HTMLButtonElement>('.chip')];
  chips.forEach((c) => (c.onclick = () => { $('meet').textContent = `${c.textContent}: “${c.dataset.says}”`; blip(note(Math.floor(Math.random() * 8))); dispatchEvent(new CustomEvent('sm:crew', { detail: c.dataset.crew })); }));
  let vis = false;
  new IntersectionObserver(([e]) => (vis = e.isIntersecting)).observe($('skills'));
  setInterval(() => { if (!vis || calm() || document.hidden) return; const c = pick(chips); c.classList.add('hop'); setTimeout(() => c.classList.remove('hop'), 420); }, 2500);
}

/* ---------- Break my query ---------- */
{
  const q = { index: true, eager: true }, a = $('q-index'), b = $('q-loop'), code = $('q-sql').firstElementChild!, ids = [3, 18, 40, 71];
  const sql = () => {
    code.textContent = `SELECT id, pet_id, starts_at\nFROM appointments\nWHERE clinic_id = 7;\n\n${q.eager ? `SELECT * FROM pets\nWHERE id IN (${ids.join(', ')});` : ids.map((i) => `SELECT * FROM pets WHERE id = ${i};`).join('\n')}`;
    const rows = q.index ? 4 : 96, n = q.eager ? 2 : 5;
    const verdict = q.index && q.eager ? 'The index knows where to look, and the pets arrive together.' : q.index ? 'Right rows, but one extra trip for every pet. Imagine 4,000 appointments.' : q.eager ? 'No index, so it opened every row to find four.' : 'Every row opened, then a separate trip for each pet. Magnificent.';
    $('q-rows').textContent = String(rows); $('q-count').textContent = String(n); $('q-say').textContent = verdict;
    return `${rows} of 96 appointments read, ${n} queries. ${verdict}`;
  };
  const go = () => { const line = sql(); $('q-live').textContent = line; dispatchEvent(new CustomEvent('sm:query', { detail: { ...q } })); };
  a.onclick = () => { q.index = !q.index; a.setAttribute('aria-pressed', String(!q.index)); go(); };
  b.onclick = () => { q.eager = !q.eager; b.setAttribute('aria-pressed', String(!q.eager)); go(); };
  $('q-run').onclick = go;
}

/* ---------- Light, rain and chai ---------- */
const nextSky = () => { setSky(PHASES[(PHASES.indexOf(phase()) + 1) % 4]); blip(note(PHASES.indexOf(phase()) + 2), 0.2); };
$('b-sky').onclick = nextSky;
{
  const radios = [...document.querySelectorAll<HTMLInputElement>('input[name=sky]')], wet = $<HTMLInputElement>('c-rain');
  const sync = () => { radios.forEach((r) => (r.checked = r.value === skyChoice())); wet.checked = raining(); if (raining()) hush('rain'); };
  radios.forEach((r) => (r.onchange = () => { setSky(r.value); blip(note(3)); })); wet.onchange = () => setRain(wet.checked);
  addEventListener('sm:sky', sync); sync();
  setInterval(() => { if (raining() && !document.hidden) hush('rain'); }, 1900);
}
// The plate leaves as the walk starts, so nothing stands between the visitor and the street
const plate = $('plate'); const hang = () => { const h = innerHeight, f = root.dataset.hero === 'off' ? 0 : Math.min(1, Math.max(0, (scrollY - h * 0.03) / (h * 0.13))); plate.style.opacity = f ? String(1 - f) : ''; plate.style.translate = f && !calm() ? `0 ${f * 40}px` : ''; plate.style.pointerEvents = f > 0.8 ? 'none' : ''; };
addEventListener('scroll', hang, { passive: true }); hang();
let glasses = 0;
function refill() { glasses++; tune(note(0), note(2), note(4)); return ['One cutting chai. No charge.', 'Another one? Long page.', 'Third glass. We should talk business.', 'You may not sleep tonight. Good, more code.'][Math.min(glasses, 4) - 1]; }
$('b-close').onclick = () => void closeShutter();

/* ---------- Contact ---------- */
$('copy').onclick = async () => {
  const b = $('copy');
  try { await navigator.clipboard.writeText(person.email); b.textContent = 'Copied'; burst(b, 16, 130); blip(520, 0.16); } catch { b.textContent = 'Copy blocked. Select it above'; }
  setTimeout(() => (b.textContent = 'Copy email'), 2200);
};
{
  // Holding is the fun way. A plain click, tap or Enter does the same job.
  const b = $('hire'), bar = b.querySelector('em')!, label = b.querySelector('span')!;
  let run: Animation | null = null, beeps = 0, full = false;
  const mail = () => { location.href = `mailto:${person.email}?subject=${encodeURIComponent('Let’s work together')}`; };
  const end = () => { clearInterval(beeps); run?.cancel(); run = null; b.classList.remove('go'); if (!full) label.textContent = 'Hold to hire me'; };
  b.addEventListener('pointerdown', () => {
    full = false; b.classList.add('go'); label.textContent = 'Keep holding'; let f = 200; beeps = window.setInterval(() => blip((f += 45), 0.07), 110);
    run = bar.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 1200, easing: 'ease-in', fill: 'forwards' });
    run.onfinish = () => { full = true; clearInterval(beeps); label.textContent = 'Hired!'; burst(b, 44, 360); tune(523, 659, 784, 1046); $('hire-note').textContent = 'Excellent decision. Opening an email.'; };
  });
  ['pointercancel', 'pointerleave', 'blur'].forEach((t) => b.addEventListener(t, end));
  b.addEventListener('pointerup', end);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('click', () => { label.textContent = 'Hired!'; mail(); setTimeout(() => { full = false; label.textContent = 'Hold to hire me'; }, 4000); });
}

/* ---------- Terminal ---------- */
{
  const term = $<HTMLDialogElement>('d-term'), log = $('log'), input = $<HTMLInputElement>('t-in');
  const go = (id: string) => () => { term.close(); $(id).scrollIntoView(); return ''; };
  const quotes = ['Ship it, then sleep. In that order, unfortunately.', 'An index is just caring about future you.', 'It worked on the Pi.'];
  const cmds: Record<string, () => string> = {
    help: () => 'about      who I am\nskills     what I use\nwork       jump to projects\ncontact    jump to contact\nresume     open the resume\ntheme      light or dark\nsound      toggle sound\npause      stop all motion\nsky        next time of day\nrain       start or stop the monsoon\nchai       pour a glass\nold        see the old versions\nclose      pull the shutter down\nclear      clean up\n\nSome commands are not listed. Try things.',
    about: () => 'Sitesh Madkaikar, full-stack developer from Goa, India.\nB.E. in IT, Goa College of Engineering.\nLaravel, PHP, databases, Linux and a Raspberry Pi.',
    skills: () => 'PHP, Laravel, MySQL, SQLite\nJavaScript, HTML, CSS, Blade, Bootstrap\nLinux, Docker, Git, Bash, Raspberry Pi, DNS\nC, C++, Java',
    work: go('work'), contact: go('contact'),
    resume: () => { location.href = document.querySelector<HTMLAnchorElement>('.links a[href$="resume/"]')!.href; return 'Opening.'; },
    theme: () => { const dark = getComputedStyle(root).colorScheme === 'dark' || (!root.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches); setTheme(dark ? 'light' : 'dark'); return 'Theme switched.'; },
    sound: () => `Sound ${toggleSound() ? 'on' : 'off'}.`,
    pause: () => (toggleCalm() ? 'Everything stopped. Susegad.' : 'The street is moving again.'),
    sky: () => { nextSky(); return `Now showing: ${phase()}.`; },
    rain: () => { setRain(!raining()); return raining() ? 'Umbrellas up.' : 'It stopped. For now.'; },
    chai: () => refill(),
    old: () => 'factory    the orange one, with googly tools\n\nType a name to go there. The new site is always one press away.',
    factory: () => { worlds.factory(); return ''; },
    close: () => { term.close(); void closeShutter(); return ''; },
    susegad: () => { if (!calm()) toggleCalm(); return 'Goan for taking it easy. All motion is off. Type pause to start again.'; },
    dog: () => `The shop dog has had ${Number(store.get('sm-pets')) || 0} pets from you. It is on the street, near my shop.`,
    'php artisan migrate:fresh': () => 'Dropping all tables... only joking. The café tables are staying.',
    'php artisan serve': () => 'Two chai, coming up.',
    'git blame': () => 'Every line: Sitesh. Awkward.',
    'forget me': () => { $('b-forget').click(); return 'Done. The dog is upset, but it will forgive you.'; },
    clear: () => { log.replaceChildren(); return ''; },
    whoami: () => 'guest. Possibly a recruiter. Hopefully a recruiter.',
    ls: () => 'about  skills  work  contact  resume  definitely_not_a_secret.sh',
    'php artisan inspire': () => pick(quotes),
    'make chai': () => '   ) )\n  ( (\n .______.\n |      |]\n  \\____/\n418: I’m a teapot. Finally relevant.',
    vim: () => 'You’re in. Type :q to leave. Most people never do.',
    ':q': () => 'You made it out. Tell the others.',
    'rm -rf /': () => 'Nice try. This is a static site.',
    sudo: () => 'sudo what? Maybe: sudo hire sitesh',
    'sudo hire sitesh': () => `Permission granted. Excellent decision.\nNext step: ${person.email}`,
  };
  const print = (t: string, c = '') => { if (!t) return; log.append(el('div', c, t)); log.scrollTop = 1e6; };
  const run = (raw: string) => {
    const c = raw.trim().toLowerCase().replace(/\s+/g, ' '); if (!c) return;
    print(`$ ${raw.trim()}`, 'c');
    print(Object.hasOwn(cmds, c) ? cmds[c]() : `${c}: command not found. Try help.`);
  };
  const open = () => { openDialog('d-term'); if (!log.children.length) print('Welcome. Type help, or tap a command below.'); input.focus(); };
  $('t-form').onsubmit = (e) => { e.preventDefault(); run(input.value); input.value = ''; };
  $('t-quick').append(...['help', 'about', 'skills', 'chai', 'sky', 'rain', 'close'].map((c) => { const b = el('button', '', c) as HTMLButtonElement; b.type = 'button'; b.onclick = () => run(c); return b; }));
  $('b-term').onclick = open;
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (term.open) term.close(); else open(); } });
}

/* ---------- 3D scenes further down: each one loads as it comes near ---------- */
{
  const hasGl = () => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g; } catch { return false; } };
  let ok: boolean | undefined, role = 0, q = { index: true, eager: true };
  addEventListener('sm:role', (e) => (role = (e as CustomEvent).detail)); addEventListener('sm:query', (e) => (q = (e as CustomEvent).detail));
  // The scenes draw their labels with this font, but must never wait for it forever
  const font = () => Promise.race([document.fonts.load('40px Shrikhand'), new Promise((r) => setTimeout(r, 1500))]);
  const load: Record<string, (c: HTMLCanvasElement) => Promise<void>> = {
    'm-doors': async (c) => {
      const [{ show }, { doors, setRole }] = await Promise.all([import('./stage/stage'), import('./stage/doors')]); await font(); setRole(role);
      const { repaint } = show(c, (n) => doors(n, (t) => { $('d-say').textContent = t; }));
      addEventListener('sm:role', () => { setRole(role); if (calm()) repaint(); });
    },
    'm-query': async (c) => {
      const [{ show }, { query, runQuery }] = await Promise.all([import('./stage/stage'), import('./stage/query')]); await font();
      const { repaint } = show(c, (n) => query(n, q, (rows, count) => { $('q-rows').textContent = String(rows); $('q-count').textContent = String(count); }));
      addEventListener('sm:query', () => { runQuery(q); if (calm()) repaint(); });
    },
  };
  const near = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; near.unobserve(e.target); ok ??= hasGl();
    if (!ok) { root.dataset.mini = 'off'; return; }
    load[e.target.id](e.target as HTMLCanvasElement).catch((x) => { root.dataset.mini = 'off'; console.error(x); });
  }), { rootMargin: '700px 0px' });
  document.querySelectorAll('canvas.mini').forEach((c) => near.observe(c));
}

/* ---------- The street: loaded after the page is readable ---------- */
const startStreet = async () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) throw new Error('no webgl2');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const { start } = await import('./street/scene');
    await start($<HTMLCanvasElement>('street'), $('walk'));
  } catch (e) { root.dataset.hero = 'off'; dispatchEvent(new Event('sm:hero')); if (!(e instanceof Error && e.message === 'no webgl2')) console.error(e); }
};
if ('requestIdleCallback' in window) requestIdleCallback(startStreet, { timeout: 1200 }); else setTimeout(startStreet, 200);
