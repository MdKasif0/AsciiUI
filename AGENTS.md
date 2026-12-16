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
- Font: JetBrains Mono variable, self-hosted from the official JetBrains release
  via `next/font/local` (`src/fonts/jetbrains-mono/`, licence in `OFL.txt`).
  Never switch to the Google Fonts version: its subsets can drop box-drawing
  characters and break alignment.

## Rules

1. ASCII components have no dependencies except React.
2. The live preview and the copied prompt always come from the same source file.
3. All art is original, never copied from other sites.

## Design rules

- Mood: a calm terminal on an editorial grid. Not a neon hacker theme. The site
  reads like a type specimen: huge light display type against small tracked
  labels, numbered sections, hairline rules and crop marks.
- Colours (CSS variables in `src/app/globals.css`):
  `--bg #08080A`, `--surface #0E0E11`, `--border #222228`, `--text #EDEDE8`,
  `--muted #8A8A93`, `--accent #FFB000`; quiet greys `--raise #141418`
  (pressed), `--line #141418` (background column lines) and
  `--border-strong #3A3A42` (crop marks, dot leaders).
  Amber accent is only for active states, copy success and the cursor.
- Square corners, 1px borders, no shadows, no gradients.
- JetBrains Mono everywhere, using its weights: display type is ExtraLight
  (200) with a Medium (500) accent phrase. Scale: `text-mega` (closing
  statement), `text-display` (page titles, 40–96px), `text-title` (section
  statements), `text-lede` 18px, body 15px, `text-small` 13px, labels 12px
  uppercase with wide tracking. Use `nums` (tabular figures) for counts.
- 8px spacing scale (`--spacing: 8px`, so `p-1` = 8px, `p-2` = 16px);
  content max width 1280px (`max-w-content`).
- Editorial parts live in `src/components/editorial/`: `SectionRail` (numbered
  section heading with a dot leader), `GridLines` (background columns),
  `CropMarks` (corners of a framed panel, pure CSS), `Masthead` (the ASCIIUI
  block banner). Card lists use `hairlineGrid()` from `ComponentCard.tsx`:
  shared 1px rules, no gaps. Decorative low-contrast text goes in an `inert`,
  `aria-hidden` container, or axe flags its contrast.
- UI transitions under 200ms. Respect `prefers-reduced-motion`.
- ASCII art renders at `line-height: 1` in a `<pre>` with ligatures off so
  box lines join with no gaps or drift. Glyphs overhang a line-height-1 box
  by a few px: give the `<pre>` vertical padding (`py-1`) and its scroll
  wrapper `overflow-y-hidden`. Check it at 375px wide.

## Layout of the code

- `src/app/layout.tsx` — root layout: header (wordmark, Components, GitHub) and footer
- `src/components/ui/` — reusable `Button`, `Chip`, `Panel`
- `src/app/page.tsx` — home page; `src/components/home/` holds its backdrop, diagrams,
  the rotating `HeroSpecimen` (pauses on hover, focus, button and reduced motion) and
  `PromptLines` (a prompt with CSS line numbers, so copying never picks them up)
- `src/app/not-found.tsx`, `sitemap.ts`, `robots.ts`, `icon.svg` — 404, SEO files and
  favicon, all built statically. The social image is `src/app/og/opengraph-image.tsx`;
  `scripts/postbuild.ts` (run by `pnpm build`) copies it to `out/og.png`, which
  `src/lib/site.ts` points every page at.
- `src/lib/animation-budget.ts` — at most 7 ASCII animations run at once (8 with the
  header cursor); route new animated previews through `useAnimationSlot`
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

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
