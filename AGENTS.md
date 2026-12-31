# AGENTS.md

This file provides guidance to coding agents when working with code in this repository.

## Overview

This is Grant Heimer's personal website (grantheimer.com). The night drive is the homepage: `index.html` and the `drive*.js` modules. The plain About page and the timeline live in a **single `about.html` file** with all CSS and JavaScript embedded. No build system or package manager. Deployed on Vercel; `vercel.json` rewrites `/about` and `/timeline` to `about.html` and redirects the old `/drive` to `/`.

## Development

Open `about.html` directly in a browser to preview it. The drive uses modules, so it needs a local web server. No build step required.

Run tests by opening `timeline-tests.html` in a browser — it loads `about.html` in a hidden iframe and tests the timeline's core JS functions.

Deploy: push to `main` on GitHub; Vercel auto-deploys in ~30 seconds.

## Architecture

The site has three views:

- **About page** (`#homePage` in `about.html`) — clean white minimal bio. Shown at `/about`. Nav is About | Drive.
- **Timeline page** (`#timelinePage`) — dark navy animated timeline. Shown at `/timeline`. The About nav does not link here.
- **Drive page** (`index.html`) — scroll-driven night chase. The homepage, `/`.

### Drive files

- `drive.js` — route, world layout, camera, scrolling, main loop
- `drive-look.js` — sky and city moods, lamps, wet-road reflection, snow, film finish
- `drive-car.js` — the car
- `drive-landmarks.js` — the `Kit` builder, everyday buildings, every landmark, Bar Pisellino and its guests
- `drive-terrain.js` — the Rockies with ski runs (`rockies()` beside the road, `frontRange()` ahead of it for narrow screens), and Uluru
- `drive-stops.js` — Czech Stop, Pon Pon, the Cloak Room, the Charleston marsh, golf cart, palmettos
- `drive-grove.js` — Grove Street before the harbor: the corner cafe building, townhouses, autumn trees, parked cars
- `drive-hudson.js` — the end of the road, facing west from the West Village: river walk and West Side Highway running straight north and south, Little Island, the Whitney, the Freedom Tower downtown, New Jersey; also `shadeTree()`
- `drive-locals.js` — the Katy Trail Ice House (Dallas) and the Commodore (Charleston), whose mirror ball runs on `discoTime`
- `drive-boat.js` — the party boat by the Statue of Liberty
- `drive-pack.js` — keeps memory small enough for phones: compact merged shapes, leaf cards, smaller pictures on touch screens (signs stay full size), freeing copies once uploaded
- `drive-stories.js` — the text on each stop's card. It started as a copy of `timelineData`, so a changed fact needs editing in both
- `vendor/three-0.170.0/` — three.js, unmodified, from the npm package; loaded through the import map in `index.html`
- `logos/` — sign logos from each organization's site or Wikipedia. Listed in `LOGOS` in `drive.js`; a missing file falls back to lettering
- `drive-sculptures.bin` — the Statue of Liberty and kangaroo meshes, baked by `node tools/bake-sculptures.mjs`

Positions along the route (`t`) count in steps of `UNIT` (2707) meters, so an offset of 0.01 is about 27 m however long the route is. Place things relative to `tOf`.

There are no captions along the road: each stop's text lives behind its plus. The only on-screen line is the opening hint (`#hint`). `driveFailed()` in `index.html` shows the fallback when WebGL or a file fails.

`readScroll()` in `drive.js` gives faster scrolling more road per pixel, then moves the scrollbar to match once scrolling stops. Never move it while a finger is down: that cancels the touch. Scripted `scrollTo` calls map straight to the route.

Each stop in `drive-stories.js` gets a plus on its sign (`storySigns` in `drive.js`, matched by `key`). `pullOver()` parks the car on the shoulder, turns the camera to the sign and opens the `#story` card; `driveOn()` undoes it. While `stop.story` or `stop.cruise` is set the car drives itself and `watchScroll()` replaces `readScroll()`. `aimCamera()` caps how fast the view turns (`MAX_TURN`) and `bendLimit()` slows the car for curves; never aim the camera straight at a sign, because passing it whips the view around.

Dragging sideways (or a sideways trackpad swipe, or the arrow keys) turns the view: `look` in `drive.js`, applied last in `updateCar()`. `touch-action: pan-y` in `index.html` is what lets the browser tell a sideways drag from a scroll; keep it. Scrolling or pulling over turns the view back to the road. The view turns a full 360 degrees, so every stretch needs ground (`buildVerge()`), something behind the first row (`fillBackground()`), and scenery that holds up from behind.

