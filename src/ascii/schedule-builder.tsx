"use client";
// AsciiUI · Schedule builder · https://asciiui.site/components/schedule-builder
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type ScheduleBuilderProps = {
  /** The schedule as cron: minute, hour, day, month, weekday. "0 9 * * 1-5" is nine in the morning on weekdays. */
  value?: string;
  defaultValue?: string;
  /** The schedule, and whether it can be read. */
  onChange?: (cron: string, valid: boolean) => void;
  label?: string;
  /** The moment to count from, in UTC: "2026-01-15T10:20:00Z". Now, if you leave it out. */
  now?: string;
  /** Schedules offered as one press. */
  presets?: { label: string; cron: string }[];
  /** Puts the schedule in a form under this name. */
  name?: string;
  disabled?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 84. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is a run, --ascii-3 the next one, --ascii-4 a mistake. */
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
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const GOOD: CSSProperties = { color: "var(--ascii-2, #2DA44E)" };
const MARK: CSSProperties = { color: "var(--ascii-3, #BF8700)" };
const BAD: CSSProperties = { color: "var(--ascii-4, #CF222E)" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], LONG_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const FIELDS: { name: string; lo: number; hi: number; words?: string[] }[] = [{ name: "minute", lo: 0, hi: 59 }, { name: "hour", lo: 0, hi: 23 }, { name: "day", lo: 1, hi: 31 }, { name: "month", lo: 1, hi: 12, words: MONTHS }, { name: "weekday", lo: 0, hi: 6, words: DAYS }];
const PRESETS = [{ label: "every hour", cron: "0 * * * *" }, { label: "every day", cron: "0 9 * * *" }, { label: "weekdays", cron: "0 9 * * 1-5" }, { label: "every week", cron: "0 9 * * 1" }, { label: "every month", cron: "0 9 1 * *" }];
const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR, MONDAY = Date.UTC(2026, 0, 5);
const two = (n: number) => String(n).padStart(2, "0"), clock = (h: number, m: number) => `${two(h)}:${two(m)}`;
const list = (v: string[]) => (v.length < 2 ? v.join("") : `${v.slice(0, -1).join(", ")} and ${v[v.length - 1]}`);
const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th"}`;

/** The numbers one field stands for, or what is wrong with it. */
function read(text: string, i: number): number[] | string {
  const { name, lo, hi, words } = FIELDS[i], one = name === "hour" ? "an hour" : `a ${name}`, out = new Set<number>(), top = i === 4 ? 7 : hi;
  if (!text) return `The ${name} is empty`;
  const number = (s: string) => { const w = words?.findIndex((v) => v.toLowerCase() === s.toLowerCase()) ?? -1; return w >= 0 ? w + (i === 3 ? 1 : 0) : /^\d+$/.test(s) ? +s : NaN; };
  for (const part of text.split(",")) {
    const m = /^(\*|\w+)(?:-(\w+))?(?:\/(\d+))?$/.exec(part);
    if (!m || (m[1] === "*" && m[2])) return `Can't read "${part}" as ${one}`;
    const step = m[3] ? +m[3] : 1, a = m[1] === "*" ? lo : number(m[1]), b = m[1] === "*" ? hi : m[2] ? number(m[2]) : m[3] ? hi : a;
    if (Number.isNaN(a) || Number.isNaN(b)) return `Can't read "${part}" as ${one}`;
    if (a < lo || b > top || a > top) return `${one.replace("a", "A")} goes from ${lo} to ${hi}`;
    if (b < a) return `"${part}" runs backwards`;
    if (!step) return "A step of 0 never moves on";
    for (let v = a; v <= b; v += step) out.add(i === 4 ? v % 7 : v);
  }
  return [...out].sort((a, b) => a - b);
}
/** Whether it runs on a day. Cron's own rule: with both a day and a weekday set, either will do. */
function falls(sets: number[][], raw: string[], day: number) {
  const d = new Date(day), dom = sets[2].includes(d.getUTCDate()), dow = sets[4].includes(d.getUTCDay());
  return sets[3].includes(d.getUTCMonth() + 1) && (raw[2][0] !== "*" && raw[4][0] !== "*" ? dom || dow : dom && dow);
}
/** The first runs after a moment, looking up to eight years ahead (a 29 February can be that far). */
function next(sets: number[][], raw: string[], from: number, n: number) {
  const out: number[] = [], start = Math.floor(from / DAY) * DAY;
  for (let i = 0; i < 366 * 8 && out.length < n; i++) {
    const day = start + i * DAY;
    if (!falls(sets, raw, day)) continue;
    for (const h of sets[1]) for (const m of sets[0]) { const t = day + h * HOUR + m * MIN; if (t > from && out.length < n) out.push(t); }
  }
  return out;
}
/** The schedule as a sentence. */
function words(sets: number[][], raw: string[]) {
  const [min, hour, dom, mon, dow] = sets, every = (r: string) => /^\*\/(\d+)$/.exec(r)?.[1], run = (v: number[]) => v.length > 2 && v[v.length - 1] - v[0] === v.length - 1;
  const anyDay = raw[2] === "*" && raw[4] === "*";
  let when: string, timed = false;
  if (min.length * hour.length <= 4) { when = `At ${list(hour.flatMap((h) => min.map((m) => clock(h, m))))}`; timed = true; }
  else {
    const m = raw[0] === "*" ? "Every minute" : every(raw[0]) && 60 % +every(raw[0])! === 0 ? `Every ${every(raw[0])} minutes` : `At ${list(min.map((v) => `:${two(v)}`))}`;
    const h = hour.length === 24 ? (min.length === 1 || m.startsWith("At") ? " of every hour" : "") : every(raw[1]) ? ` ${m.startsWith("At") ? "of" : "in"} every ${nth(+every(raw[1])!)} hour` : run(hour) ? ` from ${clock(hour[0], min[0])} to ${clock(hour[hour.length - 1], min[min.length - 1])}` : ` in the hours of ${list(hour.map((v) => two(v)))}`;
    when = min.length === 1 && min[0] === 0 && hour.length === 24 ? "Every hour, on the hour" : min.length === 1 && min[0] === 0 && run(hour) ? `Every hour from ${clock(hour[0], 0)} to ${clock(hour[hour.length - 1], 0)}` : m + h;
  }
  const week = dow.map((d) => d || 7).sort((a, b) => a - b), days = dow.join("") === "12345" ? "on weekdays" : dow.join("") === "06" ? "at the weekend" : run(week) && week.length < 7 ? `from ${LONG_DAYS[week[0]]} to ${LONG_DAYS[week[week.length - 1] % 7]}` : `on ${list(week.map((d) => LONG_DAYS[d % 7]))}`;
  const dates = every(raw[2]) ? `on every ${nth(+every(raw[2])!)} day of the month` : run(dom) ? `from the ${nth(dom[0])} to the ${nth(dom[dom.length - 1])}` : `on the ${list(dom.map(nth))}`;
  const day = anyDay ? (timed ? " every day" : "") : raw[4] === "*" ? ` ${dates}` : raw[2] === "*" ? ` ${days}` : ` ${dates}, or ${days}`;
  return `${when}${day}${mon.length === 12 ? "" : ` in ${run(mon) ? `${LONG_MONTHS[mon[0] - 1]} to ${LONG_MONTHS[mon[mon.length - 1] - 1]}` : list(mon.map((m) => LONG_MONTHS[m - 1]))}`}`;
}
/** Words on lines of n characters. */
const wrap = (s: string, n: number) => s.split(" ").reduce<string[]>((out, w) => { const p = out[out.length - 1]; if (p !== undefined && (p + " " + w).length <= n) out[out.length - 1] = `${p} ${w}`; else out.push(w); return out; }, []);

/** A cron schedule anyone can check: five fields, the same thing in plain words, and the week it will really run in. */
export default function ScheduleBuilder({ value, defaultValue = "0 9 * * 1-5", onChange, label = "Runs", now, presets = PRESETS, name, disabled = false, width = "auto", palette, color, className }: ScheduleBuilderProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), id = useId();
  const [autoCols, setAutoCols] = useState(64), [own, setOwn] = useState(defaultValue), [tick, setTick] = useState<number | null>(null), [copied, setCopied] = useState(false);
  const W = Math.min(84, width === "auto" ? autoCols : Math.max(32, Math.round(width))), cron = value ?? own, raw = useMemo(() => { const p = cron.split(" "); return FIELDS.map((_, i) => p[i] ?? ""); }, [cron]);

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(32, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  // The clock starts once the page is running, so the server and the browser never disagree about the time.
  useEffect(() => {
    if (now) return;
    const read = () => setTick(Date.now()), first = setTimeout(read, 0), every = setInterval(read, 15_000);
    return () => { clearTimeout(first); clearInterval(every); };
  }, [now]);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 1600); return () => clearTimeout(t); }, [copied]);

  const time = now ? Date.parse(now) : tick, minute = time === null ? null : Math.floor(time / MIN) * MIN, start = minute === null ? MONDAY : Math.floor(minute / DAY) * DAY;
  const plan = useMemo(() => {
    const got = raw.map((r, i) => read(r, i)), wrong = got.findIndex((g) => typeof g === "string");
    if (wrong >= 0) return { wrong, why: got[wrong] as string, sets: null, coming: [] as number[] };
    const sets = got as number[][];
    return { wrong, why: "", sets, coming: minute === null ? [] : next(sets, raw, minute, 4) };
  }, [raw, minute]);

  const set = (parts: string[]) => { const v = parts.map((p) => p.replace(/\s/g, "")).join(" "); if (value === undefined) setOwn(v); onChange?.(v, parts.every((p, i) => typeof read(p, i) !== "string")); };
  const type = (i: number, text: string) => {
    const all = text.trim().split(/\s+/);
    set(all.length === 5 ? all : raw.map((r, k) => (k === i ? text : r)));
  };
  // Up and down count a plain number; on a star they start it.
  const key = (e: KeyboardEvent, i: number) => {
    const by = { ArrowUp: 1, ArrowDown: -1 }[e.key], f = FIELDS[i];
    if (!by || !/^(\*|\d+)$/.test(raw[i])) return;
    e.preventDefault();
    const n = raw[i] === "*" ? (by > 0 ? f.lo : f.hi) : +raw[i] + by;
    type(i, n < f.lo || n > f.hi ? "*" : String(n));
  };

  const small = W < 58, gap = small ? 1 : 2, fw = Math.floor((W - gap * 4) / 5), said = plan.sets ? words(plan.sets, raw) : plan.why, lines = wrap(said, W - 2).slice(0, 3);
  const L = 5, D = W - L, first = plan.coming[0], top = 8.25, y0 = top + lines.length * 1.25 + 1, foot = y0 + 9.75;
  /** One day as a strip: a mark for every column of time that holds a run. */
  const strip = (i: number) => {
    const day = start + i * DAY, cols: { on: boolean; next: boolean; past: boolean }[] = Array.from({ length: D }, () => ({ on: false, next: false, past: false }));
    if (plan.sets && falls(plan.sets, raw, day)) for (const h of plan.sets[1]) for (const m of plan.sets[0]) { const t = day + h * HOUR + m * MIN, c = cols[Math.floor(((h * 60 + m) / 1440) * D)]; c.on = true; if (t === first) c.next = true; c.past = minute !== null && t <= minute; }
    return cols;
  };
  const runs = (cols: ReturnType<typeof strip>) => cols.map((c) => (c.next ? "n" : c.on ? (c.past ? "p" : "o") : ".")).join("").match(/(.)\1*/g) ?? [];
  const when = (t: number) => { const d = new Date(t), far = Math.floor(t / DAY) - Math.floor(start / DAY); return `${far === 0 ? "today" : far === 1 ? "tomorrow" : `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}${far > 300 ? ` ${d.getUTCFullYear()}` : ""}`} ${clock(d.getUTCHours(), d.getUTCMinutes())}`; };
  const until = (t: number) => { const m = Math.round((t - (minute ?? 0)) / MIN); return m < 60 ? `in ${m} min` : m < 1440 ? `in ${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `in ${Math.round(m / 1440)} days`; };
  const copy = () => { navigator.clipboard?.writeText(cron).then(() => setCopied(true), () => {}); };
  const nowX = minute === null ? null : ((minute - start) / DAY) * D, then = plan.coming.slice(1).map(when).join(", ");
  const taken = presets.reduce<{ x: number; y: number; end: number }[]>((out, p) => { const l = out[out.length - 1], x = l ? l.end + 3 : 0, down = x + p.label.length > W; return [...out, { x: down ? 0 : x, y: (l?.y ?? 0) + (down ? 1.75 : 0), end: (down ? 0 : x) + p.label.length }]; }, []);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ position: "relative", width: `${W}ch`, height: `${foot + (first ? 3.5 : 1.5) + (taken[taken.length - 1]?.y ?? 0) + 1}em`, marginBlock: 4 }}>
        <span style={at(0, 0, { fontWeight: 700 })}>{cut(label, W - 10)}</span>
        <button type="button" disabled={disabled} onClick={copy} style={{ ...BUTTON, ...at(W - (copied ? 8 : 4), 0, copied ? undefined : DIM) }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.6em -1ch" }} />{copied ? <><span style={GOOD}>✓</span> copied</> : "copy"}</button>
        {FIELDS.map((f, i) => {
          const x = i * (fw + gap), bad = plan.wrong === i;
          return (
            <div key={f.name} style={{ position: "absolute", left: `${x}ch`, top: "2em", width: `${fw}ch`, height: "5em" }}>
              <input
                id={`${id}${i}`} value={raw[i]} disabled={disabled} aria-invalid={bad || undefined} aria-describedby={`${id}w`} spellCheck={false} autoCapitalize="off" autoComplete="off"
                onChange={(e) => type(i, e.target.value)} onKeyDown={(e) => key(e, i)} onFocus={(e) => e.currentTarget.select()}
                style={{ font: "inherit", color: "inherit", letterSpacing: 0, boxSizing: "border-box", width: "100%", height: "3em", padding: "0 1ch", margin: 0, textAlign: "center", fontWeight: 700, border: "1px solid", borderColor: bad ? "var(--ascii-4, #CF222E)" : "color-mix(in srgb, currentColor 45%, transparent)", borderRadius: 4, background: raw[i] === "*" ? "none" : "color-mix(in srgb, var(--ascii-1, #2F81F7) 16%, transparent)", outlineColor: "var(--ascii-1, #2F81F7)", outlineOffset: 2 }}
              />
              <label htmlFor={`${id}${i}`} style={{ position: "absolute", left: 0, right: 0, top: "3.75em", textAlign: "center", ...(bad ? undefined : DIM) }}>{small ? cut(f.name, fw + 1).replace("…", "") : f.name}</label>
            </div>
          );
        })}
        <div id={`${id}w`} role="status">{lines.map((l, i) => <span key={i} style={at(0, top + i * 1.25, { fontWeight: 700 })}>{i ? null : <span aria-hidden="true" style={plan.sets ? HOT : BAD}>{plan.sets ? "› " : "× "}</span>}{i ? `  ${l}` : l}{" "}</span>)}</div>
        <div role="img" aria-label={plan.sets ? `The next seven days: ${Array.from({ length: 7 }, (_, i) => { const d = new Date(start + i * DAY), k = falls(plan.sets!, raw, start + i * DAY) ? plan.sets![0].length * plan.sets![1].length : 0; return `${LONG_DAYS[d.getUTCDay()]} ${k || "none"}`; }).join(", ")}` : "No runs to show"}>
          {Array.from({ length: 7 }, (_, i) => {
            const d = new Date(start + i * DAY), today = i === 0 && minute !== null;
            let x = 0;
            return (
              <span key={i} aria-hidden="true">
                <span style={at(0, y0 + i * 1.15, today ? { fontWeight: 700 } : DIM)}>{DAYS[d.getUTCDay()]}</span>
                <span style={{ ...at(L, y0 + i * 1.15), width: `${D}ch`, height: "1em", background: "color-mix(in srgb, currentColor 7%, transparent)" }} />
                {runs(strip(i)).map((r, k) => { const left = x; x += r.length; return r[0] === "." ? null : <span key={k} style={at(L + left, y0 + i * 1.15, { height: "1em", overflow: "hidden", color: r[0] === "n" ? "var(--ascii-3, #BF8700)" : "var(--ascii-1, #2F81F7)", opacity: r[0] === "p" ? 0.4 : 1, clipPath: "inset(-0.4px 0)" })}>{"█".repeat(r.length)}</span>; })}
                {today && nowX !== null ? <span style={{ ...at(L + nowX, y0 - 0.1), height: "1.2em", borderLeft: "1.5px solid currentColor" }} /> : null}
              </span>
            );
          })}
          {[0, 6, 12, 18].map((h) => <span key={h} aria-hidden="true" style={at(L + Math.round((h / 24) * D), y0 + 8.25, DIM)}>{clock(h, 0)}</span>)}
          {D > 40 ? <span aria-hidden="true" style={at(W - 3, y0 + 8.25, DIM)}>UTC</span> : null}
        </div>
        {first ? <><span style={at(0, foot)}><span aria-hidden="true" style={MARK}>█ </span><b>{when(first)}</b>{`  ${until(first)}`}</span><span style={at(2, foot + 1.25, DIM)}>{cut(then ? `then ${then}` : "and not again soon", W - 2)}</span></> : minute !== null && plan.sets ? <span style={at(0, foot, BAD)}>× No day like that is coming</span> : null}
        {presets.map((p, i) => <button key={p.label} type="button" disabled={disabled} aria-pressed={p.cron === cron} onClick={() => set(p.cron.split(" "))} style={{ ...BUTTON, ...at(taken[i].x, foot + (first ? 3.25 : 1.75) + taken[i].y), ...(p.cron === cron ? { fontWeight: 700, borderBottom: "1.5px solid var(--ascii-1, #2F81F7)" } : { ...DIM, borderBottom: "1px solid color-mix(in srgb, currentColor 45%, transparent)" }) }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.35em -1ch" }} />{p.label}</button>)}
      </div>
      {name ? <input type="hidden" name={name} value={cron} disabled={disabled} /> : null}
      <span role="status" style={HIDE}>{copied ? "Copied" : ""}</span>
    </div>
  );
}
