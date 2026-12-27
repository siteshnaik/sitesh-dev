# sitesh-dev

My portfolio: https://siteshnaik.github.io/sitesh-dev/

Built with [Astro](https://astro.build), TypeScript and [Three.js](https://threejs.org). The street at the top is built in code when the page loads: no model files, no texture files. Its light follows the clock in Goa, and it rains there in the monsoon months.

The site has three versions. The street always opens first. The factory (`/factory/`) and the original (`/original/`) only open through "See the old versions" or the terminal; a refresh or a shared link always returns to the street. `/built/` explains how the street is made.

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
| The street: geometry | `src/scripts/street/town.ts`, `shops.ts`, `engine.ts`, `animals.ts`, `extras.ts`, `build.ts` |
| The street: surfaces, light, camera | `src/scripts/street/surfaces.ts`, `materials.ts`, `light.ts`, `scene.ts` |
| The old factory version | `src/worlds/factory/`, `src/pages/factory/` |
| Moving between versions | `src/worlds/shared/` |
| The first site, archived | `src/worlds/original/`, `src/pages/original/` |
| Booking, switchboard, drawers and postcard | `src/scripts/demos/` |
| X-ray, light and rain controls | `src/scripts/tools.ts` |
| Terminal commands | `src/scripts/terminal.ts` |
| Sound | `src/scripts/ambience.ts` |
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

If the street's look changes, `node tests/stills.mjs` redraws the fallback pictures and the share image while the preview is running. Build again afterwards. `node tests/measure.mjs` does the same for the numbers on the "How this was built" page.

The tests keep the first load under 150 KB, the street's code under 250 KB, and each view under 340 draw calls and 800,000 triangles, shadows and wet-road mirror included.

## Fonts

All three are under the SIL Open Font License 1.1 and are served from this site through Fontsource: [Rozha One](https://fontsource.org/fonts/rozha-one) (headings), [Shrikhand](https://fontsource.org/fonts/shrikhand) (painted signs) and [Hanken Grotesk](https://fontsource.org/fonts/hanken-grotesk) (text). The old versions use Anybody and Instrument Sans, under the same licence. Nothing else on the street comes from outside.

## Publishing

Pushing to `main` tests the site and puts it on GitHub Pages. In the repo's settings, Pages must use "GitHub Actions" as its source.
