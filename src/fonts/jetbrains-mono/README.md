# JetBrains Mono (variable)

- Source: official JetBrains release v2.304
  https://github.com/JetBrains/JetBrainsMono/releases/download/v2.304/JetBrainsMono-2.304.zip
- `JetBrainsMono[wght].woff2` is `fonts/variable/JetBrainsMono[wght].ttf` from that zip,
  re-wrapped as WOFF2 with fontTools (lossless, no subsetting: all 1743 glyphs,
  including every box-drawing and block element, wght axis 100–800).
  The release itself ships only static weights as WOFF2.
- Licence: SIL Open Font License 1.1, see `OFL.txt`. Keep it next to the font.

Do not replace this with the Google Fonts build: its subsets can drop
box-drawing characters, which breaks ASCII alignment.
