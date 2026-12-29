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
- Hosting: Cloudflare Workers Static Assets since 2026-12-29 (`wrangler.jsonc`, no Worker script).
  `.github/workflows/deploy.yml` builds and uploads every push to main; `pnpm run deploy` does it by hand. Headers in
  `public/_headers`, redirects in `public/_redirects` (no trailing `!`). The domain, the `www` redirect and Always Use HTTPS
  are set in Cloudflare's dashboard, not in the repo: `DEPLOY.md` lists them. Netlify, the old host, still builds main as a
  backup and serves nobody; `DEPLOY.md`, step 9, says what to change before it is deleted.
- Search engines: some hosts (Netlify) serve a file that exists before they read a redirect, so `scripts/host-redirects.ts`
  (postbuild) takes every page `public/_redirects` sends elsewhere out of `out/`; give each old page a line with and without its slash.
  Machine copies of a page (`.md`, `/r/*`, `llms*.txt`, `/prompts/*`, `search.json`, the feed) get `X-Robots-Tag: noindex` in
  `public/_headers`; so does the whole `workers.dev` copy, whose rule must stay last. Detail
  pages carry their props (`Reference`, from `src/lib/docs.ts`) and schema.org data (`DetailJsonLd`). Never print the same
  long text on many pages: a template's prompt shows 80 lines until asked (`long` on a `CodeTabs` tab).
