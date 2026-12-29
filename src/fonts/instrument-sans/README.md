Instrument Sans, variable (weight, 400 to 700), from the official release:
https://github.com/Instrument/instrument-sans (fonts/webfonts/InstrumentSans[wdth,wght].woff2).
Licensed under the SIL Open Font License 1.1 (OFL.txt). Used for interface text; JetBrains Mono stays for ASCII art and code.

The release also varies in width. The site never uses that, and it was more than half the file (89 KB, now 36 KB), so it was
taken out with fontTools. Every character, width and kerning pair is as it was; the stylistic sets went too. The glyph names
stay: without them macOS draws the same letters a little differently.

    fonttools varLib.instancer "InstrumentSans[wdth,wght].woff2" wdth=100 -o normal-width.ttf
    pyftsubset normal-width.ttf --unicodes="*" --layout-features+=tnum,pnum --glyph-names --notdef-outline --flavor=woff2 --output-file=InstrumentSans-Variable.woff2
