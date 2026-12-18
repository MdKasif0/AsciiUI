# AsciiUI

A free library of ASCII art UI components: loaders, text effects, buttons,
cards, dividers, empty states, data (sparkline, bar chart, contribution graph,
uptime bars) and live data (ranked bars, latency spread, candles, process monitor,
log stream), plus animated pieces for real pages: hero backgrounds, logos, image
cards, loaders and 404s. **[asciiui.site](https://asciiui.site)**

**[Templates](https://asciiui.site/templates/)** are whole sections of a page built on a
piece: a hero with navigation, a headline and a call to action over an animated scene. Copy
one prompt, or download the zip (the same files, a README and the licence).

There is also a free [image to ASCII art converter](https://asciiui.site/convert/):
drop an image or a short video and it is drawn in any of the ten glyph styles, in your
browser. Your file never leaves your device.

Browse the components, watch each one run live, then click **Copy prompt**.
Paste that prompt into your AI coding tool (Claude Code, Cursor, Copilot and
so on) and it adds that exact component to your project.

- Every component is one self-contained React file. No packages, no CSS
  framework, no runtime beyond React.
- The prompt carries the component's full source, byte for byte, plus where to
  put it and how to use it. The live preview and the prompt come from the same
  file, so what you see is what you get.
- Components that move (spinners, typing dots, the typewriter) run at
  12–15 fps; scenes and backgrounds are animated pieces on their own canvas
  engine. Both pause off screen and stay still for visitors who prefer reduced
  motion. Art that carries meaning has an accessible name; decorative art is
  hidden from screen readers.
- Everything works on light pages too. Components draw in `currentColor`, so they
  follow your text colour. Pieces take `transparent` (no background drawn) and turn their
  ink dark on a light page by themselves, and glow, scanlines and grain switch off there.
  The Printed page preset is dark ink on paper.
- Data components only draw the numbers you pass: empty data shows an empty state,
  and each one also renders a visually hidden table for screen readers. Live data
  components also take new values while they run (a `push` ref or new props), and colour
  only through `--ascii-fg`, `--ascii-dim` and `--ascii-1` to `--ascii-4`, so they fit any site.
- All art is original.

## Run it locally

You need Node.js 24 and pnpm 11 (`corepack enable` sets up pnpm).

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

The site is a fully static export:

```bash
pnpm build          # writes out/ (and out/og.png, the social image)
pnpm preview        # serves out/ on http://localhost:3000, like a static host
```

It's hosted on Cloudflare (Workers Static Assets): `pnpm run deploy` builds and
uploads, and every push to `main` deploys through GitHub Actions. The first setup
is in [DEPLOY.md](DEPLOY.md). Checks:

```bash
pnpm lint
pnpm exec tsc --noEmit
pnpm check:prompts   # every copy prompt contains its files byte for byte, with the licence header
pnpm check:posters   # every animated piece has posters made from its current source
pnpm test:visual     # builds, then screenshot and content tests (Playwright, your installed Chrome)
pnpm test:visual --update   # refresh the screenshot baselines after you approve a change
pnpm stats           # before a deploy: "Most copied" order from Umami (needs .env.local)
pnpm clip medusa     # an 8 s 4:5 MP4 of a piece and a draft post for X, in clips/ (needs ffmpeg)
pnpm clip:new        # clips for every piece added since the last git tag
```

`pnpm build` runs `check:posters` first and stops if a poster is missing or out
of date. Posters are never rendered during the hosted build: see step 4 of
"Adding a piece".

## Add a component

The quick way, with every rule and the checks to run, is in
[CONTRIBUTING.md](CONTRIBUTING.md): `pnpm new:component <slug>` writes the file
from a template and registers it. By hand:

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
3. **Register it in `src/ascii/registry.ts`.** Import the component and add it
   to `COMPONENTS` under its slug.
4. **Check it.** Run `pnpm check:prompts`, `pnpm lint` and `pnpm build`. Open
   `/components/<slug>/` in `pnpm dev` and check it at 375px wide: box lines
   must join with no gaps, and the art must not overflow.

The library page, detail page, command search, sitemap and copy prompt pick
the new entry up on their own. Project rules and the design system are in
[`AGENTS.md`](AGENTS.md).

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
- Each runtime file's second line is its version (`// asciiui-core v1.2.0`,
  `// asciiui-stage v1.1.1`, `// asciiui-media v1.2.0`): the copy prompt tells the AI to
  keep an existing copy with the same line. Bump it whenever the file changes.
- Where a browser lacks a feature it degrades quietly: no `ctx.filter`
  (older Safari) means a softer glow from two smoothed scalings; no WebM
  recording means MP4, or only the PNG export, and the export row says so.

## Adding a piece

`pnpm new:piece <slug>` writes a working piece from a template and registers it
in all four places below; [CONTRIBUTING.md](CONTRIBUTING.md) walks through the
rest. By hand:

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
   for its frame rate (at 4× CPU throttling too), with reduced motion on, and
   off screen.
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

## Templates

A template is one file in `src/animations/templates/<slug>.tsx` that imports a piece and lays
a section over it, with its own CSS in a `<style>` tag (classes prefixed per template) and every
word as a prop. Its entry in `src/lib/templates.ts` names the piece; the page, the Copy prompt
(`src/lib/template-prompt.ts`) and the zip (`pnpm templates`, run by predev and prebuild into
`public/templates/`, not committed) all read the same files. `pnpm check:prompts` checks the
prompt carries every file byte for byte, with its licence header.

## Install channels

Every item installs four ways, all from the same source files as the preview:

- **shadcn registry**: `npx shadcn@latest add https://asciiui.site/r/<name>.json`
  (`pnpm registry` regenerates `registry.json`; `pnpm build` runs `shadcn build`).
- **Script tag**, for any website: `<script type="module" src="https://asciiui.site/v1/asciiui.js"></script>`
  then `<ascii-piece name="medusa"></ascii-piece>`, for components too:
  `<ascii-piece name="sparkline" props='{"values":[3,5,2,8]}'></ascii-piece>`
  (`pnpm embed` builds `public/v1`).
- **MCP server**: `claude mcp add asciiui -- npx -y asciiui-mcp` (`packages/mcp`).
- **Copy prompt** on every page, and `llms.txt` / `llms-full.txt` / `<page>.md` for AI tools
  (`pnpm llms`).

## Contributors

Thank you to everyone who has added to AsciiUI. Each piece's page says who made it.

- [@MdKasif0](https://github.com/MdKasif0): the library, the runtime and the site
- [@sarthakbystander](https://github.com/sarthakbystander): Aurora ribbon, Firefly swarm, Horizon grid, Koi pond,
  Magnetic field, Pagoda dusk, Pulse wave, Solar eclipse, Terrain wave and Torus knot

Want to add one? See [CONTRIBUTING.md](CONTRIBUTING.md).

## Stack

Next.js 16 (App Router, static export), React 19, TypeScript, Tailwind CSS v4.
Type: JetBrains Mono for ASCII art and code, VT323 for headings and Instrument Sans
for everything else, all self-hosted (SIL Open Font License, see each folder's `OFL.txt`
in `src/fonts/`).

## Licence

Code and components: [MIT](LICENSE). Use the components in any project,
commercial or not, with no credit needed; keep the two-line header in each file.
The fonts keep their own licence (OFL 1.1). The plain-English version, with every
third-party licence, is at [asciiui.site/license](https://asciiui.site/license/).

## Privacy

The site counts page views and a few clicks (copy, install, export) with Umami: no
cookies, no personal data. Exactly what is sent is at
[asciiui.site/privacy](https://asciiui.site/privacy/).
