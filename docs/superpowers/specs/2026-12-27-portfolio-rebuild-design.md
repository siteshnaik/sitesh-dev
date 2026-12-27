# Portfolio plan

Date: 27 December 2026. Branch: `claude/portfolio-rebuild`. This replaces the earlier toy-factory plan, at Sitesh's request that nothing should feel like the original site.

## Goal

A recruiter knows who Sitesh is and what they build within ten seconds, then stays because the page is a pleasure to be on.

## The idea

A small shopping street by the sea in Goa. Every skill keeps a shop: Laravel Café, MySQL Records, Pi Bakery, Linux Repairs. The site itself is Sitesh's shop, so it opens the way a shop does, with a painted metal shutter.

## Look

| Part | Choice |
| --- | --- |
| Colour | Tile blue `#1f3fce`, bougainvillea pink `#ff5c8a`, shallow-water mint `#7fdcc4`, white, sea ink `#0e2436` |
| Lettering | Shrikhand for signs and headings, Hanken Grotesk for everything else |
| Objects | Enamel plates for buttons, awnings, painted tiles that turn, tiled house plaques, hanging signboards |
| 3D | Soft lit shapes with real shadows and lamps, no outlines |
| Gone | Orange, pink and yellow bands, heavy black lettering, thick outlines, googly coins, black header, tilted ticker |

## The shutter

1. It covers the first paint on every load and refresh, with the name painted on it.
2. The lock drops, the shutter catches, rattles and rolls into its drum. About 2.3 seconds once the street is ready.
3. Any tap, key or scroll makes it four times faster.
4. It waits at most 3.2 seconds for the 3D, and CSS hides it after 7 seconds if the scripts fail.
5. Visitors with reduced motion, paused motion or no JavaScript never see it.
6. "Close the shop" in the footer pulls it down again.

## Living details (phase 4)

1. Sky: dawn, day, sunset or night by the clock in Goa, or picked by the visitor.
2. Rain in the monsoon months, June to September. The settings say it is the season, not a weather report.
3. Chai glass in the header that drains with scrolling and refills on a tap.
4. The dog counts its pets, and shopkeepers notice repeat visits. All of it stays in the visitor's browser.
5. People walk, stop at windows and open umbrellas in the rain. A scooter, a truck, boats, gulls and a crane keep the view moving.
6. After a visitor leaves it alone, the camera strolls along the street.
7. Sounds are off until asked for and share one scale.
8. More terminal commands, such as `sky`, `rain`, `chai`, `close`, `susegad` and `forget me`.

## Rules

1. Text stays still. The hanging skill signs may sway by under two degrees.
2. One button stops every movement.
3. No invented facts, no tracking, no photo, no LinkedIn.
4. Internship dates and length stay off the site.

## Limits, checked by tests

First load under 150 KB, 3D code under 250 KB, at most 80 draw calls and 60,000 triangles per scene.

## Phases

1. Rebuild, hero, all content. Done.
2. Combined with phase 1.
3. Smaller 3D scenes: toy shelf, doors, query table, parcel. Done, restyled.
4. Shutter, new look, living details. Done.
5. Still to do: a page on how the site is built, 2048 in the terminal, more secrets, checks on real devices.

## Before going live

Set the repository's Pages source to "GitHub Actions", then merge.

## Not yet checked

Firefox, Safari, real phones and real iPads.

## Change of direction: one site, three worlds

Where this section conflicts with anything above, this section wins.

- **Street** (default): one continuous 3D street. A shutter opens on a painted name wall, and scrolling walks to each project. **Factory**: the earlier version, kept whole. **Original**: the first site, archived.
- An old version is its own page, so its code and styles never load with the street. Its page opens only with a token in the address (`#enter` from the switch, `#pass` from a link inside that version). The token is removed at once, so a refresh, a bookmark or a shared link has none and goes to the street.
- Nothing about the choice is stored. The section and position travel in the token.
- Street rules: no orange, pink, yellow or near-black palette; no Anybody or Instrument Sans; no outlines, hard shadows or googly characters in the finished part.
- Limits for the street: under 150 KB first load, under 250 KB of 3D code. Sharpness drops first on slow machines, then the road's mirror.

After approval, stage two added the other five stops, the chai stall and cat, X-ray, the light and rain panel, the shutter you can pull, optional sound, the redesigned demos, the Original page, the "how this was built" page, and characters in the factory that remember being thrown.

The limits per view went up to 340 draw calls and 800,000 triangles, shadows and mirror included, because each shop now has its own furniture. The street's code stays under 250 KB.
