"use client";
// AsciiUI · Process monitor · https://asciiui.site/components/process-monitor
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type Proc = { pid: number; user: string; cpu: number; mem: number; time: number | string; cmd: string };
export type MemUse = { used: number; total: number };
export type SortKey = "pid" | "user" | "cpu" | "mem" | "time" | "cmd";
export type SystemSnapshot = { cpus: number[]; mem: MemUse; swap?: MemUse; procs: Proc[]; uptime: number };

export type ProcessMonitorProps = {
  /** Load of each core, 0 to 100. */
  cpus?: number[];
  /** Memory in bytes. */
  mem?: MemUse;
  /** Swap in bytes; leave out to hide its meter. */
  swap?: MemUse;
  /** Processes: cpu and mem in percent, time in seconds of CPU (or a ready string). */
  procs?: Proc[];
  /** The column the table starts sorted by. */
  sortBy?: SortKey;
  /** Seconds since boot. */
  uptime?: number;
  /** Process rows to show. */
  rows?: number;
  /** Width in characters, or "auto" to fill the container. */
  width?: number | "auto";
  /** Called when a visitor clicks a column header. */
  onSortChange?: (key: SortKey) => void;
  /** What the panel shows, for screen readers and the hidden table. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: low, mid and high load are --ascii-2, --ascii-3 and --ascii-4. */
  palette?: string[];
  color?: string;
  className?: string;
};

