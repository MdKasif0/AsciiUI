"use client";
// AsciiUI · Event calendar · https://asciiui.site/components/event-calendar
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type CalendarEvent = {
  id: string;
  title: string;
  /** The day it is on, or starts: "2026-01-15". */
  start: string;
  /** Its last day, when it goes on for more than one. */
  end?: string;
  /** "09:30", for one with an hour. */
  time?: string;
  /** Where, or who with. Shown in the list. */
  note?: string;
  /** Which colour: 1 to 5. Things of a kind should share one. */
  hue?: number;
};
export type EventCalendarProps = {
  events?: CalendarEvent[];
  /** The month shown, "2026-01", if you keep it yourself. */
  month?: string;
  defaultMonth?: string;
  onMonthChange?: (month: string) => void;
  /** The day looked at: "2026-01-15". */
  selected?: string;
  defaultSelected?: string;
  onSelect?: (day: string) => void;
  /** An event in the list was pressed. */
  onOpen?: (event: CalendarEvent) => void;
  /** Today, as the visitor counts it. Read from their clock if you leave it out. */
  today?: string;
  /** The first day of a week: 0 is Sunday, 1 is Monday. */
  weekStart?: number;
  /** Width in characters, or "auto" to fill the container, up to 113. Under 64 the days show dots, and the list below names them. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4, used by hues 1 to 4. */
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
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const HUES = ["var(--ascii-1, #2F81F7)", "var(--ascii-2, #2DA44E)", "var(--ascii-3, #BF8700)", "var(--ascii-4, #CF222E)", "#8E63CE"], DAY = 86_400_000, NONE: CalendarEvent[] = [], LANES = 3;
const ms = (d: string) => Date.parse(`${d.slice(0, 10)}T00:00:00Z`), iso = (t: number) => new Date(t).toISOString().slice(0, 10), hue = (e: CalendarEvent) => HUES[((e.hue ?? 1) - 1 + 5) % 5];
const last = (e: CalendarEvent) => Math.max(ms(e.start), e.end ? ms(e.end) : 0);

/** A month of events. What lasts several days runs through them as one bar, a full day says how many more there are, and the day you choose is written out below. */
export default function EventCalendar({ events = NONE, month, defaultMonth, onMonthChange, selected, defaultSelected, onSelect, onOpen, today, weekStart = 1, width = "auto", palette, color, className }: EventCalendarProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), grid = useRef<HTMLDivElement>(null), follow = useRef(false);
  const [autoCols, setAutoCols] = useState(92), [clock, setClock] = useState<string | null>(null), [ownMonth, setOwnMonth] = useState(defaultMonth), [ownDay, setOwnDay] = useState(defaultSelected), [over, setOver] = useState<string | null>(null);
  const W = Math.min(113, width === "auto" ? autoCols : Math.max(30, Math.round(width))), wide = W >= 64, cw = wide ? Math.floor((W - 1) / 7) : W / 7, G = wide ? cw * 7 + 1 : W;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(30, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  useEffect(() => { if (today) return; const t = setTimeout(() => { const d = new Date(); setClock(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`); }, 0); return () => clearTimeout(t); }, [today]);

  const now = today ?? clock, shown = (month ?? ownMonth ?? now ?? events[0]?.start ?? "2026-01-01").slice(0, 7), day = selected ?? ownDay ?? (now?.startsWith(shown) ? now : `${shown}-01`), first = ms(`${shown}-01`), [yy, mm] = shown.split("-").map(Number), count = new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const from = first - ((new Date(first).getUTCDay() - weekStart + 7) % 7) * DAY, weeks = Math.ceil(((first - from) / DAY + count) / 7);
  const order = useMemo(() => [...events].sort((a, b) => ms(a.start) - ms(b.start) || last(b) - last(a) || (a.time ?? "").localeCompare(b.time ?? "")), [events]);
  const on = (t: number) => order.filter((e) => ms(e.start) <= t && last(e) >= t);

  // Each week lays its events in lanes, longest first. A day with more than fit keeps its last lane to say how many.
  const rows = Array.from({ length: weeks }, (_, w) => {
    const a = from + w * 7 * DAY, b = a + 6 * DAY, used: boolean[][] = [], bars = order.filter((e) => ms(e.start) <= b && last(e) >= a).map((e) => {
      const x0 = Math.max(0, (ms(e.start) - a) / DAY), x1 = Math.min(6, (last(e) - a) / DAY);
      let lane = 0;
      while (used[lane]?.slice(x0, x1 + 1).some(Boolean)) lane++;
      used[lane] ??= Array(7).fill(false);
      for (let x = x0; x <= x1; x++) used[lane][x] = true;
      return { e, x0, x1, lane, starts: ms(e.start) >= a, ends: last(e) <= b };
    });
    const deep = Array.from({ length: 7 }, (_, x) => bars.some((v) => v.lane >= LANES && v.x0 <= x && v.x1 >= x)), seen = bars.filter((v) => v.lane < LANES - 1 || (v.lane === LANES - 1 && !deep.slice(v.x0, v.x1 + 1).some(Boolean)));
    return { a, seen, more: Array.from({ length: 7 }, (_, x) => bars.filter((v) => !seen.includes(v) && v.x0 <= x && v.x1 >= x).length) };
  });

  const turn = (m: string) => { if (month === undefined) setOwnMonth(m); onMonthChange?.(m); };
  const choose = (d: string) => { if (selected === undefined) setOwnDay(d); if (d.slice(0, 7) !== shown) turn(d.slice(0, 7)); if (d !== day) onSelect?.(d); };
  const move = (by: number) => { const d = new Date(Date.UTC(yy, mm - 1 + by, 1)), size = new Date(Date.UTC(yy, mm + by, 0)).getUTCDate(); return iso(d.getTime() + (Math.min(size, +day.slice(8, 10)) - 1) * DAY); };
  const key = (e: KeyboardEvent) => {
    const t = ms(day), wd = (new Date(t).getUTCDay() - weekStart + 7) % 7, to = { ArrowLeft: t - DAY, ArrowRight: t + DAY, ArrowUp: t - 7 * DAY, ArrowDown: t + 7 * DAY, Home: t - wd * DAY, End: t + (6 - wd) * DAY }[e.key], d = to !== undefined ? iso(to) : e.key === "PageUp" ? move(-1) : e.key === "PageDown" ? move(1) : null;
    if (!d) return;
    e.preventDefault();
    follow.current = true;
    choose(d);
  };
  useEffect(() => { if (!follow.current) return; follow.current = false; grid.current?.querySelector<HTMLElement>(`[data-day="${day}"]`)?.focus(); }, [day, shown]);

  const RH = wide ? 1 + 1 + LANES : 2.75, top = wide ? 4 : 3.75, foot = top + weeks * RH + (wide ? 1 : 0.25), list = on(ms(day)), chosen = new Date(ms(day)), title = `${MONTHS[mm - 1]} ${yy}`, inMonth = events.filter((e) => ms(e.start) < first + count * DAY && last(e) >= first).length;
  // The lines of the grid are left out where a bar runs across them.
  const lines = wide ? rows.flatMap((r, w) => [w ? `├${Array(7).fill("─".repeat(cw - 1)).join("┼")}┤` : `╭${Array(7).fill("─".repeat(cw - 1)).join("┬")}╮`, ...Array.from({ length: RH - 1 }, (_, k) => Array.from({ length: 8 }, (_, x) => { const cross = r.seen.some((v) => v.lane === k - 1 && (v.x0 < x || (x === 0 && !v.starts && v.x0 === 0)) && (v.x1 >= x || (x === 7 && !v.ends))); return (cross ? " " : "│") + (x < 7 ? " ".repeat(cw - 1) : ""); }).join(""))]).concat(`╰${Array(7).fill("─".repeat(cw - 1)).join("┴")}╯`) : [];
  const nav = (x: number, text: string, name: string, go: () => void) => <button type="button" aria-label={name} onClick={go} style={{ ...BUTTON, ...at(x, 0) }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.8em -1ch" }} />{text}</button>;
  const back = now && !now.startsWith(shown);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label="Calendar" data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ position: "relative", width: `${G}ch`, height: `${foot + 2.75 + Math.max(1, list.length) * 1.75}em`, marginBlock: 4 }}>
        <span aria-live="polite" style={at(0, 0, { fontWeight: 700 })}>{title}</span>{wide ? <span style={at(title.length + 2, 0, DIM)}>{`${inMonth} ${inMonth === 1 ? "event" : "events"}`}</span> : null}
        {back ? nav(G - 14, "today", "Go to today", () => choose(now)) : null}{nav(G - 6, "‹", "The month before", () => choose(move(-1)))}{nav(G - 1, "›", "The month after", () => choose(move(1)))}
        {Array.from({ length: 7 }, (_, x) => <span key={x} aria-hidden="true" style={at(wide ? x * cw + 2 : (x + 0.5) * cw - 1, 2.25, DIM)}>{DAYS[(x + weekStart) % 7].slice(0, wide ? 3 : 2)}</span>)}
        {wide ? <pre aria-hidden="true" style={{ ...PRE, ...at(0, top - 0.5) }}>{lines.map((l, i) => <span key={i} style={{ ...LINE, display: "block" }}>{l}</span>)}</pre> : null}
        <div ref={grid} role="grid" aria-label={title} onKeyDown={key}>
          {rows.map((r, w) => (
            <div key={w} role="row">
              {Array.from({ length: 7 }, (_, x) => {
                const t = r.a + x * DAY, d = iso(t), n = new Date(t).getUTCDate(), here = d === day, out = !d.startsWith(shown), all = on(t), isNow = d === now;
                return (
                  <button
                    key={x} type="button" role="gridcell" data-day={d} aria-selected={here} aria-current={isNow ? "date" : undefined} tabIndex={here ? 0 : -1} aria-label={`${DAYS[new Date(t).getUTCDay()]} ${n} ${MONTHS[new Date(t).getUTCMonth()]}${all.length ? `: ${all.map((e) => e.title).join(", ")}` : ""}`} onClick={() => choose(d)}
                    style={{ ...BUTTON, ...at(wide ? x * cw + 0.5 : x * cw, top + w * RH), width: `${wide ? cw : cw}ch`, height: `${wide ? RH : RH - 0.25}em`, ...(here ? { background: "color-mix(in srgb, currentColor 13%, transparent)" } : null), outlineOffset: -1, borderRadius: wide ? 0 : 4 }}
                  >
                    <span aria-hidden="true" style={{ position: "absolute", ...(wide ? { left: "1ch", top: "0.5em" } : { left: 0, right: 0, top: "0.5em", textAlign: "center" }), opacity: out ? 0.6 : 1 }}><span style={isNow ? { background: "color-mix(in srgb, var(--ascii-1, #2F81F7) 82%, #000)", color: "#fff", fontWeight: 700, padding: "0 0.5ch", margin: "0 -0.5ch", borderRadius: 2 } : here ? { fontWeight: 700 } : undefined}>{n}</span></span>
                    {wide ? null : <span aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, top: "1.5em", textAlign: "center", opacity: out ? 0.4 : 1 }}>{all.slice(0, 3).map((e) => <span key={e.id} style={{ color: hue(e) }}>•</span>)}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
        {/* The bars lie over the days and let presses through. */}
        {wide ? <div aria-hidden="true" style={{ pointerEvents: "none" }}>{rows.flatMap((r, w) => r.more.map((n, x) => (n ? <span key={`m${w}${x}`} style={at(x * cw + 1.5, top + w * RH + RH - 1.5, iso(r.a + x * DAY) === day ? undefined : DIM)}>{`+${n} more`}</span> : null)))}{rows.flatMap((r, w) => r.seen.map(({ e, x0, x1, lane, starts, ends }) => {
          const x = x0 * cw + (starts ? 1 : 0.5), len = (x1 + 1) * cw + (ends ? 0 : 0.5) - x, room = Math.floor(len) - 1, text = starts && e.time && e.time.length + e.title.length < room ? `${e.time} ${e.title}` : e.title, lit = over === e.id, out = last(e) < first || ms(e.start) >= first + count * DAY;
          return <span key={`${w}${e.id}`} style={{ ...at(x, top + w * RH + 1.5 + lane), width: `${len}ch`, height: "1em", opacity: out ? 0.45 : 1, backgroundColor: `color-mix(in srgb, ${hue(e)} ${lit ? 55 : 30}%, transparent)`, backgroundClip: "padding-box", borderBottom: "1.5px solid transparent", boxSizing: "border-box" }}>{starts ? <span style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "0.4ch", background: hue(e) }} /> : null}<span style={{ position: "absolute", left: "1ch", top: "-0.1em" }}>{cut(text, room)}</span></span>;
        }))}</div> : null}
        <span style={at(0, foot + 0.5, { fontWeight: 700 })}>{`${DAYS[chosen.getUTCDay()]} ${chosen.getUTCDate()}`}<span style={{ ...DIM, fontWeight: 400 }}>{day === now ? "  today" : ""}</span></span>
        {list.length ? <div role="list">{list.map((e, i) => {
          const long = last(e) > ms(e.start), when = e.time ?? (long ? `to ${new Date(last(e)).getUTCDate()} ${MONTHS[new Date(last(e)).getUTCMonth()].slice(0, 3)}` : "all day"), room = G - 12, name = cut(e.title, room), note = e.note && room - name.length > 6 ? cut(e.note, room - name.length - 2) : "";
          const inner = <><span aria-hidden="true" style={{ position: "absolute", left: 0, top: "-0.1em", height: "1.3em", width: "0.5ch", background: hue(e) }} /><span style={{ ...DIM, position: "absolute", left: "2ch", top: 0 }}>{when}</span><span style={{ position: "absolute", left: "12ch", top: 0 }}>{name}<span style={DIM}>{note ? `  ${note}` : ""}</span></span></>, style: CSSProperties = { ...at(0, foot + 2.25 + i * 1.75), width: `${G}ch`, height: "1em" };
          return <div key={e.id} role="listitem" onPointerEnter={() => setOver(e.id)} onPointerLeave={() => setOver(null)}>{onOpen ? <button type="button" onClick={() => onOpen(e)} onFocus={() => setOver(e.id)} onBlur={() => setOver(null)} style={{ ...BUTTON, ...style }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.35em 0" }} />{inner}</button> : <span style={style}>{inner}</span>}</div>;
        })}</div> : <span style={at(0, foot + 2.25, DIM)}>Nothing on this day.</span>}
        <span role="status" style={HIDE}>{`${list.length} on ${chosen.getUTCDate()} ${MONTHS[chosen.getUTCMonth()]}`}</span>
      </div>
    </div>
  );
}
