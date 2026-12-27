import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const dist = readdirSync('dist', { recursive: true })
  .map(String)
  .filter((f) => statSync(`dist/${f}`).isFile());
const errors = (page: Page) => {
  const list: string[] = [];
  page.on('pageerror', (e) => list.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') list.push(m.text());
  });
  return list;
};
const boxes = (page: Page, sel: string) =>
  page.locator(sel).evaluateAll((n) => n.map((e) => e.getBoundingClientRect().toJSON()));

test('build holds no LinkedIn, photo or placeholder', () => {
  for (const f of dist.filter((f) => /\.(html|js|css|xml|svg)$/.test(f)))
    expect(readFileSync(`dist/${f}`, 'utf8'), f).not.toMatch(/linkedin|profile\.jpg|YOUR-USERNAME/i);
  expect(dist.filter((f) => /profile/i.test(f))).toEqual([]);
});

/** Everything a page loads: scripts and styles it names, what those import, and separately what they load later */
function graph(html: string) {
  const now = new Set<string>(),
    later = new Set<string>(),
    names = (s: string, re: RegExp) => [...s.matchAll(re)].map((m) => m[1]);
  const follow = (f: string, set: Set<string>) => {
    if (set.has(f) || now.has(f)) return;
    set.add(f);
    if (!f.endsWith('.js')) return;
    const s = readFileSync(`dist/_astro/${f}`, 'utf8');
    names(s, /(?:from|import)\s*["'`]\.\/([\w.@-]+\.js)["'`]/g).forEach((x) => follow(x, set));
    names(s, /import\(\s*["'`]\.\/([\w.@-]+\.js)["'`]/g).forEach((x) => follow(x, later));
  };
  names(readFileSync(`dist/${html}`, 'utf8'), /_astro\/([\w.@-]+\.(?:js|css))/g).forEach((f) => follow(f, now));
  return { now: [...now], later: [...later].filter((f) => !now.has(f)) };
}
test('size limits, and no old version inside the new one', () => {
  const gz = (f: string) => gzipSync(readFileSync(`dist/${f}`)).length / 1024,
    sum = (l: string[], f: (x: string) => number) => l.reduce((a, x) => a + f(x), 0),
    street = graph('index.html'),
    factory = graph('factory/index.html');
  const fonts = street.now
    .filter((f) => f.endsWith('.css'))
    .flatMap((f) =>
      [...readFileSync(`dist/_astro/${f}`, 'utf8').matchAll(/_astro\/([\w.@-]+\.woff2)/g)].map((m) => m[1]),
    );
  const first =
      sum(
        street.now.map((f) => `_astro/${f}`),
        gz,
      ) +
      gz('index.html') +
      sum([...new Set(fonts)], (f) => statSync(`dist/_astro/${f}`).size / 1024),
    scene = sum(
      street.later.map((f) => `_astro/${f}`),
      gz,
    );
  console.log(`first load ${first.toFixed(0)} KB, 3D ${scene.toFixed(0)} KB`);
  expect(first).toBeLessThan(150);
  expect(scene).toBeGreaterThan(50);
  expect(scene).toBeLessThan(250);
  expect(fonts.join()).not.toMatch(/anybody|instrument/i);
  const shared = street.later.filter((f) => factory.later.includes(f));
  expect(shared.filter((f) => /scene|toon|shelf|doors|query/.test(f))).toEqual([]);
});

for (const [w, h] of [
  [320, 640],
  [360, 640],
  [390, 844],
  [480, 900],
  [768, 1024],
  [820, 1180],
  [1024, 1366],
  [1024, 768],
  [1180, 820],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
  [2560, 1300],
  [844, 390],
]) {
  test(`layout ${w}x${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const err = errors(page);
    await page.goto('./');
    await page.waitForFunction(() => document.documentElement.dataset.hero === 'on');
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    for (const s of ['h1', '.plate p', '.plate .btn.main', '.plate .quiet']) {
      const [b] = await boxes(page, s);
      expect(b.top, s).toBeGreaterThanOrEqual(0);
      expect(b.bottom, s).toBeLessThanOrEqual(h);
      expect(b.right, s).toBeLessThanOrEqual(w);
    }
    const cover = await page.evaluate(() => {
      const c = document.getElementById('street')!.getBoundingClientRect(),
        t = document.querySelector('.top')!.getBoundingClientRect();
      return [Math.abs(c.top - t.bottom), innerHeight - c.bottom];
    });
    expect(cover[0], 'gap under the header').toBeLessThanOrEqual(1);
    if (h > 372) expect(cover[1], 'street reaches the bottom').toBeLessThanOrEqual(1);
    await page.evaluate(() =>
      scrollTo({
        top:
          document.getElementById('work')!.getBoundingClientRect().top +
          scrollY -
          document.querySelector<HTMLElement>('.top')!.offsetHeight +
          4,
        behavior: 'instant',
      }),
    );
    const [panel] = await boxes(page, '.panel');
    expect(panel.top, 'panel').toBeGreaterThanOrEqual(0);
    expect(panel.bottom, 'panel').toBeLessThanOrEqual(h);
    const small = await page.locator('header button, main button, main .btn, footer a').evaluateAll((n) =>
      n
        .filter((e) => {
          const r = e.getBoundingClientRect();
          return r.width && (r.height < 44 || r.width < 24);
        })
        .map((e) => e.textContent),
    );
    expect(small).toEqual([]);
    expect(err).toEqual([]);
    const nav =
      (await page.locator('.links a[href="#skills"]').isVisible()) || (await page.locator('#b-menu').isVisible());
    expect(nav).toBe(true);
  });
}

for (const theme of ['light', 'dark'])
  test(`accessibility, ${theme} page under every sky`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.waitForFunction(() => document.documentElement.dataset.hero === 'on');
    for (const [i, sky] of ['dawn', 'day', 'sunset', 'night', 'day', 'night'].entries()) {
      await page.evaluate(
        ([t, s, r]) => {
          Object.assign(document.documentElement.dataset, { theme: t, sky: s, rain: r });
          dispatchEvent(new Event('sm:sky'));
        },
        [theme, sky, i > 3 ? '1' : '0'],
      );
      const r = await new AxeBuilder({ page: page as never })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze();
      expect(r.violations.map((v) => `${theme}/${sky} ${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual(
        [],
      );
    }
  });
for (const path of ['resume/', 'built/', '404.html'])
  test(`accessibility of ${path}`, async ({ page }) => {
    await page.goto(path);
    const r = await new AxeBuilder({ page: page as never }).analyze();
    expect(r.violations.map((v) => v.id)).toEqual([]);
  });

test('pause stops everything', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => document.documentElement.dataset.running === 'true');
  await page.waitForTimeout(3000);
  await page.locator('#b-pause').click();
  await page.waitForFunction(() => document.documentElement.dataset.running === 'false', null, { timeout: 25000 });
  await expect(page.locator('#b-pause')).toContainText('Play motion');
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
  const a = await page.screenshot({ mask: [page.locator('#now')] });
  await page.waitForTimeout(1500);
  expect((await page.screenshot({ mask: [page.locator('#now')] })).equals(a)).toBe(true);
  await page.reload();
  await expect(page.locator('#b-pause')).toContainText('Play motion');
  await page.locator('#b-pause').click();
  await page.waitForFunction(() => document.documentElement.dataset.running === 'true');
});

test('3D stays inside its limits', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  await page.waitForFunction(() => document.documentElement.dataset.shops === 'on');
  const s = await page.evaluate(() =>
    [0, 2, 4, 5, 6, 8, 10, 11, 12, 14].map((at) =>
      (window as unknown as { __hero: (o: object) => { calls: number; triangles: number } }).__hero({ at, dpr: 0.5 }),
    ),
  );
  for (const x of s) {
    expect(x.calls).toBeLessThanOrEqual(340);
    expect(x.triangles).toBeLessThanOrEqual(800000);
  }
});

test('the drawers count what the SQL would read', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const is = async (rows: string, n: string) => {
    await expect(page.locator('#q-rows')).toHaveText(rows);
    await expect(page.locator('#q-count')).toHaveText(n);
    await expect(page.locator('#q-live')).toContainText(`${rows} of 96 drawers opened, ${n} queries`);
  };
  await page.locator('#q-index').click();
  await is('96', '2');
  await page.locator('#q-loop').click();
  await is('96', '5');
  await expect(page.locator('#q-sql')).toContainText('WHERE id = 71');
  await page.locator('#q-index').click();
  await is('4', '5');
  await page.locator('#q-loop').click();
  await is('4', '2');
});

test('the animated search reaches the same totals', async ({ page }) => {
  await page.route(/scene\..*\.js/, (r) => r.abort());
  await page.goto('./');
  await opened(page);
  await page.locator('#q-index').click();
  await page.locator('#q-loop').click();
  await expect(page.locator('#q-count')).toHaveText('5', { timeout: 15000 });
  await expect(page.locator('#q-rows')).toHaveText('96');
});

test('a booking is stamped five times, unless the policy refuses it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  for (let i = 0; i < 4; i++) await page.locator('#step').click();
  await expect(page.locator('.stamps .hit')).toHaveCount(5);
  await expect(page.locator('#res')).toContainText('201');
  await page.locator('[data-role=A]').click();
  for (let i = 0; i < 2; i++) await page.locator('#step').click();
  await expect(page.locator('.stamps .hit')).toHaveCount(3);
  await expect(page.locator('#res')).toContainText('403');
});