type Tone = "fg" | "dim" | "low" | "mid" | "high" | "inv";
type Seg = [string, Tone];
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const BUTTON: CSSProperties = { font: "inherit", color: "inherit", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", lineHeight: 1, letterSpacing: 0 };
const TONE: Record<Tone, CSSProperties | undefined> = {
  fg: undefined, dim: { color: "var(--ascii-dim, color-mix(in srgb, currentColor 45%, transparent))" },
  low: { color: "var(--ascii-2, #2DA44E)" }, mid: { color: "var(--ascii-3, #BF8700)" }, high: { color: "var(--ascii-4, #CF222E)" },
  // Inverted on any background: white on the text's place, then difference against the page.
  inv: { background: "#fff", color: "#000", mixBlendMode: "difference", display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" },
};
const COLS: { key: SortKey; head: string; w: number; right: boolean; min: number }[] = [
  { key: "pid", head: "PID", w: 6, right: true, min: 0 }, { key: "user", head: "USER", w: 9, right: false, min: 50 },
  { key: "cpu", head: "CPU%", w: 6, right: true, min: 0 }, { key: "mem", head: "MEM%", w: 6, right: true, min: 0 },
  { key: "time", head: "TIME+", w: 10, right: true, min: 62 }, { key: "cmd", head: "Command", w: 0, right: false, min: 0 },
];

const clamp = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 0);
const bytes = (b: number) => { const u = ["B", "K", "M", "G", "T"]; let i = 0; while (b >= 1024 && i < 4) { b /= 1024; i++; } return `${b >= 100 || i === 0 ? Math.round(b) : b.toFixed(b >= 10 ? 1 : 2)}${u[i]}`; };
const cputime = (t: number | string) => (typeof t === "string" ? t : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, "0")}`);
const since = (s: number) => { const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60, x = Math.floor(s % 60); return `${d ? d + "d " : ""}${[h, m, x].map((n) => String(n).padStart(2, "0")).join(":")}`; };
const fit = (s: string, w: number, right: boolean) => (s.length > w ? s.slice(0, Math.max(1, w - 1)) + "…" : right ? s.padStart(w) : s.padEnd(w));

/** A meter in brackets: bars split into low, mid and high bands, the reading right-aligned inside. */
function meter(label: string, value: number, text: string, w: number): Seg[] {
  const inner = Math.max(4, w - label.length - 2), n = Math.round((clamp(value) / 100) * inner);
  const cells: Seg[] = Array.from({ length: inner }, (_, j): Seg => (j < n ? ["|", j < inner * 0.5 ? "low" : j < inner * 0.8 ? "mid" : "high"] : [" ", "fg"]));
  [...text.slice(-inner)].forEach((c, j, a) => (cells[inner - a.length + j] = [c, "dim"]));
  return [[label, "dim"], ["[", "fg"], ...cells, ["]", "fg"]];
}
const merge = (segs: Seg[]) => segs.reduce<Seg[]>((out, [s, t]) => (out.length && out[out.length - 1][1] === t ? ((out[out.length - 1] = [out[out.length - 1][0] + s, t]), out) : [...out, [s, t]]), []);
const line = (segs: Seg[], key: number | string): ReactNode => <span key={key}>{merge(segs).map(([s, t], i) => <span key={i} style={TONE[t]}>{s}</span>)}{"\n"}</span>;

/** A system monitor panel: CPU, memory and swap meters, then a process table sorted by the column you click. */
export default function ProcessMonitor(props: ProcessMonitorProps) {
  const { sortBy = "cpu", rows = 8, width = "auto", onSortChange, title = "System monitor", palette, color, className } = props;
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const [autoCols, setAutoCols] = useState(80);
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean; from: SortKey }>({ key: sortBy, desc: sortBy !== "user" && sortBy !== "cmd", from: sortBy });
  // While the pointer or focus is on the panel it holds still, so a row can be read or a header clicked.
  const [held, setHeld] = useState<ProcessMonitorProps | null>(null);
  const W = width === "auto" ? autoCols : Math.max(40, Math.round(width));
  const { cpus = [], mem, swap, procs = [], uptime } = held ?? props;
  const active = sort.from === sortBy ? sort : { key: sortBy, desc: sortBy !== "user" && sortBy !== "cmd", from: sortBy };

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(40, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Meters: two columns of cores when there is room, one otherwise; memory and swap full width.
  const two = W >= 72 && cpus.length > 1, colW = two ? Math.floor((W - 2) / 2) : W, lw = String(cpus.length).length + 1;
  const cores = cpus.map((v, i) => meter(String(i + 1).padStart(lw - 1) + " ", v, `${clamp(v).toFixed(1)}%`, colW));
  const meters: Seg[][] = [];
  for (let i = 0; i < cores.length; i += two ? 2 : 1) meters.push(two && cores[i + 1] ? [...cores[i], ["  ", "fg"], ...cores[i + 1]] : cores[i]);
  const ml = Math.max(lw, 4);
  if (mem) meters.push(meter("Mem".padEnd(ml), (mem.used / mem.total) * 100, `${bytes(mem.used)}/${bytes(mem.total)}`, W));
  if (swap) meters.push(meter("Swp".padEnd(ml), swap.total ? (swap.used / swap.total) * 100 : 0, `${bytes(swap.used)}/${bytes(swap.total)}`, W));
  const avg = cpus.length ? cpus.reduce((a, v) => a + clamp(v), 0) / cpus.length : 0;
  const status = `Tasks ${procs.length}${uptime !== undefined ? ` · up ${since(uptime)}` : ""}`;
  meters.push([[fit(status, W - (held ? 8 : 0), false), "dim"], ...(held ? [[" ❚❚ held", "fg"] as Seg] : [])]);

  // Table: columns drop from the narrowest screens first (time, then user); the command takes what is left.
  const cols = COLS.filter((c) => W >= c.min);
  const cmdW = Math.max(7, W - cols.reduce((n, c) => n + (c.w ? c.w + 1 : 0), 0));
  const width0 = (c: (typeof COLS)[number]) => (c.key === "cmd" ? cmdW : c.w);
  const value = (p: Proc, k: SortKey) => (k === "time" && typeof p.time === "string" ? p.time : p[k]);
  const sorted = [...procs].sort((a, b) => {
    const x = value(a, active.key), y = value(b, active.key);
    const d = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
    return (active.desc ? -d : d) || a.pid - b.pid;
  });
  const cell = (p: Proc, k: SortKey) => (k === "cpu" || k === "mem" ? clamp(p[k]).toFixed(1) : k === "time" ? cputime(p.time) : String(p[k]));
  const click = (key: SortKey) => {
    const desc = key === active.key ? !active.desc : key !== "user" && key !== "cmd";
    setSort({ key, desc, from: sortBy });
    onSortChange?.(key);
  };

  const top = sorted[0], busiest = cpus.reduce((b, v, i) => (v > cpus[b] ? i : b), 0);
  const summary = `${title}: CPU ${avg.toFixed(0)}% on average across ${cpus.length} core${cpus.length === 1 ? "" : "s"}${cpus.length ? `, busiest core ${busiest + 1} at ${clamp(cpus[busiest]).toFixed(0)}%` : ""}`
    + `${mem ? `; memory ${bytes(mem.used)} of ${bytes(mem.total)} (${((mem.used / mem.total) * 100).toFixed(0)}%)` : ""}${top ? `; top process ${top.cmd} at ${clamp(top.cpu).toFixed(1)}% CPU` : ""}.`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div
      ref={box}
      className={className}
      onPointerEnter={() => setHeld(props)}
      onPointerLeave={() => setHeld(null)}
      onFocus={() => setHeld((h) => h ?? props)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHeld(null)}
      style={{ position: "relative", width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}
    >
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <pre role="img" aria-label={summary} style={PRE}>
        <span aria-hidden="true">{meters.map(line)}{"\n"}</span>
      </pre>
      <pre style={PRE}>
        <span role="group" aria-label="Sort processes by">
          {cols.map((c, i) => {
            const on = c.key === active.key, text = fit(c.head + (on ? (active.desc ? "▾" : "▴") : ""), width0(c), c.right);
            return (
              <span key={c.key}>
                {i ? " " : ""}
                <button type="button" onClick={() => click(c.key)} aria-pressed={on} aria-label={`Sort by ${c.head}${on ? (active.desc ? ", descending" : ", ascending") : ""}`} style={{ ...BUTTON, ...(on ? TONE.inv : TONE.dim) }}>{text}</button>
              </span>
            );
          })}
          {"\n"}
        </span>
        <span aria-hidden="true">
          {Array.from({ length: Math.max(1, Math.round(rows)) }, (_, r) => {
            const p = sorted[r];
            if (!p) return line([[r === 0 && !procs.length ? "┆ no processes" : " ", "dim"]], r);
            const hot = clamp(p.cpu) >= 80 ? "high" : clamp(p.cpu) >= 50 ? "mid" : "fg";
            return line(cols.flatMap((c, i): Seg[] => [[i ? " " : "", "fg"], [fit(cell(p, c.key), width0(c), c.right), c.key === "cpu" ? hot : c.key === "pid" || c.key === "user" ? "dim" : "fg"]]), r);
          })}
        </span>
      </pre>
      <table style={HIDDEN}>
        <caption>{title}: processes by {active.key}</caption>
        <thead><tr>{COLS.map((c) => <th key={c.key} scope="col">{c.head}</th>)}</tr></thead>
        <tbody>{sorted.map((p) => <tr key={p.pid}>{COLS.map((c) => (c.key === "pid" ? <th key={c.key} scope="row">{p.pid}</th> : <td key={c.key}>{cell(p, c.key)}</td>))}</tr>)}</tbody>
      </table>
    </div>
  );
}

/** mulberry32: a small seeded random number generator, so the demo is the same on every load. */
function mulberry32(a: number) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const DEMO_PROCS: [string, string, number, number][] = [
  ["app", "node server.js --port 8080", 24, 6.2], ["postgres", "postgres: writer process", 9, 11.4], ["www", "nginx: worker process", 6, 0.8],
  ["redis", "redis-server 127.0.0.1:6379", 4, 2.1], ["app", "node worker.js --queue mail", 14, 3.9], ["root", "containerd", 2, 1.4],
  ["deploy", "python3 ingest.py --batch 500", 31, 4.6], ["root", "systemd-journald", 1, 0.3], ["www", "nginx: worker process", 5, 0.8],
  ["app", "ascii-render --watch src", 11, 2.7], ["root", "sshd: deploy@pts/0", 0.4, 0.1], ["postgres", "postgres: autovacuum", 3, 1.9],
];

/**
 * Demo data, not real readings: a believable machine (8 cores, 16 GiB) whose numbers change once a second, the same on
 * every load for a given seed. For previews and placeholders; pass your own readings to ProcessMonitor in production.
 */
export function useDemoSystem(seed = 1, paused = false): SystemSnapshot {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setStep((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [paused]);
  const rand = mulberry32(seed * 100_003 + step), wave = (k: number) => Math.sin(step * 0.35 + k * 1.7 + seed);
  const procs = DEMO_PROCS.map(([user, cmd, cpu, mem], i) => ({
    pid: 1000 + ((seed * 7 + i * 389) % 9000), user, cmd,
    cpu: Math.max(0, Math.round((cpu * (1 + 0.6 * wave(i)) + rand() * 3) * 10) / 10),
    mem: Math.round((mem + rand() * 0.2) * 10) / 10, time: Math.round((cpu * 41 + step * cpu * 0.01) * 100) / 100,
  }));
  const cpus = Array.from({ length: 8 }, (_, k) => Math.round(Math.min(99, Math.max(2, 38 + 30 * wave(k + 20) + (k === 3 ? 35 : 0) + rand() * 12)) * 10) / 10);
  const GiB = 1024 ** 3;
  return { cpus, procs, uptime: 3 * 86400 + 4 * 3600 + 731 + step, mem: { used: Math.round((5.6 + wave(40) * 0.4 + rand() * 0.1) * GiB), total: 16 * GiB }, swap: { used: Math.round(0.21 * GiB), total: 2 * GiB } };
}
