"use client";
// AsciiUI · Filter builder · https://asciiui.site/components/filter-builder
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type FilterField = {
  /** The key in your rows. */
  id: string;
  label: string;
  /** What it holds. "choice" offers its options, "yes" is true or false. Text if you leave it out. */
  type?: "text" | "number" | "date" | "choice" | "yes";
  options?: string[];
};
export type FilterRule = { field: string; op: string; value: string };
export type FilterGroup = { /** Whether all of them must be true, or any one. */ match: "all" | "any"; items: (FilterRule | FilterGroup)[] };
export type FilterBuilderProps = {
  fields?: FilterField[];
  /** The filter, if you keep it yourself. Plain data: save it, or send it to your server. */
  value?: FilterGroup;
  defaultValue?: FilterGroup;
  onChange?: (filter: FilterGroup) => void;
  /** Your rows, to say how many match as the filter changes. */
  rows?: Record<string, unknown>[];
  label?: string;
  /** How deep groups can go. 0 for a plain list. */
  depth?: number;
  /** Width in characters, or "auto" to fill the container, up to 92. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: accent, good, warning, danger. */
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
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const OPS: Record<NonNullable<FilterField["type"]>, string[]> = { text: ["contains", "doesn't contain", "is", "is not", "starts with", "is empty"], number: ["is", "is not", "over", "at least", "under", "at most"], date: ["on", "before", "after"], choice: ["is", "is not"], yes: ["is"] };
const isGroup = (v: FilterRule | FilterGroup): v is FilterGroup => "items" in v;
/** A rule with nothing to compare to yet is left out, so a half-made filter never hides every row. */
const ready = (r: FilterRule) => r.op === "is empty" || r.value.trim() !== "";

/** Whether a row passes a filter. Use it on your own list: rows.filter((r) => matches(r, filter)). */
export function matches(row: Record<string, unknown>, filter: FilterRule | FilterGroup): boolean {
  if (isGroup(filter)) {
    const live = filter.items.filter((v) => (isGroup(v) ? v.items.length > 0 : ready(v)));
    return !live.length || (filter.match === "all" ? live.every((v) => matches(row, v)) : live.some((v) => matches(row, v)));
  }
  if (!ready(filter)) return true;
  const { op, value } = filter, raw = row[filter.field], text = raw === undefined || raw === null ? "" : raw === true ? "yes" : raw === false ? "no" : String(raw), a = text.toLowerCase(), b = value.trim().toLowerCase(), n = parseFloat(text), m = parseFloat(value);
  switch (op) {
    case "contains": return a.includes(b);
    case "doesn't contain": return !a.includes(b);
    case "starts with": return a.startsWith(b);
    case "is empty": return a === "";
    case "over": return n > m;
    case "at least": return n >= m;
    case "under": return n < m;
    case "at most": return n <= m;
    // Dates written 2026-01-15 sort as text, so they compare as text.
    case "on": return a.slice(0, 10) === b;
    case "before": return a !== "" && a.slice(0, 10) < b;
    case "after": return a.slice(0, 10) > b;
    case "is not": return a !== b && !(typeof raw === "number" && n === m);
    default: return a === b || (typeof raw === "number" && n === m);
  }
}

const NONE: FilterField[] = [], EMPTY: FilterGroup = { match: "all", items: [] }, STEP = 7;
type Spot = { path: number[]; y: number; depth: number } & ({ kind: "rule"; rule: FilterRule } | { kind: "group"; group: FilterGroup; end: number });

/** Conditions anyone can read: brackets hold what belongs together, one press turns "all" into "any", and the count says what is left. */
export default function FilterBuilder({ fields = NONE, value, defaultValue = EMPTY, onChange, rows, label = "Show rows where", depth = 2, width = "auto", palette, color, className }: FilterBuilderProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null);
  const [autoCols, setAutoCols] = useState(76), [own, setOwn] = useState(defaultValue);
  const W = Math.min(92, width === "auto" ? autoCols : Math.max(34, Math.round(width))), filter = value ?? own, small = W < 62, IN = small ? 5 : STEP;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(34, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const save = (next: FilterGroup) => { if (value === undefined) setOwn(next); onChange?.(next); };
  /** The filter with one place in it changed. null takes it out, and a group left empty goes with it. */
  const edit = (group: FilterGroup, path: number[], fn: (v: FilterRule | FilterGroup) => FilterRule | FilterGroup | null): FilterGroup => {
    const [i, ...rest] = path, old = group.items[i], made = rest.length && isGroup(old) ? edit(old, rest, fn) : fn(old), next = made && isGroup(made) && !made.items.length ? null : made;
    return { ...group, items: next ? group.items.map((v, k) => (k === i ? next : v)) : group.items.filter((_, k) => k !== i) };
  };
  const change = (path: number[], fn: (v: FilterRule | FilterGroup) => FilterRule | FilterGroup | null) => save(path.length ? edit(filter, path, fn) : (fn(filter) as FilterGroup));
  const typeOf = (id: string) => fields.find((f) => f.id === id)?.type ?? "text", fresh = (id = fields[0]?.id ?? ""): FilterRule => ({ field: id, op: OPS[typeOf(id)][0], value: typeOf(id) === "yes" ? "yes" : typeOf(id) === "choice" ? fields.find((f) => f.id === id)?.options?.[0] ?? "" : "" });
  const add = (path: number[], what: FilterRule | FilterGroup) => change(path, (g) => (isGroup(g) ? { ...g, items: [...g.items, what] } : g));

  /** How wide a rule's value is, and whether it fits beside its field and its word. On a phone it goes under them if it doesn't. */
  const wideOf = (r: FilterRule) => { const t = typeOf(r.field); return r.op === "is empty" ? 0 : t === "choice" || t === "yes" ? r.value.length + 2 : t === "date" ? 17 : t === "number" ? 9 : 14; }, nameOf = (r: FilterRule) => fields.find((f) => f.id === r.field)?.label ?? r.field;
  const under2 = (r: FilterRule, left: number) => left + nameOf(r).length + r.op.length + 8 + wideOf(r) > W - 3;
  // Every row's place, from the top down. A group's bracket runs from its first row to its last.
  const place = (group: FilterGroup, path: number[], y: number): Spot[] => {
    const out: Spot[] = [], me: Spot = { kind: "group", group, path, y, end: y, depth: path.length };
    let at = y;
    group.items.forEach((v, i) => {
      if (isGroup(v)) { const inner = place(v, [...path, i], at); out.push(...inner); at = (inner[0] as Spot & { end: number }).end + 2.25; }
      else { out.push({ kind: "rule", rule: v, path: [...path, i], y: at, depth: path.length }); at += under2(v, path.length * IN + IN) ? 4 : 2.25; }
    });
    return [{ ...me, end: at }, ...out];
  };
  const spots = place(filter, [], 2.5), foot = (spots[0] as Spot & { end: number }).end + 2.25, count = useMemo(() => rows?.filter((r) => matches(r, filter)).length ?? 0, [rows, filter]), of = rows?.length ?? 0;
  const said = rows ? `${count.toLocaleString("en-US")} of ${of.toLocaleString("en-US")} match` : "", bar = Math.max(0, Math.min(40, W - said.length - 3)), part = of ? (count / of) * bar : 0;
  const under: CSSProperties = { borderBottom: "1px solid color-mix(in srgb, currentColor 45%, transparent)" }, INPUT: CSSProperties = { font: "inherit", color: "inherit", letterSpacing: 0, height: "1.75em", margin: 0, padding: 0, border: 0, borderRadius: 0, background: "none", boxSizing: "border-box", outlineColor: "var(--ascii-1, #2F81F7)", outlineOffset: 2, ...under };
  /** A real select, so phones show their own picker. It is as wide as the word in it. */
  const pick = (x: number, y: number, v: string, options: [string, string][], name: string, on: (v: string) => void, more?: CSSProperties) => {
    const text = options.find(([k]) => k === v)?.[1] ?? v;
    return <span style={{ ...at(x, y - 0.4), width: `${text.length + 2}ch` }}><select aria-label={name} value={v} onChange={(e) => on(e.target.value)} style={{ ...INPUT, width: "100%", appearance: "none", WebkitAppearance: "none", cursor: "pointer", ...more }}>{options.map(([k, t]) => <option key={k} value={k} style={{ color: "CanvasText", background: "Canvas" }}>{t}</option>)}</select><span aria-hidden="true" style={{ ...DIM, position: "absolute", right: 0, top: "0.375em", pointerEvents: "none" }}>▾</span></span>;
  };
  const small_ = (x: number, y: number, text: ReactNode, name: string, on: () => void, more?: CSSProperties) => <button type="button" aria-label={name} onClick={on} style={{ ...BUTTON, ...at(x, y), ...more }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.6em -1ch" }} />{text}</button>;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ position: "relative", width: `${W}ch`, height: `${foot + (rows ? 1.25 : 0)}em`, marginBlock: 4 }}>
        <span style={at(0, 0, { fontWeight: 700 })}>{cut(label, W - 8)}</span>
        {filter.items.length ? small_(W - 5, 0, "clear", "Clear the filter", () => save({ match: "all", items: [] }), DIM) : null}
        {spots.map((s) => {
          const x = s.depth * IN, id = s.path.join(".") || "all";
          if (s.kind === "group") {
            // The bracket, with its word half way down. The last row under it adds more.
            const n = s.group.items.length, tall = Math.max(0, Math.round(s.end - s.y)), mid = (s.y + s.end) / 2, any = s.group.match === "any", ax = x + (n ? IN : 0), y1 = s.end;
            return (
              <div key={`g${id}`} role="group" aria-label={any ? "Any of" : "All of"} style={{ display: "contents" }}>
                {n ? (
                  <>
                    <span aria-hidden="true" style={{ ...at(x + (small ? 3.5 : 4.5), s.y + 0.5), width: small ? "1ch" : "1.5ch", height: `${tall}em`, boxSizing: "border-box", border: "1.5px solid", borderRight: 0, borderRadius: "5px 0 0 5px", color: any ? "var(--ascii-3, #BF8700)" : "var(--ascii-1, #2F81F7)", opacity: 0.8 }} />
                    <button type="button" aria-label={any ? "Any of these. Press for all" : "All of these. Press for any"} onClick={() => change(s.path, (g) => (isGroup(g) ? { ...g, match: any ? "all" : "any" } : g))} style={{ ...BUTTON, ...at(x, mid), fontWeight: 700, color: any ? "var(--ascii-3, #BF8700)" : "var(--ascii-1, #2F81F7)" }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.8em -0.5ch" }} />{any ? "any" : "all"}</button>
                  </>
                ) : null}
                {small_(ax, y1, <><span aria-hidden="true" style={HOT}>+ </span><span style={under}>condition</span></>, "Add a condition", () => add(s.path, fresh()))}
                {s.depth < depth && n ? small_(ax + 14, y1, <><span aria-hidden="true" style={HOT}>+ </span><span style={under}>group</span></>, "Add a group", () => add(s.path, { match: s.group.match === "all" ? "any" : "all", items: [fresh()] })) : null}
              </div>
            );
          }
          const { rule, path, y } = s, f = fields.find((v) => v.id === rule.field), type = f?.type ?? "text", left = x + IN, name = nameOf(rule), low = under2(rule, left), set = (v: Partial<FilterRule>) => change(path, (r) => ({ ...(r as FilterRule), ...v }));
          const opX = left + name.length + 4, vx = low ? left : opX + rule.op.length + 4, vy = low ? y + 1.75 : y, room = W - vx - 4, options = type === "yes" ? ["yes", "no"] : f?.options ?? [];
          return (
            <div key={`r${id}`} role="group" aria-label={`${name} ${rule.op} ${rule.value}`} style={{ display: "contents" }}>
              {pick(left, y, rule.field, fields.map((v) => [v.id, v.label]), "What", (v) => change(path, (r) => (typeOf(v) === type && type !== "choice" ? { ...(r as FilterRule), field: v } : fresh(v))), { fontWeight: 700 })}
              {pick(opX, y, rule.op, OPS[type].map((o) => [o, o]), "How", (v) => set({ op: v }), DIM)}
              {rule.op === "is empty" ? null : type === "choice" || type === "yes" ? pick(vx, vy, rule.value, options.map((o) => [o, o]), "Value", (v) => set({ value: v })) : (
                <input aria-label="Value" type={type === "date" ? "date" : "text"} inputMode={type === "number" ? "decimal" : undefined} value={rule.value} placeholder={type === "number" ? "0" : "anything"} onChange={(e) => set({ value: e.target.value })} spellCheck={false} style={{ ...INPUT, position: "absolute", left: `${vx}ch`, top: `${vy - 0.4}em`, width: `${Math.max(6, Math.min(room, type === "date" ? 17 : type === "number" ? 9 : 24))}ch`, colorScheme: "light dark", borderBottom: `1px ${ready(rule) ? "solid" : "dashed"} color-mix(in srgb, currentColor 45%, transparent)` }} />
              )}
              {small_(W - 1, y, "×", `Remove ${name} ${rule.op} ${rule.value}`, () => change(path, () => null), DIM)}
            </div>
          );
        })}
        {rows ? <><span role="status" style={at(0, foot, { fontWeight: 700 })}>{said}</span><span aria-hidden="true" style={{ ...at(W - bar, foot), width: `${bar}ch`, height: "1em", overflow: "hidden", color: "color-mix(in srgb, currentColor 22%, transparent)", clipPath: "inset(-0.4px 0)" }}>{"░".repeat(bar)}<span style={{ position: "absolute", left: 0, top: 0, width: `${part.toFixed(2)}ch`, overflow: "hidden", height: "1em", ...HOT }}>{"█".repeat(Math.ceil(part))}</span></span></> : null}
      </div>
    </div>
  );
}
