"use client";
// AsciiUI · Receipt · https://asciiui.site/components/receipt
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties } from "react";

export type ReceiptLine = {
  label: string;
  /** The price of one. */
  price: number;
  /** How many. Default 1. */
  qty?: number;
  /** A small line under it: a size, a colour, a date. */
  note?: string;
};

export type ReceiptProps = {
  /** What was bought. The sums are worked out from these. */
  lines?: ReceiptLine[];
  /** Who it is from. */
  title?: string;
  /** Lines under the title: an address, an order number, a date. */
  details?: string[];
  /** Added after the goods: { label: "Delivery", amount: 4 }. A minus takes it off. */
  extras?: { label: string; amount: number }[];
  /** Tax as a share of the goods and extras: 0.2 is 20%. */
  tax?: number;
  taxLabel?: string;
  /** The prices already have the tax in them, so it is shown but not added. */
  taxIncluded?: boolean;
  /** The last words. */
  thanks?: string;
  currency?: string;
  locale?: string;
  /** How much paper is out, from 0 to 1, if you run it yourself. */
  out?: number;
  /** Width in characters, or "auto" to fill the container, up to 48. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the light on the printer. */
  palette?: string[];
  /** How fast it prints: 2 is twice as fast. */
  speed?: number;
  /** Show the whole receipt at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
// Original figures, 3 by 5 pixels, two pixels to a character.
const FIGURES: Record<string, string> = { "0": "### #.# #.# #.# ###", "1": ".#. ##. .#. .#. ###", "2": "### ..# ### #.. ###", "3": "### ..# .## ..# ###", "4": "#.# #.# ### ..# ..#", "5": "### #.. ### ..# ###", "6": "### #.. ### #.# ###", "7": "### ..# ..# .#. .#.", "8": "### #.# ### #.# ###", "9": "### #.# ### ..# ###", ".": ". . . . #", ",": ". . . # #", "-": "... ... ### ... ..." };
// Blocks side by side, with no hairline between them.
const JOINED: CSSProperties = { textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);

type Row = { text: string; right?: string; style?: CSSProperties; centre?: boolean; rule?: string };

/** An order as a till receipt: it feeds out of the printer a line at a time, adds itself up, and ends in a torn edge. */
export default function Receipt({ lines = [], title = "Receipt", details = [], extras = [], tax = 0, taxLabel = "Tax", taxIncluded = false, thanks = "Thank you", currency = "USD", locale = "en-US", out, width = "auto", palette, speed = 1, paused = false, color, className }: ReceiptProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const [autoCols, setAutoCols] = useState(40), [fed, setFed] = useState(1e6);
  const W = Math.min(48, width === "auto" ? autoCols : Math.max(26, Math.round(width))), n = W - 6;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(26, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const money = new Intl.NumberFormat(locale, { style: "currency", currency }), digits = money.resolvedOptions().maximumFractionDigits ?? 2, unit = 10 ** digits, fmt = (cents: number) => money.format(cents / unit).replace(/\s/g, " ");
  // Whole cents all the way, so the sums are exact.
  const cents = (v: number) => Math.round(v * unit), each = lines.map((l) => cents(l.price) * (l.qty ?? 1)), goods = each.reduce((a, b) => a + b, 0), added = extras.reduce((a, e) => a + cents(e.amount), 0), base = goods + added;
  const taxed = tax ? Math.round(taxIncluded ? base - base / (1 + tax) : base * tax) : 0, total = base + (taxIncluded ? 0 : taxed), rate = `${+(tax * 100).toFixed(2)}%`;

  // The total in big figures. Whatever isn't a figure, such as the currency sign, stands small at the top, as on a price tag.
  const sum = [...fmt(total)], big = sum.map((c) => FIGURES[c]?.split(" "));
  const figures = [0, 1, 2].map((r) => big.map((g, i) => {
    const gap = i && (g || big[i - 1]) ? " " : "";
    return gap + (g ? Array.from({ length: g[0].length }, (_, x) => { const a = g[2 * r][x] === "#", b = g[2 * r + 1]?.[x] === "#"; return a && b ? "█" : a ? "▀" : b ? "▄" : " "; }).join("") : r === 0 ? sum[i] : " ");
  }).join("")), large = figures[0].length <= n - 8;
  const rows: Row[] = [
    { text: "" }, { text: title, centre: true, style: { fontWeight: 700 } }, ...details.map((d): Row => ({ text: d, centre: true, style: DIM })), { text: "" }, { text: "", rule: "─" },
    ...(lines.length ? lines.flatMap((l, i): Row[] => [{ text: `${l.qty && l.qty !== 1 ? `${l.qty} × ` : ""}${l.label}`, right: fmt(each[i]) }, ...(l.note || (l.qty ?? 1) > 1 ? [{ text: `  ${[l.note, (l.qty ?? 1) > 1 ? `${fmt(cents(l.price))} each` : ""].filter(Boolean).join(", ")}`, style: DIM }] : [])]) : [{ text: "Nothing bought yet", style: DIM }]),
    { text: "", rule: "─" },
    ...(extras.length || taxed ? [{ text: "Subtotal", right: fmt(goods), style: DIM }] : []),
    ...extras.map((e): Row => ({ text: e.label, right: fmt(cents(e.amount)), style: DIM })),
    ...(taxed ? [{ text: taxIncluded ? `${taxLabel} ${rate}, included` : `${taxLabel} ${rate}`, right: fmt(taxed), style: DIM }] : []),
    { text: "" },
    ...(large ? figures.map((f, i): Row => ({ text: i === 2 ? "Total" : "", right: f, style: { fontWeight: 700 } })) : [{ text: "Total", right: fmt(total), style: { fontWeight: 700 } }]),
    { text: "" }, ...(thanks ? [{ text: thanks, centre: true, style: DIM }, { text: "" }] : []),
  ];
  const R = rows.length + 1, shown = Math.min(R, out !== undefined ? Math.round(Math.max(0, Math.min(1, out)) * R) : Math.floor(fed)), printing = shown < R;

  // It prints once, the first time it is seen: text lines take a moment, blank ones run through.
  const own = out === undefined;
  useEffect(() => {
    const el = box.current;
    if (!el || !own || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, at = 0, last = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const tick = (now: number) => {
        at += last ? (Math.min(now - last, 60) * speed) / 85 : 0;
        last = now;
        setFed(at);
        if (at < 200) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.2 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); setFed(1e6); };
  }, [own, paused, speed]);

  const side = <span style={LINE}>│</span>;
  // The paper comes out of the slot end first: what shows is always the bottom of what is printed so far.
  const paper = [...rows.map((r, i) => {
    if (r.rule) return <span key={i} style={LINE}>{`├${r.rule.repeat(W - 4)}┤`}</span>;
    const right = r.right ?? "", room = n - (right ? right.length + 2 : 0), t = cut(r.text, room), lead = r.centre ? Math.floor((n - t.length) / 2) : 0, gap = n - lead - t.length - right.length;
    // Dots lead the eye from a thing to its price.
    const dots = right && !r.style && gap > 3 ? ` ${"·".repeat(gap - 2)} ` : " ".repeat(Math.max(0, gap));
    return <span key={i}>{side}{" "}<span style={r.style}>{" ".repeat(lead)}{t}</span><span style={DIM}>{dots}</span><span style={r.style?.fontWeight ? { ...r.style, ...(large ? JOINED : null) } : undefined}>{right}</span>{" "}{side}</span>;
  }), <span key="end" style={LINE}>{"╲╱".repeat(Math.ceil((W - 2) / 2)).slice(0, W - 2)}</span>];
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={title} className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, fontFamily: FONT, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <pre aria-hidden="true" style={{ ...PRE, paddingBlock: 4 }}>
        <span style={LINE}>{`╭${"─".repeat(W - 2)}╮`}</span>{"\n"}
        {side}{" "}<span style={printing ? HOT : DIM}>●</span>{" "}<span style={DIM}>{(printing ? "printing" : "ready").padEnd(W - 5)}</span>{side}{"\n"}
        <span style={LINE}>{"╰"}</span><span>{"━".repeat(W - 2)}</span><span style={LINE}>{"╯"}</span>{"\n"}
        {paper.slice(0, shown).map((r, i) => <span key={i}>{" "}{i === shown - 1 && printing ? <span style={LINE}>{"╲╱".repeat(Math.ceil((W - 2) / 2)).slice(0, W - 2)}</span> : r}{"\n"}</span>)}
        {Array.from({ length: R - shown }, (_, i) => <span key={`b${shown + i}`}>{" "}{"\n"}</span>)}
      </pre>
      <div style={HIDE}><table>
        <caption>{[title, ...details].join(", ")}</caption>
        <thead><tr><th scope="col">Item</th><th scope="col">How many</th><th scope="col">Price</th></tr></thead>
        <tbody>
          {lines.map((l, i) => <tr key={i}><th scope="row">{l.label}{l.note ? `, ${l.note}` : ""}</th><td>{l.qty ?? 1}</td><td>{fmt(each[i])}</td></tr>)}
          {extras.map((e, i) => <tr key={`e${i}`}><th scope="row" colSpan={2}>{e.label}</th><td>{fmt(cents(e.amount))}</td></tr>)}
          {taxed ? <tr><th scope="row" colSpan={2}>{taxLabel} {rate}{taxIncluded ? ", included" : ""}</th><td>{fmt(taxed)}</td></tr> : null}
          <tr><th scope="row" colSpan={2}>Total</th><td>{fmt(total)}</td></tr>
        </tbody>
      </table></div>
    </div>
  );
}
