"use client";
// AsciiUI · Gantt chart · https://asciiui.site/components/gantt-chart
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type GanttTask = {
  id: string;
  name: string;
  /** First and last day, as "2026-03-02". A task with no end is a milestone, one day drawn as a diamond. */
  start: string;
  end?: string;
  /** Percent done, 0 to 100. */
  done?: number;
  /** The ids of the tasks it waits for. */
  after?: string[];
  /** Tasks with the same group are set under its name. */
  group?: string;
};
export type GanttChartProps = {
  tasks?: GanttTask[];
  /** The day to draw the line at, and to judge what is late by: "2026-03-18". No line without it. */
  today?: string;
  title?: string;
  /** The task to look at, by id, if you decide that yourself. */
  active?: string | null;
  onActiveChange?: (task: GanttTask | null) => void;
  /** Width in characters, or "auto" to fill the container, up to 120. Names move above their bars when it is narrow. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: work, work that is finished, the line for today, work that is late. */
  palette?: string[];
  /** How fast it is drawn the first time it is seen: 2 is twice as fast. */
  speed?: number;
  /** Show it whole at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const SHEET: CSSProperties = { position: "relative", minWidth: 0, fontFamily: FONT, lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none" };
/** A place on the grid, in characters and rows. */
const at = (x: number, y: number, more?: CSSProperties): CSSProperties => ({ position: "absolute", left: `${x}ch`, top: `${y}em`, whiteSpace: "pre", ...more });
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const DAY = 86_400_000, MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const num = (s: string) => Math.round(Date.parse(`${s}T00:00:00Z`) / DAY), say = (d: number) => { const t = new Date(d * DAY); return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`; };
const BLOCK: CSSProperties = { display: "inline-block", height: "1em", verticalAlign: "top", clipPath: "inset(-0.4px -1px)", textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor" };
const WORK = "var(--ascii-1, #2F81F7)", GOOD = "var(--ascii-2, #2DA44E)", NOW = "var(--ascii-3, #BF8700)", BAD = "var(--ascii-4, #CF222E)";
// Which strokes meet in a cell: up 1, right 2, down 4, left 8.
const JOIN: Record<number, string> = { 1: "│", 2: "─", 3: "╰", 4: "│", 5: "│", 6: "╭", 7: "├", 8: "─", 9: "╯", 10: "─", 11: "┴", 12: "╮", 13: "┤", 14: "┬", 15: "┼" };

type Cell = { c: string; fg?: string; block?: boolean; bold?: boolean };

/** A plan over time: bars for tasks, drawn lines for what waits for what, and today through all of it. Point at a task to follow its chain and read how it is doing. */
export default function GanttChart({ tasks = [], today, title = "Plan", active, onActiveChange, width = "auto", palette, speed = 1, paused = false, color, className }: GanttChartProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), area = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(84), [own, setOwn] = useState<string | null>(null);
  const W = Math.min(120, width === "auto" ? autoCols : Math.max(32, Math.round(width))), on = active === undefined ? own : active;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(32, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const list = tasks.filter((t) => !Number.isNaN(num(t.start))).map((t) => { const a = num(t.start), b = t.end ? Math.max(a, num(t.end)) : a; return { t, a, b, mile: !t.end, done: Math.max(0, Math.min(100, t.done ?? 0)) }; });
  type Task = (typeof list)[number];
  const some = list.length > 0, now = today ? num(today) : null, from = some ? Math.min(...list.map((t) => t.a)) : 0, to = some ? Math.max(...list.map((t) => t.b)) + 1 : 1;
  /** 0 to 1 the first time it is seen, 1 from then on. */
  const [drawn, setDrawn] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el || !some || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, p = 0, last = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const tick = (now: number) => { p = Math.min(1, p + (last ? (Math.min(now - last, 60) * speed) / 900 : 0)); last = now; setDrawn(p); if (p < 1) raf = requestAnimationFrame(tick); };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.25 });
    io.observe(el);
    return () => { cancelAnimationFrame(raf); io.disconnect(); setDrawn(1); };
  }, [some, paused, speed]);
  /** Days behind: what should be finished by the end of today, against what is. */
  const late = (t: Task) => { if (now === null || t.done >= 100) return 0; const days = t.b - t.a + 1; if (t.mile) return Math.max(0, now - t.a); const due = Math.max(0, Math.min(days, now - t.a)); return now > t.b ? now - t.b : Math.max(0, Math.floor(due - (t.done / 100) * days)); };
  const tint = (t: Task) => (t.done >= 100 ? GOOD : late(t) > 0 ? BAD : WORK);

  // Names beside the bars, or above them when the bars would have too little room.
  const longest = Math.max(8, ...list.map((t) => t.t.name.length)), beside = W >= 64, N = beside ? Math.min(longest, Math.floor(W * 0.3)) + 2 : 0, P = W - N, X = (d: number) => Math.round(((d - from) / (to - from)) * P);
  let y = 0;
  const lines: ({ y: number; group: string } | { y: number; task: Task })[] = [];
  list.forEach((t, i) => {
    if (t.t.group && t.t.group !== list[i - 1]?.t.group) { lines.push({ y, group: t.t.group }); y += 2; }
    if (!beside) y += 1;
    lines.push({ y, task: t });
    y += 2;
  });
  const H = Math.max(3, y), rowOf = new Map(lines.flatMap((l) => ("task" in l ? [[l.task.t.id, l.y] as const] : [])));
  const picked = list.find((t) => t.t.id === on);
  // Everything the task waits for, and everything that waits for it.
  const chain = new Set<string>(), walk = (id: string, up: boolean) => list.forEach((t) => { const hit = up ? list.find((v) => v.t.id === id)?.t.after?.includes(t.t.id) : t.t.after?.includes(id); if (hit && !chain.has(t.t.id)) { chain.add(t.t.id); walk(t.t.id, up); } });
  if (picked) { walk(picked.t.id, true); walk(picked.t.id, false); chain.add(picked.t.id); }

  const grid: Cell[][] = Array.from({ length: H }, () => Array.from({ length: P }, () => ({ c: " " })));
  // Lines first, then bars over them: from the end of one task, down its side, and into the start of the next.
  const wires = new Map<string, { bits: number; hot: boolean }>(), wire = (cx: number, cy: number, bits: number, hot: boolean) => { if (cx < 0 || cx >= P || cy < 0 || cy >= H) return; const k = `${cx},${cy}`, w = wires.get(k); wires.set(k, { bits: (w?.bits ?? 0) | bits, hot: hot || !!w?.hot }); };
  list.forEach((t) => t.t.after?.forEach((id) => {
    const p = list.find((v) => v.t.id === id), y0 = rowOf.get(id), y1 = rowOf.get(t.t.id);
    if (!p || y0 === undefined || y1 === undefined || y1 <= y0 || drawn < 1) return;
    const hot = chain.has(t.t.id) && chain.has(id), xa = Math.max(0, Math.min(P - 1, X(p.b + 1) - 1)), xb = Math.min(P - 1, X(t.a)), turn = y1 - 1;
    // Straight down beside the bar it left, across in the gap above the one it goes to, and down into it.
    for (let r = y0 + 1; r < turn; r++) wire(xa, r, 5, hot);
    if (xa === xb) wire(xa, turn, 5, hot);
    else { const right = xb > xa; wire(xa, turn, 1 | (right ? 2 : 8), hot); for (let c = Math.min(xa, xb) + 1; c < Math.max(xa, xb); c++) wire(c, turn, 10, hot); wire(xb, turn, 4 | (right ? 8 : 2), hot); }
  }));
  if (now !== null && now >= from && now < to) for (let r = 0; r < H; r++) grid[r][X(now)] = { c: "┊", fg: NOW };
  wires.forEach((w, k) => { const [cx, cy] = k.split(",").map(Number); grid[cy][cx] = { c: JOIN[w.bits] ?? "│", fg: w.hot ? undefined : "color-mix(in srgb, currentColor 42%, transparent)", bold: w.hot }; });
  lines.forEach((l) => {
    if (!("task" in l)) return;
    const { task: t } = l, a = Math.min(P - 1, X(t.a)), b = Math.max(a + 1, Math.min(P, X(t.b + 1))), ink = tint(t), row = grid[l.y];
    if (t.mile) { row[a] = { c: t.done >= 100 ? "◆" : "◇", fg: ink, bold: true }; return; }
    const full = Math.round(((b - a) * t.done) / 100);
    // Bars run out from the left, one task after another.
    const go = Math.max(0, Math.min(1, drawn * 2.2 - (list.indexOf(t) / list.length) * 1.2)), end = a + Math.round((b - a) * (1 - (1 - go) ** 3));
    for (let x = a; x < end; x++) row[x] = x < a + full ? { c: "█", fg: ink, block: true } : { c: "░", fg: ink, block: true };
  });
  // Lines give way to the names set above the bars.
  if (!beside) lines.forEach((l) => { const n = "task" in l ? l.task.t.name.length + 8 : l.group.length + 1, r = "task" in l ? l.y - 1 : l.y; for (let x = 0; x < Math.min(P, n); x++) if (grid[r]?.[x]) grid[r][x] = { c: " " }; });
  const dim = (id: string) => (picked && !chain.has(id) ? 0.4 : 1);

  // A date at the start of each week, or of each month when weeks would crowd.
  const ticks: { x: number; s: string }[] = [], monthly = ((to - from) / 7) * 8 > P;
  for (let d = from; d < to; d++) { const t = new Date(d * DAY), hit = monthly ? t.getUTCDate() === 1 : t.getUTCDay() === 1; if (!hit && d !== from) continue; const s = monthly && t.getUTCDate() === 1 ? MONTHS[t.getUTCMonth()] : say(d), x = X(d), was = ticks[ticks.length - 1]; if (x + s.length > P) continue; if (was && x < was.x + was.s.length + 2) { if (ticks.length === 1 && hit) ticks[0] = { x, s }; continue; } ticks.push({ x, s }); }

  const focus = (id: string | null) => { if (id === on) return; if (active === undefined) setOwn(id); onActiveChange?.(list.find((t) => t.t.id === id)?.t ?? null); };
  const find = (e: PointerEvent) => { const r = area.current!.getBoundingClientRect(), row = ((e.clientY - r.top) / r.height) * H, hit = lines.reduce<Task | null>((a, l) => ("task" in l && row >= l.y - (beside ? 0.5 : 1.25) ? l.task : a), null); focus(hit?.t.id ?? null); };
  const key = (e: KeyboardEvent) => { const i = list.findIndex((t) => t.t.id === on), to = { ArrowDown: Math.min(list.length - 1, i + 1), ArrowUp: Math.max(0, i - 1), Home: 0, End: list.length - 1 }[e.key]; if (e.key === "Escape") return focus(null); if (to === undefined || !some) return; e.preventDefault(); focus(list[to].t.id); };
  const state = (t: Task) => { const d = late(t); return t.done >= 100 ? "done" : d > 0 ? `${d} ${d === 1 ? "day" : "days"} behind` : now !== null && now < t.a ? `starts in ${t.a - now} ${t.a - now === 1 ? "day" : "days"}` : "on time"; };
  const tell = (t: Task) => `${t.mile ? say(t.a) : `${say(t.a)} – ${say(t.b)}`}   ${t.mile ? "" : `${t.done}% done`}${t.done < 100 ? `${t.mile ? "" : "   "}${state(t)}` : t.mile ? "done" : ""}`, behind = list.filter((t) => late(t) > 0).length;
  const sum = some ? `${list.filter((t) => t.done >= 100).length} of ${list.length} done${behind ? `, ${behind} behind` : ""}` : "Nothing planned yet", waits = picked?.t.after?.flatMap((id) => list.find((t) => t.t.id === id)?.t.name ?? []) ?? [];
  const runs = (row: Cell[]) => row.reduce<Cell[]>((out, d) => { const p = out[out.length - 1]; if (p && p.fg === d.fg && p.block === d.block && p.bold === d.bold) p.c += d.c; else out.push({ ...d }); return out; }, []).map((d, i) => <span key={i} style={{ color: d.fg, fontWeight: d.bold ? 700 : undefined, ...(d.block ? (d.c[0] === "█" ? BLOCK : { ...BLOCK, textShadow: undefined }) : null) }}>{d.c}</span>);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: "2em", marginTop: 4 }}>
        <span style={at(0, 0, { fontWeight: 700 })}>{cut(title, W - sum.length - 2)}</span><span style={at(W - sum.length, 0, DIM)}>{sum}</span>
      </div>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: "1.75em" }}>{some && ticks.map((t) => <span key={t.x} style={at(N + t.x, 0, DIM)}>{t.s}</span>)}</div>
      <div ref={area} role="listbox" tabIndex={some ? 0 : undefined} aria-label={`${title}. ${sum}`} aria-activedescendant={undefined} onPointerMove={find} onPointerDown={find} onPointerLeave={() => focus(null)} onKeyDown={key} onBlur={() => focus(null)} style={{ position: "relative", width: `${W}ch`, height: `${H}em`, outlineOffset: 6 }}>
        {lines.map((l) => ("group" in l ? (
          <span key={l.y} aria-hidden="true" style={at(0, l.y, { fontWeight: 700 })}>{cut(l.group, N ? N - 1 : W)}</span>
        ) : (
          <span key={l.y} role="option" aria-selected={l.task === picked} aria-label={`${l.task.t.name}: ${tell(l.task).replace(/ {2,}/g, ", ")}`} style={at(0, beside ? l.y : l.y - 1, { opacity: dim(l.task.t.id), fontWeight: l.task === picked ? 700 : undefined })}>
            <span aria-hidden="true">{cut(l.task.t.name, beside ? N - 2 : W - 14)}{!beside ? <span style={{ color: late(l.task) ? BAD : DIM.color }}>{`  ${l.task.mile ? say(l.task.a) : `${l.task.done}%`}`}</span> : null}</span>
          </span>
        )))}
        <pre aria-hidden="true" style={{ ...PRE, position: "absolute", left: `${N}ch`, top: 0, pointerEvents: "none" }}>
          {grid.map((row, r) => { const l = lines.find((v) => "task" in v && v.y === r); return <span key={r} style={{ display: "block", height: "1em", overflowX: "visible", overflowY: "clip", opacity: l && "task" in l ? dim(l.task.t.id) : 1 }}>{runs(row)}</span>; })}
        </pre>
        {some ? null : <span style={at(0, 1, DIM)}>Add a task with a start and an end.</span>}
      </div>
      <div aria-hidden="true" style={{ position: "relative", width: `${W}ch`, height: beside ? "2em" : "3.25em", marginBottom: 4 }}>
        {picked ? <><span style={at(0, 0.5)}><span style={{ color: tint(picked) }}>{picked.mile ? "◆ " : "■ "}</span>{tell(picked)}</span>{waits.length ? <span style={at(beside ? tell(picked).length + 5 : 0, beside ? 0.5 : 1.75, DIM)}>{cut(`after ${waits.join(" and ")}`, beside ? W - tell(picked).length - 5 : W)}</span> : null}</>
          : some ? <span style={at(0, 0.5, DIM)}>{now !== null ? <><span style={{ color: NOW }}>┊</span>{` today, ${say(now)}`}   </> : null}<span style={BLOCK}>██</span> done   <span style={{ ...BLOCK, textShadow: undefined }}>░░</span> to do</span> : null}
      </div>
      <span role="status" style={HIDE}>{picked ? `${picked.t.name}, ${tell(picked).replace(/ {2,}/g, ", ")}${waits.length ? `, after ${waits.join(" and ")}` : ""}` : ""}</span>
    </div>
  );
}
