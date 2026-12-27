// Renders the stills that stand in for the street until its 3D is ready, and the share image, from the real scene.
// Usage: npm run build && npm run preview, then: node tests/stills.mjs, then build again
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const url = process.env.URL || 'http://127.0.0.1:4321/sitesh-dev/',
  HOURS = { dawn: 6.7, day: 10.2, sunset: 18.05, night: 20.6 };
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (w, h, css = '') => {
  const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: 'light' });
  await p.addInitScript(() => {
    localStorage.setItem('sm-sky', 'day');
    localStorage.setItem('sm-rain', '0');
  });
  await p.goto(url);
  await p.waitForFunction(() => document.documentElement.classList.contains('opened') && window.__hero, null, {
    timeout: 90000,
  });
  if (css) {
    await p.addStyleTag({ content: css });
    await p.waitForTimeout(500);
  }
  return p;
};
const shoot = async (p, hour, dpr) =>
  Buffer.from(
    (
      await p.evaluate(
        ([hour, dpr]) => {
          window.__hero({ dpr, at: 0, time: 21, hour });
          window.__hero({ at: 0 });
          return document.getElementById('street').toDataURL('image/png');
        },
        [hour, dpr],
      )
    ).split(',')[1],
    'base64',
  );
await Promise.all(
  [
    ['wide', 1440, 900],
    ['tall', 600, 1000],
  ].map(async ([n, w, h]) => {
    const p = await open(w, h);
    for (const [name, hour] of Object.entries(HOURS))
      await sharp(await shoot(p, hour, 1.25))
        .resize(n === 'wide' ? 1600 : 750)
        .webp({ quality: 66 })
        .toFile(`public/street-${name}-${n}.webp`);
  }),
);
const p = await open(1200, 700, '.top{display:none!important}.walk{--bar:-12px;--view:630px!important}');
await sharp(await shoot(p, HOURS.day, 1))
  .resize(1200, 630, { fit: 'cover' })
  .png({ palette: true, quality: 92 })
  .toFile('public/share.png');
await b.close();
