# sitesh-dev

My portfolio: https://siteshnaik.github.io/sitesh-dev/

Built with [Astro](https://astro.build), TypeScript and [Three.js](https://threejs.org). The street at the top is drawn in code, with no model files. Its sky follows the clock in Goa.

## Run it

```bash
npm install
npm run dev
```

## Where things are

| Change this | Here |
| --- | --- |
| Words, projects, experience, skills | `src/data/site.ts` |
| Page sections | `src/components/` |
| Colours, type, buttons | `src/styles/global.css` |
| The 3D street | `src/scripts/street/` |
| The smaller 3D scenes | `src/scripts/stage/` |
| The opening shutter | `src/components/Shutter.astro`, `src/scripts/shutter.ts` |
| Sky, rain and time of day | `src/scripts/sky.ts` |
| Resume page | `src/pages/resume.astro` |

## Check it

```bash
npm run check
npm run build
npm run preview -- --port 4321 --host 127.0.0.1
npm test
```

If the street's look changes, `node tests/stills.mjs` redraws the fallback pictures and the share image while the preview is running. Build again afterwards.

Pushing to `main` tests the site and puts it on GitHub Pages. In the repo's settings, Pages must use "GitHub Actions" as its source.
