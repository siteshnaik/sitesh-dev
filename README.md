# sitesh-dev

My portfolio: https://siteshnaik.github.io/sitesh-dev/

Built with [Astro](https://astro.build), TypeScript and [Three.js](https://threejs.org). The street at the top is built in code when the page loads: no model files, no texture files. Its light follows the clock in Goa, and it rains there in the monsoon months.

The site has more than one version. The street always opens first. The factory, an older version, lives at `/factory/` and only opens through "See the old versions"; a refresh or a shared link always returns to the street.

## Run it

```bash
npm install
npm run dev
```

## Where things are

| Change this | Here |
| --- | --- |
| Words, projects, experience, skills | `src/data/site.ts` |
| Sections of the page | `src/components/` |
| Colours, type, buttons | `src/styles/global.css` |
| The street: geometry | `src/scripts/street/town.ts`, `build.ts`, `engine.ts`, `extras.ts` |
| The street: surfaces, light, camera | `src/scripts/street/surfaces.ts`, `materials.ts`, `light.ts`, `scene.ts` |
| The old factory version | `src/worlds/factory/`, `src/pages/factory/` |
| Moving between versions | `src/worlds/shared/` |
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

## Fonts

All three are under the SIL Open Font License 1.1 and are served from this site through Fontsource: [Rozha One](https://fontsource.org/fonts/rozha-one) (headings), [Shrikhand](https://fontsource.org/fonts/shrikhand) (painted signs) and [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) (text). The factory version uses Anybody and Instrument Sans, under the same licence. Nothing else on the street comes from outside.

## Publishing

Pushing to `main` tests the site and puts it on GitHub Pages. In the repo's settings, Pages must use "GitHub Actions" as its source.
