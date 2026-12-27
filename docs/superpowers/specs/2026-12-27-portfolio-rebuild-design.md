# Portfolio plan: final version

Four agents checked the first plan. This version has their fixes folded in, so nothing below is out of date.
Last updated 27 December 2026, after phase 3.

## Goal
Get Sitesh hired as a developer. The site should be memorable, always look alive, and still tell a recruiter what they need in 30 seconds.

Sitesh asked for: professional quality, more 3D, more playful UI, never static even when only watched, good on desktop, iPad and phone, no LinkedIn, no photo.

## The idea
One toy factory runs down the whole page. It has flat colours, thick outlines, small characters and four colour themes, in light and dark. Every 3D shape is drawn in code.

## What the review changed

| The agents found | The plan now |
|---|---|
| The 3D sat beside the name like decoration | The crew stands under SITESH MADKAIKAR and holds it up |
| Three unrelated props between sections | One parcel, addressed to "you", travels from the hero to Contact |
| Pausing just froze everything | The crew clocks out and naps |
| A fake cursor demo could look broken or dishonest | Demos move the toy itself |
| Eleven fully acted characters was too much | Five get full acting, six get simple loops |
| Merging before changing the Pages setting would take the live site down | The setting changes first, then the merge |
| The 404 page broke at deeper addresses | Fixed paths that work at any depth |
| Some text was hard to read on the theme colours | Fixed ink on colour, tested in all 8 combinations |
| 3D was out of reach for keyboards and screen readers | Every 3D action has a normal button or text |
| 3D could drain phones and slow laptops | Hard limits, and it stops when off screen |
| Some claims were bigger than the facts | Inflated wording cut |

One suggestion was turned down: cutting the colour themes, sound and small secrets. Sitesh asked for more, so they stay, but come last.

## The page

| Section | What it holds | What moves by itself |
|---|---|---|
| Hero | Name, role, two buttons | The factory, its crew, and a small mishap every 15 to 20 seconds |
| Work | Four projects with live demos and code | A shelf of four toys that take turns |
| DigiPet | Case study, role table, Laravel request | Three pets trying three doors |
| Pi sinkhole | Case study and a 20-second game | Packets flowing, trackers dropping |
| Break my query | Drop an index or cause N+1 and watch the cost | A reader hopping over 96 rows |
| Experience, skills, about | Internship, degree, skills, a short note | A timeline dot, hopping skill names |
| Contact | Email, resume, hold to hire, the parcel | The parcel's lid rattles until it is opened |

Also: a one-page printable resume, a 404 page, a 30-second summary and a hidden terminal.

## Phases

| Phase | Contents | Status |
|---|---|---|
| 1. Solid base | All content, design, phone menu, resume, 404, tests, deploy setup | Done |
| 2. Hero | 3D factory, crew, mishaps, grab and throw, pause | Done |
| 3. Proof | Project shelf, DigiPet doors, your parcel, break my query | Done |
| 4. Life | Goa sky by time of day, monsoon season, chai meter, workers who remember being thrown, visitor reactions, more terminal commands, factory sounds | Next |
| 5. Extras | "How it's built" page, 2048 in the terminal, secrets, final check on real devices | After 4 |

## Rules
- Text never moves. Moving things never cross links, buttons or reading text.
- Pause stops everything and is remembered. Reduced-motion visitors start paused.
- Simulations say they are simulations. No invented numbers, visitors or claims.
- Swiping always scrolls the page, even over 3D.
- Everything works by touch alone and by keyboard alone.

## Limits, checked by tests
- First load under 150 KB, 3D under 250 KB more.
- Each scene at most 80 draw calls and 60,000 triangles. One small scene draws at a time.
- No sideways scrolling and no overlapping hero text at 14 sizes from 320 to 2560 pixels wide.
- No accessibility faults found by axe in the 8 theme combinations.

## Facts from Sitesh
- The internship lasted two months. Dates and length stay off the site.
- DigiPet is the final-year project. Its code isn't online. Its "AI" is a rule-based symptom checker, and the site says so.
- The Pi project was for college and uses Pi-hole, which other people made. The site says so.

## Before going live
1. Sitesh approves the site.
2. In the repo's settings, Pages source changes to "GitHub Actions".
3. The branch is merged to `main`, which tests and publishes the site.

## Not yet checked
Real phones, real iPads, Safari, Firefox, and speed on the A6 laptop.
