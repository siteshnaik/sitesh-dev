import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const dist = readdirSync('dist', { recursive: true }).map(String).filter((f) => statSync(`dist/${f}`).isFile());
const errors = (page: Page) => { const list: string[] = []; page.on('pageerror', (e) => list.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') list.push(m.text()); }); return list; };
const boxes = (page: Page, sel: string) => page.locator(sel).evaluateAll((n) => n.map((e) => e.getBoundingClientRect().toJSON()));

test('build holds no LinkedIn, photo or placeholder', () => {
  for (const f of dist.filter((f) => /\.(html|js|css|xml|svg)$/.test(f))) expect(readFileSync(`dist/${f}`, 'utf8'), f).not.toMatch(/linkedin|profile\.jpg|YOUR-USERNAME/i);
  expect(dist.filter((f) => /profile/i.test(f))).toEqual([]);
});

test('size limits', () => {
  const gz = (f: string) => gzipSync(readFileSync(`dist/${f}`)).length / 1024, sum = (l: string[], f: (x: string) => number) => l.reduce((a, x) => a + f(x), 0);
  const js = dist.filter((f) => f.endsWith('.js')), later = js.filter((f) => /\/(scene|toon|stage|shelf|doors|query)\./.test(f));
  const scene = sum(later, gz), first = sum([...js.filter((f) => !later.includes(f)), ...dist.filter((f) => f.endsWith('.css')), 'index.html'], gz) + sum(dist.filter((f) => f.endsWith('.woff2')), (f) => statSync(`dist/${f}`).size / 1024);
  console.log(`first load ${first.toFixed(0)} KB, 3D ${scene.toFixed(0)} KB`);
  expect(first).toBeLessThan(150); expect(scene).toBeGreaterThan(50); expect(scene).toBeLessThan(250);
});

for (const [w, h] of [[320, 640], [360, 640], [390, 844], [480, 900], [768, 1024], [820, 1180], [1024, 1366], [1024, 768], [1180, 820], [1280, 720], [1440, 900], [1920, 1080], [2560, 1300], [844, 390]]) {
  test(`layout ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h }); const err = errors(page);
    await page.goto('./'); await page.waitForFunction(() => document.documentElement.dataset.factory === 'on');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    for (const s of ['h1', '.pitch p', '.pitch .btn.main']) { const [b] = await boxes(page, s); expect(b.top, s).toBeGreaterThanOrEqual(0); expect(b.bottom, s).toBeLessThanOrEqual(h); expect(b.right, s).toBeLessThanOrEqual(w); }
    const text = (sel: string) => page.locator(sel).evaluateAll((n) => n.map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().toJSON() as DOMRect; }));
    const pitch = [...(await text('.pitch p')), ...(await boxes(page, '.pitch .btn'))];
    for (const name of await text('h1 span')) for (const o of pitch) {
      const trim = name.height * 0.12; // the line box is taller than the capitals
      expect(o.left < name.right && name.left < o.right && o.top < name.bottom - trim && name.top + trim < o.bottom, 'pitch overlaps the name').toBe(false);
    }
    const small = await page.locator('header button, main button, main .btn, footer a').evaluateAll((n) => n.filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.height < 44 || r.width < 24); }).map((e) => e.textContent));
    expect(small).toEqual([]); expect(err).toEqual([]);
    const nav = await page.locator('.links a[href="#skills"]').isVisible() || await page.locator('#b-menu').isVisible(); expect(nav).toBe(true);
  });
}

test('accessibility in every theme and palette', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./');
  for (const theme of ['light', 'dark']) for (const pal of ['0', '1', '2', '3']) {
    await page.evaluate(([t, p]) => { document.documentElement.dataset.theme = t; document.documentElement.dataset.pal = p; }, [theme, pal]);
    const r = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => `${theme}/${pal} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  }
});
for (const path of ['resume/', '404.html']) test(`accessibility of ${path}`, async ({ page }) => { await page.goto(path); const r = await new AxeBuilder({ page: page as never }).analyze(); expect(r.violations.map((v) => v.id)).toEqual([]); });

test('pause clocks the crew out and stops everything', async ({ page }) => {
  await page.goto('./'); await page.waitForFunction(() => document.documentElement.dataset.running === 'true');
  await page.waitForTimeout(3000); await page.locator('#b-pause').click();
  await page.waitForFunction(() => document.documentElement.dataset.running === 'false', null, { timeout: 25000 });
  await expect(page.locator('#b-pause')).toContainText('Play motion');
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  const a = await page.screenshot({ mask: [page.locator('#clock')] }); await page.waitForTimeout(1500); expect((await page.screenshot({ mask: [page.locator('#clock')] })).equals(a)).toBe(true);
  await page.reload(); await expect(page.locator('#b-pause')).toContainText('Play motion');
  await page.locator('#b-pause').click(); await page.waitForFunction(() => document.documentElement.dataset.running === 'true');
});

test('3D stays inside its limits', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await page.goto('./'); await page.waitForFunction(() => '__factory' in window);
  const s = await page.evaluate(() => (window as unknown as { __factory: (q: number, skip: number) => { calls: number; triangles: number } }).__factory(1, 4));
  expect(s.calls).toBeLessThanOrEqual(80); expect(s.triangles).toBeLessThanOrEqual(60000);
});

