# Changelog

What changed on asciiui.site, newest first. Runtime versions are the first
line of the files the copy prompt carries.

## 2026-12-17 — Brand, transitions and scroll

- **Ignite title.** Your headline, cut from your site's own font, catches fire from the
  base of its letters, burns for about two seconds, then settles to embers glowing along
  its outlines. Replays on hover or focus, loops, or burns once. The real text stays in
  the page. `text`, `replay`, `font`, `weight`.
- **Image dissolve.** A gallery of your own images, each changing to the next through an
  ordered-dither sweep that runs left, up or out from the pointer. Captions fade with the
  change, arrow keys and swipes move between images, and an image that can't be read
  says why. `images`, `holdSeconds`, `direction`, `crop`.
- **Scroll morph.** Two to four stages, words or images, in a tall section the stage sticks
  in. Between stages the glyphs scramble, then resolve from the centre out, tied to the
  scroll, so scrolling back runs it in reverse. Captions, a progress row and
  `onStageChange`. `stages`, `progressSource`, `scrollLength`, `ink`.
- **Fluid hero** gains `fade` (how fast the trail cools), `viscosity`, `autopilot` (a pen
  that draws slow loops while no one is touching it) and `safeArea` (ink fades faster
  there). Its defaults look as before, plus the pen.

## 2026-12-17 — Cosmos and motion lab

- **Ringed planet.** A banded giant hangs right of centre against still stars. Its cloud
  bands drift at their own speeds by latitude, the planet throws its shadow across the
  rings and the rings shade the planet, and a small moon passes in front and behind.
  Labels read its rotation and ring radius. `lightAngle`, `tilt`, `bands` ("amber", "ice"
  or "rose"), `callouts`, `safeArea`.
- **Accretion disk.** A black hole with a thin photon ring and a hot disc drawn twice, its
  far side bent up over the top. The side turning towards you burns brighter and bluer,
  streaks race faster near the centre, and stars near the edge smear into arcs. `tilt`,
  `spin`, `temperature`, `safeArea`.
- **Reaction-diffusion.** Coral, spots, mazes or worms grow out of the letters of your text
  and never repeat; the pointer paints more chemical. `text`, `pattern`, `reset`.
- **Interference lab** (was Ripple field, same address). Two to five sources send out
  waves and the frame draws their sum. Drag a source, click to add one, double-click to
  remove it; labels read the wavelength and the phase difference. New props `sources`,
  `wavelength`, `damping`, `callouts` and `safeArea`; `drops`, `spacing`, `follow` and
  `fade` are gone.
- No runtime change.

## 2026-12-17 — Living things

- **Murmuration.** Up to 1,500 starlings flock at dusk, each one a small stroke drawn at its
  heading. Every cycle they gather into your word, hold it for two and a half seconds, and
  scatter. Your pointer is a hawk they flee. `text`, `cycleSeconds`, `count`, `trigger`
  ("auto", "hover" or "scroll"), `onFormed`.
- **Deep whale.** A whale bigger than the frame crosses through shafts of light, plankton at
  three depths parting around it, with labels for its depth in metres and its speed in
  knots. `callouts`, `depthStart`, `scheme` ("abyss" or "teal").
- **Koi pond, rebuilt.** Three to five koi now glide on their own paths under lily pads and
  petals, over caustics, and come to a resting pointer; clicks and falling petals drop
  ripples that bend the light. New props `fish`, `colors`, `ripples` and `safeArea` replace
  `swimSpeed`, `scale`, `pattern`, `markingColor` and `waterColor`.
- **Firefly field** (was Firefly swarm, same address). Fireflies glow on their own rhythms
  over swaying grass at dusk, and now and then a few fall into step. Your pointer is a
  lantern. New props `wind` and `sync`; `trail`, `glowColor` and `accentColor` are gone.
- No runtime change.

## 2026-12-17 — Weather and elements

- **Campfire.** Flames rise from a heat field that cools as it climbs, embers drift up and
  wink out, sparks pop now and then, and the firelight breathes across the logs and the
  ground. Point near it to fan the flames. `intensity`, `embers`, `smoke`.
- **Rain on glass.** Drops swell, merge and slide down in fits and starts, and each one
  holds a small upside-down picture of the blurred city behind. `rainRate`, `scheme`
  ("city", "neon" or "dusk"), `lightning`.
- **Cloudscape.** Three rows of cloud drift at their own pace, lit from the sun's side,
  with rays where the sun gets through; the upper middle stays calm for a headline.
  `timeOfDay` runs from dawn through noon to dusk.