test('the postcard carries the message to an email app', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const mail = page.waitForRequest(/^mailto:/).catch(() => null);
  await page.locator('#note-to-me').fill('Hello & welcome');
  await page.locator('#post').click();
  await expect(page.locator('#post-note')).toContainText('should be open');
  await Promise.race([mail, page.waitForTimeout(300)]);
});

test('X-ray shows live numbers and its line moves by keyboard', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => document.documentElement.dataset.running === 'true');
  await page.locator('#b-xray').click();
  await expect(page.locator('#readout')).toBeVisible();
  await expect(page.locator('#x-calls')).toHaveText(/^\d{2,3}$/, { timeout: 20000 });
  await page.waitForFunction(() => document.getElementById('x-line')!.getAttribute('aria-valuenow') === '50');
  await page.locator('#x-line').press('ArrowRight');
  await expect(page.locator('#x-line')).toHaveAttribute('aria-valuenow', '55');
  await page.locator('#b-xray').click();
  await expect(page.locator('#readout')).toBeHidden();
});

test('the shutter can be pulled down by hand and pushed up again', async ({ page }) => {
  await page.route(/scene\..*\.js/, (r) => r.abort());
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./');
  await opened(page);
  const pull = async (from: number, to: number) => {
    await page.mouse.move(640, from);
    await page.mouse.down();
    await page.mouse.move(640, (from + to) / 2, { steps: 4 });
    await page.mouse.move(640, to, { steps: 4 });
    await page.waitForTimeout(150);
    await page.mouse.up();
  };
  await page.locator('#b-pull').evaluate((n) => Promise.all(n.getAnimations().map((a) => a.finished)));
  const [lip] = await boxes(page, '#b-pull');
  await pull(lip.top + lip.height / 2, 250); // a short tug springs back
  await expect(page.locator('#shutter')).toBeHidden();
  await pull(lip.top + lip.height / 2, 700);
  await expect(page.locator('#reopen')).toBeFocused();
  await pull(760, 120);
  await expect(page.locator('#shutter')).toBeHidden();
  expect(await page.evaluate(() => document.querySelector('main')!.inert)).toBe(false);
});

