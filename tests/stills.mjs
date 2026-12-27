// Renders the fallback stills and the share image from the real 3D scene.
// Usage: npm run build && npm run preview, then: node tests/stills.mjs
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const url = process.env.URL || 'http://127.0.0.1:4321/sitesh-dev/';
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (w, h) => { const p = await b.newPage({ viewport: { width: w, height: h }, colorScheme: 'light' }); await p.goto(url); await p.waitForFunction(() => window.__factory); await p.waitForTimeout(800); return p; };
await Promise.all([['wide', 1440, 900], ['tall', 820, 1180]].map(async ([n, w, h]) => {
  const p = await open(w, h);
  const png = await p.evaluate(() => { window.__factory(1.5, 4); const c = document.getElementById('factory'), cut = Math.round((c.offsetHeight - c.parentElement.clientHeight) * 1.5);
    const out = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height - cut }); out.getContext('2d').drawImage(c, 0, -cut); return out.toDataURL('image/png'); });
  await sharp(Buffer.from(png.split(',')[1], 'base64')).webp({ quality: 82 }).toFile(`public/factory-${n}.webp`);
}));
const p = await open(1200, 640);
await p.addStyleTag({ content: '.top,.shake,.say,#clock,.pitch .row{display:none!important}.hero{min-height:640px!important}' });
await p.waitForTimeout(600); await p.evaluate(() => window.__factory(1.5, 4)); await p.waitForTimeout(200);
await sharp(await p.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } })).png({ palette: true, quality: 90 }).toFile('public/share.png');
await b.close();
