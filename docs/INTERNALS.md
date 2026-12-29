# How AsciiUI works inside

The details behind the [README](../README.md): making components, pieces and templates by hand, how the canvas engine
works, and how each install channel is built. To add something quickly, start with [CONTRIBUTING.md](../CONTRIBUTING.md).
The project's rules and design system are in [AGENTS.md](../AGENTS.md).

- [Add a component by hand](#add-a-component-by-hand)
- [Add a piece by hand](#add-a-piece-by-hand)
- [How the animation runtime works](#how-the-animation-runtime-works)
- [Templates](#templates)
- [Install channels](#install-channels)
- [The README's pictures](#the-readmes-pictures)

## Add a component by hand

`pnpm new:component <slug>` does the first three steps for you.

1. **Write `src/ascii/<slug>.tsx`.** One file, default export, React as the only
   import. Copy the patterns of a similar component:
   - Inline styles only. Draw in a `<pre>` (or `<button>`) with
     `lineHeight: 1`, `letterSpacing: 0`, `fontVariantLigatures: "none"` and
     `fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)"`.
   - Use printable ASCII and box-drawing and block characters (U+2500–259F).
     Shade with opacity, but keep stacked block glyphs fully opaque: see-through
     ones stripe where rows meet.
   - Be deterministic: no `Math.random()` or `Date.now()` in render, so the
     server and the browser draw the same first frame. Use a small hash or the
     polynomial `sin` the other components use.
   - If it animates: start the file with `"use client"`, accept `speed` and
     `paused`, tick on `requestAnimationFrame` at 12–15 fps, stop when off
     screen, and hold a still frame under `prefers-reduced-motion`. Draw
     changing art with the `paint()` helper (one text layer per opacity level),
     so frames never shift the layout.
   - Give it an accessible name (`role="img"` and `aria-label`, or a real
     `<button>` with a label) and hide the drawn glyphs with `aria-hidden`.
     A purely decorative background is hidden as a whole instead.
   - Accept `color` and `className`.
2. **Describe it in `src/ascii/meta.ts`.** Add an entry: `slug` (the file
   name), `name`, `category`, `description`, `tags`, `cols` and `rows` (size
   of the default render in characters), `animated`, and `usage` (the JSX
   example that goes into the prompt).
3. **Register it in `src/lib/load-component.ts`.** Add a line to `WITH_PAGE`
   under its slug, with the import written out like the others.
4. **Check it.** Run `pnpm check:prompts`, `pnpm lint` and `pnpm build`. Open
   `/components/<slug>/` in `pnpm dev` and check it at 375px wide: box lines
   must join with no gaps, and the art must not overflow.

The library page, detail page, command search, sitemap and copy prompt pick
the new entry up on their own. Project rules and the design system are in
[`AGENTS.md`](../AGENTS.md).

## Add a piece by hand

`pnpm new:piece <slug>` writes a working piece from a template and registers it in all four places in step 2.

1. **Write `src/animations/pieces/<slug>.tsx`.** Import only React and the
   runtime. Export a default component, `meta` (slug, name, job, a one-line
   `use`, description, tags, aspect, defaultPreset, posterT, layers) and
   `defaults`, and take the shared `PieceProps`. Keep per-stage state in a
   factory outside the component, and draw through `<AsciiStage>`.
   Keep `meta` and `defaults` plain literals: the server reads them from the
   file, so the grid never ships piece code.
2. **List it** in `src/animations/catalog.ts` (`LOADERS`, and `PREVIEWS` if the
   site shows it with extra props), in `src/animations/registry.ts` (the lab),
   in `src/animations/controls.ts` (its own settings for the panel) and in
   `ORDER` in `src/lib/animation-meta.ts`.
3. **Check it**: `pnpm check:prompts`, then the piece in `/lab/pieces/?p=<slug>`
   for its frame rate (at 4× CPU throttling too), off screen, and in the Bricks
   style: it draws every lit cell at full brightness, so a backdrop has to end
   before the words begin. Then with reduced motion on: change each setting
   there, and it must show at once. No time passes on a stopped stage
   (`ctx.still`), so a value that eases has to go straight to its goal.
4. **Make its posters on your machine** and commit them:

   ```bash
   pnpm posters <slug>   # or no slug for every piece
   git add public/posters public/social
   ```

   It starts the dev server, opens the piece with Playwright in the Google
   Chrome installed here (set `CHROME` to use another Chromium browser; no
   browser is downloaded), paused at its `posterT`, and screenshots the stage:
   1200 wide at the piece's aspect (960 × 1200 for a 4 / 5 piece), as WebP at
   quality 80, in its default look and in every glyph style. It writes
   `public/posters/<slug>.webp`, `<slug>-<style>.webp`, `<slug>-light.webp` (drawn
   transparent on white) and a hash of the piece's source in
   `public/posters/manifest.json`, then the social card
   (`public/social/animations/<slug>.jpg`). If a dev server is already running,
   pass `--base=http://localhost:3000` to use it. `--light` makes only the light
   posters. Each light poster's ink is measured against white: the run fails if a
   piece reads under 3:1 there and worse than it does on black.

   `pnpm build` (and `pnpm check:posters`) fails until this is done, and again
   whenever the piece's file changes, with a message such as "Poster for medusa
   is out of date. Run pnpm posters on your machine and commit public/posters."
   Playwright is a dev dependency only and never runs in CI or on the host.

## How the animation runtime works

The animated pieces (`/animations`) draw on a `<canvas>` through one engine,
`src/animations/runtime/ascii-stage.tsx`. It is a single React-only file that is
copied into the visitor's project with every piece, so it stays readable.

- A piece is a `field(ctx)` function, called once a frame. For every cell it
  writes brightness, colour, opacity, which style layer draws it and,
  optionally, depth. `ctx` has the time, the grid size, the pointer and small
  helpers (hash, noise, fbm, a raymarcher for signed distance fields).
- The stage turns that into glyphs: each glyph is drawn once into an atlas,
  and frames are stamped from it, then tinted by the palette and finished with
  glow, scanlines, grain and so on. A preset is a named set of those choices.
- It runs one `requestAnimationFrame` loop that stops when the stage is off
  screen or the tab is hidden, keeps a still poster frame under
  `prefers-reduced-motion`, shows a pause button (WCAG 2.2.2) and lowers its
  own quality (glow first, then columns) if frames get slow.
- `paused` with `seek={t}` draws the frame at time `t`, the same frame on
  every machine: pieces use `ctx.t` and `ctx.hash`, never `Math.random()`.
- The engine is `core.ts`, with no framework: `createStage(canvas, field, options)`
  returns `{ update, pause, play, seek, destroy }`. `ascii-stage.tsx` is the React
  wrapper (`<AsciiStage>`), and the `<ascii-piece>` script tag runs the same files.
- On a light background (the stage's own, or the page's behind a transparent stage)
  the engine flips each glyph's colour to the one with the same contrast on white,
  keeping its hue, and leaves out glow, scanlines and grain. A piece that draws the
  picture's own colours (true colour) keeps them.
- A painted scene (`painted-field.ts`) starts as canvas 2D drawing on a 1600 × 900 artboard, with one pixel per
  character cell. What stays still is painted once per size and kept; what moves is painted every frame. The field then
  gives each cell the character and the ink that add up to the painted colour. With `wash` on the stage, that colour also
  lies under the characters, smoothed, so the scene reads as a picture from a step back and as text up close. A washed
  stage keeps its characters on a layer of their own and redraws only the cells that changed.
- Each runtime file's second line is its version (`// asciiui-core v1.3.0`,
  `// asciiui-stage v1.1.2`, `// asciiui-media v1.2.1`, `// asciiui-paint v1.0.0`): the copy prompt tells the AI to
  keep an existing copy with the same line. Bump it whenever the file changes.
- Where a browser lacks a feature it degrades quietly: no `ctx.filter`
  (older Safari) means a softer glow from two smoothed scalings; no WebM
  recording means MP4, or only the PNG export, and the export row says so.

## Templates

A template is one file in `src/animations/templates/<slug>.tsx` that imports a piece and lays
a section over it, with its own CSS in a `<style>` tag (classes prefixed per template) and every
word as a prop. Its entry in `src/lib/templates.ts` names the piece; the page, the Copy prompt
(`src/lib/template-prompt.ts`) and the zip (`pnpm templates`, run by predev and prebuild into
`public/templates/`, not committed) all read the same files. `src/animations/templates/index.ts` loads each one with an
import of its own, so a preview page carries only its own template. `pnpm check:prompts` checks the
prompt carries every file byte for byte, with its licence header.

## Install channels

Every item installs several ways, all from the same source files as the preview:

- **shadcn registry**: `npx shadcn@latest add https://asciiui.site/r/<name>.json`
  (`pnpm registry` regenerates `registry.json`; `pnpm build` runs `shadcn build`).
- **Script tag**, for any website: `<script type="module" src="https://asciiui.site/v1/asciiui.js"></script>`
  then `<ascii-piece name="medusa"></ascii-piece>`, for components too:
  `<ascii-piece name="sparkline" props='{"values":[3,5,2,8]}'></ascii-piece>`
  (`pnpm embed` builds `public/v1`).
- **MCP server**, not on npm yet: build and run it from [`packages/mcp`](../packages/mcp).
- **Copy prompt** on every page, and `llms.txt` / `llms-full.txt` / `<page>.md` for AI tools
  (`pnpm llms`).

## How a page stays quick

The Components page shows a hundred live components, so it must never wake them all at once.

- The page's HTML has every component's first frame. A card's preview (`ArtPreview`, `inert`) stays that picture until it is
  within 800 px of the screen; then the component's own file loads and takes over. Until it does, React is told the box holds one
  constant, empty HTML string, so it leaves the server's HTML alone. A preview that can be used wakes with the page.
- `src/lib/load-component.ts` has the two ways a component's code comes: with the page, which asks for it early, or later.
- Copy prompt on a library card fetches `/prompts/<slug>.txt` when pressed, and search fetches `/search.json` when first
  opened. `scripts/llms.ts` writes both before `dev` and `build`.
- Posters come in several sizes (`scripts/poster-files.ts`). `pnpm posters --small` remakes only the small ones.
- Headings and text have stand-ins of the same width while the fonts load (`src/app/globals.css`), and a component that
  redraws a line keys each run of characters by the column it starts at, so nothing on the page moves by itself.
- Google's script waits until the page has loaded and has nothing to do.

## How search engines see it

`tests/search.spec.ts` holds the rules: a title, a description and one `h1` for every page, no link through a redirect, every
page in the sitemap, valid schema.org data, and no page over the 2 MB of HTML that Google reads.

- Words: `pageMeta` in `src/lib/site.ts` takes a page's title and description. `src/lib/seo.ts` writes them for each
  component, animation and template from its own metadata, and the words for its picture.
- Category pages: `src/lib/categories.ts` has each one's address, title, opening line and questions. A new category needs an entry
  there (the types ask for it), and every fact in an answer has to be true of the code.
- Facts for machines: `src/components/JsonLd.tsx`. Pictures and dates: `src/app/sitemap.ts`.
- The picture that links show: `public/og.jpg`, drawn by `node scripts/posters.ts --site` from `/lab/poster?site=1`. Raise its
  version in `src/lib/site.ts` afterwards, because apps keep the old one for weeks.

## Video to ASCII

`public/python/ascii_video.py` does the converting. The page runs that file in a worker (`public/python/worker.mjs`) with
[Pyodide](https://pyodide.org) and NumPy, and visitors can download it and run it themselves. `src/tools/video/` is the
page's side: `python.ts` talks to the worker, `session.ts` plays the video, hands over frames and saves files, `painter.ts`
draws, and `recording.ts` reads the clips the Tools page shows.

`pnpm python` (also before `dev` and `build`) puts the runtime in `public/python/runtime-<version>/`, which is not
committed: Pyodide from npm, and its NumPy build from `vendor/`, checked against Pyodide's own checksum. To update it,
change the package, `PYODIDE` in `python.ts` and the wheel together. After a change to `ascii_video.py`, run
`node scripts/video-samples.ts koi` and `node scripts/tool-pictures.ts` with the dev server running.

## The README's pictures

`pnpm readme` draws the README's pictures from the site itself: the moving scenes, the charts, the home page's parts and
four templates. The logo and the banner are finished artwork, so it leaves those alone. It writes them to `.github/readme/`, which is not part of the website. Each loop has a
still for visitors who prefer reduced motion. Name some to redraw only those (`pnpm readme charts campfire`), and pass
`--base=http://localhost:3000` to use a dev server that is already running.

`pnpm check:prompts` fails when the README's numbers no longer match the library. When it does, correct the README and
run `pnpm readme charts how`.