test('sound stays off until asked for', async ({ page }) => {
  await page.route(/scene\..*\.js/, (r) => r.abort());
  const asked: string[] = [];
  page.on('request', (r) => asked.push(r.url()));
  await page.goto('./');
  await opened(page);
  expect(asked.filter((u) => /ambience/.test(u))).toEqual([]);
  await page.locator('#b-sky').click();
  await page.locator('#c-sound').check();
  await expect.poll(() => asked.filter((u) => /ambience/.test(u)).length).toBe(1);
  await expect(page.locator('#b-sound')).toHaveAttribute('aria-pressed', 'true');
});

test('3D stops when it is off screen', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => document.documentElement.dataset.running === 'true');
  await page.locator('#contact').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.documentElement.dataset.running === 'false');
});

test('reduced motion starts with a still', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.waitForFunction(() => document.documentElement.dataset.hero === 'on');
  expect(
    await page.evaluate(() => [document.documentElement.dataset.running, document.getAnimations().length]),
  ).not.toContain('true');
});

test('keyboard: skip link, settings, terminal, role demo, game', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.locator('#b-settings').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#d-settings')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#b-settings')).toBeFocused();
  await page.locator('#b-sky').focus();
  await page.keyboard.press('Enter');
  await page.locator('#hour').focus();
  await page.keyboard.press('End');
  await expect(page.locator('html')).toHaveAttribute('data-sky', 'night');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+k');
  await page.keyboard.type('sudo hire sitesh');
  await page.keyboard.press('Enter');
  await expect(page.locator('#log')).toContainText('No password needed');
  await page.keyboard.press('Escape');
  await page.locator('[data-role=C]').focus();
  await page.keyboard.press('Enter');
  await page.locator('#step').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(page.locator('#res')).toContainText('403');
  await page.locator('#g-start').focus();
  await page.keyboard.press('Enter');
  await page.locator('.jack[data-call=tracker]').first().focus({ timeout: 15000 });
  await page.keyboard.press('Enter');
  await expect(page.locator('#g-hit')).toHaveText('1');
});

