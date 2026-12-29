# Contributing to AsciiUI

Thanks for adding to AsciiUI. A new component or animated piece takes about ten minutes to set up; the art takes as
long as you like. Everything here is MIT, and you're credited on your piece's page and in the README.

## Before you start

You need Node.js 24, pnpm 11 (`corepack enable`) and, for posters and screenshot tests, Google Chrome. ffmpeg is
only needed for `pnpm clip`.

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

Pick the right kind:

- **A component** (`src/ascii/`) is static or text art, or a small UI part that moves: a spinner, a progress bar, a
  button, a frame. It's a `<pre>` of characters, React only.
- **A piece** (`src/animations/`) is a scene or a background drawn on the canvas runtime: a hero, a loader, a
  transition. If it fills a box and moves, it's a piece.

## Add a piece in ten minutes

```bash
pnpm new:piece tide-lines --name "Tide lines" --job "Hero backgrounds" --author your-github-handle
```

This writes `src/animations/pieces/tide-lines.tsx` from a working template (a slow diagonal swell), with its licence
header, and registers it in `src/animations/catalog.ts`, `registry.ts`, `controls.ts`, `ORDER` in
`src/lib/animation-meta.ts`, `src/data/added.json` (it shows as "New" for 14 days) and `src/data/credits.json`.
`--job` is one of: Hero backgrounds, Brand and content, Transitions and loaders, Interaction and states.

1. Open `http://localhost:3000/lab/pieces/?p=tide-lines`. It already runs.
2. Replace `createField` with your scene, and rewrite `meta` (name, `use` in one line, description, tags,
   `posterT`: the moment its poster shows) and `defaults`. List its own props in `controls.ts`.
3. Check it there at full width, 768 and 375, with the fps readout, with reduced motion on, and off screen.
4. Make its posters: `pnpm posters tide-lines`, then commit `public/posters` and `public/social`.
5. Run the checks below and open a pull request.

## Add a component in ten minutes

```bash
pnpm new:component framed-label --name "Framed label" --category cards --author your-github-handle
```

This writes `src/ascii/framed-label.tsx` from a template (a label in a box-drawn frame) and adds it to
`src/ascii/meta.ts`, `src/lib/load-component.ts`, `added.json` and `credits.json`. Categories: loaders, text, buttons,
cards, dividers, empty, data, live, explain, lettering, interface, forms.

1. Open `http://localhost:3000/components/framed-label/`.
2. Draw your art, and fill in its entry in `src/ascii/meta.ts`: description, tags, `cols` and `rows` (the default
   render's size in characters) and `usage` (the JSX that goes into the copy prompt).
3. Check it at 375px wide: box lines join with no gaps, and nothing overflows.
4. Run the checks below and open a pull request.

## The file rules

From [AGENTS.md](AGENTS.md), which has the full list:

- **One file, no packages.** A component imports only React. A piece imports only React and
  `../runtime/ascii-stage`. The copy prompt, the shadcn registry and the script tag ship your file exactly as written.
- **Original art.** Draw it yourself. Nothing copied or traced from another site, font specimen or artwork.
- **Keep the licence header**, the two comment lines after the first statement. `pnpm license:headers` rewrites them.
- **Deterministic.** No `Math.random()` or `Date.now()`. Components use a small hash; pieces use `ctx.rand`,
  `ctx.hash` and `ctx.t`, so the server, the poster and every visit draw the same frame.
- **Text components:** inline styles only, a `<pre>` with `lineHeight: 1`, `letterSpacing: 0`,
  `fontVariantLigatures: "none"` and `fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)"`.
  Accept `color` and `className`; animated ones also `speed` and `paused`, and stop under reduced motion.
- **Pieces:** draw through `<AsciiStage>` (never your own loop), keep state in a factory outside the component, keep
  `meta` and `defaults` plain literals (the server reads them from the file), and stay under about 250 lines.
- **Accessible.** An accessible name (`aria-label`, or real text), drawn glyphs `aria-hidden`, real buttons and
  links for anything clickable.

## The quality bar

A piece or component is merged when it:

- looks finished at the size the site shows it, and at 375px wide;
- reads on black (the site) and on white (pass `color`, or try a light preset);
- runs at 60 fps on a laptop (pieces: check the lab's readout with 4× CPU throttling too);
- has a still frame for reduced motion that's worth looking at;
- does one thing well, with a few props that matter, not twenty.

## The checks

```bash
pnpm lint
pnpm exec next typegen && pnpm exec tsc --noEmit   # typegen: the route types, on a fresh clone
pnpm check:prompts          # prompts, licence headers, registry, added dates, credits
pnpm check:posters          # pieces: posters made from the current source
pnpm test:visual --update   # builds, then refreshes the screenshot baselines (commit tests/__screenshots__/darwin)
pnpm test:visual            # builds and runs the screenshot and content tests
```

On your pull request, GitHub runs the same checks, the screenshot tests in Linux, and (on this repository's own
branches) a preview link. Screenshot baselines are per platform: a maintainer adds the "update baselines" label to
make the Linux ones once your art is settled. The pull request template lists what we look at.

## Getting credit

`--author` adds you to `src/data/credits.json`, which puts "Made by @you" on the page. Add yourself to the
Contributors list in [README.md](README.md) too (check:prompts reminds you).
