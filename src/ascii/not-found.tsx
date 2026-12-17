import type { CSSProperties, ReactNode } from "react";
// AsciiUI · 404 screen · https://asciiui.site/components/not-found
// MIT licence. Free for personal and commercial use. No credit needed.

// Original block numerals. Shadow and the dithered hole are added in code.
const ART = String.raw`
██     ██   ▄███████▄   ██     ██
██     ██   ██     ██   ██     ██
██     ██   ██     ██   ██     ██
█████████   ██     ██   █████████
       ██   ██     ██          ██
       ██   ██     ██          ██
       ██   ▀███████▀          ██`.slice(1).split("\n");

type Cell = [glyph: string, opacity: number];

export type NotFoundProps = {
  title?: string;
  message?: string;
  /** Where the link goes. Pass an empty string to hide the link. */
  href?: string;
  linkLabel?: string;
  color?: string;
  className?: string;
};

/** A 404 screen: extruded block numerals with a dithered hole in the zero, a horizon rule, a message and a way home. */
export default function NotFound({ title = "Page not found", message = "This page drifted off the grid.", href = "/", linkLabel = "Back home", color = "currentColor", className }: NotFoundProps) {
  const W = ART[0].length + 1;
  const solid = (y: number, x: number) => y >= 0 && x >= 0 && "█▀▄".includes(ART[y]?.[x] ?? " ");
  const rows: Cell[][] = [...ART, ""].map((line, y) =>
    Array.from({ length: W }, (_, x): Cell => {
      const ch = line[x] ?? " ";
      if (ch !== " ") return [ch, 1];
      if (solid(y - 1, x - 1)) return ["░", 1]; // drop shadow, down and right
      const hole = y >= 1 && y <= 5 && x >= 14 && x <= 18; // inside the zero
      if (hole) return [(x + y) % 2 ? "░" : " ", 0.5];
      return [" ", 1];
    }),
  );
  rows.push([["─".repeat(W), 0.3]]);

  const lines: ReactNode[] = rows.map((r, y) => (
    <span key={y}>
      {r.map(([t, o], i) => (
        <span key={i} style={o === 1 ? undefined : { opacity: o }}>{t}</span>
      ))}
      {y < rows.length - 1 ? "\n" : null}
    </span>
  ));

  const font = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
  const pre: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: font, fontVariantLigatures: "none" };
  const text: CSSProperties = { margin: 0, fontFamily: font, lineHeight: 1.5 };
  return (
    <div className={className} style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: "1em", color, textAlign: "center" }}>
      <pre style={pre} role="img" aria-label="404">
        <span aria-hidden="true">{lines}</span>
      </pre>
      <div>
        <h1 style={{ ...text, fontSize: "inherit", fontWeight: 600 }}>{title}</h1>
        <p style={{ ...text, opacity: 0.6 }}>{message}</p>
      </div>
      {href && (
        <a href={href} style={{ ...text, color: "inherit", textDecoration: "none", whiteSpace: "pre" }}>
          {`[ ${linkLabel} ]`}
        </a>
      )}
    </div>
  );
}