- Being found (the owner's request, 2026-12-29: found on Google and the rest). `tests/search.spec.ts` checks every page:
  - One `h1`, a title of its own (under 60 characters, " · AsciiUI" included) and a description of its own (80 to 160), through `pageMeta` in
    `src/lib/site.ts`. An item's come from `src/lib/seo.ts`, from its own metadata, with the words of its picture (`alt`).
  - Every category has a page (`/components/loaders/`, `/animations/hero-backgrounds/`; the owner's choice, 2026-12-29) with its own title, sentence and questions, in
    `src/lib/categories.ts`; no component or piece may take its slug (check:prompts). Write a new category's there.
  - Structured data is in `src/components/JsonLd.tsx`: the site, lists, breadcrumbs, components and tools. Only facts that are on the page.
  - `sitemap.ts` gives each page the day it last changed and its picture. Raise `WHOLE_SITE` there when every page changes.
  - Google reads the first 2 MB of a page's HTML, so none goes over 1.9 MB, and links go straight to an address, with its last slash.
- Fonts: JetBrains Mono variable (ASCII art and code), Geist Pixel Square (headings; the owner's choice, 2026-12-29) and
  Instrument Sans variable (everything else), all self-hosted via `next/font/local`
  from `src/fonts/`, each with its `OFL.txt`. Never switch JetBrains Mono to the
  Google Fonts version: its subsets can drop box-drawing characters and break
  alignment. Until they load, headings and text are set in stand-ins of the same width (`@font-face` with `local()` in
  `globals.css`), so nothing moves when they arrive. JetBrains Mono has none, and a canvas loads a font through `loadFont`
  (`src/tools/typeface.ts`): a stand-in the device lacks fails `document.fonts.load()` for the whole list. Instrument Sans has only its
  weight axis (its README says how it was cut).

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
6. Analytics are Google Analytics, through the owner's Tag Manager container (the owner's choice, 2026-12-19), in
   `src/lib/google.ts`. It runs for everyone with no banner (the owner's choice), unless a visitor turns it off on `/privacy`
   or their browser sends Do Not Track or Global Privacy Control; only on asciiui.site, never in a frame; ad cookies stay off. Only page
   views and the events in `src/lib/analytics.ts`, each with a slug. Never put what someone types in the address before
   the #: Google reads that part (`src/lib/search-url.ts`). A new event needs a line on `/privacy` (the page's types fail
   without one). Umami is built in but off, and `/privacy` fails the build if it is switched on undescribed. Never show raw counts: `pnpm stats`
   (local only, key in `.env.local`) writes `src/data/popularity.json` with an order
   and the top 10%, and the site hides "Most copied" and "Popular" under 200 copies.
7. `pnpm test:visual` (Playwright) compares every detail page with its baseline in
   `tests/__screenshots__/<platform>/` and tests the prompt, registry, script tag and
   reduced-motion poster. It runs on pull requests (`visual.yml`), never in the
   deploy. After an approved visual change: `pnpm test:visual --update` locally (darwin)
   and the "update baselines" label on the pull request (linux), then re-run Visual tests.
8. Growth, all static: `/changelog` and `/changelog.xml` come from CHANGELOG.md (`src/lib/changelog.ts`,
   `scripts/feeds.ts`), so every release needs a "## YYYY-MM-DD — Title" entry. "New" marks items added after
   `LAUNCH` (`src/lib/new.ts`) within 14 days, from `src/data/added.json`
   (components, pieces and templates). Each library page opens with a New section, only the latest release (`latest()`): on
   Templates its items leave the main list, on the other two they stay in their categories as well. `/showcase` reads
   `src/data/showcase.json`: only sites whose owner asked through the issue form, never invented ones.
   "Made by" comes from `src/data/credits.json` (default: the owner). `/pro` is a plan, with no form and no
   prices; `/custom` takes requests through `.github/ISSUE_TEMPLATE/custom.yml`. Both are linked only from the
   footer. No email collection.

## Design rules

One design system for the whole site: home, Components, Animations, the 404.
There is no older system left; don't bring one back (no mono interface text
other than Geist Pixel headings, no uppercase labels).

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
  On the home page also: the facts' icons under the hero, and its `>`. Body text stays ink.
  Every other page: one yellow word in its title, yellow section numbers where it has them (`SectionRail`), and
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
  section headings are Geist Pixel, through the `heading` utility (one weight, no
  tracking; VT323 stays only as a typeface in Text to ASCII); small headings that
  act as labels or card names (15px and under) stay Instrument Sans. All other
  interface text (navigation, labels, body, buttons) is Instrument Sans.
  Sentence case everywhere. No all-caps labels, no wide tracking on labels, no
  "→" after link text. Instrument Sans has weights 400 to 700: don't ask for
  thin or light.
- The header (the owner's choice, 2026-12-27: professional, no square brackets): the logo and name, the four libraries in
  Instrument Sans with a small count beside each, then the search box and GitHub as an icon on the right. The current page
  is in ink with a 2px yellow line on the bar's lower edge. About is not in it: it is in the footer, under More. On phones
  search, GitHub and the menu are three icon buttons.
- The terminal frame (owner's mockup, 2026-12-18): the home hero speaks in JetBrains Mono, as a terminal. Its
  buttons do not (the owner's choice, 2026-12-28: professional, no square brackets): `ActionLink` (`src/components/ui/`) is the one large button of
  the site, in Instrument Sans, yellow or frosted, with an arrow drawn as an icon when it leads on. It opens straight on the headline: no strip of facts above it (the
  owner's choice, 2026-12-27). The logo is `Logo` in `src/components/Logo.tsx` (the owner's design, 2026-12-29: a
  terminal prompt in pixels, ">" and "_", all yellow: `--accent` on the site, the artwork's own `#FEE005` on black in the favicon,
  the phone icon and the README). In the header the name stands beside it in Geist Pixel. `Wordmark`, in the same file, is the name in heavy letters,
  as on the social image; the footer prints it in dots. And the hero uses the mockup's Title Case labels. Its corners follow the scale above. The home page's animations section, after the templates
  (`AnimationsSection`; the owner's choice, 2026-12-28: like the hero), is a second hero: Orbit Earth over the whole screen,
  a very large Geist Pixel line centred in its open sky, one sentence, one button, and a bar along its foot with the tools, the
  piece's name and Pause. The button stays clear of the planet. Don't add tiles, frames or a second button back.
- The home page's hero (the owner's choice, 2026-12-28: "changing worlds"): `HeroWorlds`, one headline, centred (the owner's choice, 2026-12-29), over the full-width scene of
  one new template after another (`WORLDS` in page.tsx: the owner's five, in the owner's order).
  Every 8 s the old scene breaks into characters outwards from the headline's cursor (`shatter.ts`) and the next is underneath,
  already drawn; only then does the old one stop. A bright world sets `light`: black words, "ASCII" marked in yellow. `veil` is
  the scene's own shade under the header, the words and the menu (the owner tried the hero without it and kept it, 2026-12-29). It fills the whole screen (the owner's choice): it runs up behind the header, which is
  see-through and takes the scene's colours only at the top of the home page (`data-header`, in globals.css), and becomes the usual
  bar on scrolling. The menu at its foot names the worlds, links to the template on screen and has Pause. The tour
  stops when a visitor picks one, points at the menu, pauses, scrolls away or asks for reduced motion (which swaps at once).
- The home page below the hero (the owner's choice, 2026-12-19: clean, minimal, less dense): one idea per screen,
  big Geist Pixel type and real art on bare black, held by 1px `--line` hairlines. No drawings of windows, no facts strips,
  no numbered rails, no icons, one button at most per section, and nothing said twice on the page. In order:
  `TemplateShowcase`: `HeroCompare`, Dusk hero as a before and after (the owner's picture, then the
  same picture drawn live by the engine in any of its ten styles, `HeroAscii`, under one set of words; drag, tap or
  arrow keys), then two whole heroes (`SHOWN_TEMPLATES` in page.tsx), each its preview page in a frame with
  `?still=1&embed=1`, loaded when first pointed at or focused (a picture until then) and run by the message in `src/lib/preview-message.ts`; the
  animations section; `HowItWorks` ("Pick one. Copy. Paste.", done instead of described: eight
  painted scenes to press (`HOW` in page.tsx: where the subject is, and `pale` for a bright one) and one large picture, drawn in its own
  source code under "Copy." and running under "Paste."; the code draws back to the middle in view and on each press
  (`.how-code`), at once under reduced motion; the picture is 16:9, or a square cut from it on phones, so both halves line up); `PromptProof`
  (Record player, edge to edge, its deck fading to black behind the words, and under them the prompt the button copies,
  `SHOWCASE_SETTINGS` included, in small type that fades out, since it goes on; the piece here is never one a template uses: the
  owner's choice, 2026-12-29); `SelectedComponents` (seven colourful components on one wall of joined cells, `PICKS` in
  page.tsx; they work in place, except the ones that ask for a password or a card, `SHOW_ONLY`; six on tablets, five on phones);
  `IndexSection` (one frame: a menu of every category with its real count, the chosen row yellow, beside a large live component of it,
  `INDEX_SHOW`; on narrow screens the stage sticks at the top and the row passing by chooses). No component shows twice on the page; `StartHere` (the finale: Tokyo fireworks over the whole
  screen, one line, one button, and a press on the sky sends up a shell).
- The supporting pages (About, Install, Changelog, Showcase, Custom work, Pro, Licence, Privacy; the owner's requests, 2026-12-19 and
  2026-12-29: professional, premium) share one frame, `src/components/page/Page.tsx`, and open like the library pages: one very large
  centred Geist Pixel line, a sentence and one button (`PageHead`), then sections with large headings and no hairline between them
  (`PageSection`; beside its content, the heading stays in view). Content sits in one rounded frame of joined cells (`wall`, `Rows`,
  `Columns`) or is pictures that lead somewhere (`PictureCards`). No breadcrumb (tools' own pages keep theirs). Each makes its point with
  one real piece, never a drawing (`Scene`: a piece edge to edge in a frame): Install shows Ringed planet beside the three ways to get it
  (`InstallWays`, the real prompt, command and tag); Changelog groups releases by day, folds long ones and gives each the posters of the
  animations it names in bold, the latest one large (`src/lib/release-art.ts`: a bold name in CHANGELOG.md also links to its page);
  Showcase is a theatre curtain that opens on the first free place until `showcase.json` has a site; Custom draws the name a visitor types
  (`BrandStage`, never sent) and ends under Aurora range; Pro sits in the dark disc of Solar eclipse; Licence has MIT turning in 3D;
  Privacy has Night owl, which covers its eyes at a password. Server pages take a poster's address from `poster` in `src/lib/poster.ts`.
  Canvas text can't read a CSS variable: give a piece's `font` a real family, not `var(--…)`.
  About opens on one screen: the title on the left, the two people on the right at equal size (the owner's choice,
  2026-12-19), and never says how many pieces anyone made. Names, roles and accounts are in `src/lib/people.ts`. Their pictures (`public/people/`) dissolve into characters and are drawn whole in them
  when pointed at or pressed (`Portrait`, on `PictureAscii`, which the Tools page also uses). Add a person only when
  the owner asks, with accounts that person lists publicly.
- The site footer (`SiteFooter`; the owner's request, 2026-12-29: premium, and the dots stay): a band of the four libraries in the
  header's order, each a cell with its real count in very large Geist Pixel that fills yellow when pointed at; the brand line in Geist Pixel beside
  two mono link columns (Project, More); a row with the copyright and Back to top; then
  the name (`Wordmark`) printed in dots across the full width and cropped by the bottom edge (`HalftoneLogo`: dots sampled from
  `Wordmark`, ink and yellow; the pointer parts them on springs and they warm to yellow, a click sends a ring; it draws
  only while something moves, and is a still print under reduced motion). About, Custom work and Pro stay in it.
- Motion: pieces may move; page chrome barely does. Chrome responds to user
  actions and does not decorate. UI transitions under 200ms. Respect
  `prefers-reduced-motion`.
- 8px spacing scale (`--spacing: 8px`, so `p-1` = 8px, `p-2` = 16px);
  content max width 1280px (`max-w-content`).
- Text-based ASCII components (`src/ascii/`) render at `line-height: 1` in a
  `<pre>` with ligatures off so box lines join with no gaps or drift. Glyphs
  overhang a line-height-1 box by a few px: give the `<pre>` vertical padding
  (`py-1`) and its scroll wrapper `overflow-y-hidden`. Check it at 375px wide.
  One that redraws a line as runs of coloured characters gives each run the column it starts at as its key: a run that
  slides along its line counts as the page jumping, which Google measures.
- Canvas animations (`src/animations/`) draw through `AsciiStage`, never
  their own render loop: it handles the glyph atlas, off-screen and hidden-tab
  pauses, reduced motion (a poster frame plus a Play button), the pause control
  required by WCAG 2.2.2 and adaptive quality. Pieces are deterministic: use
  `ctx.rand`, `ctx.hash` and `ctx.t`, never `Math.random()` or `Date.now()`. A changed setting shows at once on a
  stopped stage too (`ctx.still`: paused, or reduced motion): no time passes there, so an eased value goes to its goal.
- Decorative low-contrast text goes in an `inert`, `aria-hidden` container, or
  axe flags its contrast.
- Search (`src/components/CommandMenu.tsx`; the owner's request, 2026-12-29: premium) is one wide panel: a large Geist Pixel line to type in,
  yellow filters by kind with counts, the results, and beside them the highlighted one as a picture, or live if it is a component (from
  768px up). It opens on a short hand-picked list, `OPENING`. The items come from `searchItems` in `SiteHeader`; the components' code
  loads only when the panel opens. Custom work and Pro stay out of it.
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

- `src/app/layout.tsx` — root layout: header (`SiteHeader`: the logo, Templates, Animations, Components, Tools (the owner's order), Search and the GitHub icon; below 768px the links are in `HeaderMenu`) and footer
- `src/components/ui/` — reusable `Button`, `Chip`, `Panel`
- `src/app/page.tsx` — home page. The hero is `HeroWorlds`, then a facts row whose
  counts come from the sources (a dot field sits only in the margins, `.hero-dots`). `src/components/home/` holds its sections, with
  `LiveAnimation` (an unframed piece, Orbit Earth and Tokyo fireworks, with its name and a quiet
  Pause button; `.own-controls` hides the stage's own, and it starts paused under reduced
  motion). Any button that replaces the stage's own needs `useStagePlay` (`src/lib/use-stage-play.ts`), or Play does
  nothing under reduced motion
- `src/app/not-found.tsx`, `sitemap.ts`, `robots.ts`, `icon.svg` — 404, SEO files and
  favicon, all built statically. `icon.svg` and `apple-icon.png` are the logo. The social image is `public/og.jpg`,
  1200 × 630 (the owner's request, 2026-12-29: professional, premium): the name in the dark disc of the Dune eclipse, drawn by the
  site's own engine (`SiteCard` on `/lab/poster?site=1`; `node scripts/posters.ts --site`). After a change raise the `v` in `src/lib/site.ts`:
  apps keep the old one. The README's banner, `.github/readme/banner.webp`, is the owner's picture (2026-12-19) with the new logo.
- `src/lib/animation-budget.ts` — at most 7 ASCII animations run at once (8 with the
  header cursor); route new animated previews through `useAnimationSlot`
- `src/animations/runtime/core.ts` — the canvas engine for `/animations` pieces, with
  no framework (about 1,050 lines). `ascii-stage.tsx` is its thin React wrapper (about
  40 lines): `AsciiStage` renders the box and the canvas and hands its props to
  `createStage(canvas, field, options)`, which returns `{ update, pause, play, seek,
  destroy }` and runs the loop, sizing, pointer, callouts, clock, Pause button,
  reduced motion and adaptive quality. Both files are copied into users' projects next
  to every piece, so keep them readable. The wrapper re-exports the core by name (no
  `export *` in a "use client" file), so pieces import only `../runtime/ascii-stage`.
  Each file's version line comes second, after its first statement (the shadcn CLI
  strips comments above a file's first statement): `// asciiui-core v1.3.0`,
  `// asciiui-stage v1.1.2`, `// asciiui-media v1.2.1`, `// asciiui-paint v1.0.0`. It lets a prompt say to skip a
  file the user already has: bump it whenever the file changes. The core holds the 10 styles
  (Classic, Detailed, Blocks, Braille, Round dots, Dither, Tiles, Bricks, Phosphor,
  Sparse), the palettes, the 10 presets (`PRESETS`), callouts, `createRenderer` (the
  drawing core without a loop, for still frames) and the piece helpers `pieceStage` and
  `ease`. Pixel styles snap cells to whole device pixels: keep them sharp. A change to
  either file must leave every frame the same: compare canvas pixels before and after
  on `/lab/poster` (paused at a seek, every piece, a few styles, reduced motion too).
  `media-field.ts` — `mediaField(src)`, a field from the user's own image or video,
  read in the browser and never uploaded.
  `painted-field.ts` — `paintedField(paint)`, a field from a scene painted with canvas 2D calls on a 1600 × 900
  artboard (tall screens see more above it, wide ones crop the top). `layer` paints once and keeps it, `warp` moves
  a layer row by row, `relief` and `light` carve and light a surface, and `follow`, `near` and `look` ease settings and
  the pointer. Such a scene also sets the stage's `wash` (0 to 1): each cell's colour, smoothed, under its character, so
  it reads as a painting with the characters as its texture. A stage with no `wash` draws exactly as before. Paint at the
  size of the cells, not of the screen: detail finer than a character only blurs.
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
  (no third-party footage), and two pictures from the owner for the before and
  afters: `lantern-isle-photo.webp` (home) and `kind-creatures.webp` (Tools).
- `src/app/lab/` — engine test bench (not linked, `noindex`, not in the sitemap):
  a raymarched test field with callouts, a live fps/ms/cols/rows readout, a control
  panel for every prop (style grid, font, detail, colour, finishing), a presets row
  that renders one thumbnail per animation frame, a drop zone for `mediaField`, a
  tinting benchmark and a remount loop for leak checks. `src/app/lab/pieces/`
  (`/lab/pieces/?p=<slug>`) shows each piece with every prop as a control, a frame
  width switch (full, 768, 375) and the fps readout. `src/app/lab/poster/` is the
  full-bleed frame the poster script captures.
- The three library pages (the owner's request, 2026-12-29: better, premium, and all three alike) open the same way (`LibraryTop` in
  `src/components/library/Shell.tsx`): one very large centred Geist Pixel line, a sentence and one yellow button, then eight small pictures
  (`PickStrip`) that switch what one large window shows, under a row with its name and "Get this one" (`OnShowBar`, both in `OnShow.tsx`).
  Each page's list is its `SHOW`. Templates: `TemplateFrame` with `picks`. Animations: `PiecesOnShow`, with Pause (none that a template uses).
  Components: `ComponentsOnShow`, working in place, its pictures the components themselves, paused (they hold buttons, so the strip's
  button lies over them, never around them). Then one slim sticky filter row (`Filters.tsx`: plain words, the chosen one a
  yellow block with its count, no brackets), and sections with `SectionHead` (a large Geist Pixel name, its count small and
  yellow beside it). Animations has `LookStrip`, the ten looks as joined cells. Card sizes are the owner's choice (2026-12-29): on
  Animations and Components three across with a section's first card large (`LEAD`, chosen in `LEADS`); on Templates every card is small,
  four across, and runs its real page while pointed at (`LiveStill`, shared with the home page: one at a time, after 250 ms, gone when the
  pointer leaves). Its themes (`?t=`) come from the templates' tags. No facts boxes, install chips or drawn windows on these pages.
  `useAtTop` and `useWholeCells` (`src/lib/`) serve every full-screen scene.
- `src/app/animations/` — the grid (job filters with counts, a style row that shows
  every card in one style, search on "/", all in `?j=&s=` and `#q=`) and the static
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
  colours as CSS variables. A placeholder brand, never a real company's name or logo:
  each template has its own invented one (the owner's request, 2026-12-29; search the web for a new name first), and so do the customers in its
  logo row; the first twenty-two still say "Acme". A longer name must leave the menu button on a 360px screen. Listed in
  `src/lib/templates.ts` (pure data) and `src/animations/templates/index.ts` (components for the preview page).
  `/templates/<slug>/preview/` is the template alone (noindex; the site's header and footer hide there), shown in
  an iframe at desktop and phone widths (`TemplateFrame`). The prompt is `src/lib/template-prompt.ts` with the files
  from `src/lib/template-files.ts`; `scripts/templates.ts` (`pnpm templates`, predev and prebuild) writes the zip to
  `public/templates/` (not committed). check:prompts and the licence-header check cover templates. Each entry
  in `templates.ts` gives its class prefix, usage example, props, CSS variables and scene props for the prompt and
  README. Every template takes `scene` (the piece's props); cards show a picture (`TemplateStill`), never a preview
  page: one page per card took 9 s to show. `pnpm stills [slug…]` makes the pictures (`public/posters/templates/`, hashes in
  `src/data/template-stills.json`) on your machine after a template or its piece changes; check:posters fails until you do. A live
  preview shows the same picture until its scene has drawn (`DRAWN_MESSAGE`). `?still=1` pauses a preview (`PreviewHost`). `index.ts` loads each template with its own `next/dynamic` import, written out one by one, so a
  preview page carries only its own code. A template that covers its scene with words must let the pointer through to
  it: the scene's layer takes no `z-index`, its Pause button gets one above the words, and the words' own box has
  `pointer-events: none` with `auto` on what is inside. Sample figures and customers' names in a template are placeholders:
  say so in its doc comment.
- Tools (`/tools/`, the owner's request, 2026-12-19): free pages that turn a visitor's own material into ASCII, all in
  the browser; nothing typed or dropped is ever sent, not even in an analytics event. `src/lib/tools.ts` is the one
  list: the hub, header count, footer, search, sitemap and llms.txt read it. A new tool is an entry there, a page in
  `src/app/tools/<slug>/` inside `ToolPage` (`src/components/tools/`), and its entry in the
  hub's `SHOW`.
  - The hub (the owner's request, 2026-12-29: premium) shows each tool working, not described: a very large centred title,
    then Video to ASCII over the full width (`VideoShow`: a clip before and after, the right half converted ahead of time by
    the tool's own Python, so the hub never loads Python), then Image to ASCII (`ImageShow`: the owner's picture before and
    after) beside Text to ASCII (`TextShow`), chips under each, then a table of what each tool gives (`TAKE`). `src/components/Compare.tsx` is the one before and after
    slider, shared with the home page's hero; `src/lib/whole-cells.ts` sizes a stage so no seams show.
  - Video to ASCII (the owner's request, 2026-12-29: with a Python library) is Python in the visitor's browser: Pyodide and
    NumPy in a worker run `public/python/ascii_video.py`, which visitors can also download (a terminal player and a
    web-page export). Never a server, never an upload. Python only picks characters and colours; `painter.ts` draws. The
    runtime (16 MB, only that page loads it) is built by `scripts/python.ts` and not committed; NumPy's wheel is in `vendor/`.
    `PAGE` in the Python file repeats `painter.ts` in plain JavaScript: change both together. The sample clips
    (`public/video/`, `scripts/video-samples.ts`) are scenes painted for the site's own animations. See `docs/INTERNALS.md`.
  - Image to ASCII is the converter for images, and still takes short videos: the animation Studio in convert mode on the ASCII
    video piece, with `DropZone` (drop, paste, samples, the 60 s / 1080p limits). Don't build a second one for
    images (the owner's choice, 2026-12-19). Samples in `public/convert/` are drawn by `scripts/convert-samples.ts`; `/convert/` only redirects.
  - Text to ASCII is `TextTool`. Its engine is in `src/tools/`, with no React, and all but `typeface.ts` runs in plain
    Node (so it imports with `.ts`): `art.ts` (the `Art` grid: characters, colours, line height; frames and gradients),
    `letters.ts` (the hand-drawn alphabets; original, never a FIGlet font), `fonts.ts` (`FONTS`, most of them one
    alphabet drawn another way), `render.ts` (text to art), `typeface.ts` (real typefaces through a canvas),
    `shapes.ts` (blocks, box lines and braille as geometry) and `export.ts` (text formats, ANSI, HTML, React, SVG, and
    `paint`, which draws both the PNG and the stage, so they match).
  - A new export format goes in `TEXT_FORMATS`; `tests/tools.spec.ts` runs the exports and compares what comes back.
  - Braille characters come from another font, a little wider: such art has `blank` U+2800 and takes no frame.
- `src/components/StageBackground.tsx` is the stage background switch both detail pages share.
- `public/posters/` — one WebP per piece and style (1200 wide at the piece's aspect,
  960 × 1200 for 4 / 5, quality 80), drawn paused at posterT, a `-light` one drawn
  transparent on white (its ink contrast is checked), smaller copies of the default look (`-small`, 720 px, for phones and
  cards; `-thumb`, 400 px, for strips of little pictures; `-phone`, the part of the home hero a phone shows), plus `manifest.json`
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
- `src/components/CommandMenu.tsx` — Cmd+K / Ctrl+K search across the library. It is on every page: the header hands it names from the
  server, and nothing in it (or in the layout) may import `src/animations/registry.ts`, which carries every piece's code
- `src/ascii/<slug>.tsx` — one self-contained component per file (React only).
  `src/ascii/meta.ts` holds the library metadata with no React imports;
  `src/ascii/registry.ts` joins it with the components, and `src/lib/load-component.ts` loads their code, each a file of its own.
- `src/components/library/ArtPreview.tsx` — a live component, fitted to its box. A page can show a hundred: its HTML has
  every first frame, and an `inert` preview (a card's) loads its code, which takes over from that picture, only near the screen. One that can
  be used comes with the page, and so does one with `early`. Never wake a hundred at once: the Components page once took 3 s to answer a click.
- `src/lib/build-prompt.ts` — reads `src/ascii/<slug>.tsx` at build time (server only)
  and fills the copy prompt. `pnpm check:prompts` checks every prompt contains its
  file byte for byte; run it after touching a component or the template.
- `src/app/components/` — library (search in `#q=`, category in `?c=`) and
  `[slug]` detail pages (playground, Prompt / Code / Usage tabs). The three libraries read their address in an effect
  (`readParams`, `src/lib/search-url.ts`), never with `useSearchParams`: that would leave the cards out of the page's HTML.
  A library's Copy prompt buttons fetch their text when pressed, from `/prompts/<slug>.txt`, and search reads its list from
  `/search.json` when first opened: `scripts/llms.ts` writes both, and neither is committed.
- `README.md` — the front page on GitHub: what AsciiUI is, in real pictures, how to get it and how to run it. The long
  how-it-works text is in `docs/INTERNALS.md`; keep both in step with these rules. Its pictures (`.github/readme/`, not on
  the website) are drawn from the site by `pnpm readme` (`scripts/readme.ts`, the charts on `/lab/readme`), except the owner's logo and banner;
  check:prompts fails when its numbers are out of date. Never claim an install channel that isn't live (`CHANNELS`). Code is MIT (`LICENSE`); the font keeps its OFL licence.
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
  `ascii-media`, `ascii-paint`; pieces list them as registryDependencies. Files land under the user's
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
