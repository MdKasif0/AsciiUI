"use client";
// AsciiUI · Seat map · https://asciiui.site/components/seat-map
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type SeatTier = { name: string; price: number };
export type SeatMapProps = {
  /** One line per row, front first. A letter is a seat of that tier, a space is an aisle or a gap: "aaa aaaa aaa". */
  layout?: string[];
  /** The tiers by their letter: { a: { name: "Stalls", price: 48 } }. */
  tiers?: Record<string, SeatTier>;
  /** Seats already gone, by row letter and number: ["A4", "C7"]. */
  taken?: string[];
  /** Seats chosen, if you keep them yourself. */
  value?: string[];
  defaultValue?: string[];
  onChange?: (seats: string[], total: number) => void;
  /** The most seats one person may take. */
  max?: number;
  /** A name for each row, instead of A, B, C. */
  rowNames?: string[];
  /** What the seats face. */
  front?: string;
  /** What is being booked. */
  label?: string;
  /** Before or after a price: "$", " €". */
  prefix?: string;
  suffix?: string;
  /** Bend the rows around the front, as in a theatre. False for a train or a plane. */
  curve?: boolean;
  /** Sends each chosen seat in a form under this name. */
  name?: string;
  /** Width in characters, or "auto" to fill the container, up to 84. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 to --ascii-3 are the tiers in order. */
  palette?: string[];
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const SHEET: CSSProperties = { position: "relative", minWidth: 0, fontFamily: FONT, lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none" };
/** A place on the grid, in characters and rows. */
const at = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${x}ch`, top: `${y}em`, whiteSpace: "pre", ...more });
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
// A chair from above, drawn in quarter blocks at half size: two arms, a cushion and a back.
const CHAIR = { 3: "▌▄▄▄▄▐\n▙████▟", 2: "▌▄▄▐\n▙██▟", 1.5: "▌▄▐\n▙█▟" }, FULL = { 3: "██████\n██████", 2: "████\n████", 1.5: "███\n███" };
const INKS = ["var(--ascii-1, #2F81F7)", "var(--ascii-2, #2DA44E)", "var(--ascii-3, #BF8700)", "var(--ascii-4, #C2489B)"];
const FINE: CSSProperties = { display: "inline-block", fontSize: "0.5em", lineHeight: 1, height: "2em", verticalAlign: "top", clipPath: "inset(-0.4px -1px)", textShadow: "0.3px 0 currentColor, -0.3px 0 currentColor, 0 0.3px currentColor" };

/** A plan of a room to pick seats from. Chairs by price, taken ones greyed out, a running total, and arrow keys that walk the rows. */
export default function SeatMap({ layout = [], tiers = {}, taken = [], value, defaultValue = [], onChange, max = 8, rowNames, front = "Stage", label = "Choose your seats", prefix = "$", suffix = "", curve = true, name, width = "auto", palette, color, className }: SeatMapProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), plan = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(60), [own, setOwn] = useState(defaultValue), [over, setOver] = useState<string | null>(null), [last, setLast] = useState<string | null>(null), [note, setNote] = useState("");
  const W = Math.min(84, width === "auto" ? autoCols : Math.max(28, Math.round(width))), picked = value ?? own, kinds = Object.keys(tiers);

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const across = Math.max(1, ...layout.map((r) => r.length)), pitch = Math.max(2, Math.min(4, Math.floor((W - 5) / across))), size = pitch > 3 ? 3 : pitch > 2 ? 2 : 1.5, span = across * pitch - (pitch - size), left = Math.max(3, Math.floor((W - span) / 2));
  // Rows bend away from the middle, a little less the further back they are.
  const bend = (x: number, y: number) => (curve && across > 6 ? (((x + size / 2 - span / 2) / (span / 2)) ** 2) * Math.max(0.6, 1.6 - y * 0.12) : 0), low = curve && across > 6 ? 1.6 : 0, tall = 1.75;
  const seats = layout.flatMap((line, y) => {
    let n = 0;
    const from = Math.floor((across - line.length) / 2);
    return [...line].flatMap((c, i) => {
      if (!tiers[c]) return [];
      const row = rowNames?.[y] ?? String.fromCharCode(65 + (y % 26)), id = `${row}${++n}`, x = (from + i) * pitch;
      return [{ id, row, n, c, y, x, top: 3 + y * tall + bend(x, y), gone: taken.includes(id) }];
    });
  });
  const byId = (id: string | null) => seats.find((s) => s.id === id), money = (v: number) => `${prefix}${v.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2 })}${suffix}`;
  const chosen = seats.filter((s) => picked.includes(s.id)), total = chosen.reduce((a, s) => a + tiers[s.c].price, 0), stop = byId(last) ?? chosen[0] ?? seats.find((s) => !s.gone);

  const pick = (id: string) => {
    const s = byId(id);
    setLast(id);
    if (!s) return;
    if (s.gone) return setNote(`${id} is taken`);
    const on = picked.includes(id);
    if (!on && picked.length >= max) return setNote(`${max} is the most you can take`);
    const next = on ? picked.filter((p) => p !== id) : [...picked, id];
    if (value === undefined) setOwn(next);
    setNote("");
    onChange?.(next, seats.filter((v) => next.includes(v.id)).reduce((a, v) => a + tiers[v.c].price, 0));
  };
  const key = (e: KeyboardEvent, id: string) => {
    const s = byId(id)!, row = seats.filter((v) => v.y === s.y), i = row.indexOf(s), near = (y: number) => seats.filter((v) => v.y === y).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
    const to = { ArrowLeft: row[i - 1], ArrowRight: row[i + 1], ArrowUp: near(s.y - 1), ArrowDown: near(s.y + 1), Home: row[0], End: row[row.length - 1] }[e.key];
    if (!/^(Arrow|Home|End)/.test(e.key)) return;
    e.preventDefault();
    if (!to) return;
    setLast(to.id);
    plan.current?.querySelector<HTMLElement>(`[data-seat="${to.id}"]`)?.focus();
  };

  const floor = 3 + layout.length * tall + low, at0 = byId(over), arc = Math.max(front.length + 8, Math.round(span * 0.62)), ax = left + Math.floor((span - arc) / 2), dash = arc - front.length - 4;
  const says = note || (at0 ? `${at0.id}  ${tiers[at0.c].name}  ${at0.gone ? "taken" : money(tiers[at0.c].price)}` : ""), ids = chosen.map((s) => s.id).join(" "), sum = money(total);
  // The tiers and what they cost, as many to a line as fit.
  const key1 = kinds.map((k) => `${tiers[k].name} ${money(tiers[k].price)}`);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {name ? chosen.map((s) => <input key={s.id} type="hidden" name={name} value={s.id} />) : null}
      <div ref={plan} onPointerLeave={() => setOver(null)} style={{ position: "relative", width: `${W}ch`, height: `${floor + 0.25}em`, marginTop: 4 }}>
        <pre aria-hidden="true" style={{ ...PRE, ...at(ax, 0) }}><span style={LINE}>{`╭${"─".repeat(Math.floor(dash / 2))}`}</span>{` ${front} `}<span style={LINE}>{`${"─".repeat(Math.ceil(dash / 2))}╮`}</span>{"\n"}<span style={LINE}>{`╯${" ".repeat(arc - 2)}╰`}</span></pre>
        {layout.map((_, y) => { const s = seats.find((v) => v.y === y); return s ? <span key={y} aria-hidden="true" style={at(left - 2 - (s.row.length - 1), 3 + y * tall + bend(0, y), over && at0?.y === y ? { fontWeight: 700 } : DIM)}>{s.row}</span> : null; })}
        {seats.map((s) => {
          const on = picked.includes(s.id) && !s.gone, hot = over === s.id && !s.gone, ink = INKS[kinds.indexOf(s.c) % INKS.length];
          return (
            <button
              key={s.id} type="button" data-seat={s.id} tabIndex={stop?.id === s.id ? 0 : -1} aria-pressed={on} aria-disabled={s.gone || undefined} aria-label={`Row ${s.row}, seat ${s.n}, ${tiers[s.c].name}, ${s.gone ? "taken" : money(tiers[s.c].price)}`}
              onClick={() => pick(s.id)} onKeyDown={(e) => key(e, s.id)} onPointerEnter={() => { setOver(s.id); setNote(""); }} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setOver(s.id); }} onBlur={() => setOver(null)}
              style={{ ...BUTTON, ...at(left + s.x, s.top), cursor: s.gone ? "not-allowed" : "pointer", color: s.gone ? "color-mix(in srgb, currentColor 40%, transparent)" : undefined, outlineOffset: 2 }}
            >
              <span aria-hidden="true" style={{ position: "absolute", inset: `-${(tall - 1) / 2}em -${(pitch - size) / 2}ch` }} />
              {s.gone ? <span style={{ display: "inline-block", width: `${size}ch`, textAlign: "center" }}>·</span> : <span style={{ ...FINE, color: on ? undefined : ink }}>{on || hot ? FULL[size] : CHAIR[size]}</span>}
              {on ? <span aria-hidden="true" style={{ position: "absolute", inset: 0, textAlign: "center", color: ink, fontWeight: 700 }}>✓</span> : null}
            </button>
          );
        })}
      </div>
      <div aria-hidden="true" style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "0.75em 3ch", width: `${W}ch`, paddingBlock: "1em", whiteSpace: "pre" }}>
        {kinds.map((k, i) => <span key={k}><span style={{ ...FINE, color: INKS[i % INKS.length] }}>{CHAIR[size]}</span>{` ${tiers[k].name}`}<span style={DIM}>{key1[i].slice(tiers[k].name.length)}</span></span>)}
        {seats.some((s) => s.gone) ? <span style={DIM}>· taken</span> : null}
      </div>
      <pre aria-hidden="true" style={PRE}><span style={LINE}>{"─".repeat(W)}</span></pre>
      <div aria-hidden="true" style={{ position: "relative", height: "2.5em", width: `${W}ch` }}>
        <span style={at(0, 0.75, chosen.length && !says ? { fontWeight: 700 } : DIM)}>{says || (chosen.length ? (ids.length > W - sum.length - 3 ? `${chosen.length} seats` : ids) : "Nothing chosen yet")}</span>
        {chosen.length ? <span style={at(W - sum.length, 0.75, { fontWeight: 700 })}>{sum}</span> : null}
      </div>
      <span role="status" style={HIDE}>{note || (chosen.length ? `${chosen.length} chosen: ${ids}. Total ${sum}` : "")}</span>
    </div>
  );
}
