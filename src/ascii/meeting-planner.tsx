"use client";
// AsciiUI · Meeting planner · https://asciiui.site/components/meeting-planner
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type MeetingPlace = {
  /** A city, or a person. */
  name: string;
  /** Its time zone: "Europe/Lisbon". Summer time is taken care of. */
  zone: string;
  /** When the working day starts and ends, in hours. 9 to 17 if you leave it out. */
  work?: [from: number, to: number];
};
export type MeetingPlannerProps = {
  /** Who meets. The first one's day is the one that is laid out. */
  places?: MeetingPlace[];
  /** The day, as the first place counts it: "2026-01-15". */
  date?: string;
  /** When it starts, in hours of that day (14.5 is half past two), if you keep it yourself. */
  value?: number;
  /** Where it starts at first. The best time of the day if you leave it out. */
  defaultValue?: number;
  /** The hour chosen, and the moment it is. */
  onChange?: (hour: number, start: Date) => void;
  /** How long it takes, in hours. */
  duration?: number;
  label?: string;
  /** Write 3 PM and not 15:00. */
  twelve?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 78. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the meeting, --ascii-2 the hours that suit everyone. */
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
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const GOOD: CSSProperties = { color: "var(--ascii-2, #2DA44E)" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const BLOCK: CSSProperties = { display: "inline-block", height: "1em", verticalAlign: "top", clipPath: "inset(-0.4px -1px)" };
// How a day looks: asleep, awake but off, at work.
const DAY = ["·", "░", "█"], SAY = ["asleep", "off work", "at work"];
const TINT: CSSProperties[] = [{ color: "color-mix(in srgb, currentColor 40%, transparent)" }, { color: "color-mix(in srgb, currentColor 55%, transparent)" }, { color: "color-mix(in srgb, currentColor 34%, transparent)", textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor" }];
const HOUR = 3_600_000, NOBODY: MeetingPlace[] = [];

/** The minutes a zone is ahead of UTC at a moment, read from the browser's own time zone data. */
function ahead(zone: string, at: number) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(at).map((v) => [v.type, +v.value]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - at) / 60_000);
}

/** A day laid out for people far apart. Each place has its own hours under one shared cursor, and the row at the foot shows when everyone is at work. */
export default function MeetingPlanner({ places = NOBODY, date = "2026-01-15", value, defaultValue, onChange, duration = 1, label = "Find a time", twelve = false, width = "auto", palette, color, className }: MeetingPlannerProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), strip = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(54), [own, setOwn] = useState<number | null>(defaultValue ?? null), [held, setHeld] = useState(false), [over, setOver] = useState<number | null>(null);
  const W = Math.min(78, width === "auto" ? autoCols : Math.max(28, Math.round(width))), D = W, cw = D / 24, long = Math.max(0.5, Math.min(12, duration));

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Midnight in the first place, then every half hour from there in every place.
  const day = useMemo(() => {
    const noon = Date.parse(`${date}T12:00:00Z`), home = places[0]?.zone ?? "UTC", start = Date.parse(`${date}T00:00:00Z`) - ahead(home, noon) * 60_000, zero = start + (ahead(home, noon) - ahead(home, start)) * 60_000;
    const rows = places.map((p) => {
      const [from, to] = p.work ?? [9, 17];
      return Array.from({ length: 72 }, (_, i) => {
        const at = zero + (i * HOUR) / 2, t = new Date(at + ahead(p.zone, at) * 60_000), h = t.getUTCHours() + t.getUTCMinutes() / 60, week = t.getUTCDay();
        return { h, t, mood: week === 0 || week === 6 ? (h >= 7 && h < 23 ? 1 : 0) : h >= from && h < to ? 2 : h >= 7 && h < 23 ? 1 : 0 };
      });
    });
    return { zero, rows };
  }, [places, date]);

  /** How well a start suits everyone: the worst half hour of each place, added up. */
  const suits = (hour: number) => day.rows.map((r) => { let m = 2; for (let i = 0; i < long * 2; i++) m = Math.min(m, r[hour * 2 + i]?.mood ?? 0); return m; });
  const score = (hour: number) => { const s = suits(hour); return s.reduce((a, m) => a + (m === 2 ? 4 : m === 1 ? 1 : -6), 0) - Math.abs(hour + long / 2 - 13) * 0.01; };
  const starts = Array.from({ length: Math.floor((24 - long) * 2) + 1 }, (_, i) => i / 2), best = starts.reduce((a, h) => (score(h) > score(a) ? h : a), starts[0]);
  const at0 = Math.max(0, Math.min(24 - long, value ?? own ?? best)), now = suits(at0), working = now.filter((m) => m === 2).length;

  const set = (h: number) => { const next = Math.max(0, Math.min(24 - long, Math.round(h * 2) / 2)); if (next === at0) return; if (value === undefined) setOwn(next); onChange?.(next, new Date(day.zero + next * HOUR)); };
  const hourAt = (e: PointerEvent) => { const r = strip.current!.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 24; };
  const key = (e: KeyboardEvent) => { const to = { ArrowLeft: at0 - 0.5, ArrowDown: at0 - 0.5, ArrowRight: at0 + 0.5, ArrowUp: at0 + 0.5, PageDown: at0 - 3, PageUp: at0 + 3, Home: 0, End: 24 }[e.key]; if (to === undefined) return; e.preventDefault(); set(to); };

  const clock = (h: number) => { const v = ((h % 24) + 24) % 24, H = Math.floor(v), m = Math.round((v - H) * 60); return twelve ? `${H % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${H < 12 ? "AM" : "PM"}` : `${String(H).padStart(2, "0")}:${String(m).padStart(2, "0")}`; };
  const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], span = (r: (typeof day.rows)[number], h: number) => { const a = r[h * 2]; return `${DAYS[a.t.getUTCDay()]} ${clock(a.h)}–${clock(a.h + long)}`; };
  const x0 = Math.round(at0 * cw), wide = Math.max(1, Math.round((at0 + long) * cw) - x0), rowH = 3, top = 3, foot = top + places.length * rowH;
  // How many are at work in each column, as a bar.
  const bars = " ▁▂▃▄▅▆▇█", crowd = Array.from({ length: D }, (_, x) => { const i = Math.floor((x / cw) * 2); return day.rows.filter((r) => r[i].mood === 2).length; }), all = Math.max(1, places.length);
  const verdict = !places.length ? "Add a place to start" : working === places.length ? "Everyone is at work" : now.includes(0) ? `Too early or late for ${places.filter((_, i) => now[i] === 0).map((p) => p.name).join(", ")}` : `${working} of ${places.length} at work`, ink = !places.length ? DIM : working === places.length ? GOOD : now.includes(0) ? { color: "var(--ascii-4, #CF222E)" } : { color: "var(--ascii-3, #BF8700)" };
  const head = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(Date.parse(`${date}T12:00:00Z`)), tip = `Best time ${clock(best)}`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ position: "relative", width: `${D}ch`, height: `${foot + 5}em`, marginBlock: 4 }}>
        <span style={at(0, 0, { fontWeight: 700 })}>{cut(label, D - head.length - 2)}</span><span style={at(D - head.length, 0, DIM)}>{head}</span>
        <span aria-hidden="true" style={at(0, 1.25, LINE)}>{"─".repeat(D)}</span>
        {places.map((p, i) => {
          const r = day.rows[i], when = span(r, at0), y = top + i * rowH, m = now[i];
          return (
            <div key={i}>
              <span style={at(0, y - 0.25)}><span aria-hidden="true" style={m === 2 ? GOOD : m ? { color: "var(--ascii-3, #BF8700)" } : { color: "var(--ascii-4, #CF222E)" }}>{m === 2 ? "● " : m ? "◌ " : "× "}</span>{cut(p.name, D - when.length - 4)}</span>
              <span style={at(D - when.length, y - 0.25, m === 2 ? { fontWeight: 700 } : DIM)}>{when}<span style={HIDE}>, {SAY[m]}</span></span>
              <pre aria-hidden="true" style={{ ...PRE, ...at(0, y + 1) }}>
                {Array.from({ length: D }, (_, x) => r[Math.floor((x / cw) * 2)].mood).reduce<[number, number][]>((out, v) => { const l = out[out.length - 1]; if (l && l[0] === v) l[1]++; else out.push([v, 1]); return out; }, []).map(([v, n], k) => <span key={k} style={{ ...(v ? BLOCK : null), ...TINT[v] }}>{DAY[v].repeat(n)}</span>)}
              </pre>
              {/* A new day begins somewhere in this row. */}
              {r.slice(1, 48).map((c, k) => (c.h === 0 && k > 1 && k < 45 ? <span key={k} aria-hidden="true" style={at(Math.round(((k + 1) / 2) * cw), y + 1, { ...BLOCK, position: "absolute", fontWeight: 700 })}>│</span> : null))}
            </div>
          );
        })}
        <span aria-hidden="true" style={at(0, foot - 0.25, DIM)}>At work together</span>
        <pre aria-hidden="true" style={{ ...PRE, ...at(0, foot + 1) }}>{crowd.reduce<[number, number][]>((out, v) => { const l = out[out.length - 1]; if (l && l[0] === v) l[1]++; else out.push([v, 1]); return out; }, []).map(([v, n], k) => <span key={k} style={{ ...BLOCK, ...(v === all ? { ...GOOD, textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor" } : TINT[1]) }}>{bars[Math.round((v / all) * 8)].repeat(n)}</span>)}</pre>
        {[0, 6, 12, 18].map((h) => <span key={h} aria-hidden="true" style={at(Math.round(h * cw), foot + 2.25, DIM)}>{clock(h).replace(/ ([AP])M/, cw > 1 ? " $1M" : "$1").replace(cw > 1 ? "" : ":00", "")}</span>)}

        {/* One cursor through every row, as wide as the meeting is long. */}
        <div aria-hidden="true" style={{ position: "absolute", left: `${x0}ch`, top: `${top + 0.75}em`, width: `${wide}ch`, height: `${foot - top + 1.4}em`, boxShadow: "inset 0 0 0 1px var(--ascii-1, #2F81F7)", background: `color-mix(in srgb, var(--ascii-1, #2F81F7) ${held || over !== null ? 34 : 26}%, transparent)`, borderRadius: 3, transition: "none" }} />
        <div
          ref={strip} role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={24 - long} aria-valuenow={at0} aria-valuetext={`${places.map((p, i) => `${p.name} ${span(day.rows[i], at0)}, ${SAY[now[i]]}`).join("; ")}. ${verdict}`}
          onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); setHeld(true); set(hourAt(e) - long / 2); }} onPointerMove={(e) => { setOver(hourAt(e)); if (held) set(hourAt(e) - long / 2); }} onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)} onPointerLeave={() => setOver(null)} onKeyDown={key}
          style={{ position: "absolute", left: 0, top: `${top + 0.75}em`, width: `${D}ch`, height: `${foot - top + 1.5}em`, cursor: held ? "grabbing" : "ew-resize", touchAction: "pan-y", outlineOffset: 4 }}
        />
        <span aria-hidden="true" style={at(0, foot + 3.75)}><span style={ink}>{!places.length ? "" : working === places.length ? "✓ " : now.includes(0) ? "× " : "◌ "}</span>{cut(verdict, D - (at0 === best ? 2 : tip.length + 4))}</span>
        {at0 === best || !places.length ? null : <button type="button" onClick={() => set(best)} style={{ ...BUTTON, ...at(D - tip.length, foot + 3.75), ...HOT }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.8em -1ch" }} />{tip}</button>}
      </div>
    </div>
  );
}
