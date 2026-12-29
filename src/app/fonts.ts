import localFont from "next/font/local";

// Full JetBrains Mono variable font from the official JetBrains release
// (see src/fonts/jetbrains-mono/README.md). Not the Google Fonts build:
// its subsets can drop box-drawing characters and break alignment.
export const jetbrainsMono = localFont({
  src: "../fonts/jetbrains-mono/JetBrainsMono-Variable.woff2",
  weight: "100 800",
  style: "normal",
  display: "swap",
  variable: "--font-jetbrains-mono",
  // No fitted stand-in here (globals.css): the animations' canvases wait for every font in this list, and one that the
  // device lacks would end the wait early.
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
  // The default fallback adjustment is metric-matched to Arial, which is
  // wrong for a monospace face.
  adjustFontFallback: false,
});

// Instrument Sans variable font from the official release (see src/fonts/instrument-sans/README.md),
// for interface text: navigation, labels, body and buttons.
export const instrumentSans = localFont({
  src: "../fonts/instrument-sans/InstrumentSans-Variable.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  variable: "--font-instrument-sans",
  // Until it arrives, text is set at the same width, so no line breaks anew: in Arial, which next/font fits itself, or on
  // Android in Roboto (globals.css).
  fallback: ["Instrument Sans Roboto", "ui-sans-serif", "system-ui", "sans-serif"],
});

// Geist Pixel, Square (see src/fonts/geist-pixel/README.md), for headings only. One weight.
export const geistPixel = localFont({
  src: "../fonts/geist-pixel/GeistPixel-Square.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  variable: "--font-geist-pixel",
  // Its stand-ins are bold and as wide as it is (globals.css).
  fallback: ["Geist Pixel Arial", "Geist Pixel Roboto", "ui-monospace", "Menlo", "Consolas", "monospace"],
  adjustFontFallback: false,
});

// VT323 (see src/fonts/vt323/README.md), only for the Terminal style of Text to ASCII, so it loads there and nowhere else.
export const vt323 = localFont({
  src: "../fonts/vt323/VT323-Regular.woff",
  weight: "400",
  style: "normal",
  display: "swap",
  preload: false,
  variable: "--font-vt323",
  fallback: ["ui-monospace", "Menlo", "Consolas", "monospace"],
  adjustFontFallback: false,
  declarations: [{ prop: "size-adjust", value: "125%" }],
});