const opened = (page: Page) =>
  page.waitForFunction(() => document.documentElement.classList.contains('opened'), null, { timeout: 20000 });
test('the shutter covers the first paint, opens, and does it again on refresh', async ({ page }) => {
  const err = errors(page);
  for (const go of [() => page.goto('./', { waitUntil: 'commit' }), () => page.reload({ waitUntil: 'commit' })]) {
    await go();
    await expect(page.locator('#shutter')).toBeVisible();
    await opened(page);
    await expect(page.locator('#shutter')).toBeHidden();
  }
  expect(err).toEqual([]);
});
test('a tap hurries the shutter', async ({ page }) => {
  const time = async (tap: boolean) => {
    await page.goto('./', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => performance.getEntriesByType('navigation')[0].toJSON().domContentLoadedEventEnd > 0,
    );
    const t = Date.now();
    if (tap) await page.keyboard.press('Shift');
    await opened(page);
    return Date.now() - t;
  };
  const slow = await time(false),
    fast = await time(true);
  expect(fast).toBeLessThan(slow);
});
test('the shutter opens even if the 3D code never arrives', async ({ page }) => {
  await page.route(/scene\..*\.js/, () => {});
  await page.goto('./');
  await opened(page);
  await expect(page.locator('#shutter')).toBeHidden();
});
test('reduced motion and paused visitors get no shutter', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./', { waitUntil: 'commit' });
  await page.waitForSelector('#shutter', { state: 'attached' });
  await expect(page.locator('#shutter')).toBeHidden();
});
test('closing the shop and opening it again', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.locator('#b-close').click();
  await expect(page.locator('#reopen')).toBeFocused();
  expect(await page.evaluate(() => document.querySelector('main')!.inert)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.locator('#shutter')).toBeHidden();
  expect(await page.evaluate(() => document.querySelector('main')!.inert)).toBe(false);
});
test('the sky follows the clock in Goa and rain follows the monsoon', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [utc, sky, rain] of [
    ['2026-01-10T00:45:00Z', 'dawn', '0'],
    ['2026-07-10T06:00:00Z', 'day', '1'],
    ['2026-10-01T12:00:00Z', 'sunset', '0'],
    ['2026-06-01T18:00:00Z', 'night', '1'],
  ]) {
    await page.clock.setFixedTime(new Date(utc));
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('data-sky', sky);
    await expect(page.locator('html')).toHaveAttribute('data-rain', rain);
  }
  await page.locator('#b-sky').click();
  await page.locator('#hour').fill('6.5');
  await expect(page.locator('html')).toHaveAttribute('data-sky', 'dawn');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-sky', 'dawn');
});
test('a late first frame never runs time backwards', async ({ page }) => {
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (f) => raf((t) => f(t - 3000));
  });
  await page.goto('./');
  await page.waitForFunction(() => document.documentElement.dataset.running === 'true');
  await page.waitForTimeout(500);
  expect(
    await page.evaluate(() => (window as unknown as { __hero: () => { time: number } }).__hero().time),
  ).toBeGreaterThanOrEqual(20);
});
/* ---------- Three worlds ---------- */
const home = /\/sitesh-dev\/$/,
  toFactory = async (page: Page) => {
    await page.locator('.tool.past').click();
    await page.locator('#d-worlds [data-world=factory]').click();
    await page.waitForURL(/\/factory\/$/);
    await opened(page);
  };
