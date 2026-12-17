## What this adds or changes

<!-- One or two sentences. For a new piece or component: its name and what it's for. -->

## Checklist

- [ ] **Original art.** I drew it myself; nothing is copied or traced from another site, font specimen or artwork.
- [ ] **No packages.** Components import only React; pieces import only React and `../runtime/ascii-stage`.
- [ ] **Reduced motion.** With reduced motion on, it shows a still frame (pieces: the poster frame and a Play button).
- [ ] **Accessible.** It has an accessible name (`aria-label` or real text), the drawn glyphs are `aria-hidden`, and anything clickable works with the keyboard.
- [ ] **Posters and baselines updated.** `pnpm posters <slug>` (pieces) and `pnpm test:visual --update`, with the new images committed. Linux baselines: add the "update baselines" label.
- [ ] **Works on black and white.** It reads on the site's black and on a white page (`color` or a light preset).
- [ ] **Checks pass locally.** `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm check:prompts`.
- [ ] **Credit.** My GitHub handle is in `src/data/credits.json` and the README's Contributors, if I want to be credited.

## Screenshots or a clip

<!-- `pnpm clip <slug>` makes a short MP4 of a piece. -->
