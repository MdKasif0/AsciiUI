import { Fragment, type CSSProperties, type ReactNode } from "react";
// AsciiUI · Ticket stub · https://asciiui.site/components/ticket-stub
// MIT licence. Free for personal and commercial use. No credit needed.

type Cell = [text: string, opacity: number];
const BARS = "█▌▐▍▎ "; // bar widths for the barcode

/** Deterministic 0..1 hash, so the barcode is the same on server and client. */
function hash(a: number, b: number) {
  let h = Math.imul(a, 374761393) + Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export type TicketStubProps = {
  title?: string;
  subtitle?: string;
  date?: string;
  time?: string;
  seat?: string;
  /** Ticket number; also seeds the barcode. */
  number?: string;
  color?: string;
  className?: string;
};

/** An admission ticket: event block, detail columns and barcode, then a perforated tear-off stub. */
export default function TicketStub({ title = "ASCII Nights", subtitle = "A live terminal show", date = "12.31.26", time = "21:00", seat = "A-14", number = "0042", color = "currentColor", className }: TicketStubProps) {
  const M = 34, S = 12; // main and stub inner widths
  const fit = (s: string, w: number) => s.slice(0, w).padEnd(w);
  const seed = [...number].reduce((n, c) => n * 31 + c.charCodeAt(0), 7);
  const barcode = Array.from({ length: M - 4 }, (_, i) => BARS[Math.floor(hash(seed, i) * BARS.length)]).join("");
  const col = (a: string, b: string, c: string) => fit(a, 12) + fit(b, 9) + c;

  const main: Cell[][] = [
    [[" ADMIT ONE", 0.6], [fit("", M - 20), 1], ["SERIES 01 ", 0.6]],
    [[fit("", M), 1]],
    [[" ■   ", 0.6], [fit(title.toUpperCase(), M - 5), 1]],
    [["     ", 1], [fit(subtitle, M - 5), 0.6]],
    [[fit("", M), 1]],
    [[fit(" " + col("DATE", "TIME", "SEAT"), M), 0.6]],
    [[fit(" " + col(date, time, seat), M), 1]],
    [[fit("", M), 1]],
    [["  ", 1], [barcode, 0.85], ["  ", 1]],
  ];
  const stub: Cell[][] = [
    [[fit(" No.", S), 0.6]],
    [[fit(" " + number, S), 1]],
    [[fit("", S), 1]],
    [[fit(" " + seat, S), 1]],
    [[fit(" " + date, S), 0.6]],
    [[fit("", S), 1]],
    [[fit(" " + barcode.slice(0, S - 2), S), 0.6]], // the stub repeats the start of the barcode
    [[fit("", S), 1]],
    [[fit(" KEEP THIS", S), 0.6]],
  ];

  const rows: Cell[][] = [
    [["╭" + "─".repeat(M) + "┬" + "─".repeat(S) + "╮", 1]],
    ...main.map((r, i): Cell[] => [["│", 1], ...r, ["╎", 0.5], ...stub[i], ["│", 1]]),
    [["╰" + "─".repeat(M) + "┴" + "─".repeat(S) + "╯", 1]],
  ];

  const art: ReactNode[] = rows.map((r, y) => (
    <Fragment key={y}>
      {r.map(([t, o], i) => (
        <span key={i} style={o === 1 ? undefined : { opacity: o }}>{t}</span>
      ))}
      {y < rows.length - 1 ? "\n" : null}
    </Fragment>
  ));

  const style: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontFamily: "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)", fontVariantLigatures: "none", color };
  return (
    <pre className={className} style={style} role="img" aria-label={`Ticket for ${title}, ${subtitle}. ${date} at ${time}, seat ${seat}, number ${number}.`}>
      <span aria-hidden="true">{art}</span>
    </pre>
  );
}
