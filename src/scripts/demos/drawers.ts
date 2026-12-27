import { $, blip, calm } from '../lib';

/** The query as a walk past 96 drawers. It opens exactly the rows the SQL would have to read. */
const FOUND = [13, 38, 59, 82],
  PETS = [3, 18, 40, 71],
  box = $('cabinet'),
  cells = [...box.children] as HTMLElement[],
  rowsOut = $('q-rows'),
  queriesOut = $('q-count');
const q = { index: true, eager: true };
let run = 0;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms)),
  code = $('q-sql').firstElementChild!;
const totals = () => ({ rows: q.index ? FOUND.length : cells.length, queries: q.eager ? 2 : 1 + PETS.length });
function describe() {
  const { rows, queries } = totals(),
    verdict =
      q.index && q.eager
        ? 'The index knows which drawers, and the pets arrive together.'
        : q.index
          ? 'Right drawers, but one more trip for every pet. Imagine 4,000 appointments.'
          : q.eager
            ? 'No index, so every drawer had to be opened to find four.'
            : 'Every drawer opened, then a separate trip for each pet. Magnificent.';
  code.textContent = `SELECT id, pet_id, starts_at\nFROM appointments\nWHERE clinic_id = 7;\n\n${q.eager ? `SELECT * FROM pets\nWHERE id IN (${PETS.join(', ')});` : PETS.map((i) => `SELECT * FROM pets WHERE id = ${i};`).join('\n')}`;
  $('q-say').textContent = verdict;
  return `${rows} of 96 drawers opened, ${queries} queries. ${verdict}`;
}
async function search() {
  const id = ++run,
    { rows, queries } = totals(),
    put = (r: number, n: number) => {
      rowsOut.textContent = String(r);
      queriesOut.textContent = String(n);
    };
  cells.forEach((c) => (c.className = ''));
  if (calm()) {
    cells.forEach((c, i) => (c.className = FOUND.includes(i) ? 'found' : q.index ? '' : 'open'));
    return put(rows, queries);
  }
  put(0, 1);
  let read = 0;
  await pause(250);
  for (const i of q.index ? FOUND : cells.keys()) {
    if (id !== run) return;
    const c = cells[i];
    read++;
    put(read, 1);
    c.classList.add('open');
    if (FOUND.includes(i)) {
      c.classList.add('found');
      blip(420 + read, 0.08);
    } else setTimeout(() => c.classList.remove('open'), 260);
    await pause(q.index ? 330 : 32);
  }
  for (let n = 2; n <= queries; n++) {
    await pause(q.eager ? 300 : 380);
    if (id !== run) return;
    put(read, n);
    blip(200, 0.08);
    if (!q.eager) {
      const c = cells[FOUND[n - 2]];
      c.classList.remove('found');
      void c.offsetWidth;
      c.classList.add('found');
    }
  }
}
const go = () => {
  $('q-live').textContent = describe();
  void search();
};
$('q-index').onclick = (e) => {
  q.index = !q.index;
  (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(!q.index));
  go();
};
$('q-loop').onclick = (e) => {
  q.eager = !q.eager;
  (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(!q.eager));
  go();
};
$('q-run').onclick = go;
const first = new IntersectionObserver(
  ([e]) => {
    if (e.isIntersecting) {
      first.disconnect();
      void search();
    }
  },
  { threshold: 0.35 },
);
first.observe(box);
