// Renders the fallback stills and the share image from the real 3D scene.
// Usage: npm run build && npm run preview, then: node tests/stills.mjs
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const url = process.env.URL || 'http://127.0.0.1:4321/sitesh-dev/';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (w, h) => { const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: 'light' }); await p.addInitScript(() => { localStorage.setItem('sm-sky', 'day'); localStorage.setItem('sm-rain', '0'); }); await p.goto(url); await p.waitForFunction(() => document.documentElement.classList.contains('opened') && window.__hero, null, { timeout: 40000 }); await p.waitForTimeout(800); return p; };
await Promise.all([['wide', 1440, 900], ['tall', 820, 1180]].map(async ([n, w, h]) => {
  const p = await open(w, h);
  const png = await p.evaluate(() => { window.__hero(1.5, 6); return document.getElementById('street').toDataURL('image/png'); });
  await sharp(Buffer.from(png.split(',')[1], 'base64')).webp({ quality: 82 }).toFile(`public/street-${n}.webp`);
}));
const p = await open(1200, 640);
await p.addStyleTag({ content: '.top,.now,.say,.pitch .row{display:none!important}.hero{min-height:640px!important}' });
await p.waitForTimeout(600); await p.evaluate(() => window.__hero(1.5, 4)); await p.waitForTimeout(200);
await sharp(await p.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } })).png({ palette: true, quality: 90 }).toFile('public/share.png');
await b.close();
