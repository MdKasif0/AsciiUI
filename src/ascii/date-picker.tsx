"use client";
// AsciiUI · Date picker · https://asciiui.site/components/date-picker
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";

export type DateRange = { from?: string; to?: string };

export type DatePickerProps = {
  /** Pick a stretch of days, or one. */
  mode?: "range" | "single";
  /** The picked days as ISO dates, "2026-12-14", if you keep them yourself. In single mode only from is used. */
  value?: DateRange;
  /** What is picked at first. */
  defaultValue?: DateRange;
  onChange?: (value: DateRange) => void;
  /** The month it opens on: "2026-12". Default: the picked one, or this month. */
  month?: string;
  /** Today, underlined. Default: the visitor's own date. */
  today?: string;
  /** The first and last days that can be picked. */
  min?: string;
  max?: string;
  /** Days with a dot under them, and what is on: { "2026-12-18": "Office party" }. */
  marks?: Record<string, string>;
  /** 1 starts weeks on Monday, 0 on Sunday. */
  weekStart?: 0 | 1;
  /** The language of the month and weekday names. */
  locale?: string;
  /** Width in characters, or "auto" to fill the container, up to 46. */
  width?: number | "auto";
  /** What the calendar is for, for screen readers. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the line round the picked days, --ascii-3 the dots. */
  palette?: string[];
  /** How fast the line runs to a new day: 2 is twice as fast. */
  speed?: number;
  /** Move the line at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const MARK: CSSProperties = { color: "var(--ascii-3, #BF8700)" };
const DAY = 86_400_000;
// The line round the picked days, by which of its neighbours it joins: up 1, down 2, left 4, right 8.
const JOIN = [" ", " ", " ", "│", " ", "╯", "╮", "┤", " ", "╰", "╭", "├", "─", "┴", "┬", "┼"];

const at = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`), iso = (t: number) => new Date(t).toISOString().slice(0, 10);
const valid = (s?: string): s is string => !!s && Number.isFinite(at(s));
const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const noop = () => () => {};

/** A month you can pick days from with the mouse or the keyboard. One line is drawn round the whole stretch, stepping from week to week. */
export default function DatePicker({ mode = "range", value, defaultValue = {}, onChange, month, today, min, max, marks = {}, weekStart = 1, locale = "en-US", width = "auto", title = "Choose dates", palette, speed = 1, paused = false, color, className }: DatePickerProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), grid = useRef<HTMLSpanElement>(null), refocus = useRef(false);
  const [autoCols, setAutoCols] = useState(40);
  const [own, setOwn] = useState<DateRange>(defaultValue);
  const [start, setStart] = useState<string | null>(null), [over, setOver] = useState<string | null>(null), [shown, setShown] = useState<string | null>(null), [cursor, setCursor] = useState<string | null>(null);
  // The visitor's date is read after the page loads, so the server and the browser draw the same thing first.
  const clock = useSyncExternalStore(noop, localToday, () => "2000-01-01"), now = valid(today) ? today : clock;
  const picked = value ?? own, W = Math.min(46, width === "auto" ? autoCols : Math.max(32, Math.round(width)));
  const view = shown ?? month ?? (valid(picked.from) ? picked.from : now).slice(0, 7), first = at(`${view}-01`);
  const cw = Math.max(4, Math.min(6, Math.floor((W - 3) / 7))), gw = 7 * cw + 1, left = Math.floor((W - 2 - gw) / 2), right = W - 2 - gw - left;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(32, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const y = new Date(first).getUTCFullYear(), m = new Date(first).getUTCMonth(), days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const lead = (new Date(first).getUTCDay() - weekStart + 7) % 7, weeks = 6;
  const date = (w: number, c: number) => { const d = w * 7 + c - lead + 1; return d >= 1 && d <= days ? iso(first + (d - 1) * DAY) : null; };
  const inView = (d: string | null) => !!d && d.slice(0, 7) === view;
  const focus = inView(cursor) ? cursor! : inView(picked.from ?? null) ? picked.from! : inView(now) ? now : `${view}-01`;
  const off = (d: string) => (valid(min) && d < min) || (valid(max) && d > max);

  // After a key press the focus follows the cursor, into the next month if need be.
  useEffect(() => { if (refocus.current) { refocus.current = false; grid.current?.querySelector<HTMLElement>(`[data-day="${focus}"]`)?.focus(); } }, [focus, view]);

  // While choosing the second day, the line follows the pointer or the cursor.
  const draft = start !== null, other = draft ? over ?? start : null;
  const [a, b] = draft ? [start, other!].sort() : [picked.from, mode === "single" ? picked.from : picked.to ?? picked.from];
  const chosen = (d: string) => valid(a) && valid(b) && d >= a && d <= b;
  // The line runs to a new pair of days one day at a time; a pair far from the last one starts from its first day.
  const [line, setLine] = useState({ a: valid(a) ? at(a) : NaN, b: valid(b) ? at(b) : NaN }), ta = valid(a) ? at(a) : NaN, tb = valid(b) ? at(b) : NaN;
  useEffect(() => {
    const jump = paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!jump && last && now - last < 26 / Math.max(0.1, speed)) return;
      last = now;
      setLine((l) => {
        if (Object.is(l.a, ta) && Object.is(l.b, tb)) { cancelAnimationFrame(raf); return l; }
        if (jump || Number.isNaN(ta) || Number.isNaN(tb)) return { a: ta, b: tb };
        if (Number.isNaN(l.a) || l.b < ta || l.a > tb || Math.abs(l.a - ta) + Math.abs(l.b - tb) > 45 * DAY) return { a: ta, b: ta };
        return { a: l.a + Math.sign(ta - l.a) * DAY, b: l.b + Math.sign(tb - l.b) * DAY };
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ta, tb, paused, speed]);
  const inside = (w: number, c: number) => { const d = w < 0 || w >= weeks || c < 0 || c > 6 ? null : date(w, c), t = d ? at(d) : NaN; return t >= line.a && t <= line.b; };
  const pick = (d: string) => {
    if (off(d)) return;
    setCursor(d);
    const done = (r: DateRange) => { setStart(null); setOver(null); setOwn(r); onChange?.(r); };
    if (mode === "single") done({ from: d });
    else if (start === null) { setStart(d); setOver(d); }
    else { const [from, to] = [start, d].sort(); done({ from, to }); }
  };
  const turn = (k: number) => { const v = iso(Date.UTC(y, m + k, 1)).slice(0, 7); setShown(v); setCursor(null); };
  const move = (d: string) => { refocus.current = true; setCursor(d); setShown(d.slice(0, 7)); if (draft) setOver(d); };
  const key = (e: KeyboardEvent) => {
    const t = at(focus), col = (new Date(t).getUTCDay() - weekStart + 7) % 7, d = new Date(t).getUTCDate();
    const jump = (k: number) => iso(Date.UTC(y, m + k, Math.min(d, new Date(Date.UTC(y, m + k + 1, 0)).getUTCDate())));
    const to = { ArrowLeft: iso(t - DAY), ArrowRight: iso(t + DAY), ArrowUp: iso(t - 7 * DAY), ArrowDown: iso(t + 7 * DAY), Home: iso(t - col * DAY), End: iso(t + (6 - col) * DAY), PageUp: jump(e.shiftKey ? -12 : -1), PageDown: jump(e.shiftKey ? 12 : 1) }[e.key];
    if (to) { e.preventDefault(); move(to); } else if (e.key === "Escape" && draft) { e.preventDefault(); setStart(null); setOver(null); }
  };

  const fmt = (o: Intl.DateTimeFormatOptions, t: number) => new Intl.DateTimeFormat(locale, { timeZone: "UTC", ...o }).format(t);
  const heading = fmt({ month: "long", year: "numeric" }, first), full = (d: string) => fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }, at(d));
  const names = Array.from({ length: 7 }, (_, c) => fmt({ weekday: "short" }, Date.UTC(2024, 0, 7 + weekStart + c)));
  const side = <span aria-hidden="true" style={LINE}>│</span>, stroke = draft ? DIM : HOT;

  /** A row between weeks: the line round the picked days, and dots under marked days where no line runs. */
  const between = (r: number) => {
    const cells: [string, CSSProperties | undefined][] = [];
    for (let x = 0; x < gw; x++) {
      const c = Math.floor(x / cw), edge = x % cw === 0, has = (w: number, k: number) => inside(w, k);
      if (!edge) {
        const line = has(r - 1, c) !== has(r, c), d = date(r - 1, c), dot = d && marks[d] && x % cw === Math.floor((cw + 1) / 2);
        cells.push(dot ? ["•", MARK] : line ? ["─", stroke] : [" ", undefined]);
        continue;
      }
      const bits = (has(r - 1, c - 1) !== has(r - 1, c) ? 1 : 0) | (has(r, c - 1) !== has(r, c) ? 2 : 0) | (has(r - 1, c - 1) !== has(r, c - 1) ? 4 : 0) | (has(r - 1, c) !== has(r, c) ? 8 : 0);
      cells.push([bits ? JOIN[bits] : " ", stroke]);
    }
    return cells.map(([s, st], i) => <span key={i} style={st}>{s}</span>);
  };
  const count = valid(a) && valid(b) ? Math.round((at(b) - at(a)) / DAY) + 1 : 0, brief = (d: string) => fmt({ day: "numeric", month: "short" }, at(d));
  const note = draft ? (over === start ? "Now choose the last day" : `${brief(a!)} – ${brief(b!)} · ${count} days`) : !count ? (mode === "single" ? "Choose a day" : "Choose the first day") : mode === "single" ? full(a!) : `${brief(a!)} – ${brief(b!)} · ${count} ${count === 1 ? "day" : "days"}`;
  const foot = note.length > W - 6 ? note.slice(0, W - 7) + "…" : note, hl = Math.floor((W - 2 - heading.length) / 2);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const arrow = (k: number, name: string, glyph: string) => (
    <button type="button" aria-label={name} onClick={() => turn(k)} style={BUTTON}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.5em 0" }} />{glyph}</button>
  );

  return (
    <div ref={box} role="group" aria-label={title} className={className} style={{ position: "relative", isolation: "isolate", minWidth: 0, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <pre style={{ ...PRE, paddingBlock: 4 }}>
        <span aria-hidden="true"><span style={LINE}>{`╭${"─".repeat(W - 2)}╮`}</span>{"\n"}{side}{" ".repeat(W - 2)}{side}{"\n"}</span>
        {side}{" ".repeat(left)}{arrow(-1, "Previous month", "  <  ")}{" ".repeat(hl - left - 5)}<span aria-live="polite" style={{ fontWeight: 700 }}>{heading}</span>{" ".repeat(W - 2 - hl - heading.length - right - 5)}{arrow(1, "Next month", "  >  ")}{" ".repeat(right)}{side}{"\n"}
        <span aria-hidden="true">{side}{" ".repeat(W - 2)}{side}{"\n"}</span>
        <span ref={grid} role="grid" aria-label={heading} onKeyDown={key} onPointerLeave={() => { if (draft) setOver(start); }}>
          <span role="row">
            {side}{" ".repeat(left)}
            {names.map((s, c) => <span key={c} role="columnheader" aria-label={fmt({ weekday: "long" }, Date.UTC(2024, 0, 7 + weekStart + c))} style={DIM}>{s.slice(0, 2).padStart(Math.ceil((cw + 3) / 2)).padEnd(cw)}</span>)}
            {" ".repeat(right + 1)}{side}{"\n"}
          </span>
          {Array.from({ length: weeks }, (_, w) => (
            <span key={w} role="row">
              <span aria-hidden="true">{side}{" ".repeat(left)}{between(w)}{" ".repeat(right)}{side}{"\n"}</span>
              {side}{" ".repeat(left)}
              {Array.from({ length: 7 }, (_, c) => {
                const d = date(w, c), on = inside(w, c), edge = inside(w, c - 1) !== on;
                const bar = <span aria-hidden="true" style={stroke}>{edge ? "│" : " "}</span>;
                if (!d) return <span key={c} role="gridcell">{bar}{" ".repeat(cw - 1)}</span>;
                const end = on && (d === a || d === b), num = String(+d.slice(8)).padStart(Math.ceil((cw + 1) / 2)).padEnd(cw - 1);
                return (
                  <span key={c}>
                    {bar}
                    <button
                      type="button" role="gridcell" data-day={d} tabIndex={d === focus ? 0 : -1} aria-selected={chosen(d)} aria-current={d === now ? "date" : undefined} aria-disabled={off(d) || undefined}
                      aria-label={`${full(d)}${marks[d] ? `, ${marks[d]}` : ""}`} title={marks[d]}
                      onClick={() => pick(d)} onPointerEnter={() => { if (draft) setOver(d); }}
                      style={{ ...BUTTON, ...(off(d) ? { opacity: 0.4, cursor: "not-allowed", textDecoration: "line-through" } : null), fontWeight: end ? 700 : 400, outlineOffset: "0.35em" }}
                    >
                      <span aria-hidden="true" style={{ position: "absolute", inset: "-0.5em -0.5ch", background: on ? `color-mix(in srgb, var(--ascii-1, #2F81F7) ${end ? 34 : 16}%, transparent)` : undefined, zIndex: -1 }} />
                      {d === now ? <>{num.match(/^ */)![0]}<span style={{ textDecoration: "underline", textUnderlineOffset: "0.2em" }}>{num.trim()}</span>{num.match(/ *$/)![0]}</> : num}
                    </button>
                  </span>
                );
              })}
              <span aria-hidden="true"><span style={stroke}>{inside(w, 6) ? "│" : " "}</span>{" ".repeat(right)}{side}{"\n"}</span>
            </span>
          ))}
        </span>
        <span aria-hidden="true">{side}{" ".repeat(left)}{between(weeks)}{" ".repeat(right)}{side}{"\n"}<span style={LINE}>{`├${"─".repeat(W - 2)}┤`}</span>{"\n"}</span>
        {side}{"  "}<span role="status">{foot}</span>{" ".repeat(Math.max(0, W - 4 - foot.length))}{side}{"\n"}
        <span aria-hidden="true" style={LINE}>{`╰${"─".repeat(W - 2)}╯`}</span>
      </pre>
    </div>
  );
}
