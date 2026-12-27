# Portfolio rebuild: design

Status: reviewed by four agents; Sitesh asked for the build to start after that review.

## Changes after the final review
These override anything below that disagrees.

**Stronger idea**
- **The crew holds up the name.** The factory runs full width directly under SITESH MADKAIKAR, and workers push the letters up from below. The HTML name never moves. Replaces the 3D stage at the side.
- **Your parcel.** One parcel starts in the hero, is stamped at DigiPet (role checked), scanned at the sinkhole (trackers removed) and opened at Contact to show the email and resume. Replaces the three unrelated chute props. It leaves the canvas edge and a separate CSS parcel lands; no 3D-to-HTML handoff.
- **Clock out.** Pause makes the workers sit down and nap; play clocks them back in.
- Attract mode moves the toy itself, labelled "Demo". No ghost cursor.
- Sky, seasons and night shift are one system. Plasters and the return wave are one "workers remember you" system.
- Five workers get full acting (Laravel, MySQL, Docker, Pi, DNS); the rest get a name tag, a line and a simple loop.

**Technical fixes**
- Pages source must switch to GitHub Actions **before** this branch is merged, or the live site breaks.
- `site` and `base: '/sitesh-dev'`, one URL helper, and an absolute-path 404 that works at any depth. The 404 moves to phase 1.
- Phase 1 keeps the features the current site already has (role demo, game, terminal, hold to hire).
- Case studies stay on the homepage; no page morph.
- One canvas moves between scenes and leaves a still behind. Workers are instanced; labels share one atlas. A 3D scene counts as one mover.
- Self-hosted fonts. A pre-rendered still of the factory covers loading, no WebGL and no JavaScript.

**Accessibility fixes**
- Pause is always reachable, remembered, and stops CSS, JS, 3D, ticker, incidents, sound and demos.
- Hold to hire also works with one click or Enter. "Email me" is always a plain link.
- Text on palette colours uses a fixed ink in both themes. Dark accent text uses the palette's hot colour.
- Menus use native `<dialog>`. Canvases are `aria-hidden`; every worker is reachable as an HTML button in Skills.
- No camera shake or full-screen zoom. Rendering stops when hidden or off screen and slows after 60s idle.

**Content fixes**
- "Available for work" stays in hero, contact and resume. Resume is a header link.
- Real canonical and share-image tags, sitemap, structured data.
- The 404 leads with "Page not found", then the joke.
- Cut "protecting an entire network", "malicious telemetry", "high-performance deployments" and "No frameworks".

**Kept despite a suggestion to cut:** four palettes, sound, terminal games, chai meter, footer bug and secrets. Sitesh asked for more, not less. They come last and must not slow the site.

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

## Visual system
Values are starting points; contrast ratios are computed, layouts are not yet tested in a browser.

- **Type:** Anybody for display, Instrument Sans for body. Hero `min(13.2vw, 20svh, 11.5rem)`; h2 `clamp(2.25rem, 1.5rem + 3.2vw, 4.5rem)`; h3 `clamp(1.5rem, 1.25rem + 1.1vw, 2.25rem)`; body `clamp(1rem, .96rem + .2vw, 1.125rem)`, 64ch at most; nothing under 14px.
- **Space:** 4, 8, 12, 16, 24, 32, 48, 64, 96, 128px. **Radius:** 8 chip, 14 control, 24 card, 32 stage.
- **Outline:** 2px controls, 3px cards. **Shadow:** solid, straight down, 4px controls, 8px cards, no blur.
- **Light:** page `#ffffff`, raised `#f5f0ea`, text `#17130f`, muted `#5c544c`. **Dark:** page `#15120f`, raised `#241f1a`, text `#f8f2eb`, muted `#b9afa4`, control outline `#7d7267`, card shadow in the palette's hot colour.
- **Text on colour is always ink** (at least 5.9:1). White on orange is 3.1:1 and fails.
- **Accent text, light mode:** `#c23a0c`, `#2f5fd0`, `#b8326f`, `#4f6f00` for the four palettes.
- **Layout:** no two neighbouring sections share a layout. Only hero and contact are full-bleed hot colour.
- **Hero:** name full width; pitch and buttons at left, 3D stage at right (stacked on phones and portrait tablets).
- **Projects:** Combustion Lab large, Apex Garage and Nonet beside it, "They think you're the sun" as a full-width strip.
- **DigiPet:** heading beside summary, wide door stage, then role table and request steps. **Sinkhole:** ink section led by the game.
- **Screenshots:** one shell for all (3px outline, 24px radius, coloured mat, 16:10), cropped to the car, engine or keypad. No fake browser bars, no recolouring.
- **States:** every control has hover, focus, press and disabled. Focus is a 3px ring.
- One straight ticker at most; no tilted, cropped text.

## Motion system: weight, snap, settle
| Token | Value | Use |
|---|---|---|
| press | 90ms `cubic-bezier(.3,0,.8,.15)` | Button down |
| snap | 180ms `cubic-bezier(.2,.8,.2,1)` | Hover, focus |
| pop | 320ms `cubic-bezier(.34,1.4,.64,1)` | Release, small arrivals |
| move | 420ms `cubic-bezier(.2,.9,.25,1)` | Panels, pages |
| exit | 160ms `cubic-bezier(.4,0,1,1)` | Departures |

