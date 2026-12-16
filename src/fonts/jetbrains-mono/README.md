# JetBrains Mono (variable)

- Source: official JetBrains release v2.304
  https://github.com/JetBrains/JetBrainsMono/releases/download/v2.304/JetBrainsMono-2.304.zip
- `JetBrainsMono-Variable.woff2` is `fonts/variable/JetBrainsMono[wght].ttf` from that zip,
  re-wrapped as WOFF2 with fontTools (lossless, no subsetting: all 1743 glyphs,
  including every box-drawing and block element, wght axis 100–800).
  The release itself ships only static weights as WOFF2. The file name has no
  brackets: Next encodes them in the preload link but not in the CSS, so the
  browser fetched the font twice.
- Licence: SIL Open Font License 1.1, see `OFL.txt`. Keep it next to the font.

Do not replace this with the Google Fonts build: its subsets can drop
box-drawing characters, which breaks ASCII alignment.

## og/JetBrainsMono-Medium.ttf

`fonts/ttf/JetBrainsMono-Medium.ttf` from the same release, unchanged. Used only
at build time by `src/app/og/opengraph-image.tsx` (the image renderer needs a static
TTF; it cannot read variable WOFF2). It is never sent to browsers.