test('every smaller scene loads, stays light and rests off screen', async ({ page }) => {
  const err = errors(page); await page.goto('./');
  for (const id of ['m-shelf', 'm-doors', 'm-query']) { await page.locator(`#${id}`).evaluate((n) => n.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForFunction((x) => document.documentElement.dataset.stage === x, id); }
  const list = await page.evaluate(() => (window as unknown as { __stage: (n: number) => { calls: number; triangles: number }[] }).__stage(20));
  expect(list).toHaveLength(3); for (const s of list) { expect(s.calls).toBeLessThanOrEqual(80); expect(s.triangles).toBeLessThanOrEqual(60000); }
  await page.locator('footer').scrollIntoViewIfNeeded(); await page.waitForFunction(() => document.documentElement.dataset.stage === ''); expect(err).toEqual([]);
});

test('break my query counts what the SQL would read', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./'); await page.locator('#m-query').scrollIntoViewIfNeeded(); await page.waitForFunction(() => '__stage' in window);
  const is = async (rows: string, n: string) => { await expect(page.locator('#q-rows')).toHaveText(rows); await expect(page.locator('#q-count')).toHaveText(n); await expect(page.locator('#q-live')).toContainText(`${rows} of 96 appointments read, ${n} queries`); };
  await page.locator('#q-index').click(); await is('96', '2'); await page.locator('#q-loop').click(); await is('96', '5'); await expect(page.locator('#q-sql')).toContainText('WHERE id = 71');
  await page.locator('#q-index').click(); await is('4', '5'); await page.locator('#q-loop').click(); await is('4', '2');
});

test('the scene reaches the same totals by itself', async ({ page }) => {
  await page.goto('./'); await page.locator('#m-query').scrollIntoViewIfNeeded(); await page.waitForFunction(() => document.documentElement.dataset.stage === 'm-query');
  await page.locator('#q-index').click(); await page.locator('#q-loop').click(); await page.evaluate(() => (window as unknown as { __stage: (n: number) => void }).__stage(11));
  await expect(page.locator('#q-rows')).toHaveText('96'); await expect(page.locator('#q-count')).toHaveText('5');
});

test('the parcel opens at the end', async ({ page }) => {
  await page.goto('./'); await page.locator('#unbox').click(); await expect(page.locator('#letter a')).toBeVisible(); await expect(page.locator('#unbox')).toHaveAttribute('aria-expanded', 'true');
  const lid = (await page.locator('.lid').boundingBox())!; for (const b of await boxes(page, '#contact .row .btn')) expect(lid.x < b.right && b.left < lid.x + lid.width && lid.y < b.bottom && b.top < lid.y + lid.height).toBe(false);
});

test('3D stops when it is off screen', async ({ page }) => {
  await page.goto('./'); await page.waitForFunction(() => document.documentElement.dataset.running === 'true');
  await page.locator('#contact').scrollIntoViewIfNeeded(); await page.waitForFunction(() => document.documentElement.dataset.running === 'false');
});

test('reduced motion starts with a still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./');
  await page.waitForFunction(() => document.documentElement.dataset.factory === 'on');
  expect(await page.evaluate(() => [document.documentElement.dataset.running, document.getAnimations().length])).not.toContain('true');
});

test('keyboard: skip link, settings, terminal, role demo, game', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./');
  await page.keyboard.press('Tab'); await expect(page.locator('.skip')).toBeFocused();
  await page.locator('#b-settings').focus(); await page.keyboard.press('Enter'); await expect(page.locator('#d-settings')).toBeVisible();
  await page.locator('input[name=pal][value="1"]').focus(); await page.keyboard.press('Space'); await expect(page.locator('html')).toHaveAttribute('data-pal', '1');
  await page.keyboard.press('Escape'); await expect(page.locator('#b-settings')).toBeFocused();
  await page.keyboard.press('Control+k'); await page.keyboard.type('sudo hire sitesh'); await page.keyboard.press('Enter'); await expect(page.locator('#log')).toContainText('Permission granted'); await page.keyboard.press('Escape');
  await page.locator('[data-role=C]').focus(); await page.keyboard.press('Enter');
  await page.locator('#step').focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await expect(page.locator('#res')).toContainText('403');
  await page.locator('#g-start').focus(); await page.keyboard.press('Enter'); await page.locator('.pk.bad').first().focus({ timeout: 15000 }); await page.keyboard.press('Enter'); await expect(page.locator('#g-score')).not.toHaveText('Score 0');
});

test('phone menu opens, moves and closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('./'); await page.locator('#b-menu').click();
  await page.locator('#d-menu a', { hasText: 'Skills' }).click(); await expect(page.locator('#d-menu')).toBeHidden(); await expect(page).toHaveURL(/#skills/);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('content and still are there', async ({ page }) => {
    await page.goto('./'); await expect(page.locator('h1')).toBeVisible(); await expect(page.locator('.poster img')).toBeVisible();
    await expect(page.locator('#work .btn')).toHaveCount(8); await expect(page.locator('#contact .mail')).toBeVisible();
  });
});

test('without WebGL the still takes over', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null as never; });
  await page.goto('./'); await page.waitForFunction(() => document.documentElement.dataset.factory === 'off'); await expect(page.locator('.poster img')).toBeVisible();
});

test('resume prints on one page', async ({ page }) => {
  await page.goto('resume/');
  for (const format of ['A4', 'Letter']) { const pdf = (await page.pdf({ format, preferCSSPageSize: false })).toString('latin1'); expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g)?.length, format).toBe(1); }
});

test('internal links resolve', async ({ page, request }) => {
  await page.goto('./'); const hrefs = await page.locator('a[href], link[href]').evaluateAll((n) => [...new Set(n.map((a) => (a as HTMLAnchorElement).href))].filter((h) => h.startsWith(location.origin)));
  for (const h of hrefs) { expect((await request.get(h.split('#')[0])).status(), h).toBe(200); if (h.includes('#')) await expect(page.locator(`#${h.split('#')[1]}`)).toHaveCount(1); }
});