- **Growing tree.** A tree grows from a seed by space colonisation, its branches as thick
  as what they carry, and leafs out at the end: blossom in spring, turning and falling
  leaves in autumn. It grows with the page's scroll or on a loop. `progressSource`,
  `season`, `seed`.
- Every piece here takes `safeArea`. No runtime change.

## 2026-12-17 — Four hero landscapes

- **Aurora range.** Northern lights fold over four ridges of mountains, lit from
  above, and a still lake mirrors them. `aurora`, `scheme` ("aurora" or "dawn"), `lake`.
- **Lighthouse coast.** A beam turns every 8 seconds and shows only where it meets
  mist and wave crests; a ship's light crosses the horizon once a loop. `beamSeconds`, `mist`.
- **Night city.** Three layers of skyline, windows on their own schedule, your words in
  flickering neon boxes, rain and a wet street that smears every light. `signs`, `rain`, `density`.
- **Desert highway.** A road through the dunes to a low sun, its centre line rushing
  towards you, from noon through dusk to night. `timeOfDay`, or `followScroll` to let the
  page's scroll set it; `tailLights`.
- All four take `safeArea` (in % of the stage): glyphs there thin out and dim, so a
  headline over them stays readable. All four loop seamlessly; piece meta now says how
  long (`loopSeconds`) and at what frame rate (`fps`). No runtime change.

## 2026-12-17 — Search opens as a blueprint

- **Cmd+K search draws itself.** On opening, a dotted construction frame with corner
  handles and guides is drawn around the panel, its size and a running clock count in
  as a readout, each part is boxed and measured in the margin, and the panel wipes in
  while the drawing clears: about 0.6 s, and you can type from the first frame. Skipped
  under reduced motion; on phones the margin measurements are left out.
- Search no longer lists each animation twice.

## 2026-12-17 — Data components, light pages, image to ASCII converter

- **Data components.** Sparkline, Bar chart, Contribution graph and Uptime bars draw
  the numbers you pass (nothing invented), show a clear empty state, and render a
  visually hidden table for screen readers. Decimals follow your data unless you set them.
- **Terminal install demo.** Types commands at a human pace with seeded gaps, prints
  output, blinks a block cursor and copies only the commands. Reduced motion shows the
  finished transcript.
- **Light backgrounds.** Every piece takes `transparent`; on a light page its ink turns
  dark at the same contrast, and glow, scanlines and grain switch off. New Printed page
  preset (dark ink, dot shading, multiply). Detail pages have a Black / White /
  Checkerboard stage switch. Each piece has a light poster, and `pnpm posters` checks
  its ink contrast on white.
- **Image to ASCII art converter** at `/convert/`: drop, paste or pick a sample image or
  video, style it with the full panel, save a PNG or a 6 s WebM, copy a still as text,
  or take it to your site as an ASCII video piece. Files stay in the browser.
- **Script tag runs components too**: `<ascii-piece name="sparkline" props='…'>`, and
  component pages have an HTML tab.
- **Runtime.** `asciiui-core v1.2.0` (light backdrops, `blend`, `transparent`, the Printed
  page preset, `stageOf(canvas).text()`), `asciiui-media v1.2.0` (inverts brightness on
  paper; a `.mov` file with no type plays as video; no error after dispose).
  Both keep the licence header from v1.1.1, and `asciiui-stage` stays v1.1.1. Frames on dark
  backgrounds are unchanged.

## 2026-12-17 — Changelog, showcase and contributions

- **This changelog** is now a page, `/changelog/`, with an RSS feed at `/changelog.xml`. Pieces added from now on
  carry a "New" tag on their cards for 14 days.
- **Made with AsciiUI**: `/showcase/` will show real sites that use AsciiUI, each with its owner's permission.
  Submit yours with the form on that page.
- **Contributions.** `CONTRIBUTING.md`, `pnpm new:piece` and `pnpm new:component` to start from a working
  template, a pull request checklist, and checks with a preview on every pull request. Every detail page now
  says who made it.
- **Custom work**: `/custom/` describes a custom ASCII hero for your brand and how to ask for one.

## 2026-12-17 — Licence, Cloudflare, screenshot tests, privacy-friendly analytics

- **Licence on every piece.** Every file you copy or install carries a two-line MIT
  header, and every detail page says the same under its title, linking to a new
  plain-English `/license` page with the third-party licences. Runtime v1.1.1
  (`asciiui-core`, `asciiui-stage`, `asciiui-media`): the header is the only change.
