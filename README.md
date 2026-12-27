# sitesh-dev

My portfolio: https://siteshnaik.github.io/sitesh-dev/

Built with [Astro](https://astro.build), TypeScript and [Three.js](https://threejs.org). The factory at the top is drawn in code, with no model files.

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
| The 3D factory | `src/scripts/factory/` |
| Resume page | `src/pages/resume.astro` |

## Check it

```bash
npm run check
npm run build
npm run preview -- --port 4321 --host 127.0.0.1
npm test
```

If the factory's look changes, `node tests/stills.mjs` redraws the fallback pictures and the share image while the preview is running. Build again afterwards.

Pushing to `main` tests the site and puts it on GitHub Pages. In the repo's settings, Pages must use "GitHub Actions" as its source.
