# Grant Heimer Personal Website

Current description of grantheimer.com. The site is built. This file records what shipped, so later edits stay consistent with the live page.

## Overview

The homepage (`/`) is the night drive, in `index.html` and `drive*.js`; see `AGENTS.md`. Two more views live in one `about.html` file. JavaScript swaps them.

- **About** (`#homePage`) is at `/about`. White, minimal bio: current role, past roles, and social links.
- **Timeline** (`#timelinePage`) is at `/timeline`. Dark navy page with a three-column sticky timeline. The nav label is "Timeline (fun)".

`showHome()` and `showTimeline()` toggle CSS classes and call `history.pushState`. `vercel.json` rewrites `/about` and `/timeline` to `about.html`, and redirects the old `/drive` to `/`. On load, `/timeline` opens the timeline; `/about` opens the bio.

## About page

White background, Newsreader type, dark gray text. Content is static HTML in `#homePage`, not `timelineData`.

- Nav: About | Drive
- Name: Grant Heimer
- Currently: sales at IMO Health, living in New York City
- Past: roles, UT-Austin, Longhorn Entrepreneurship Agency, and cities lived in
- Social: LinkedIn, Facebook, Instagram, Twitter
- Year line: 2026

There is no footer on the About page.

## Timeline layout

One vertical strand down the center. Three columns of circular nodes sit in absolutely positioned `.entry-lane` divs. Each node is `position: sticky` inside its lane, so it stays on screen for the length of that entry.

| Column | Lane | Color | Position |
|---|---|---|---|
| Cities | `.city-lane` | Green (`--green`) | Left |
| Education | `.education-lane` | Burnt orange (`--burnt-orange`) | Center, on the strand |
| Work | `.work-lane` | Cyan (`--cyan`) | Right |

Year markers sit on the strand in teal. After the last year, the page shows "To be continued...". The footer reads "© 2026 Grant Heimer. All rights reserved."

`buildTimeline()` reads `timelineData` and injects the lanes into `#timelineContainer`. Short entries bump down so nodes do not overlap. Lane height follows the entry's duration, with a minimum of `SLOT_HEIGHT`.

| Constant | Value | Effect |
|---|---|---|
| `YEAR_HEIGHT` | 800px | Pixels per year |
| `SLOT_HEIGHT` | 220px | Minimum lane height |
| `START_YEAR` | 2009 | First year marker |
| `END_YEAR` | 2026.5 | End of the rendered range; "Present" maps here |

Desktop column offset is 90px (half of a 160px node plus a 10px gap). At `≤768px` nodes shrink to 110px and the offset is 65px. At `≤400px` nodes are 115px and the offset is 63px. Offsets appear in both CSS and must stay in sync with node size. The three-column layout stays on small screens.

Background is a fixed aurora and fog layer (teal, cyan, orange). It moves with scroll and turns off when `prefers-reduced-motion` is set, or when the user returns home.

## Colors

Defined on `:root`. Use the variables.

| Token | Value | Use |
|---|---|---|
| `--navy-bg` | `#0a0f1e` | Timeline background |
| `--navy-dark` | `#1a1f2e` | Modal card |
| `--cyan` | `#00d9ff` | Work nodes and work modal border |
| `--orange` | `#ff6b35` | Aurora accent |
| `--burnt-orange` | `#bf5700` | Education nodes and education modal border |
| `--teal` | `#00b4a6` | Year markers and "To be continued..." |
| `--green` | `#22c55e` | City nodes and city modal border |
| `--white` | `#f5f5f5` | Timeline text |
| `--gray` | `#b0b0b0` | Footer and secondary text |

Hover grows a node slightly and adds a glow in that node's color. A pulsing "+" sits on the bottom-right of each circle.

## Timeline entries

All timeline copy lives in `timelineData` near the top of the script: `cities`, `education`, and `work`. Each entry has `title`, `shortTitle`, `icon`, `start` (`"Month Year"`), `end` (`"Present"` or `"Month Year"`), and `description`.

Clicking a node opens a modal with the title and description. Dates are stored but hidden in the modal. Close with the × button or by clicking the backdrop. Border color follows the column: green, burnt orange, or cyan.

### Cities

1. Dallas, TX — January 2009 to August 2010
2. Austin, TX — August 2010 to July 2014
3. Dallas, TX — July 2014 to October 2016
4. Denver, CO — October 2016 to December 2018
5. Charleston, SC — December 2018 to January 2020
6. Austin, TX — January 2020 to January 2026
7. New York, NY — January 2026 to Present

### Education

1. Graduated High School — January 2009 to May 2009
2. SMU — May 2009 to August 2010
3. University of Texas at Austin — August 2010 to January 2012
4. Australian National University — January 2012 to July 2012
5. University of Texas at Austin — July 2012 to July 2014

### Work

1. Dallas City Council - Intern — January 2010 to May 2010
2. Hodges Capital Management - Intern — May 2010 to August 2010
3. Owner Resource Group - Intern — July 2012 to May 2013
4. AMD - Intern — May 2013 to August 2013
5. Allegro - Implementation — July 2014 to December 2016
6. Startup Attempt - Founder — December 2016 to June 2017
7. GHX - Sales — June 2017 to July 2021
8. Cake - Business Development — July 2021 to August 2022
9. IMO Health - Sales — August 2022 to Present

## Technical notes

- `about.html` is one file with CSS and JavaScript embedded. Its only external request is Google Fonts (Newsreader).
- Open `about.html` in a browser to preview. No build step.
- `timeline-tests.html` loads `about.html` in a hidden iframe and tests timeline date and layout functions.
- Deploy by pushing `main`. Vercel redeploys in about 30 seconds.
- Agent guidance for layout and edits lives in `AGENTS.md`.
