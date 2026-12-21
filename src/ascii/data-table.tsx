"use client";
// AsciiUI · Data table · https://asciiui.site/components/data-table
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type TableValue = string | number | boolean | null | undefined;
export type TableRow = Record<string, TableValue>;

export type TableColumn = {
  /** Which field of the row it shows. */
  key: string;
  label?: string;
  /** How to write the value. "bar" draws a number as a bar beside it; "status" puts a coloured mark before a word. */
  type?: "text" | "number" | "money" | "percent" | "date" | "bar" | "status";
  /** The currency of a "money" column. */
  currency?: string;
  /** Decimals for numbers. */
  decimals?: number;
  /** What each word of a "status" column means: { Paid: "good", Overdue: "bad" }. */
  tones?: Record<string, "good" | "warn" | "bad" | "idle">;
  /** false takes its header out of sorting. */
  sort?: boolean;
};

export type DataTableProps = {
  columns?: TableColumn[];
  rows?: TableRow[];
  /** The field that names each row and stays the same, like an id. */
  rowKey?: string;
  title?: string;
  /** The column it starts sorted by; a minus in front sorts from the top down: "-amount". */
  defaultSort?: string;
  /** The same, if you keep it yourself. */
  sort?: string;
  onSortChange?: (sort: string) => void;
  /** Rows to a page. */
  pageSize?: number;
  /** A field to filter the rows by any of their words. */
  filter?: boolean;
  /** Boxes to tick rows with, and what is ticked. */
  selectable?: boolean;
  onSelect?: (keys: string[]) => void;
  /** Said when there are no rows. */
  empty?: string;
  locale?: string;
  /** Width in characters, or "auto" to fill the container. Too narrow for the columns, each row takes two lines. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 marks the sorted column and the bars, --ascii-2 to --ascii-4 are good, warn and bad. */
  palette?: string[];
  /** Speed of the rows sliding to their new places: 2 is twice as fast. */
  speed?: number;
  /** Sort at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const FAINT: CSSProperties = { color: "color-mix(in srgb, currentColor 26%, transparent)" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const TONES = { good: "var(--ascii-2, #2DA44E)", warn: "var(--ascii-3, #BF8700)", bad: "var(--ascii-4, #CF222E)", idle: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
const MARKS = { good: "●", warn: "◐", bad: "▲", idle: "○" }, EIGHTHS = " ▏▎▍▌▋▊▉█", BAR = 8;
const cut = (s: string, n: number) => (s.length > n ? (n > 0 ? s.slice(0, n - 1) + "…" : "") : s);
const blank = (v: TableValue) => v === null || v === undefined || v === "";

/** A table people can work with: press a header to sort and watch the rows slide to their places, filter, tick and page. */
export default function DataTable({ columns = [], rows = [], rowKey = "id", title = "Table", defaultSort = "", sort, onSortChange, pageSize = 8, filter = false, selectable = false, onSelect, empty = "Nothing here yet", locale = "en-US", width = "auto", palette, speed = 1, paused = false, color, className }: DataTableProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), body = useRef<HTMLDivElement>(null), places = useRef(new Map<string, number>());
  const [autoCols, setAutoCols] = useState(64), [own, setOwn] = useState(defaultSort), [find, setFind] = useState(""), [page, setPage] = useState(0), [ticked, setTicked] = useState<string[]>([]);
  const W = width === "auto" ? autoCols : Math.max(30, Math.round(width)), n = W - 2, by = sort ?? own, down = by.startsWith("-"), field = by.replace(/^-/, "");

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(30, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const numeric = (c: TableColumn) => c.type === "number" || c.type === "money" || c.type === "percent" || c.type === "bar";
  const most = Object.fromEntries(columns.filter((c) => c.type === "bar").map((c) => [c.key, Math.max(1e-9, ...rows.map((r) => Number(r[c.key]) || 0))]));
  const write = (c: TableColumn, v: TableValue) => {
    if (blank(v)) return "–";
    if (numeric(c) && Number.isFinite(Number(v))) {
      const d = c.decimals ?? (c.type === "money" ? (rows.every((r) => Number.isInteger(Number(r[c.key] ?? 0))) ? 0 : 2) : 0);
      return new Intl.NumberFormat(locale, { minimumFractionDigits: d, maximumFractionDigits: c.decimals ?? (c.type === "money" ? 2 : c.type === "percent" ? 1 : 2), ...(c.type === "money" ? { style: "currency", currency: c.currency ?? "USD" } : c.type === "percent" ? { style: "percent" } : null) }).format(Number(v)).replace(/\s/g, " ");
    }
    if (c.type === "date") { const t = Date.parse(String(v).length === 10 ? `${v}T00:00:00Z` : String(v)); return Number.isFinite(t) ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(t) : String(v); }
    return v === true ? "Yes" : v === false ? "No" : String(v);
  };
  const keyOf = (r: TableRow, i: number) => String(r[rowKey] ?? i);

  const words = find.trim().toLowerCase().split(/\s+/).filter(Boolean), col = columns.find((c) => c.key === field);
  const kept = rows.map((r, i) => ({ r, k: keyOf(r, i) })).filter(({ r }) => { const all = columns.map((c) => write(c, r[c.key])).join(" ").toLowerCase(); return words.every((w) => all.includes(w)); });
  // Blank values go last whichever way it is sorted.
  if (col) kept.sort((a, b) => {
    const x = a.r[col.key], y = b.r[col.key];
    if (blank(x) || blank(y)) return (blank(x) ? 1 : 0) - (blank(y) ? 1 : 0);
    const d = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), locale, { numeric: true });
    return down ? -d : d;
  });
  const pages = Math.max(1, Math.ceil(kept.length / Math.max(1, pageSize))), at = Math.min(page, pages - 1), view = kept.slice(at * pageSize, (at + 1) * pageSize);

  // Each column is as wide as its widest value; what is left over goes to the first one.
  const extra = (c: TableColumn) => (c.type === "bar" ? BAR + 1 : c.type === "status" ? 2 : 0);
  const need = columns.map((c) => Math.max((c.label ?? c.key).length + 2, ...rows.map((r) => write(c, r[c.key]).length + extra(c)))), pick = selectable ? 4 : 0, gaps = Math.max(0, columns.length - 1) * 2;
  const least = need.reduce((a, b, i) => a + (i ? b : Math.min(b, 14)), 0) + gaps + pick + 4, tight = least > W, size = need.map((w, i) => (i ? w : Math.max(6, n - 2 - pick - gaps - need.slice(1).reduce((a, b) => a + b, 0)))), tall = tight ? 3 : 2;

  // After a sort, rows that were already in view slide from where they stood, a whole row at a time.
  const order = view.map((v) => v.k).join("\n");
  useLayoutEffect(() => {
    const before = places.current, keys = order ? order.split("\n") : [];
    places.current = new Map(keys.map((k, i) => [k, i]));
    if (!before.size || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const runs = keys.flatMap((k, i) => {
      const el = body.current?.children[i] as HTMLElement | undefined, was = before.get(k);
      if (!el || was === i) return [];
      const far = Math.abs((was ?? i) - i);
      return [el.animate(was === undefined ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: `translateY(${(was - i) * tall}em)` }, { transform: "none" }], { duration: (was === undefined ? 260 : 240 + far * 30) / Math.max(0.1, speed), easing: was === undefined ? "steps(4, end)" : "cubic-bezier(0.2, 0.8, 0.2, 1)" })];
    });
    return () => runs.forEach((a) => a.cancel());
  }, [order, tall, paused, speed]);

  const turn = (c: TableColumn) => { const next = field !== c.key ? (numeric(c) || c.type === "date" ? `-${c.key}` : c.key) : down ? c.key : `-${c.key}`; setOwn(next); setPage(0); onSortChange?.(next); };
  const tick = (keys: string[]) => { setTicked(keys); onSelect?.(keys); };
  const cell = (c: TableColumn, r: TableRow, w: number, loose = false): ReactNode => {
    const v = r[c.key], s = write(c, v);
    if (c.type === "status" && !blank(v)) { const tone = c.tones?.[String(v)] ?? "idle", t = cut(s, w - 2); return <><span aria-hidden="true" style={{ color: TONES[tone] }}>{MARKS[tone]}</span>{" "}{t}{loose ? "" : " ".repeat(Math.max(0, w - 2 - t.length))}</>; }
    if (c.type === "bar" && !blank(v) && !loose) {
      const e = Math.max(0, Math.round((Number(v) / most[c.key]) * BAR * 8)), full = Math.floor(e / 8), bar = "█".repeat(full) + (e % 8 ? EIGHTHS[e % 8] : "");
      return <><span aria-hidden="true"><span style={HOT}>{bar}</span><span style={FAINT}>{"·".repeat(BAR - bar.length)}</span></span>{s.padStart(w - BAR)}</>;
    }
    const t = cut(s, w);
    return <span style={blank(v) ? DIM : undefined}>{loose ? t : numeric(c) ? t.padStart(w) : t.padEnd(w)}</span>;
  };
  const header = (c: TableColumn, w: number, bare = false) => {
    const on = field === c.key, name = cut(c.label ?? c.key, w - 2), arrow = on ? (down ? "▼" : "▲") : " ", text = bare ? name : numeric(c) ? `${arrow} ${name}`.padStart(w) : `${name} ${arrow}`.padEnd(w);
    return c.sort === false ? <span style={DIM}>{numeric(c) ? name.padStart(w) : name.padEnd(w)}</span> : (
      <button type="button" aria-label={`Sort by ${c.label ?? c.key}`} onClick={() => turn(c)} style={{ ...BUTTON, ...(on ? { fontWeight: 700 } : DIM) }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.6em -0.5ch" }} />{on ? text.split(arrow).flatMap((s, i) => (i ? [<span key={i} style={HOT}>{arrow}</span>, s] : [s])) : text}</button>
    );
  };
  const check = (on: boolean, name: string, press: () => void, some = false) => <><button type="button" role="checkbox" aria-checked={some ? "mixed" : on} aria-label={name} onClick={press} style={BUTTON}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.5em -0.5ch" }} /><span style={DIM}>[</span><span style={HOT}>{on ? "■" : some ? "─" : " "}</span><span style={DIM}>]</span></button>{" "}</>;
  const side = <span aria-hidden="true" style={LINE}>│</span>, space = <span aria-hidden="true">{side}{" ".repeat(n)}{side}</span>;
  const rule = (a: string, b: string) => <span aria-hidden="true"><span style={LINE}>{a + "─".repeat(n) + b}</span>{"\n"}</span>;
  const some = kept.filter((v) => ticked.includes(v.k)).length, total = find ? `${kept.length} of ${rows.length}` : `${rows.length}`, head = cut(title, n - total.length - 8);
  const left = some ? `${some} ticked` : kept.length ? `${at * pageSize + 1}–${at * pageSize + view.length} of ${kept.length}` : "0", pager = pages > 1 ? `${at + 1} / ${pages}` : "";
  const aria = (c: TableColumn) => (field === c.key ? (down ? "descending" as const : "ascending" as const) : undefined), all = columns[0];
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, fontFamily: FONT, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <pre aria-hidden="true" style={{ ...PRE, paddingTop: 4 }}><span style={LINE}>╭─ </span><span style={{ fontWeight: 700 }}>{head}</span><span style={LINE}>{` ${"─".repeat(Math.max(0, n - head.length - total.length - 6))} `}</span><span style={DIM}>{total}</span><span style={LINE}>{" ─╮"}</span></pre>
      {filter ? (
        <div style={{ position: "relative" }}>
          <pre aria-hidden="true" style={PRE}>{side}{"  "}<span style={{ position: "relative", top: "0.5em" }}><span style={HOT}>›</span>{" "}<span style={DIM}>{(find ? "" : "Filter").padEnd(n - 4)}</span></span>{side}{"\n"}{space}{"\n"}{rule("├", "┤")}</pre>
          <input type="search" aria-label={`Filter ${title}`} value={find} onChange={(e) => { setFind(e.target.value); setPage(0); }} style={{ all: "unset", position: "absolute", boxSizing: "border-box", left: "5ch", top: 0, width: `${n - 6}ch`, height: "2em", lineHeight: 1, font: "inherit", whiteSpace: "pre", caretColor: "var(--ascii-1, #2F81F7)", outlineOffset: 0 }} onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) e.currentTarget.style.outline = "1px solid color-mix(in srgb, currentColor 40%, transparent)"; }} onBlur={(e) => { e.currentTarget.style.outline = "none"; }} />
        </div>
      ) : null}
      <div role="table" aria-label={title} aria-rowcount={kept.length + 1}>
        <pre role="rowgroup" style={PRE}>
          {space}{"\n"}
          <span role="row">
            {side}{" "}
            {selectable ? <span role="columnheader">{check(kept.length > 0 && some === kept.length, "Tick every row", () => tick(some === kept.length ? [] : kept.map((v) => v.k)), some > 0 && some < kept.length)}</span> : null}
            {tight && all ? (() => {
              // Two lines a row: every column still has its button, as many as fit.
              let used = 0;
              const fits = columns.filter((c) => { const w = (c.label ?? c.key).length + (field === c.key ? 4 : 2); if (used + w > n - 1 - pick) return false; used += w; return true; });
              return <>{fits.map((c) => <span key={c.key} role="columnheader" aria-sort={aria(c)}>{header({ ...c, type: "text" }, (c.label ?? c.key).length + 2, field !== c.key)}{"  "}</span>)}{" ".repeat(Math.max(0, n - 2 - pick - used))}</>;
            })() : columns.map((c, i) => <span key={c.key} role="columnheader" aria-sort={aria(c)}>{i ? "  " : ""}{header(c, size[i])}</span>)}
            <span style={{ position: "absolute", left: `${W - 1}ch` }}>{side}</span>{"\n"}
          </span>
          {rule("├", "┤")}
        </pre>
        <div ref={body} role="rowgroup" style={{ position: "relative", overflow: "hidden" }}>
          {view.map(({ r, k }) => {
            const on = ticked.includes(k), tickbox = selectable ? <span role="cell">{check(on, `Tick ${all ? write(all, r[all.key]) : k}`, () => tick(on ? ticked.filter((x) => x !== k) : [...ticked, k]))}</span> : null;
            const last = columns.findLast((c) => numeric(c)) ?? columns.at(-1), rest = columns.filter((c) => c !== all && c !== last), fig = last ? write(last, r[last.key]) : "";
            const lower: TableColumn[] = [];
            let used = 0;
            for (const c of rest) { const w = write(c, r[c.key]).length + (c.type === "status" ? 2 : 0) + (lower.length ? 3 : 0); if (used + w <= n - 2 - pick) { lower.push(c); used += w; } }
            return (
              <pre key={k} role="row" style={{ ...PRE, position: "relative", height: `${tall}em` }}>
                <span aria-hidden="true" style={{ position: "absolute", left: "1ch", top: 0, width: `${n}ch`, height: `${tall}em`, background: on ? "color-mix(in srgb, var(--ascii-1, #2F81F7) 18%, transparent)" : undefined }} />
                {/* Half a row of space above and below the words, with the frame running through. */}
                <span aria-hidden="true">{Array.from({ length: tall }, (_, y) => <span key={y} style={{ position: "absolute", inset: `${y}em auto auto 0` }}>{side}{" ".repeat(n)}{side}</span>)}</span>
                <span style={{ position: "relative", display: "block", top: "0.5em", left: 0 }}>
                  {"  "}{tickbox}
                  {tight && all && last ? (
                    <>
                      <span role="cell" style={{ fontWeight: 700 }}>{cut(write(all, r[all.key]), n - 3 - pick - fig.length).padEnd(n - 2 - pick - fig.length)}</span><span role="cell">{last === all ? " ".repeat(fig.length) : fig}</span>{"\n"}
                      {"  "}{" ".repeat(pick)}<span style={DIM}>{lower.map((c, i) => <span key={c.key} role="cell">{i ? " · " : ""}{cell(c, r, 99, true)}</span>)}</span>
                    </>
                  ) : columns.map((c, i) => <span key={c.key} role="cell">{i ? "  " : ""}{cell(c, r, size[i])}</span>)}
                </span>
              </pre>
            );
          })}
        </div>
        {view.length ? null : <pre style={PRE}>{side}<span style={DIM}>{cut(`  ${rows.length ? `No row has “${find.trim()}”` : empty}`, n).padEnd(n)}</span>{side}</pre>}
        {/* The last page keeps the height of the others. */}
        {pages > 1 && view.length < pageSize ? <pre aria-hidden="true" style={PRE}>{Array.from({ length: (pageSize - view.length) * tall }, (_, y) => <span key={y}>{space}{"\n"}</span>)}</pre> : null}
      </div>
      <pre style={{ ...PRE, paddingBottom: 4 }}>
        {rule("├", "┤")}
        {side}{"  "}<span role="status" style={some ? undefined : DIM}>{left}</span>{" ".repeat(Math.max(1, n - 4 - left.length - (pager ? pager.length + 8 : 0)))}
        {pager ? <>{[-1, 1].map((d) => { const off = at + d < 0 || at + d >= pages; return <span key={d}>{d > 0 ? <span aria-hidden="true">{pager}</span> : null}<button type="button" aria-label={d < 0 ? "Page before" : "Next page"} aria-disabled={off || undefined} onClick={() => { if (!off) setPage(at + d); }} style={{ ...BUTTON, ...(off ? FAINT : undefined), cursor: off ? "default" : "pointer" }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.7em -0.5ch" }} />{d < 0 ? "‹   " : "   ›"}</button></span>; })}</> : null}
        {"  "}{side}{"\n"}
        <span aria-hidden="true" style={LINE}>{`╰${"─".repeat(n)}╯`}</span>
      </pre>
      <span role="status" style={HIDE}>{field ? `Sorted by ${col?.label ?? field}, ${down ? "highest first" : "lowest first"}` : ""}</span>
    </div>
  );
}
