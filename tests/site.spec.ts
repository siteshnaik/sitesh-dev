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
  const js = dist.filter((f) => f.endsWith('.js')), later = js.filter((f) => /\/(scene|toon|kit|stage|shelf|doors|query)\./.test(f));
  const scene = sum(later, gz), first = sum([...js.filter((f) => !later.includes(f)), ...dist.filter((f) => f.endsWith('.css')), 'index.html'], gz) + sum(dist.filter((f) => f.endsWith('.woff2')), (f) => statSync(`dist/${f}`).size / 1024);
  console.log(`first load ${first.toFixed(0)} KB, 3D ${scene.toFixed(0)} KB`);
  expect(first).toBeLessThan(150); expect(scene).toBeGreaterThan(50); expect(scene).toBeLessThan(250);
});

for (const [w, h] of [[320, 640], [360, 640], [390, 844], [480, 900], [768, 1024], [820, 1180], [1024, 1366], [1024, 768], [1180, 820], [1280, 720], [1440, 900], [1920, 1080], [2560, 1300], [844, 390]]) {
  test(`layout ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h }); const err = errors(page);
    await page.goto('./'); await page.waitForFunction(() => document.documentElement.dataset.hero === 'on');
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

for (const theme of ['light', 'dark']) test(`accessibility, ${theme} page under every sky`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./'); await page.waitForFunction(() => document.documentElement.dataset.hero === 'on');
  for (const [i, sky] of ['dawn', 'day', 'sunset', 'night', 'day', 'night'].entries()) {
    await page.evaluate(([t, s, r]) => { Object.assign(document.documentElement.dataset, { theme: t, sky: s, rain: r }); dispatchEvent(new Event('sm:sky')); }, [theme, sky, i > 3 ? '1' : '0']);
    const r = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(r.violations.map((v) => `${theme}/${sky} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  }
});
for (const path of ['resume/', '404.html']) test(`accessibility of ${path}`, async ({ page }) => { await page.goto(path); const r = await new AxeBuilder({ page: page as never }).analyze(); expect(r.violations.map((v) => v.id)).toEqual([]); });

test('pause stops everything', async ({ page }) => {
  await page.goto('./'); await page.waitForFunction(() => document.documentElement.dataset.running === 'true');
  await page.waitForTimeout(3000); await page.locator('#b-pause').click();
  await page.waitForFunction(() => document.documentElement.dataset.running === 'false', null, { timeout: 25000 });
  await expect(page.locator('#b-pause')).toContainText('Play motion');
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  const a = await page.screenshot({ mask: [page.locator('#now')] }); await page.waitForTimeout(1500); expect((await page.screenshot({ mask: [page.locator('#now')] })).equals(a)).toBe(true);
  await page.reload(); await expect(page.locator('#b-pause')).toContainText('Play motion');
  await page.locator('#b-pause').click(); await page.waitForFunction(() => document.documentElement.dataset.running === 'true');
});

test('3D stays inside its limits', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await page.goto('./'); await page.waitForFunction(() => '__hero' in window);
  const s = await page.evaluate(() => (window as unknown as { __hero: (q: number, skip: number) => { calls: number; triangles: number } }).__hero(1, 4));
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
  await page.waitForFunction(() => document.documentElement.dataset.hero === 'on');
  expect(await page.evaluate(() => [document.documentElement.dataset.running, document.getAnimations().length])).not.toContain('true');
});

test('keyboard: skip link, settings, terminal, role demo, game', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./');
  await page.keyboard.press('Tab'); await expect(page.locator('.skip')).toBeFocused();
  await page.locator('#b-settings').focus(); await page.keyboard.press('Enter'); await expect(page.locator('#d-settings')).toBeVisible();
  await page.locator('input[name=sky][value="night"]').focus(); await page.keyboard.press('Space'); await expect(page.locator('html')).toHaveAttribute('data-sky', 'night');
  await page.keyboard.press('Escape'); await expect(page.locator('#b-settings')).toBeFocused();
  await page.keyboard.press('Control+k'); await page.keyboard.type('sudo hire sitesh'); await page.keyboard.press('Enter'); await expect(page.locator('#log')).toContainText('Permission granted'); await page.keyboard.press('Escape');
  await page.locator('[data-role=C]').focus(); await page.keyboard.press('Enter');
  await page.locator('#step').focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await expect(page.locator('#res')).toContainText('403');
  await page.locator('#g-start').focus(); await page.keyboard.press('Enter'); await page.locator('.pk.bad').first().focus({ timeout: 15000 }); await page.keyboard.press('Enter'); await expect(page.locator('#g-score')).not.toHaveText('Score 0');
});

