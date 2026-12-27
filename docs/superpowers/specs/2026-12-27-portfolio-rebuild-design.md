# Portfolio rebuild: design

Status: waiting for Sitesh's approval. Nothing is built yet.

## Why
Get Sitesh hired as a developer (assumed; not confirmed). The site must be memorable, always look alive, and still tell a recruiter what they need in 30 seconds.

**Asked for by Sitesh:** professional production quality, more 3D, more random playful UI, never static even when only watched, free choice of technology, LinkedIn removed (account deleted), no photo on the site.

**Would count as failure:** motion covering text, a slow or hot laptop, invented facts, real projects hard to find.

## Approaches considered
| Approach | Trade-off |
|---|---|
| One HTML file, as today | No build step, but 1,100+ lines are hard to maintain |
| **Astro + TypeScript + Three.js (chosen)** | Static and fast, organised files; needs a GitHub Actions deploy |
| Next.js / React | Ships more JavaScript for features the site doesn't need |

Sitesh left the technology to the builder.

## The idea
One toy factory runs down the whole page. Flat orange, pink, yellow and ink; thick outlines; three-step toon shading; the Anybody typeface. Four palettes, light and dark.

## Page, top to bottom
| Section | Content | Moves when untouched |
|---|---|---|
| Header | Nav, phone menu, settings (theme, palette, sound), pause, "30-second version", terminal | Nothing |
| Hero | Name, role, pitch, "See my work" | 3D Raspberry Pi: sticker workers, parcels on belts, trackers fall in a hole that burps |
| Projects | Combustion Lab, Apex Garage, Nonet: screenshot, live demo, code. Card for "They think you're the sun" | 3D shelf; car, V8 and macro pad take turns |
| DigiPet | Case study, role table, Laravel request walk-through | 3D animals try the Owner, Clinic and Admin doors |
| Pi sinkhole | Case study and the 20-second game | Packets flow, trackers drop |
| Experience, education | Internship, degree | Dot on a git-style timeline |
| Skills | Grouped, linked to proof; "break my query" | One chip lifts at a time |
| About | Short, own voice | Chai steam |
| Contact | Email, copy email, GitHub, resume, hold to hire | 3D plunger; launches the workers |
| Footer | Credits, secrets counter | Bug walks the border |

Other pages: `/resume` (prints to one page), `/built` (how it works, live FPS), 404 ("this domain was sinkholed").

## Characters
Laravel foreman; PHP unbothered veteran; MySQL files everything; SQLite carries it alone; Docker only moves in a box; Git rewinds mistakes; Linux refuses help; JavaScript sprints the wrong way; C++ lifts most and drops hardest; Pi naps standing; DNS gives bad directions. Tap or focus one for its name tag.

## Behaviour
- **Power-on:** the Pi drops in and workers climb out of the USB ports, about 1.5s, after text is visible. No loading screen.
- **Incidents, every 15-20s, shuffled:** Docker's stack topples; Git splits and merges; MySQL drops its table; DNS misdirects everyone; belt jam; escaped tracker.
- **Parcel chute:** at three section edges a parcel drops and becomes that section's prop.
- **Workers remember, this visit only:** launched workers return wearing plasters.
- **Shelf reactions:** revving the V8 rattles the car and pad.
- **Sky and seasons:** one system using Goa time; toy rain June to September, labelled seasonal, not live weather.
- **Visitor reactions:** workers scramble when the tab regains focus; one waves on return visits; night shift; copy and resize reactions once per session.
- **Attract mode:** after 12s idle a labelled ghost cursor plays with a toy. Any input cancels it.
- **Chai meter:** drains with scrolling, click to refill.
- **Terminal:** existing commands plus `php artisan migrate:fresh`, `php artisan inspire`, `play 2048`, `make chai`, `vim`, `susegad`, `forget me`.
- **Sound:** off by default; factory events play notes in one scale.

## Removed
XP, levels and toasts, click combos, slot machine, floating shapes, cursor ring, bug crossing text, LinkedIn everywhere, owner photo everywhere.

## Rules
- One ambient mover per section, two per viewport. One scheduler and one event queue hand out turns.
- Motion never crosses text, links or form controls. Nothing flashes more than 3 times a second.
- A visible pause button stops CSS, JS and 3D. Reduced motion starts paused with a posed still.
- Every 3D action has an HTML equivalent; canvases are decorative.
- Simulations are labelled. No fake statistics or visitors. Visitor data stays in localStorage.
- Copy uses published facts only. Drop "raw execution speed", "scales cleanly", "hardware-level", "zero third-party dependencies".
- `assets/profile.jpg` stays in the repo but outside the published build.

## Limits (targets, not yet measured)
- 150 KB compressed before 3D; hero 3D at most 250 KB more; each later scene 40 KB; homepage 900 KB fully scrolled.
- One WebGL context, one scene rendering at a time, six scenes at most.
- 80 draw calls, 60k triangles, pixel ratio 1.5 falling to 1 below 30fps. No real-time shadows or post-processing.
- LCP 2.0s, CLS 0.05, INP 200ms.
- 30fps on an AMD A6-7310 laptop, which can only be confirmed on the real machine.

## Phases, each publishable
1. **Solid base:** all content, design, phone menu, 30-second version, resume, share image, accessibility, tests, deploy workflow.
2. **Hero:** renderer, Pi, workers, incidents, pause, fallback. Show Sitesh; check speed on the laptop.
3. **Proof:** project shelf, DigiPet doors, Laravel request, sinkhole game, "break my query".
4. **Life:** chute, sky, chai, plunger, footer bug, skills, terminal, sound, visitor reactions, attract mode.
5. **Extras:** `/built`, 404, terminal 2048, secrets, final audit.

If speed suffers, first to go: secrets, sound, attract mode, copy and resize reactions. Never cut: 30-second version, resume, hero, both case studies, accessibility.

## Tests
Type check, lint and build; Playwright at 360, 768 and 1440 wide in Chromium, Firefox and WebKit where available; axe in both themes; keyboard path; reduced motion; WebGL off; JavaScript off; off-screen scenes stop; size limits; link check; no LinkedIn, placeholder or photo in the build.

## Skipped
Loading screen, full-page weather, scroll-driven camera flight, worker following the visitor, embedded Dead Cat Bounce, a second 3D renderer.

## Open, does not block the start
- Internship dates.
- What DigiPet's AI module does, and whether its code is public.
- Whether the Pi runs Pi-hole.
- Push access: GitHub App on `sitesh-dev`; later, Pages source set to GitHub Actions.
