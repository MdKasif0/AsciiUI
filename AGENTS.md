# AsciiUI

AsciiUI (asciiui.site) is a free library of ASCII art UI components. A visitor
browses components, sees a live preview, clicks "Copy prompt", pastes it into
their AI coding tool, and gets that exact component in their own website.

## Stack

- Next.js 16 (latest patch), App Router, TypeScript strict, `src/` directory
- Tailwind CSS v4, ESLint, pnpm
- Fully static: `output: "export"` in `next.config.ts`; `pnpm build` writes `/out`,
  `pnpm preview` serves it (`next start` does not work with a static export).
- No database, no auth, no server code (route handlers, server actions,
  middleware/proxy, ISR), no UI kit.
- Hosting: Cloudflare Workers Static Assets serving `out/` (`wrangler.jsonc`, no Worker
  script). Headers in `public/_headers`, redirects in `public/_redirects` (Cloudflare
  syntax: no trailing `!`). `pnpm run deploy` builds and deploys; `.github/workflows/
  deploy.yml` deploys every push to main. `DEPLOY.md` has the one-time manual steps.
- Fonts: JetBrains Mono variable (ASCII art and code), VT323 (headings) and
  Instrument Sans variable (everything else), all self-hosted via `next/font/local`
  from `src/fonts/`, each with its `OFL.txt`. Never switch JetBrains Mono to the
  Google Fonts version: its subsets can drop box-drawing characters and break
  alignment.

## Rules

1. ASCII components have no dependencies except React.
2. The live preview and the copied prompt always come from the same source file.
3. All art is original, never copied from other sites.
4. Components (`src/ascii/`) are static and text components, plus small UI parts
   that move (spinner, progress bar, typing dots, typewriter, scramble text,
   loading button). A scene or background is an animation piece
   (`src/animations/`), never a component. Rule of thumb: a UI part that moves
   stays in Components; a scene or background goes to Animations. When one
   moves, list it in `src/lib/moved.ts`, keep a redirect page at its old URL and
   a line in `public/_redirects` (check:prompts checks all three).