- **Hosting moves to Cloudflare** (Workers Static Assets), with long caching for hashed
  files, short caching for HTML, registry JSON and llms.txt, and CORS for `/r`, `/v1`
  and llms files. Poster URLs now carry a content hash.
- **Screenshot tests.** Playwright checks every detail page, the copy prompt, the
  registry, the script tag and the reduced-motion poster on every pull request.
- **Analytics without cookies.** Umami counts page views and copies, nothing about
  you (`/privacy`). A "Most copied" order and "Popular" tags appear once there are
  enough copies.

## 2026-12-17 — Four install channels

- **shadcn registry.** Every component and piece installs with
  `npx shadcn@latest add https://asciiui.site/r/<name>.json`; pieces bring the runtime
  once, as registry dependencies. Detail pages open on an Install tab (npm, pnpm,
  yarn, bun).
- **Script tag for any website.** `<ascii-piece name="…">` from
  `https://asciiui.site/v1/asciiui.js`, with guides for Webflow, Framer and WordPress at
  `/install/`, and an HTML tab on every animation page that carries the panel's settings.
- **llms.txt**, **llms-full.txt** and a markdown twin of every detail page
  (`/components/<slug>.md`, `/animations/<slug>.md`).
- **MCP server** `asciiui-mcp` (search, read and install pieces from your AI tool), setup at `/mcp/`.
- **Runtime v1.1.0.** The engine moved to `core.ts` (`asciiui-core v1.1.0`), with no
  framework: `createStage(canvas, field, options)`. `ascii-stage.tsx`
  (`asciiui-stage v1.1.0`) is now a thin React wrapper, and `media-field.ts`
  (`asciiui-media v1.1.0`) imports its types from the core. Frames are unchanged: every
  piece's canvas pixels match the old runtime, paused at a seek, in four styles and
  under reduced motion. Version lines now sit on each file's second line, after its
  first statement, because the shadcn CLI drops comments above it.

## 2026-12-17 — One design system, scenes moved, posters checked

- **One design system** on every page: five colours (stage, panel, line, ink,
  ink-2) and no amber. Selected and active states invert to ink on stage;
  copying shows "✓ Copied". Interface text is Instrument Sans in sentence case;
  JetBrains Mono is only in ASCII art and code. No "→" after link text.
- **Scenes moved to Animations.** Matrix rain, Starfield, Ripple field and
  Drifting dunes are now animation pieces on the canvas runtime, with their
  own settings. Components keeps 20 static, text and small UI components. The
  old URLs (`/components/matrix-rain/` and so on) redirect. Cmd+K finds
  animations too.
- **Home hero**: the block-letter masthead with no background behind it.
- **Posters are made locally and checked at build.** `pnpm posters` renders
  them with Playwright (dev dependency only) at 1200 wide, paused at each
  piece's posterT, and records a hash of each piece's source;
  `pnpm build` fails if one is missing or out of date.

## 2026-12-17 — Animations audit

- **Smaller pages.** The `/animations` grid no longer ships any piece code:
  each piece loads (next/dynamic) only when a card first plays, and the home
  page's Medusa only when it nears the screen. Grid JS went from 215.9 KB to
  186.5 KB gzipped, a detail page from 221.4 KB to 203.1 KB plus its piece
  (2–3.5 KB).
- **Runtime v1.0.1** (`asciiui-stage`): a `seek` given before the font has
  loaded is kept, so `paused seek={t}` shows that moment; a font that loads
  late rebuilds the glyphs; glow works without `ctx.filter`; screen readers
  read callouts only when they are your content (`readCallouts`).
- **Media v1.0.1** (`asciiui-media`): the timer that pauses a hidden video now
  stops with it.
- **Scramble reveal** runs its wipe on the stage clock, so a paused, sought
  frame is the moment asked for.
- **Copy prompt**: says how to point the piece at the font (`--ascii-font`),
  and, for pieces that show media, where to get the demo file.
- **Detail page**: video export records WebM or, in Safari, MP4, and says when
  a browser can do neither; a note explains when a palette overrides a piece's
  colour settings.
- **Social**: every piece page has its own 1200 × 630 card, and the three hero
  backgrounds a 4 s muted clip as og:video.
- Plainer words in a few piece descriptions and tags.

## 2026-12 — Animations section

- `/animations` grid and a detail page per piece, with Copy prompt carrying
  your settings; four new pieces (Network globe, Orbit loader, Signal lost,
  Flashlight).
