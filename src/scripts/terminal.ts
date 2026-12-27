import { person } from '../data/site';
import { $, calm, el, pick, root, store } from './lib';
import { openDialog, setTheme, toggleCalm, toggleSound } from './shell';
import { closeShutter } from './shutter';
import { phase, PHASES, raining, setRain, setSky } from './sky';
import { chai, pet, xray } from './tools';

/** The counter: type a request, get a receipt. */
const term = $<HTMLDialogElement>('d-term'),
  log = $('log'),
  input = $<HTMLInputElement>('t-in'),
  opened = Date.now();
const go = (id: string) => () => {
  term.close();
  $(id).scrollIntoView();
  return '';
};
const TIPS = [
  'Name the migration after what it does. You will thank yourself in March.',
  'If the query is slow, ask what it had to open.',
  'A blocklist is a very polite way to say no 60,000 times.',
  'Commit before chai. Then the chai is a reward.',
];

export function terminal(worlds: Record<string, () => void>) {
  const cmds: Record<string, () => string> = {
    help: () =>
      'about      the short story\nskills     who trades here\nwork       walk to the first shop\ncontact    write a postcard\nresume     one page, printable\nold        the site’s earlier lives\n\nsky        next time of day\nrain       start or stop it\nxray       see the triangles\nsound      sea, rain and shops\npause      stop all motion\ntheme      light or dark\nshutter    pull it down\nchai       pour a glass\nclear      new receipt\n\nThere are more. The dog knows them.',
    about: () =>
      'Sitesh Madkaikar. Full-stack developer, Goa.\nB.E. in IT from Goa College of Engineering.\nLaravel, PHP and databases in front.\nLinux and a Raspberry Pi out back.',
    skills: () =>
      'PHP, Laravel, MySQL, SQLite\nJavaScript, HTML, CSS, Blade, Bootstrap\nLinux, Docker, Git, Bash, Raspberry Pi, DNS\nC, C++, Java, WebGL',
    work: go('work'),
    contact: go('contact'),
    resume: () => {
      location.href = document.querySelector<HTMLAnchorElement>('.links a[href$="resume/"]')!.href;
      return 'Printing.';
    },
    old: () =>
      'factory    an orange workshop of googly tools\noriginal   the very first one, bugs included\n\nType a name to visit. A refresh brings you back.',
    factory: () => {
      worlds.factory();
      return '';
    },
    original: () => {
      worlds.original();
      return '';
    },
    sky: () => {
      setSky(PHASES[(PHASES.indexOf(phase()) + 1) % 4]);
      return `It’s ${phase()} now. Powerful, isn’t it?`;
    },
    rain: () => {
      setRain(!raining());
      return raining() ? 'Mind the puddles.' : 'Drying off.';
    },
    xray: () => {
      term.close();
      $('walk').scrollIntoView({ block: 'nearest' });
      xray();
      return '';
    },
    sound: () => `Sound ${toggleSound() ? 'on. That hum is the sea.' : 'off.'}`,
    pause: () => (toggleCalm() ? 'Everything stopped. Susegad.' : 'The street is moving again.'),
    theme: () => {
      const dark =
        getComputedStyle(root).colorScheme === 'dark' ||
        (!root.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches);
      setTheme(dark ? 'light' : 'dark');
      return dark ? 'Lights on.' : 'Lights off.';
    },
    shutter: () => {
      term.close();
      void closeShutter();
      return '';
    },
    chai: () => {
      dispatchEvent(new Event('sm:pour'));
      return chai();
    },
    clear: () => {
      log.replaceChildren();
      return '';
    },
    susegad: () => {
      if (!calm()) toggleCalm();
      return 'Goan for taking it easy. All motion is off.\nType pause when you want it back.';
    },
    dog: () => pet(),
    cat: () => 'The cat is on the scooter. The scooter is not yours, and neither is the cat.',
    tip: () => pick(TIPS),
    uptime: () =>
      `Shop open for ${Math.max(1, Math.round((Date.now() - opened) / 60000))} min this visit.\nVisit number ${store.get('sm-visits') || 1}.`,
    'git log': () => 'street     you are here\nfactory    it had eyes\noriginal   it had bugs, on purpose',
    'git blame': () => 'Every line: Sitesh. Awkward.',
    'php artisan serve': () => 'Two chai, coming up.',
    'php artisan migrate:fresh': () => 'Dropping all tables... only joking.\nThe café tables are staying.',
    'ping goa': () => 'Reply from Goa: in a bit.',
    'docker ps': () => 'CONTAINER   STATUS\nchai-stall  Up all day\nclinic      Up, wagging',
    'dig ads.example': () => '0.0.0.0\nThe Pi says no.',
    'sudo hire sitesh': () => `Good choice. No password needed.\n${person.email}`,
    'forget me': () => {
      $('b-forget').click();
      return 'Done. The dog will need to meet you again.';
    },
    exit: () => {
      term.close();
      return '';
    },
  };
  cmds.close = cmds.shutter;
  const print = (t: string, c = '') => {
    if (!t) return;
    log.append(el('div', c, t));
    log.scrollTop = 1e6;
  };
  const run = (raw: string) => {
    const c = raw.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!c) return;
    print(raw.trim(), 'c');
    print(Object.hasOwn(cmds, c) ? cmds[c]() : `We don’t stock “${c}”. Try help.`);
  };
  const open = () => {
    openDialog('d-term');
    if (!log.children.length) print('What will it be? Type help for the menu.');
    input.focus();
  };
  $('t-form').onsubmit = (e) => {
    e.preventDefault();
    run(input.value);
    input.value = '';
  };
  $('t-quick').append(
    ...['help', 'about', 'chai', 'sky', 'rain', 'xray', 'old'].map((c) => {
      const b = el('button', '', c) as HTMLButtonElement;
      b.type = 'button';
      b.onclick = () => run(c);
      return b;
    }),
  );
  $('b-term').onclick = open;
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (term.open) term.close();
      else open();
    }
  });
}
