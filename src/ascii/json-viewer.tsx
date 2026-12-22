"use client";
// AsciiUI · JSON viewer · https://asciiui.site/components/json-viewer
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

export type JsonViewerProps = {
  /** Any value that JSON can hold. */
  data?: unknown;
  /** What it is called: the header, and the start of every path. */
  name?: string;
  /** How many levels are open to begin with: 1 shows the top one, 2 opens what is in it. */
  depth?: number;
  /** Show the search field. */
  search?: boolean;
  /** Rows before it scrolls. */
  maxRows?: number;
  /** Children of one list shown at a time. The rest open on demand, so a long one stays quick. */
  page?: number;
  /** Called with the path and value of the row someone chose. */
  onSelect?: (path: string, value: unknown) => void;
  onCopy?: (text: string) => void;
  /** The row to stand on, as a path from the root, if you decide that yourself. */
  active?: string;
  /** Width in characters, or "auto" to fill the container, up to 110. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 numbers and the chosen row, --ascii-2 text, --ascii-3 found words and dates, --ascii-4 false and null. */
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
const BAD: CSSProperties = { color: "var(--ascii-4, #CF222E)" };
const MARK: CSSProperties = { color: "var(--ascii-3, #BF8700)" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
/** A frame behind what it holds. Each cut leaves a gap in the border, for words set into it: row, first column, length. */
const frame = (w: number, h: number, tone?: CSSProperties, cuts: [number, number, number][] = [], art = "╭─╮│╰╯") => (
  <pre aria-hidden="true" style={{ ...PRE, ...at(0, 0), pointerEvents: "none" }}>
    {Array.from({ length: h }, (_, y) => {
      const row = [...(y === 0 ? art[0] + art[1].repeat(w - 2) + art[2] : y === h - 1 ? art[4] + art[1].repeat(w - 2) + art[5] : art[3] + " ".repeat(w - 2) + art[3])];
      cuts.forEach(([r, x, n]) => { if (r === y) row.fill(" ", x, x + n); });
      return <span key={y}><span style={{ ...LINE, ...(tone ? { opacity: 1, ...tone } : null) }}>{row.join("")}</span>{"\n"}</span>;
    })}
  </pre>
);
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const ROW = 1.5;
type Row = { path: string; key: string; value: unknown; level: number; kids: number; open: boolean; more?: number; parent: string; set: number; pos: number };
const holds = (v: unknown): v is object => typeof v === "object" && v !== null;
const list = (v: unknown): [string, unknown][] => (Array.isArray(v) ? v.map((x, i) => [`${i}`, x]) : holds(v) ? Object.entries(v) : []);
const join = (path: string, key: string, inList: boolean) => (inList ? `${path}[${key}]` : /^[A-Za-z_$][\w$]*$/.test(key) ? `${path}.${key}` : `${path}[${JSON.stringify(key)}]`);
const spell = (v: unknown) => (typeof v === "string" ? `"${v.replace(/\n/g, "\\n")}"` : `${v}`);
/** A date written for machines, in words: "14 Mar 2026, 09:30". */
const day = (s: string) => { const m = /^(\d{4})-(\d\d)-(\d\d)(?:T(\d\d:\d\d))?/.exec(s); return m && +m[2] > 0 && +m[2] < 13 ? `${+m[3]} ${"JanFebMarAprMayJunJulAugSepOctNovDec".slice(+m[2] * 3 - 3, +m[2] * 3)} ${m[1]}${m[4] ? `, ${m[4]}` : ""}` : ""; };

/** JSON to walk through: folds that say what is inside them, a search that opens the way to what it finds, and the path of any row ready to copy. */
export default function JsonViewer({ data, name = "data", depth = 1, search = true, maxRows = 16, page = 50, onSelect, onCopy, active, width = "auto", palette, color, className }: JsonViewerProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), pane = useRef<HTMLDivElement>(null);
  const [autoCols, setAutoCols] = useState(64), [turned, setTurned] = useState<Record<string, boolean>>({}), [pages, setPages] = useState<Record<string, number>>({}), [own, setOwn] = useState<string | null>(null), [query, setQuery] = useState(""), [copied, setCopied] = useState(""), [focused, setFocused] = useState(false);
  const W = Math.min(110, width === "auto" ? autoCols : Math.max(30, Math.round(width))), on = active ?? own, q = query.trim().toLowerCase();

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(30, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(""), 1600); return () => clearTimeout(t); }, [copied]);

  // With a search, only what matches and the way down to it stays.
  let found = 0;
  const rows: Row[] = [];
  const walk = (value: unknown, key: string, path: string, level: number, parent: string, set: number, pos: number): boolean => {
    const kids = list(value), i = rows.length, hit = q !== "" && level > 0 && (key.toLowerCase().includes(q) || (!holds(value) && spell(value).toLowerCase().includes(q)));
    if (hit) found++;
    const open = kids.length > 0 && (!level || (q ? true : turned[path] ?? level < depth)), arr = Array.isArray(value);
    // The header already names the whole, so only its contents are listed.
    if (level || !holds(value)) rows.push({ path, key, value, level: Math.max(0, level - 1), kids: kids.length, open, parent, set, pos });
    if (!open) { if (q && !hit) rows.splice(i); return hit; }
    const upTo = q ? kids.length : pages[path] ?? page;
    let any = false;
    kids.slice(0, upTo).forEach(([k, v], n) => { if (walk(v, k, join(path, k, arr), level + 1, path, kids.length, n + 1)) any = true; });
    if (q && !any) { if (hit) { rows.splice(i + 1); rows[i].open = false; } else rows.splice(i); return hit; }
    if (kids.length > upTo) rows.push({ path: `${path} more`, key: "", value: null, level, kids: 0, open: false, more: kids.length - upTo, parent: path, set: kids.length, pos: upTo + 1 });
    return hit || any;
  };
  if (data !== undefined) walk(data, name, name, 0, "", 1, 1);
  const at0 = rows.findIndex((r) => r.path === on), row = at0 < 0 ? undefined : rows[at0];

  const look = (path: string) => requestAnimationFrame(() => { const el = pane.current, r = [...(el?.querySelectorAll<HTMLElement>("[data-path]") ?? [])].find((v) => v.dataset.path === path); if (el && r) { if (r.offsetTop < el.scrollTop) el.scrollTop = r.offsetTop; else if (r.offsetTop + r.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = r.offsetTop + r.offsetHeight - el.clientHeight; } });
  const stand = (r: Row | undefined, focus = false) => { if (!r) return; setOwn(r.path); setCopied(""); look(r.path); if (focus) requestAnimationFrame(() => [...(pane.current?.querySelectorAll<HTMLElement>("[data-path]") ?? [])].find((v) => v.dataset.path === r.path)?.focus({ preventScroll: true })); if (!r.more) onSelect?.(r.path, r.value); };
  const turn = (r: Row, open = !r.open) => { if (r.more) setPages({ ...pages, [r.parent]: (pages[r.parent] ?? page) + page }); else if (r.kids && !q) setTurned({ ...turned, [r.path]: open }); };
  const key = (e: KeyboardEvent, i: number) => {
    const r = rows[i], go = (n: number) => { e.preventDefault(); stand(rows[Math.max(0, Math.min(rows.length - 1, n))], true); };
    if (e.key === "ArrowDown") go(i + 1);
    else if (e.key === "ArrowUp") go(i - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(rows.length - 1);
    else if (e.key === "ArrowRight") { if (r.kids && !r.open) { e.preventDefault(); turn(r, true); } else if (r.open) go(i + 1); }
    else if (e.key === "ArrowLeft") { if (r.open && !q) { e.preventDefault(); turn(r, false); } else { const p = rows.findIndex((v) => v.path === r.parent); if (p >= 0) go(p); } }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); turn(r); }
    else if ((e.metaKey || e.ctrlKey) && e.key === "c" && !getSelection()?.toString()) { e.preventDefault(); copy(false); }
  };
  const copy = async (path: boolean) => {
    if (!row) return;
    const text = path ? row.path : typeof row.value === "string" ? row.value : JSON.stringify(row.value, null, 2);
    try { await navigator.clipboard.writeText(text); setCopied(path ? "path" : "value"); onCopy?.(text); } catch { setCopied("no"); }
  };

  /** What is inside a closed fold: its first keys, or how many. */
  const inside = (v: object, room: number) => { if (Array.isArray(v)) return `${v.length} item${v.length === 1 ? "" : "s"}`; const k = Object.keys(v); let s = "", n = 0; while (n < k.length && s.length + k[n].length + 6 < room) s += (n ? ", " : "") + k[n++]; return s ? s + (n < k.length ? `, +${k.length - n}` : "") : `${k.length} key${k.length === 1 ? "" : "s"}`; };
  const lit = (s: string): ReactNode => { const i = q ? s.toLowerCase().indexOf(q) : -1; return i < 0 ? s : <>{s.slice(0, i)}<mark style={{ background: "color-mix(in srgb, var(--ascii-3, #BF8700) 42%, transparent)", color: "inherit" }}>{s.slice(i, i + q.length)}</mark>{s.slice(i + q.length)}</>; };
  const view = Math.min(maxRows, Math.max(rows.length, 3)), find = search ? Math.min(24, W - name.length - 8) : 0, count = q ? `${found} found` : "", room = W - 4;
  const path = row ? (row.more ? `${row.more} more` : row.path) : "", right = 24, tail = (s: string, n: number) => (s.length > n ? "…" + s.slice(s.length - n + 1) : s), low = W < 56;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ position: "relative", width: `${W}ch`, height: `${Math.ceil(view * ROW) + (low ? 8 : 7)}em`, marginBlock: 4 }}>
        {frame(W, Math.ceil(view * ROW) + (low ? 8 : 7))}
        <span style={at(3, 1)}><b>{cut(name, W - find - 8)}</b>{holds(data) && W - find - name.length > 22 ? <span style={DIM}>{`  ${list(data).length} ${Array.isArray(data) ? "items" : "keys"}`}</span> : null}</span>
        {search ? (
          <>
            <input type="text" role="searchbox" aria-label={`Search ${name}`} placeholder="search" value={query} spellCheck={false} autoComplete="off" onChange={(e) => { setQuery(e.target.value); if (pane.current) pane.current.scrollTop = 0; }} onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); stand(rows[0], true); } else if (e.key === "Escape" && query) { e.preventDefault(); setQuery(""); } }} style={{ all: "unset", ...at(W - find - 3, 0.5), boxSizing: "border-box", width: `${find}ch`, height: "2em", font: "inherit", borderBottom: "1px solid color-mix(in srgb, currentColor 32%, transparent)", caretColor: "var(--ascii-1, #2F81F7)" }} />
            <span role="status" style={at(W - 3 - count.length, 1, { ...(found ? DIM : BAD), pointerEvents: "none" })}>{count}</span>
          </>
        ) : null}
        <span aria-hidden="true" style={at(1, 2.25, LINE)}>{"─".repeat(W - 2)}</span>
        <div ref={pane} role="tree" aria-label={name} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} style={{ position: "absolute", left: "1ch", top: "3.25em", width: `${W - 2}ch`, height: `${view * ROW}em`, overflowX: "hidden", overflowY: rows.length > view ? "auto" : "hidden", overscrollBehavior: "contain", scrollbarWidth: "thin" }}>
          {rows.map((r, i) => {
            const me = r.path === on, x = 2 + r.level * 2, inList = r.parent ? !r.more && /\[\d+\]$/.test(r.path) : false, left = room - x - r.key.length - 4, text = holds(r.value) ? "" : cut(spell(r.value), Math.max(4, left)), when = typeof r.value === "string" ? day(r.value) : "", tint = typeof r.value === "string" && /^#([\da-f]{3}|[\da-f]{6})$/i.test(r.value) ? r.value : "";
            return (
              <div
                key={r.path} role="treeitem" data-path={r.path} aria-level={r.level + 1} aria-setsize={r.set} aria-posinset={r.pos} aria-selected={me} aria-expanded={r.kids ? r.open : undefined} tabIndex={me || (at0 < 0 && !i) ? 0 : -1} aria-label={r.more ? `Show more, ${r.more} left` : `${r.key}: ${holds(r.value) ? (Array.isArray(r.value) ? "list, " : "") + inside(r.value, 60) : `${r.value}`}${when ? `, ${when}` : ""}`}
                onClick={() => { stand(r); turn(r); }} onKeyDown={(e) => key(e, i)} onFocus={() => { if (!me) stand(r); }}
                style={{ position: "relative", height: `${ROW}em`, lineHeight: `${ROW}em`, whiteSpace: "pre", cursor: r.kids || r.more ? "pointer" : "default", outline: "none", background: me ? `color-mix(in srgb, var(--ascii-1, #2F81F7) ${focused ? 24 : 15}%, transparent)` : undefined }}
              >
                {me ? <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "0.5ch", background: "var(--ascii-1, #2F81F7)" }} /> : null}
                {Array.from({ length: r.level }, (_, d) => <span key={d} aria-hidden="true" style={{ position: "absolute", left: `${1.5 + d * 2}ch`, top: 0, bottom: 0, width: 1, background: "color-mix(in srgb, currentColor 22%, transparent)" }} />)}
                <span aria-hidden="true" style={at(x - 1, 0)}>
                  {r.more ? <span style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>{`  ${Math.min(page, r.more)} more of ${r.more}`}</span> : (
                    <>
                      <span style={DIM}>{r.kids ? (r.open ? "▾ " : "▸ ") : "  "}</span>
                      <span style={inList ? DIM : r.kids ? { fontWeight: 700 } : undefined}>{lit(r.key)}</span>
                      {holds(r.value) ? <span style={DIM}>{r.kids ? (r.open ? (Array.isArray(r.value) ? `  ${r.kids}` : "") : `  ${Array.isArray(r.value) ? "[" : "{"} ${inside(r.value, left - 4)} ${Array.isArray(r.value) ? "]" : "}"}`) : `  ${Array.isArray(r.value) ? "[ ]" : "{ }"}`}</span> : (
                        <><span style={DIM}>{"  "}</span>{tint ? <span style={{ color: tint }}>██ </span> : null}<span style={typeof r.value === "string" ? GOOD : typeof r.value === "number" ? HOT : r.value === null ? DIM : MARK}>{lit(text)}</span>{when && left > text.length + when.length + 3 ? <span style={DIM}>{`  ${when}`}</span> : null}</>
                      )}
                    </>
                  )}
                </span>
              </div>
            );
          })}
          {rows.length ? null : <div style={{ ...DIM, padding: "0.25em 2ch" }}>{q ? "Nothing like that in here." : "Nothing to show yet."}</div>}
        </div>
        <span aria-hidden="true" style={at(1, 3.25 + view * ROW, LINE)}>{"─".repeat(W - 2)}</span>
        <span aria-hidden="true" style={at(3, 4.5 + view * ROW, row ? undefined : DIM)}>{row ? tail(path, low ? W - 6 : W - right - 8) : "choose a row for its path"}</span>
        {row && !row.more ? (
          <span style={low ? at(3, 5.75 + view * ROW) : { ...at(0, 4.5 + view * ROW), left: undefined, right: "3ch" }}>
            {(["path", "value"] as const).map((k, i) => <button key={k} type="button" onClick={() => copy(k === "path")} style={{ ...BUTTON, marginLeft: i ? "2ch" : 0 }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.5em -1ch" }} />{copied === k ? <><span style={GOOD}>✓</span> copied{k === "value" ? "   " : "  "}</> : <span style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>copy {k}</span>}</button>)}
          </span>
        ) : null}
      </div>
      <span role="status" style={HIDE}>{copied === "no" ? "Copying was not allowed" : copied ? `Copied the ${copied}` : ""}</span>
    </div>
  );
}