5. Every file a user receives (components, pieces, runtime) carries the two-line
   licence header from `src/lib/license.ts`, right after its first statement (and
   after a runtime file's version line): the shadcn CLI deletes comments above the
   first statement. `pnpm license:headers` writes it; check:prompts checks it in the
   sources, every prompt, every registry item and every script-tag file. Posters'
   source hashes ignore it.
6. Analytics are Umami, with no cookies and no personal data: page views and only the
   events in `src/lib/analytics.ts`, each with a slug. A new event needs a line on
   `/privacy` (the page's types fail without one). Never show raw counts: `pnpm stats`
   (local only, key in `.env.local`) writes `src/data/popularity.json` with an order
   and the top 10%, and the site hides "Most copied" and "Popular" under 200 copies.
7. `pnpm test:visual` (Playwright) compares every detail page with its baseline in
   `tests/__screenshots__/<platform>/` and tests the prompt, registry, script tag and
   reduced-motion poster. It runs on pull requests (`visual.yml`), never in the
   deploy. After an approved visual change: `pnpm test:visual --update` locally (darwin)
   and the "update baselines" label on the pull request (linux), then re-run Visual tests.
8. Growth, all static: `/changelog` and `/changelog.xml` come from CHANGELOG.md (`src/lib/changelog.ts`,
   `scripts/feeds.ts`), so every release needs a "## YYYY-MM-DD — Title" entry. "New" marks items added after
   `LAUNCH` (`src/lib/new.ts`) within 14 days, from `src/data/added.json`. `/showcase` reads
   `src/data/showcase.json`: only sites whose owner asked through the issue form, never invented ones.
   "Made by" comes from `src/data/credits.json` (default: the owner). `/pro` is a plan, with no form and no
   prices; `/custom` takes requests through `.github/ISSUE_TEMPLATE/custom.yml`. Both are linked only from the
   footer. No email collection.

## Design rules

One design system for the whole site: home, Components, Animations, the 404.
There is no older system left; don't bring one back (no mono interface text
other than VT323 headings, no uppercase labels).

- Mood: calm and editorial. The pieces are the show; the page around them is
  quiet. Not a neon hacker theme.
- Colours (CSS variables in `src/app/globals.css`):
  `--stage #000000` (true black behind animations, so glyph glow reads),
  `--panel #141416`, `--line #26262A`, `--ink #E8E5DE`, `--ink-2 #8C8982`, and
  one accent, `--accent #F6C21C` (yellow, the owner's choice, 2026-12-18). These six
  are the whole palette; Tailwind's own colours are switched off (`bg-stage`,
  `bg-panel`, `border-line`, `text-ink`, `text-ink-2`, `bg-accent`). Yellow is the
  site's main colour, used sparingly: primary buttons, the current page in the header,
  anything on, selected or active (chips, filters, tabs, menu rows: `--stage` text on
  `--accent`), the block cursors, and one highlighted word or number in a heading.
  On the home page also: the section numbers in the rails, the first of a window's three dots, the
  fact icons, the Index numbers, the hero's `>` and the footer's `›` markers. Body text stays ink.
  Every other page: one yellow word in its title, yellow section numbers (`SectionRail`), and
  Copy prompt as the yellow button on detail pages (`quiet-primary` in the Studio's compact size).
  Components and pieces keep their own palettes (`currentColor`, presets).
  Copy success is a check mark and the word: "✓ Copied", never a colour.
- Rounded corners (the owner's choice, 2026-12-19: premium), 1px `--line` borders, no shadows, no gradients.
  One scale in `globals.css`, never a hand-typed radius: `rounded-xs` 4px (key caps, tiny drawings), `rounded-sm`
  8px (buttons, inputs, filter chips), `rounded-md` 12px (code blocks, small panels, a window inside a card),
  `rounded-lg` 16px (cards, windows, panels, dialogs), `rounded-xl` 24px (large framed sections, the phone frame)
  and `rounded-full` for small tags (New, Popular, Live). A surface inside another steps down one size so the
  curves stay concentric; a box that clips its content (a card's poster, a table's rows) adds `overflow-hidden`.
  Buttons joined into one switch use `segment` from `Button.tsx`, so only the outer ends are rounded.
- Type: JetBrains Mono only inside ASCII art and code blocks. Page titles and
  section headings are VT323, through the `heading` utility (one weight, no
  tracking, drawn at 125% so it matches the sizes around it); small headings that
  act as labels or card names (15px and under) stay Instrument Sans. All other
  interface text (navigation, labels, body, buttons) is Instrument Sans.
  Sentence case everywhere. No all-caps labels, no wide tracking on labels, no
  "→" after link text. Instrument Sans has weights 400 to 700: don't ask for
  thin or light.
- The terminal frame (owner's mockup, 2026-12-18): the site header and the home
  hero speak in JetBrains Mono, as a terminal. Header links and the hero's buttons
  sit in square brackets (`[ Components (50) ]`, the brackets `aria-hidden`), the
  logo is `src/components/Logo.tsx` (the owner's design, 2026-12-19: heavy letters, a yellow `>` and a
  blinking `_` cut into the A, braces in the c, yellow dots on the i's, a dashed box in the U), and the hero uses the mockup's Title Case labels and
  "→" on its main button. Its corners follow the scale above. The home page's animations section under it
  follows the same frame (a second mockup): an all-caps `[ ANIMATIONS ]` label, four
  rounded tiles whose counts come from the sources, the live window and the converter card.
  "How it works" (a third mockup) follows it too: a `[ 01. HOW IT WORKS ]` rail, three
  rounded step cards with arrows between them, and a facts strip. "The prompt" (a fourth
  mockup, `PromptProof`) too: a `[ 02. THE PROMPT ]` rail with the file name, the real prompt
  and the component in two windows with an arrow between, and a facts strip. The "Index"
  (a fifth mockup, `IndexSection`) too: a `[ 04. INDEX ]` rail, a ridge drawing, and a rounded
  row per category with a drawn sign, as many real names as fit one line, and the real count.
  The site footer (`SiteFooter`, a halftone wordmark footer, 2026-12-19) too: the brand line and three bracketed
  mono link columns (Library, Project, More) with real counts, a hairline with the colophon and Back to top, then
  the logo printed in dots across the full width and cropped by the bottom edge (`HalftoneLogo`: dots sampled from
  `Logo`, ink and yellow; the pointer parts them on springs and they warm to yellow, a click sends a ring; it draws
  only while something moves, and is a still print under reduced motion). Custom work and Pro stay in it. "Start here" (a seventh mockup, `StartHere`) too: a framed panel with a `[ 05 · START HERE ]`
  chip, "Pick one. Copy. Paste." in large VT323, Browse components and Copy sample prompt, three
  step windows, Aurora range live in mono, and a facts strip. "Selected components" (an eighth mockup,
  `SelectedComponents`) too: a `[ 03. SELECTED COMPONENTS ]` rail, filter chips for All and five
  categories with real counts, six hand-picked live cards per filter (`PICKS` in page.tsx), and a
  "View all" button. Everything else keeps the rules above.
- Motion: pieces may move; page chrome barely does. Chrome responds to user
  actions and does not decorate. UI transitions under 200ms. Respect
  `prefers-reduced-motion`.
- 8px spacing scale (`--spacing: 8px`, so `p-1` = 8px, `p-2` = 16px);
  content max width 1280px (`max-w-content`).
- Text-based ASCII components (`src/ascii/`) render at `line-height: 1` in a
  `<pre>` with ligatures off so box lines join with no gaps or drift. Glyphs
  overhang a line-height-1 box by a few px: give the `<pre>` vertical padding
  (`py-1`) and its scroll wrapper `overflow-y-hidden`. Check it at 375px wide.
- Canvas animations (`src/animations/`) draw through `AsciiStage`, never
  their own render loop: it handles the glyph atlas, off-screen and hidden-tab
  pauses, reduced motion (a poster frame plus a Play button), the pause control
  required by WCAG 2.2.2 and adaptive quality. Pieces are deterministic: use
  `ctx.rand`, `ctx.hash` and `ctx.t`, never `Math.random()` or `Date.now()`.
- Decorative low-contrast text goes in an `inert`, `aria-hidden` container, or
  axe flags its contrast.
- Search opens as a blueprint (`src/components/SearchBlueprint.tsx`, `.bp-*` in
  `globals.css`): a dotted construction frame, corner handles, guides, a dot grid and
  the measured size of the panel's parts, then the panel wipes in and the drawing
  clears. About 0.6 s, no step over 180 ms, the input works from the first frame,
  nothing under reduced motion. It is the one piece of chrome that draws: keep it
  to opening search, not other dialogs.
- Light pages: components use `currentColor`. Pieces take `transparent`; the engine
  reads the backdrop (the stage's background, or the page's behind it) and on a light
  one flips glyph colours to the same contrast on white and drops glow, scanlines and
  grain. A piece's DOM text (labels, readouts) follows the page's colour when
  transparent. Detail pages have a Black / White / Checkerboard stage switch.
- Data components (`category: "data"`) draw only the numbers they are given: an empty
  state for no data, a visually hidden table for screen readers, and nothing invented.
  The site's demo data is in `src/lib/component-examples.ts`, not in the components.

## Layout of the code

- `src/app/layout.tsx` — root layout: header (`SiteHeader`: the logo, bracketed Components, Animations, Templates, GitHub, Search) and footer
- `src/components/ui/` — reusable `Button`, `Chip`, `Panel`
- `src/app/page.tsx` — home page. The hero: an index strip, the logo (`Logo`) in a
  dashed frame with corner brackets, a `>` prompt headline in VT323 with a cursor, two
  bracketed buttons, and a facts row whose counts come from the sources (a dot field sits
  only in the margins, `.hero-dots`). `src/components/home/` holds `HowItWorks` (three step
  cards whose window drawings are HTML, decorative and inert, and a facts strip),
  `HeroSpecimen` (the "Live Preview" window: real templates, an animation and a component from `ON_STAGE` in
  page.tsx, each with its own line and page, a menu of their names; pauses on hover, focus, button and reduced motion),
  `LiveAnimation` (the animations section's window: Medusa with its own play bar, clock and
  Pause button; `.own-controls` hides the stage's copies, and it starts paused under reduced
  motion) and
  `PromptLines` (a prompt with CSS line numbers, so copying never picks them up; `wrap` hangs
  long lines under their own text)
- `src/app/not-found.tsx`, `sitemap.ts`, `robots.ts`, `icon.svg` — 404, SEO files and
  favicon, all built statically. The social image is `src/app/og/opengraph-image.tsx`;
  `scripts/postbuild.ts` (run by `pnpm build`) copies it to `out/og.png`, which
  `src/lib/site.ts` points every page at.
- `src/lib/animation-budget.ts` — at most 7 ASCII animations run at once (8 with the
  header cursor); route new animated previews through `useAnimationSlot`
- `src/animations/runtime/core.ts` — the canvas engine for `/animations` pieces, with
  no framework (about 920 lines). `ascii-stage.tsx` is its thin React wrapper (about
  40 lines): `AsciiStage` renders the box and the canvas and hands its props to
  `createStage(canvas, field, options)`, which returns `{ update, pause, play, seek,
  destroy }` and runs the loop, sizing, pointer, callouts, clock, Pause button,
  reduced motion and adaptive quality. Both files are copied into users' projects next
  to every piece, so keep them readable. The wrapper re-exports the core by name (no
  `export *` in a "use client" file), so pieces import only `../runtime/ascii-stage`.
  Each file's version line comes second, after its first statement (the shadcn CLI
  strips comments above a file's first statement): `// asciiui-core v1.2.0`,
  `// asciiui-stage v1.1.1`, `// asciiui-media v1.2.0`. It lets a prompt say to skip a
  file the user already has: bump it whenever the file changes. The core holds the 10 styles
  (Classic, Detailed, Blocks, Braille, Round dots, Dither, Tiles, Bricks, Phosphor,
  Sparse), the palettes, the 10 presets (`PRESETS`), callouts, `createRenderer` (the
  drawing core without a loop, for still frames) and the piece helpers `pieceStage` and
  `ease`. Pixel styles snap cells to whole device pixels: keep them sharp. A change to
  either file must leave every frame the same: compare canvas pixels before and after
  on `/lab/poster` (paused at a seek, every piece, a few styles, reduced motion too).
  `media-field.ts` — `mediaField(src)`, a field from the user's own image or video,
  read in the browser and never uploaded.
- `src/animations/pieces/<slug>.tsx` — one animated piece per file, importing only
  React and the runtime, under about 250 lines. Each exports a default component,
  `meta` (slug, name, job (one of the four `JOBS` in the registry), use (one line
  for the card), description, tags, aspect (16 / 9 or 4 / 5), defaultPreset,
  posterT, layers, and optionally loopSeconds (null when it never repeats) and fps)
  and `defaults`, and takes the shared `PieceProps` (preset,
  palette, color, speed, paused, interactive, className, cols, the look overrides
  asciiStyle, glyphFont, letterSpacing, glow, scanlines and grain, and seek and
  onTime for a play bar) plus its own content props. Text effects is the one piece
  drawn in the DOM, with no runtime: it has no glyph style and no poster per style. Keep
  piece state in a factory outside the component (the React compiler rejects
  mutable state in a `useMemo` closure). Keep `meta` and `defaults` plain literals:
  `src/lib/animation-meta.ts` reads them from the file on the server.
  `src/animations/catalog.ts` is what the site's pages import: no piece code, a
  next/dynamic loader per piece (`LOADERS`), the `preview` props and the style
  labels (check:prompts keeps them equal to the runtime's). `registry.ts` loads
  every piece at once and is for the lab and the poster page only.
  Hero backgrounds take `safeArea` ({ x, y, w, h } in % of the stage): glyphs there
  thin out and dim so a headline over them stays readable. A piece may give each
  layer its own style (a list on `style`) only under its default preset and with no
  `asciiStyle`, so presets and the grid's style row still apply.
  `src/animations/controls.ts` lists each piece's own props as controls. A new
  piece needs an entry in `LOADERS`, the registry, controls and `ORDER` in
  `animation-meta.ts`.
- `public/media/` — demo media the pieces use by default, all rendered for AsciiUI
  (no third-party footage).
- `src/app/lab/` — engine test bench (not linked, `noindex`, not in the sitemap):
  a raymarched test field with callouts, a live fps/ms/cols/rows readout, a control
  panel for every prop (style grid, font, detail, colour, finishing), a presets row
  that renders one thumbnail per animation frame, a drop zone for `mediaField`, a
  tinting benchmark and a remount loop for leak checks. `src/app/lab/pieces/`
  (`/lab/pieces/?p=<slug>`) shows each piece with every prop as a control, a frame
  width switch (full, 768, 375) and the fps readout. `src/app/lab/poster/` is the
  full-bleed frame the poster script captures.
- `src/components/library/Shell.tsx` — `LibraryHero` (both library pages: VT323 title with an accent word,
  `HeroActions`, facts in a box or an open row, GitHub, Docs and the install command) and `FeatureFrame`
  (the featured window). `FeaturedPieces` gives each animation its own play bar (clock, a 30 s scrubber like
  the Studio's, Pause); `SunArt` is the text sun beside the titles.
- `src/app/animations/` — the grid (job filters with counts, a style row that shows
  every card in one style, search on "/", all in `?j=&s=&q=`) and the static
  `[slug]` pages (`Studio.tsx`: stage with a play bar, fullscreen and Compare, the
  settings panel (a bottom sheet on phones), a presets row, Prompt / Code / Usage
  tabs, PNG and WebM export). Cards (`src/components/animations/`) show a poster
  and go live only while hovered, focused or, on touch, centred; `live.ts` keeps at
  most 2 running. Server code reads piece meta with `src/lib/animation-meta.ts`
  (a "use client" file's exports are client references on the server).
- `src/components/animations/LazyPiece.tsx` — a piece that loads its code only
  near the viewport, with its poster in place until then (the home page).
- `public/social/animations/` — a 1200 × 630 social card per piece, and a 4 s muted
  clip (og:video) for the hero backgrounds, made by `pnpm posters` (`--og` for
  only these) from `/lab/poster?p=<slug>&og=1`; the clip needs ffmpeg.
- `CHANGELOG.md` — what changed, newest first, with runtime versions. It is also `/changelog` and its RSS feed.
- `scripts/clip.ts` — `pnpm clip <slug>`: a 60 fps MP4 for X from `/lab/poster?clip=1`, each frame sought
  (`window.__clip`), plus a draft post in `clips/` (not committed). `pnpm clip:new` does every piece since the
  last git tag.
- `scripts/new.ts` — `pnpm new:piece` and `pnpm new:component`: a file from `templates/` with its licence header,
  registered in every list above. Keep it working when those lists change shape. `CONTRIBUTING.md` is the guide.
- Templates (`/templates/`): whole sections of a page (a hero, for now) over a piece. One file each in
  `src/animations/templates/<slug>.tsx`, importing its piece from `../pieces/` (so users get `ascii/templates`,
  `ascii/pieces`, `ascii/runtime`), React only, its CSS in a `<style>` tag with prefixed classes, every word a prop,
  colours as CSS variables. A placeholder brand ("Acme"), never a real company's name or logo. Listed in
  `src/lib/templates.ts` (pure data) and `src/animations/templates/index.ts` (components for the preview page).
  `/templates/<slug>/preview/` is the template alone (noindex; the site's header and footer hide there), shown in
  an iframe at desktop and phone widths (`TemplateFrame`). The prompt is `src/lib/template-prompt.ts` with the files
  from `src/lib/template-files.ts`; `scripts/templates.ts` (`pnpm templates`, predev and prebuild) writes the zip to
  `public/templates/` (not committed). check:prompts and the licence-header check cover templates. Each entry
  in `templates.ts` gives its class prefix, usage example, props, CSS variables and scene props for the prompt and
  README. Every template takes `scene` (the piece's props); cards load the preview with `?still=1` (`PreviewHost`),
  which pauses it.
- `src/app/convert/` — the image to ASCII converter: the animation Studio in convert mode
  (`DropZone.tsx`: drop, paste, samples, the 60 s / 1080p limits) on the ASCII video
  piece. Files stay in the browser. Samples in `public/convert/` are drawn by
  `scripts/convert-samples.ts`. `src/components/StageBackground.tsx` is the stage
  background switch both detail pages share.
- `public/posters/` — one WebP per piece and style (1200 wide at the piece's aspect,
  960 × 1200 for 4 / 5, quality 80), drawn paused at posterT, a `-light` one drawn
  transparent on white (its ink contrast is checked), plus `manifest.json`
  with a hash of each piece's source. Made on your machine only, never in CI or the
  hosted build: `pnpm posters [slug…]` (`scripts/posters.ts`) starts the dev server
  and drives the installed Chrome with Playwright (a dev dependency; it downloads no
  browsers) through `/lab/poster`. `pnpm build` starts with `pnpm check:posters`,
  which fails if a piece has no poster or its source changed since: run
  `pnpm posters` and commit `public/posters` (and `public/social`).
- `src/lib/animation-prompt.ts` — the animation Copy prompt, built in the browser
  from the panel's settings (only what differs from the defaults goes in the usage);
  `src/lib/animation-files.ts` reads the files a piece needs. `pnpm check:prompts`
  also checks every animation prompt carries its files byte for byte and that its
  usage reads back to the settings.
- `src/components/CommandMenu.tsx` — Cmd+K / Ctrl+K search across components
- `src/ascii/<slug>.tsx` — one self-contained component per file (React only).
  `src/ascii/meta.ts` holds the library metadata with no React imports;
  `src/ascii/registry.ts` joins it with the components.
- `src/lib/build-prompt.ts` — reads `src/ascii/<slug>.tsx` at build time (server only)
  and fills the copy prompt. `pnpm check:prompts` checks every prompt contains its
  file byte for byte; run it after touching a component or the template.
- `src/app/components/` — library (search and category in `?q=&c=`) and
  `[slug]` detail pages (playground, Prompt / Code / Usage tabs).
- `README.md` — what AsciiUI is, running it, adding a component; keep it in step with
  these rules. Code is MIT (`LICENSE`); the font keeps its OFL licence.
- `src/components/CopyButton.tsx` — clipboard write inside the click handler,
  falling back to a dialog with the text selected.

## Install channels

Four ways in, all built from the same source files as the preview and the Copy prompt,
so they cannot drift. `src/lib/install.ts` holds their names, URLs and commands
(`CHANNELS` says which are live; the MCP server is listed once it is on npm).

- shadcn registry: `scripts/registry.ts` writes `registry.json` from the sources (never
  edit it by hand; check:prompts fails when it is stale) and validates every item with
  shadcn's schema; prebuild runs `shadcn build` into `public/r/` and checks each built
  file carries its source byte for byte. Runtime items: `ascii-core`, `ascii-stage`,
  `ascii-media`; pieces list them as registryDependencies. Files land under the user's
  components folder in `ascii/`, `ascii/pieces/` and `ascii/runtime/`.
- llms.txt: `scripts/llms.ts` (prebuild, predev) writes `public/llms.txt`,
  `public/llms-full.txt` and a `.md` twin of every detail page
  (`/components/<slug>.md`, `/animations/<slug>.md`) from `src/lib/docs.ts`, which
  reads props, doc comments and defaults from each file. Generated, not committed.
- Script tag: `scripts/embed.ts` (prebuild) builds `public/v1/` with Vite library mode:
  `asciiui.js` (`src/embed/asciiui.ts`, the `<ascii-piece>` element and loader, no
  engine), `pieces/<slug>.js` (the piece's own file, unchanged, through
  `src/embed/mount.ts`; components too, under their own slug) and shared `chunks/`. React is aliased to preact/compat there,
  so no piece is rewritten for it. Never a breaking change under `/v1/`. CORS and
  cache rules for it are in `public/_headers`: a year for hashed files (`/_next/static`,
  `/v1/chunks`, `/posters`, whose URLs carry `?v=` from `src/animations/
  poster-versions.json`), a day for `/v1/asciiui.js` and `/v1/pieces/*` (they keep
  their names), five minutes for `/r/*` and `llms*.txt`. Guides: `/install/`. Every animation page has an HTML tab.
- MCP server: `packages/mcp` (npm `asciiui-mcp`, stdio, MCP TypeScript SDK v2). It reads
  `llms-full.txt` and `/r/*.json` at run time, so it needs no release when pieces
  change. Setup page: `/mcp/`.
- Copy prompt: the fallback. For a project with no React it says to use the script tag.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
