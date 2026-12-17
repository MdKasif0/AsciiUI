# Changelog

What changed on asciiui.site, newest first. Runtime versions are the first
line of the files the copy prompt carries.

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
