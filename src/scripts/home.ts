import { person } from '../data/site';
import { $, blip, burst, calm, el, pick, root, store, tune } from './lib';
import { openDialog, setPalette, setTheme, toggleCalm, toggleSound } from './shell';

/* ---------- Arrivals: headings draw a line, media frames rise. Once each ---------- */
const arrive = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('in'); arrive.unobserve(e.target); }
}), { rootMargin: '0px 0px -12% 0px' });
document.querySelectorAll('.head, .rise').forEach((n) => arrive.observe(n));

/* ---------- CSS loops rest while their section is off screen ---------- */
const seen = new IntersectionObserver((es) => es.forEach((e) => e.target.getAnimations({ subtree: true }).forEach((a) => {
  if (a instanceof CSSAnimation) { if (e.isIntersecting) a.play(); else a.pause(); }
})));
document.querySelectorAll('main > section, footer').forEach((s) => seen.observe(s));

/* ---------- Nav highlight, clock ---------- */
const links = [...document.querySelectorAll<HTMLAnchorElement>('.links a[href^="#"]')];
const spy = new IntersectionObserver((es) => es.forEach((e) => {
  const id = e.target.id === 'sinkhole' ? 'digipet' : e.target.id;
  const l = links.find((a) => a.hash === `#${id}`);
  if (e.isIntersecting) { links.forEach((a) => a.removeAttribute('aria-current')); l?.setAttribute('aria-current', 'true'); }
}), { rootMargin: '-45% 0px -54% 0px' });
document.querySelectorAll('main > section[id]').forEach((s) => spy.observe(s));
const tick = () => { $('clock').textContent = `${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })} IST`; };
tick(); setInterval(tick, 5000);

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
    role = r; at = 0; $('as').textContent = names[r];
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
  chips.forEach((c) => (c.onclick = () => { $('meet').textContent = `${c.textContent}: “${c.dataset.says}”`; blip(300 + Math.random() * 300); dispatchEvent(new CustomEvent('sm:crew', { detail: c.dataset.crew })); }));
  let vis = false;
  new IntersectionObserver(([e]) => (vis = e.isIntersecting)).observe($('skills'));
  setInterval(() => { if (!vis || calm() || document.hidden) return; const c = pick(chips); c.classList.add('hop'); setTimeout(() => c.classList.remove('hop'), 420); }, 2500);
}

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
    help: () => 'about      who I am\nskills     what I use\nwork       jump to projects\ncontact    jump to contact\nresume     open the resume\ntheme      light or dark\ncolor      repaint the site\nsound      toggle sound\npause      clock the workers out\nshake      disturb the factory\nclear      clean up\n\nSome commands are not listed. Try things.',
    about: () => 'Sitesh Madkaikar, full-stack developer from Goa, India.\nB.E. in IT, Goa College of Engineering.\nLaravel, PHP, databases, Linux and a Raspberry Pi.',
    skills: () => 'PHP, Laravel, MySQL, SQLite\nJavaScript, HTML, CSS, Blade, Bootstrap\nLinux, Docker, Git, Bash, Raspberry Pi, DNS\nC, C++, Java',
    work: go('work'), contact: go('contact'),
    resume: () => { location.href = document.querySelector<HTMLAnchorElement>('.links a[href$="resume/"]')!.href; return 'Opening.'; },
    theme: () => { const dark = getComputedStyle(root).colorScheme === 'dark' || (!root.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches); setTheme(dark ? 'light' : 'dark'); return 'Theme switched.'; },
    color: () => { setPalette((Number(root.dataset.pal) + 1) % 4); return 'Fresh paint.'; },
    sound: () => `Sound ${toggleSound() ? 'on' : 'off'}.`,
    pause: () => (toggleCalm() ? 'Workers clocked out.' : 'Workers clocked in. Grumbling.'),
    shake: () => { term.close(); $('hero').scrollIntoView(); $('shake').click(); return ''; },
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
  $('t-quick').append(...['help', 'about', 'skills', 'make chai', 'shake', 'pause'].map((c) => { const b = el('button', '', c) as HTMLButtonElement; b.type = 'button'; b.onclick = () => run(c); return b; }));
  $('b-term').onclick = open;
  addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (term.open) term.close(); else open(); } });
}

/* ---------- The factory: loaded after the page is readable ---------- */
const startFactory = async () => {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) throw new Error('no webgl2');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const { start } = await import('./factory/scene');
    await start($<HTMLCanvasElement>('factory'), $('floor'));
  } catch (e) { root.dataset.factory = 'off'; if (!(e instanceof Error && e.message === 'no webgl2')) console.error(e); }
};
if ('requestIdleCallback' in window) requestIdleCallback(startFactory, { timeout: 1200 }); else setTimeout(startFactory, 200);