const opened = (page: Page) => page.waitForFunction(() => document.documentElement.classList.contains('opened'), null, { timeout: 20000 });
test('the shutter covers the first paint, opens, and does it again on refresh', async ({ page }) => {
  const err = errors(page);
  for (const go of [() => page.goto('./', { waitUntil: 'commit' }), () => page.reload({ waitUntil: 'commit' })]) { await go(); await expect(page.locator('#shutter')).toBeVisible(); await opened(page); await expect(page.locator('#shutter')).toBeHidden(); }
  expect(err).toEqual([]);
});
test('a tap hurries the shutter', async ({ page }) => {
  const time = async (tap: boolean) => { await page.goto('./', { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => performance.getEntriesByType('navigation')[0].toJSON().domContentLoadedEventEnd > 0); const t = Date.now(); if (tap) await page.keyboard.press('Shift'); await opened(page); return Date.now() - t; };
  const slow = await time(false), fast = await time(true); expect(fast).toBeLessThan(slow);
});
test('the shutter opens even if the 3D code never arrives', async ({ page }) => {
  await page.route(/scene\..*\.js/, () => {}); await page.goto('./'); await opened(page); await expect(page.locator('#shutter')).toBeHidden();
});
test('reduced motion and paused visitors get no shutter', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./', { waitUntil: 'commit' }); await page.waitForSelector('#shutter', { state: 'attached' }); await expect(page.locator('#shutter')).toBeHidden();
});
test('closing the shop and opening it again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./'); await page.locator('#b-close').click(); await expect(page.locator('#reopen')).toBeFocused();
  expect(await page.evaluate(() => document.querySelector('main')!.inert)).toBe(true); await page.keyboard.press('Enter'); await expect(page.locator('#shutter')).toBeHidden(); expect(await page.evaluate(() => document.querySelector('main')!.inert)).toBe(false);
});
test('the sky follows the clock in Goa and rain follows the monsoon', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [utc, sky, rain] of [['2026-01-10T00:45:00Z', 'dawn', '0'], ['2026-07-10T06:00:00Z', 'day', '1'], ['2026-10-01T12:00:00Z', 'sunset', '0'], ['2026-06-01T18:00:00Z', 'night', '1']]) {
    await page.clock.setFixedTime(new Date(utc)); await page.goto('./'); await expect(page.locator('html')).toHaveAttribute('data-sky', sky); await expect(page.locator('html')).toHaveAttribute('data-rain', rain);
  }
  await page.locator('#b-sky').click(); await expect(page.locator('html')).toHaveAttribute('data-sky', 'dawn'); await page.reload(); await expect(page.locator('html')).toHaveAttribute('data-sky', 'dawn');
});
test('chai drains on the way down and refills', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('./'); await page.waitForFunction(() => document.documentElement.dataset.hero === 'on'); await page.evaluate(() => scrollTo({ top: 4000, behavior: 'instant' }));
  const level = () => page.locator('#b-chai').evaluate((n) => Number(n.style.getPropertyValue('--drunk'))); await expect.poll(level).toBeGreaterThan(0.2); await page.locator('#b-chai').click(); expect(await level()).toBe(0); await expect(page.locator('#toast')).toContainText('chai');
});
test('a late first frame never runs time backwards', async ({ page }) => {
  await page.addInitScript(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => raf((t) => f(t - 3000)); });
  await page.goto('./'); await page.waitForFunction(() => document.documentElement.dataset.running === 'true'); await page.waitForTimeout(500);
  expect(await page.evaluate(() => (window as unknown as { __hero: () => { hops: number } }).__hero().hops)).toBe(0);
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
  await page.goto('./'); await page.waitForFunction(() => document.documentElement.dataset.hero === 'off'); await expect(page.locator('.poster img')).toBeVisible();
});

test('resume prints on one page', async ({ page }) => {
  await page.goto('resume/');
  for (const format of ['A4', 'Letter']) { const pdf = (await page.pdf({ format, preferCSSPageSize: false })).toString('latin1'); expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g)?.length, format).toBe(1); }
});

test('internal links resolve', async ({ page, request }) => {
  await page.goto('./'); const hrefs = await page.locator('a[href], link[href]').evaluateAll((n) => [...new Set(n.map((a) => (a as HTMLAnchorElement).href))].filter((h) => h.startsWith(location.origin)));
  for (const h of hrefs) { expect((await request.get(h.split('#')[0])).status(), h).toBe(200); if (h.includes('#')) await expect(page.locator(`#${h.split('#')[1]}`)).toHaveCount(1); }
});