- **3D springs (stiffness/damping, mass 1):** light 420/26, heavy 180/22. Stagger 40ms, five items at most.
- **Load:** text and buttons are final at 0ms. Once 3D is ready: Pi lands by 350ms, squashes by 470ms, workers climb out from 500ms, idle by 1.5s.
- **Headings:** always readable; an ink underline draws once. No letter splitting.
- **Sections:** text stays still; only the media frame rises 24px, once.
- **Project cards:** lift 4px while the shadow stays grounded; the matching 3D toy turns. Opening a case study morphs the screenshot and title into the next page.
- **Theme and palette:** the old look peels away like a sticker sheet; 3D recolours on the same frame.
- **Rules:** feedback within 100ms, UI done within 420ms, exits faster than entrances, everything interruptible, entrances never replay, no bouncing text, no generic fade-ups.
- **Technology:** CSS, View Transitions, WAAPI and Three.js. No GSAP or Lenis; scrolling stays native.
- **Prototype first:** the parcel chute's 3D-to-HTML handoff. If it is off by more than 2px, the parcel lands beside the HTML instead.

## Devices
Each range has its own composition. Tablets are neither stretched phones nor squeezed desktops.

| Range | Grid / gutter | Header |
|---|---|---|
| 320-479 | 4 / 16px | Logo, pause, menu |
| 480-767 | 6 / 24px | Same |
| Phone landscape (max-height 500px) | 12 / 24px plus safe area | 48px, not sticky |
| 768-1023, and portrait to 1024 | 8 / 40px | Logo, 3 links, pause, menu |
| 1024-1279 | 12 / 48px | All links; tools in settings |
| 1280-1919 | 12 / 64px, max 1360px | Full |
| 1920+ | 12, max 1680px | Full, larger type |

| Section | Phone | iPad portrait | iPad landscape | Desktop |
|---|---|---|---|---|
| Hero | Text, then scene | Text top 45%, tall factory bottom 55% | Side by side | Side by side, long belts |
| 3D workers | 5 | 8 | 9 | 11 |
| Projects | One column | Lead card full width, others in pairs | Shelf beside list | Shelf beside cards |
| Case studies | One column | Copy beside doors; table full width | 5/7 split | 5/7 split |
| Skills | One column | 2x2 | 2x2 | 4 across |
| Contact | Actions, then plunger | Side by side | Side by side | Side by side |

Phone landscape uses a side-by-side hero with 4 workers.

- **Touch:** vertical swipes always scroll, even over 3D; horizontal drags move objects; taps select. Every hover effect has a touch version. Targets at least 44x44px.
- **Menu:** bottom sheet with links within thumb reach.
- **iPad:** finger, trackpad and keyboard all work. Rotation reframes the scene without restarting it.
- **iOS:** safe areas, `svh`/`dvh`, no camera jolt when Safari's toolbar moves, still image if WebGL is lost.

### Must pass
1. No sideways scroll from 320 to 2560px or at 200% zoom.
2. Name, role and "See my work" fully visible on load at every size, including 360x640 and 844x390.
3. Scene fills at least 35% of the hero on phones and 45% on tablets; no empty band over 160px.
4. Navigation reachable at every width.
5. Nothing moving touches text or controls.
6. All 8 theme and palette pairs pass contrast.
7. Everything works by touch alone and by keyboard alone.
8. Paused, the page still looks composed.
9. 30fps for 60 seconds on a real phone, a real iPad and the A6 laptop. Reported as "untested" until run.

## Phases, each publishable
1. **Solid base:** all content, design, phone menu, 30-second version, resume, share image, accessibility, tests, deploy workflow.
2. **Hero:** renderer, Pi, workers, incidents, pause, fallback. Show Sitesh; check speed on the laptop.
3. **Proof:** project shelf, DigiPet doors, Laravel request, sinkhole game, "break my query".
4. **Life:** chute, sky, chai, plunger, footer bug, skills, terminal, sound, visitor reactions, attract mode.
5. **Extras:** `/built`, 404, terminal 2048, secrets, final audit.

If speed suffers, first to go: secrets, sound, attract mode, copy and resize reactions. Never cut: 30-second version, resume, hero, both case studies, accessibility.

## Tests
Type check, lint and build; Playwright at 320, 360, 390, 480, 768, 820, 1024x1366, 1180, 1280, 1440, 1920, 2560 and 844x390 in Chromium, Firefox and WebKit where available; axe in both themes; keyboard path; reduced motion; WebGL off; JavaScript off; off-screen scenes stop; size limits; link check; no LinkedIn, placeholder or photo in the build.

## Skipped
Loading screen, full-page weather, scroll-driven camera flight, worker following the visitor, embedded Dead Cat Bounce, a second 3D renderer.

## Open, does not block the start
- Internship dates.
- What DigiPet's AI module does, and whether its code is public.
- Whether the Pi runs Pi-hole.
- Push access: GitHub App on `sitesh-dev`; later, Pages source set to GitHub Actions.
