"use client";
// AsciiUI · Availability grid · https://asciiui.site/components/availability-grid
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

/** Open hours for each day, Monday first: [[9, 12.5], [13.5, 17]] is 09:00 to 12:30 and 13:30 to 17:00. */
export type Hours = [from: number, to: number][][];
export type AvailabilityGridProps = {
  value?: Hours;
  defaultValue?: Hours;
  onChange?: (hours: Hours) => void;
  label?: string;
  /** The days, in the order of the value. */
  days?: string[];
  /** First and last hour shown. */
  from?: number;
  to?: number;
  /** The shortest stretch, in hours: 0.5 is half an hour. */
  step?: number;
  /** Write 1:30 pm in place of 13:30. */
  twelve?: boolean;
  /** Sends the hours as JSON in a form under this name. */
  name?: string;
  disabled?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 96. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is an open stretch. */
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
const FAINT: CSSProperties = { color: "color-mix(in srgb, currentColor 26%, transparent)" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], ROW = 2.25;
type Drag = { day: number; slot: number; day2: number; slot2: number; open: boolean; base: boolean[][] };

/** A week of opening hours to paint. Drag across a day to open it, drag over open hours to close them, pull an end to move it. */
export default function AvailabilityGrid({ value, defaultValue = [], onChange, label = "Opening hours", days = DAYS, from = 8, to = 20, step = 0.5, twelve = false, name, disabled = false, width = "auto", palette, color, className }: AvailabilityGridProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), field = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(64), [own, setOwn] = useState(defaultValue), [drag, setDrag] = useState<Drag | null>(null), [spot, setSpot] = useState({ day: 0, slot: 0 }), [focused, setFocused] = useState(false), [say, setSay] = useState("");
  const W = Math.min(96, width === "auto" ? autoCols : Math.max(32, Math.round(width))), hours = value ?? own, n = Math.max(1, Math.round((to - from) / step));

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(32, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const time = (h: number) => { const m = Math.round((h % 1) * 60), H = Math.floor(h), mm = `${m}`.padStart(2, "0"); return twelve ? `${H % 12 || 12}${m ? `:${mm}` : ""} ${H % 24 < 12 ? "am" : "pm"}` : `${`${H}`.padStart(2, "0")}:${mm}`; };
  const slots = (list: Hours) => days.map((_, d) => Array.from({ length: n }, (_, i) => (list[d] ?? []).some(([a, b]) => from + i * step >= a - 0.001 && from + (i + 1) * step <= b + 0.001)));
  /** Runs of open slots, back as hours. */
  const back = (grid: boolean[][]): Hours => grid.map((r) => r.reduce<[number, number][]>((out, open, i) => { const a = from + i * step, p = out[out.length - 1]; if (!open) return out; if (p && Math.abs(p[1] - a) < 0.001) p[1] = a + step; else out.push([a, a + step]); return out; }, []));
  const painted = (d: Drag) => d.base.map((r, y) => (y < Math.min(d.day, d.day2) || y > Math.max(d.day, d.day2) ? r : r.map((v, i) => (i >= Math.min(d.slot, d.slot2) && i <= Math.max(d.slot, d.slot2) ? d.open : v))));
  const grid = drag ? painted(drag) : slots(hours), shown = back(grid), sum = (d: number) => (shown[d] ?? []).reduce((a, [x, y]) => a + y - x, 0), total = days.reduce((a, _, d) => a + sum(d), 0);
  const words = (d: number, list = shown) => (list[d]?.length ? list[d].map(([a, b]) => `${time(a)}–${time(b)}`).join(", ") : "closed");
  const save = (next: boolean[][], day: number) => { const h = back(next); setDrag(null); if (value === undefined) setOwn(h); setSay(`${days[day]}: ${words(day, h)}`); if (JSON.stringify(h) !== JSON.stringify(back(slots(hours)))) onChange?.(h); };

  const find = (e: PointerEvent) => { const r = field.current!.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * n; return { x, slot: Math.max(0, Math.min(n - 1, Math.floor(x))), day: Math.max(0, Math.min(days.length - 1, Math.floor(((e.clientY - r.top) / r.height) * days.length))) }; };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button) return;
    const { x, slot, day } = find(e), r = grid[day], near = Math.min(0.9, 7 / (e.currentTarget.getBoundingClientRect().width / n));
    e.currentTarget.setPointerCapture(e.pointerId);
    setSpot({ day, slot });
    // Close to an end, that end follows the pointer and the other stays where it is.
    for (let i = 0; i < n; i++) {
      if (!r[i] || r[i - 1]) continue;
      let j = i;
      while (r[j + 1]) j++;
      if (Math.abs(x - i) > near && Math.abs(x - j - 1) > near) continue;
      const start = Math.abs(x - i) < Math.abs(x - j - 1), base = grid.map((row, y) => (y === day ? row.map((v, k) => (k >= i && k <= j ? false : v)) : row));
      return setDrag({ day, day2: day, slot: start ? j : i, slot2: start ? i : j, open: true, base });
    }
    setDrag({ day, slot, day2: day, slot2: slot, open: !r[slot], base: grid });
  };
  const move = (e: PointerEvent) => { if (!drag || !field.current?.hasPointerCapture(e.pointerId)) return; const { slot, day } = find(e); if (slot !== drag.slot2 || day !== drag.day2) setDrag({ ...drag, slot2: slot, day2: day }); };
  const key = (e: KeyboardEvent) => {
    const [dx, dy] = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1], Home: [-n, 0], End: [n, 0] }[e.key] ?? [0, 0];
    if (disabled) return;
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (drag) save(grid, drag.day); else { setDrag({ ...spot, day2: spot.day, slot2: spot.slot, open: !grid[spot.day][spot.slot], base: grid }); setSay(`${grid[spot.day][spot.slot] ? "Closing" : "Opening"} from ${time(from + spot.slot * step)}. Arrows stretch it, Space sets it`); } }
    else if (e.key === "Escape" && drag) { e.preventDefault(); e.stopPropagation(); setDrag(null); setSay("Left as it was"); }
    else if (dx || dy) {
      e.preventDefault();
      const next = { day: Math.max(0, Math.min(days.length - 1, spot.day + dy)), slot: Math.max(0, Math.min(n - 1, spot.slot + dx)) };
      setSpot(next);
      if (drag) setDrag({ ...drag, day2: next.day, slot2: next.slot });
    }
  };
  // A day's name opens it the way another day is open, or closes it.
  const usual = grid.find((r, d) => d < 5 && r.some(Boolean)) ?? Array.from({ length: n }, (_, i) => from + i * step >= 9 && from + (i + 1) * step <= 17);
  const flip = (d: number) => { setSpot((s) => ({ ...s, day: d })); save(grid.map((r, y) => (y === d ? (r.some(Boolean) ? r.map(() => false) : usual) : r)), d); };
  const like = days[spot.day], rest = days.slice(0, 5).filter((_, d) => d !== spot.day), same = grid.slice(0, 5).every((r) => r.join() === grid[spot.day]?.join());

  const L = 5, R = W >= 46 ? 7 : 0, D = W - L - R, per = D / (to - from), every = [1, 2, 3, 4, 6].find((k) => k * per >= (twelve ? 7 : 5)) ?? 6, H = days.length * ROW, count = (h: number) => `${+h.toFixed(2)} h`, here = drag ? { day: drag.day2, slot: drag.slot2 } : spot;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {name ? <input type="hidden" name={name} value={JSON.stringify(hours)} disabled={disabled} /> : null}
      <div aria-hidden="true" style={{ position: "relative", height: "2.25em", width: `${W}ch`, marginTop: 4 }}><span style={at(0, 0, { fontWeight: 700 })}>{label}</span><span style={at(W - `${count(total)} a week`.length, 0, DIM)}>{`${count(total)} a week`}</span></div>
      <div aria-hidden="true" style={{ position: "relative", height: "1.5em", width: `${W}ch` }}>{Array.from({ length: Math.floor((to - from) / every) + 1 }, (_, i) => { const s = twelve ? time(from + i * every) : `${from + i * every}`.padStart(2, "0"), x = L + i * every * per; return x + s.length > W ? null : <span key={i} style={at(x, 0, DIM)}>{s}</span>; })}</div>
      <div style={{ position: "relative", width: `${W}ch`, height: `${H}em` }}>
        {days.map((d, y) => (
          <span key={d}>
            <button type="button" disabled={disabled} aria-pressed={grid[y].some(Boolean)} aria-label={`${d}: ${words(y)}`} onClick={() => flip(y)} style={{ ...BUTTON, ...at(0, y * ROW), width: `${L - 1}ch`, height: `${ROW - 0.25}em`, lineHeight: `${ROW - 0.25}em`, ...(grid[y].some(Boolean) ? (here.day === y && (focused || drag) ? { fontWeight: 700 } : null) : DIM) }}>{d.slice(0, 3)}</button>
            {R ? <span aria-hidden="true" style={at(W - (sum(y) ? count(sum(y)) : "closed").length, y * ROW + 0.5, sum(y) ? undefined : DIM)}>{sum(y) ? count(sum(y)) : "closed"}</span> : null}
          </span>
        ))}
        <div
          ref={field} role="slider" tabIndex={disabled ? -1 : 0} aria-label={`${label}. Arrow keys move, Space starts and ends a stretch`} aria-valuemin={0} aria-valuemax={days.length * n - 1} aria-valuenow={here.day * n + here.slot} aria-valuetext={`${days[here.day]} ${time(from + here.slot * step)}, ${grid[here.day]?.[here.slot] ? "open" : "closed"}. ${words(here.day)}`} aria-disabled={disabled || undefined}
          onPointerDown={down} onPointerMove={move} onPointerUp={() => { if (drag) save(grid, drag.day); }} onPointerCancel={() => setDrag(null)} onKeyDown={key} onFocus={(e) => setFocused(e.currentTarget.matches(":focus-visible"))} onBlur={() => { setFocused(false); setDrag(null); }}
          style={{ position: "absolute", left: `${L}ch`, top: 0, width: `${D}ch`, height: `${H}em`, touchAction: "pan-y", cursor: disabled ? "not-allowed" : "crosshair", outline: "none", userSelect: "none", WebkitUserSelect: "none" }}
        >
          {days.map((_, y) => (
            <span key={y} aria-hidden="true">
              <span style={{ ...at(0, y * ROW), width: "100%", height: `${ROW - 0.25}em`, background: "color-mix(in srgb, currentColor 6%, transparent)", borderRadius: 2 }} />
              {Array.from({ length: Math.max(0, Math.round(to - from) - 1) }, (_, i) => shown[y].some(([a, b]) => from + i + 1 >= a && from + i + 1 <= b) ? null : <span key={i} style={at((i + 1) * per - 0.5, y * ROW + 0.5, FAINT)}>{(i + 1) % every ? "·" : "┊"}</span>)}
              {shown[y].map(([a, b]) => {
                const w = (b - a) * per, long = `${time(a)}–${time(b)}`, short = [a, b].map((v) => (v % 1 ? time(v).replace(/^0/, "") : twelve ? time(v) : `${v}`)).join("–"), s = w >= long.length + 2 ? long : w >= short.length + 2 ? short : "";
                return (
                  <span key={a} style={{ ...at((a - from) * per, y * ROW), width: `${w}ch`, height: `${ROW - 0.25}em`, lineHeight: `${ROW - 0.25}em`, borderRadius: 2, background: "color-mix(in srgb, var(--ascii-1, #2F81F7) 34%, transparent)", textAlign: "center", overflow: "hidden" }}>
                    {[0, 1].map((k) => <span key={k} style={{ position: "absolute", [k ? "right" : "left"]: 0, top: 0, bottom: 0, width: "0.6ch", background: "var(--ascii-1, #2F81F7)" }} />)}{s}
                  </span>
                );
              })}
            </span>
          ))}
          {!disabled ? days.map((_, y) => shown[y].flatMap(([a, b]) => [a, b].map((v, k) => <span key={`${y}-${a}-${k}`} style={{ ...at((v - from) * per - 0.6, y * ROW), width: "1.2ch", height: `${ROW - 0.25}em`, cursor: "ew-resize" }} />))) : null}
          {focused ? <span aria-hidden="true" style={{ ...at(here.slot * step * per, here.day * ROW), boxSizing: "border-box", width: `${step * per}ch`, minWidth: "1ch", height: `${ROW - 0.25}em`, border: "1.5px solid currentColor", borderRadius: 2 }} /> : null}
        </div>
      </div>
      <div style={{ position: "relative", width: `${W}ch`, height: W < 58 ? "3.75em" : "2.5em", paddingBottom: 4 }}>
        <span aria-hidden="true" style={at(0, 0.75)}><b>{like?.slice(0, 3)}</b><span style={DIM}>{`  ${words(spot.day)}`}</span></span>
        {same || disabled || spot.day > 4 || !rest.length ? null : <button type="button" onClick={() => save(grid.map((r, d) => (d < 5 ? grid[spot.day] : r)), spot.day)} aria-label={`Use ${like}'s hours for every weekday`} style={{ ...BUTTON, ...(W < 58 ? at(0, 2.25) : { ...at(0, 0.75), left: undefined, right: 0 }) }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.6em -1ch" }} /><span style={HOT}>+</span> <span style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>every weekday</span></button>}
      </div>
      <span role="status" style={HIDE}>{say}</span>
    </div>
  );
}