`clearings` in `drive.js` keeps filler buildings out of the way of landmarks. `horizons` holds landscapes that only show near their own city.

### Drive performance rules

- `mergeScenery()` bakes everything from `buildWorld()` into a few static meshes. Anything that moves must be added after it runs, or be skipped inside it like `placeSigns`.
- Never toggle a light's visibility or add lights while driving: three.js recompiles every shader and the page freezes. Change `intensity` instead.
- `adaptQuality()` lowers the resolution (`QUALITY`) only after sustained slow frames and raises it again. Never let it turn edge smoothing off or stay down after a brief stall: that once left the whole drive jagged and without reflections. `?check` shows the size being drawn.
- Keep `samples` low on the composer's buffers at high pixel density; 4x took half of every frame on a Retina screen. Measure at device pixel ratio 2, not 1.
- Avoid `transmission` materials; they draw the whole scene a second time.
- Bump the `?v=` number on `drive.js` in `index.html` when `drive.js` changes. The other modules and the `.bin` file have their own `?v=` where they are imported; `drive-landmarks.js` is imported in seven places (`drive.js` and `drive-terrain.js`, `-stops`, `-grove`, `-boat`, `-hudson`, `-locals`) that must match; `drive-stops.js` and `drive-hudson.js` are also imported by `drive-locals.js`.
- The road is nearly straight, so distant scenery is in view from far away. Set `userData.from` on a heavy group and `mergeScenery()` leaves it out until the car passes that `t` (`lateScenery`).
- Crowds seen only from the road use `crowd()` in `drive-locals.js`, not the detailed `guests()`.
- Phones close a page that uses too much memory (the drive once peaked at 2.5 GB in Safari's engine and would not open on an iPhone). Draw canvases through `sheet()` or `fit()`, build leaves with `Leaves`, merge with `pack()`, and keep the `await pause()` calls in `buildWorld()`. Shapes and canvases are emptied after upload, so nothing may read them later. Watch the peak while loading, not only the final size.
- One invalid (NaN) pixel in the scene turns the whole screen black, because the bloom spreads it. `CLEAN` in `drive-look.js` guards the bloom and the finish; keep it on any new pass. Opening the site with `?check` prints graphics details from `drive-check.js`, for faults that only one phone shows.
- `warmUp()` compiles shaders and uploads textures before the first frame. Keep it, or the drive stutters as new things come into view.
- The `#loader` in `index.html` animates only `transform` and `opacity`, so it keeps moving while the main thread builds the world.

`showHome()` / `showTimeline()` swap CSS classes and use `history.pushState` for URL updates.

### Timeline layout

The timeline is built entirely in JavaScript via `buildTimeline()`, which injects HTML into `#timelineContainer`. Layout uses **CSS `position: sticky`** nodes inside **absolutely positioned `.entry-lane` divs**:

- Cities column (left) — green nodes
- Education column (center, on the strand) — burnt orange nodes  
- Work column (right) — cyan nodes

Key layout constants in the `<script>` block:

| Constant | Value | Effect |
|---|---|---|
| `YEAR_HEIGHT` | 800px | Pixels per year; controls total timeline length |
| `SLOT_HEIGHT` | 220px | Minimum lane height; controls spacing between bumped nodes |
| `START_YEAR` / `END_YEAR` | 2009 / 2027.5 | Year range rendered. "Present" maps to `END_YEAR`. |

Column offsets (desktop: 90px, mobile: 65px, small mobile: 63px) are the half-node-width + gap. These appear in both CSS and must stay in sync if node sizes change.

### Adding or editing timeline entries

All content lives in the `timelineData` object near the top of the `<script>` block. Each entry has: `title`, `shortTitle`, `icon`, `start` (e.g. `"August 2022"`), `end` (`"Present"` or `"Month Year"`), and `description`.

### CSS custom properties

Colors are defined in `:root` at the top of the `<style>` block: `--navy-bg`, `--cyan`, `--orange`, `--burnt-orange`, `--teal`, `--green`, `--white`, `--gray`. Use these variables rather than hardcoding hex values.

### Responsive breakpoints

- `≤768px` — mobile: node circles shrink to 110px, column offsets adjust to 65px
- `≤400px` — small phone: circles set to 115px (larger than mid-mobile to prevent text cutoff), offsets 63px