test('the old version opens only from the switch, and a refresh returns to the street', async ({ page }) => {
  test.slow(); // several full page loads, each drawing the street in software
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('factory/');
  await page.waitForURL(home);
  await opened(page);
  await toFactory(page);
  await expect(page.locator('#b-street')).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  await page.reload();
  await page.waitForURL(home);
  await expect(page.locator('#shutter')).toBeVisible();
  await opened(page);
  await page.goto('./');
  await expect(page.locator('#street')).toBeAttached();
});
test('switching keeps your place, in both directions', async ({ page }) => {
  test.slow(); // several full page loads, each drawing the street in software
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  await opened(page);
  const there = () =>
    page.waitForFunction(() => {
      const r = document.getElementById('skills')!.getBoundingClientRect();
      return r.top < innerHeight * 0.5 && r.bottom > 0;
    });
  await page.locator('#skills').evaluate((n) => n.scrollIntoView({ behavior: 'instant' }));
  await toFactory(page);
  await there();
  await page.locator('#b-street').click();
  await page.waitForURL(home);
  await there();
});
test('the original opens from the switch with its games, and facts put right', async ({ page }) => {
  test.slow(); // several full page loads, each drawing the street in software
  await page.setViewportSize({ width: 1440, height: 900 });
  const err = errors(page);
  await page.goto('original/');
  await page.waitForURL(home);
  await opened(page);
  await page.locator('.tool.past').click();
  await page.locator('#d-worlds [data-world=original]').click();
  await page.waitForURL(/\/original\/$/);
  await opened(page);
  await expect(page.locator('#balls li').first()).toBeVisible();
  await page.locator('#spin').click();
  await page.locator('#found').click();
  await expect(page.locator('#s-list li')).toHaveCount(12);
  await page.keyboard.press('Escape');
  await expect(page.locator('main')).not.toContainText(/8\.x|Python AI|telemetry for every/);
  await page.locator('#b-street').click();
  await page.waitForURL(home);
  expect(err).toEqual([]);
});
test('a character that was thrown remembers it', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('sm-thrown', '{"php":2,"laravel":1}'));
  await page.goto('factory/#enter=hero');
  await expect(page.locator('#say')).toContainText('Oh no. It’s you.', { timeout: 40000 });
});
test('moving between pages keeps the old version, without another shutter', async ({ page }) => {
  test.slow(); // several full page loads, each drawing the street in software
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  await opened(page);
  await toFactory(page);
  await page.locator('.links a[href$="factory/resume/"]').click();
  await page.waitForURL(/factory\/resume\/$/);
  await expect(page.locator('#b-street')).toBeVisible();
  await page.locator('.logo').click();
  await page.waitForURL(/\/factory\/$/);
  expect(await page.evaluate(() => document.documentElement.classList.contains('opened'))).toBe(true);
  await page.goBack();
  await page.waitForURL(/factory\/resume\/$/);
  await page.reload();
  await page.waitForURL(home);
});
test('the street shutter does not replay between its own pages', async ({ page }) => {
  await page.goto('./');
  await opened(page);
  await page.goto('resume/');
  await page.locator('.logo').click();
  await page.waitForURL(home);
  expect(await page.evaluate(() => document.documentElement.classList.contains('opened'))).toBe(true);
  await expect(page.locator('#shutter')).toBeHidden();
});
test('the terminal reaches the old version', async ({ page }) => {
  await page.goto('./');
  await opened(page);
  await page.keyboard.press('Control+k');
  await page.keyboard.type('factory');
  await page.keyboard.press('Enter');
  await page.waitForURL(/\/factory\/$/);
});
test('search engines and shared links only see the street', () => {
  for (const f of ['factory/index.html', 'factory/resume/index.html', 'original/index.html']) {
    const s = readFileSync(`dist/${f}`, 'utf8');
    expect(s).toContain('name="robots" content="noindex"');
    expect(s).toMatch(/rel="canonical" href="https:\/\/siteshnaik\.github\.io\/sitesh-dev\/"/);
  }
  expect(readFileSync('dist/sitemap-0.xml', 'utf8')).not.toMatch(/factory|original/);
});
test('the factory still works: 3D, no errors, accessible', async ({ page }) => {
  const err = errors(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('factory/#enter=hero');
  await page.waitForFunction(() => '__factory' in window || document.documentElement.dataset.factory === 'on');
  const r = await new AxeBuilder({ page: page as never }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([]);
  expect(err).toEqual([]);
});
test('scrolling walks the camera down the street', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 640 });
  await page.goto('./');
  await page.waitForFunction(() => document.documentElement.dataset.running === 'true');
  await page.locator('#work').evaluate((n) => n.scrollIntoView({ behavior: 'instant' }));
  await page.waitForFunction(() => (window as unknown as { __hero: () => { u: number } }).__hero().u > 3.8, null, {
    timeout: 30000,
  });
});
test('phone menu opens, moves and closes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  await page.locator('#b-menu').click();
  await page.locator('#d-menu a', { hasText: 'Tools' }).click();
  await expect(page.locator('#d-menu')).toBeHidden();
  await expect(page).toHaveURL(/#skills/);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('content and still are there', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.poster')).toBeVisible();
    await expect(page.locator('.stop :is(.btn, .quiet)')).toHaveCount(10);
    await expect(page.locator('.panel h2')).toHaveCount(6);
    await expect(page.locator('#contact #mail')).toBeVisible();
  });
});

test('without WebGL the still takes over', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null as never;
  });
  await page.goto('./');
  await page.waitForFunction(() => document.documentElement.dataset.hero === 'off');
  await expect(page.locator('.poster')).toBeVisible();
});

test('resume prints on one page', async ({ page }) => {
  await page.goto('resume/');
  for (const format of ['A4', 'Letter']) {
    const pdf = (await page.pdf({ format, preferCSSPageSize: false })).toString('latin1');
    expect(pdf.match(/\/Type\s*\/Page\b(?!s)/g)?.length, format).toBe(1);
  }
});

test('internal links resolve', async ({ page, request }) => {
  await page.goto('./');
  const hrefs = await page
    .locator('a[href], link[href]')
    .evaluateAll((n) =>
      [...new Set(n.map((a) => (a as HTMLAnchorElement).href))].filter((h) => h.startsWith(location.origin)),
    );
  for (const h of hrefs) {
    expect((await request.get(h.split('#')[0])).status(), h).toBe(200);
    if (h.includes('#')) await expect(page.locator(`#${h.split('#')[1]}`)).toHaveCount(1);
  }
});
