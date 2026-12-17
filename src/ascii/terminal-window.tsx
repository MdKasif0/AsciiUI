import { Fragment, type CSSProperties, type ReactNode } from "react";
// AsciiUI · Terminal window · https://asciiui.site/components/terminal-window
// MIT licence. Free for personal and commercial use. No credit needed.

type Cell = [text: string, opacity: number];

export type TerminalWindowProps = {
  title?: string;
  /** Output lines. Lines starting with "$" are commands (bright); the rest are output (dim). */
  lines?: string[];
  /** Prompt on the last line, before the cursor. */
  prompt?: string;
  /** Total width in characters, frame included (not the shadow). */
  cols?: number;
  /** Dithered drop shadow to the bottom right. */
  shadow?: boolean;
  color?: string;
  className?: string;
};

const DEFAULT_LINES = [
  "$ pnpm build",
  "  compiling 24 components",
  "  checking alignment ............... ok",
  "  writing ./out ..................... ok",
  "",
  "$ ls ./out/ascii | wc -l",
  "  24",
];

const fit = (s: string, w: number) => (s.length > w ? s.slice(0, w) : s.padEnd(w));

/** A double-ruled terminal with window dots in the title bar, a hairline scroll track and a dithered shadow. */
export default function TerminalWindow({ title = "~/asciiui", lines = DEFAULT_LINES, prompt = "$", cols = 50, shadow = true, color = "currentColor", className }: TerminalWindowProps) {
  const W = Math.max(cols, 24);
  const inner = W - 4; // "║ " + text + track + "║"
  const body = [...lines, `${prompt} `];
  const thumb = Math.max(1, Math.round(body.length * 0.4));
  const sh: Cell = shadow ? ["░", 1] : [" ", 0]; // opaque: stacked translucent blocks stripe

  const rows: Cell[][] = [
    [["╔" + "═".repeat(W - 2) + "╗", 1], [" ", 0]],
    [["║ ", 1], ["○ ○ ○", 0.45], ["  " + fit(title, inner - 12), 1], ["80x24 ", 0.6], ["║", 1], sh],
    [["╟" + "─".repeat(W - 2) + "╢", 1], sh],
    ...body.map((line, i): Cell[] => {
      const last = i === body.length - 1;
      return [
        ["║ ", 1],
        last ? [`${prompt} `, 1] : [fit(line, inner), line.startsWith("$") ? 1 : 0.55],
        ...(last ? ([["█", 1], [" ".repeat(Math.max(0, inner - prompt.length - 2)), 1]] as Cell[]) : []),
        [i < thumb ? "┃" : "│", i < thumb ? 0.8 : 0.2],
        ["║", 1],
        sh,
      ];
    }),
    [["╚" + "═".repeat(W - 2) + "╝", 1], sh],
    [[" ", 0], shadow ? ["░".repeat(W), 1] : [" ", 0]],
  ];

  const art: ReactNode[] = rows.map((row, y) => (
    <Fragment key={y}>
      {row.map(([t, o], i) => (
        <span key={i} style={o === 1 ? undefined : { opacity: o }}>{t}</span>
      ))}
      {y < rows.length - 1 ? "\n" : null}
    </Fragment>
  ));

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre className={className} style={style} role="img" aria-label={`Terminal window, ${title}: ${lines.filter(Boolean).join(". ")}`}>
      <span aria-hidden="true">{art}</span>
    </pre>
  );
}
