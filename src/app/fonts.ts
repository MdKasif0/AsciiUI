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
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
  // The default fallback adjustment is metric-matched to Arial, which is
  // wrong for a monospace face.
  adjustFontFallback: false,
});
