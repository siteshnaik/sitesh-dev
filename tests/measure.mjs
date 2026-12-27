// Measures the built site and writes src/data/measured.json, which the "How this was built" page prints.
// Usage: npm run build && npm run preview, then: node tests/measure.mjs, then build again
import { chromium } from '@playwright/test';
import { writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
const url = process.env.URL || 'http://127.0.0.1:4321/sitesh-dev/',
  STOPS = {
    'Name wall': 0,
    'Combustion Lab': 4,
    'DigiPet clinic': 6,
    'Cable box': 8,
    'Apex Garage': 10,
    Nonet: 12,
    'Lantern window': 14,
  };
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
await p.addInitScript(() => {
  localStorage.setItem('sm-sky', 'day');
  localStorage.setItem('sm-rain', '0');
});
const files = [],
  jobs = [];
p.on('response', (r) =>
  jobs.push(
    r
      .body()
      .then((body) =>
        files.push({
          url: r.url(),
          type: r.request().resourceType(),
          bytes: /\.(woff2|avif|webp|png)$/.test(r.url()) ? body.length : gzipSync(body).length,
        }),
      )
      .catch(() => {}),
  ),
);
await p.goto(url);
await p.waitForFunction(() => document.documentElement.dataset.shops, null, { timeout: 80000 });
await Promise.all(jobs);
const threeD = /\/(scene|shops|BufferGeometryUtils|three)[.\-]/,
  kb = (test) => Math.round(files.filter(test).reduce((n, f) => n + f.bytes, 0) / 1024);
const stops = [];
for (const [name, at] of Object.entries(STOPS)) {
  const i = await p.evaluate((at) => {
    window.__hero({ at, dpr: 1, time: 21, hour: 10.2 });
    return window.__hero({ at });
  }, at);
  stops.push({ name, calls: i.calls, triangles: Math.round(i.triangles / 1000) * 1000 });
}
const out = {
  page: kb((f) => ['document', 'stylesheet', 'script'].includes(f.type) && !threeD.test(f.url)),
  fonts: kb((f) => /woff2$/.test(f.url)),
  street: kb((f) => threeD.test(f.url)),
  models: files.filter((f) => /\.(glb|gltf|obj|fbx|ktx2|hdr)$/.test(f.url)).length,
  stops,
};
writeFileSync('src/data/measured.json', `${JSON.stringify(out, null, 2)}\n`);
console.log(JSON.stringify(out));
await p.evaluate(() => {
  dispatchEvent(new CustomEvent('sm:xray', { detail: 0.5 }));
  window.__hero({ at: 0, dpr: 1.25, time: 21, hour: 10.2 });
});
const { default: sharp } = await import('sharp');
await sharp(
  Buffer.from(
    (
      await p.evaluate(() => {
        window.__hero({ at: 0 });
        return document.getElementById('street').toDataURL('image/png');
      })
    ).split(',')[1],
    'base64',
  ),
)
  .resize(1600)
  .webp({ quality: 70 })
  .toFile('public/xray.webp');
await b.close();
