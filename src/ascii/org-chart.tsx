"use client";
// AsciiUI · Org chart · https://asciiui.site/components/org-chart
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type OrgPerson = {
  /** Only needed if two people share a name. */
  id?: string;
  name: string;
  role?: string;
  /** Which colour their edge takes, 1 to 5: one for each team. Those below take it too, unless they have their own. */
  hue?: number;
  /** A place nobody holds yet. Drawn dashed. */
  open?: boolean;
  /** Who answers to them. */
  reports?: OrgPerson[];
};
export type OrgChartProps = {
  /** The person at the top, with everyone else inside. */
  root?: OrgPerson;
  title?: string;
  /** How many levels are open to begin with. */
  depth?: number;
  /** The one chosen, by id or name, if you keep it yourself. */
  selected?: string | null;
  defaultSelected?: string | null;
  onSelect?: (person: OrgPerson) => void;
  /** How wide a box is, in characters. */
  boxWidth?: number;
  /** Width in characters, or "auto" to fill the container. Under 60 it becomes an outline; wider than its space, it scrolls. */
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
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const HUES = ["var(--ascii-1, #2F81F7)", "var(--ascii-2, #2DA44E)", "var(--ascii-3, #BF8700)", "var(--ascii-4, #CF222E)", "#8E63CE"];
// A line's character from the ways it goes: 1 up, 2 right, 4 down, 8 left.
const JOINTS: Record<number, string> = { 1: "│", 2: "─", 3: "╰", 4: "│", 5: "│", 6: "╭", 7: "├", 8: "─", 9: "╯", 10: "─", 11: "┴", 12: "╮", 13: "┤", 14: "┬", 15: "┼" };
type Spot = { p: OrgPerson; id: string; x: number; y: number; w: number; level: number; up?: Spot; kids: number; below: number; folded: boolean; hue: number; pos: number; set: number; side: boolean };
const idOf = (p: OrgPerson) => p.id ?? p.name, everyone = (p: OrgPerson): number => (p.reports ?? []).reduce((n, r) => n + 1 + everyone(r), 0), BH = 4;

/** Who answers to whom. Teams stack under their lead to save room, branches fold with a count of who is inside, and choosing someone lights the way up to the top. */
export default function OrgChart({ root, title = "The team", depth = 3, selected, defaultSelected = null, onSelect, boxWidth = 22, width = "auto", palette, color, className }: OrgChartProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), tree = useRef<HTMLDivElement>(null), follow = useRef<string | null>(null);
  const [autoCols, setAutoCols] = useState(96), [turned, setTurned] = useState<Record<string, boolean>>({}), [own, setOwn] = useState<string | null>(defaultSelected), [cursor, setCursor] = useState<string | null>(null);
  const W = width === "auto" ? autoCols : Math.max(30, Math.round(width)), narrow = W < 60, on = selected === undefined ? own : selected;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(30, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const shut = (p: OrgPerson, level: number) => turned[idOf(p)] ?? level >= depth, spots: Spot[] = [];
  /** Places a person and all below them, and returns the room it took and where a line from above should land. */
  const lay = (p: OrgPerson, x: number, y: number, level: number, hue: number, pos: number, set: number, side: boolean, up?: Spot): { w: number; h: number; me: Spot } => {
    const reports = p.reports ?? [], folded = reports.length > 0 && shut(p, level), kids = folded ? [] : reports, bw = narrow ? W - level * 3 : Math.max(14, boxWidth), tint = p.hue ?? hue;
    const me: Spot = { p, id: idOf(p), x, y, w: bw, level, up, kids: reports.length, below: everyone(p), folded, hue: tint, pos, set, side };
    spots.push(me);
    if (!kids.length) return { w: bw, h: BH, me };
    // A team of people with no team of their own stands in a column; otherwise branches go side by side.
    const column = narrow || kids.every((k) => !k.reports?.length || shut(k, level + 1));
    let far = 0, h = 0;
    if (column) {
      let at = y + BH;
      for (const [i, k] of kids.entries()) { const r = lay(k, x + 3, at, level + 1, tint, i + 1, kids.length, true, me); at += r.h; far = Math.max(far, r.w + 3); }
      return { w: Math.max(bw, far), h: at - y, me };
    }
    let at = x;
    const heads: number[] = [];
    for (const [i, k] of kids.entries()) { const r = lay(k, at, y + BH + 2, level + 1, tint, i + 1, kids.length, false, me); heads.push(r.me.x + Math.floor(r.me.w / 2)); at += r.w + 2; h = Math.max(h, r.h); }
    me.x = Math.max(x, Math.round((heads[0] + heads[heads.length - 1]) / 2) - Math.floor(bw / 2));
    return { w: Math.max(at - 2 - x, me.x + bw - x), h: BH + 2 + h, me };
  };
  const size = root ? lay(root, 0, 0, 0, 1, 1, 1, false) : { w: 0, h: 0 }, wide = Math.max(size.w, 1), byId = Object.fromEntries(spots.map((s) => [s.id, s]));

  /** Draws lines on a sheet of characters, joining whatever meets. */
  const sheet = () => {
    const cells = new Map<string, number>(), dot = (x: number, y: number, b: number) => cells.set(`${x},${y}`, (cells.get(`${x},${y}`) ?? 0) | b);
    const across = (x0: number, x1: number, y: number) => { const [a, b] = x0 < x1 ? [x0, x1] : [x1, x0]; for (let x = a; x <= b; x++) dot(x, y, (x > a ? 8 : 0) | (x < b ? 2 : 0)); }, down = (x: number, y0: number, y1: number) => { for (let y = y0; y <= y1; y++) dot(x, y, (y > y0 ? 1 : 0) | (y < y1 ? 4 : 0)); };
    return {
      box: (s: Spot) => { across(s.x, s.x + s.w - 1, s.y); across(s.x, s.x + s.w - 1, s.y + BH - 1); down(s.x, s.y, s.y + BH - 1); down(s.x + s.w - 1, s.y, s.y + BH - 1); },
      join: (s: Spot) => {
        const u = s.up!;
        if (s.side) { down(u.x + 1, u.y + BH - 1, s.y + 1); across(u.x + 1, s.x, s.y + 1); }
        else { const a = u.x + Math.floor(u.w / 2), b = s.x + Math.floor(s.w / 2); down(a, u.y + BH - 1, u.y + BH); if (a !== b) across(a, b, u.y + BH); down(b, u.y + BH, s.y); }
      },
      rows: () => Array.from({ length: size.h }, (_, y) => Array.from({ length: wide }, (_, x) => JOINTS[cells.get(`${x},${y}`) ?? 0] ?? " ").join("").trimEnd()),
    };
  };
  const chosen = on ? byId[on] : undefined, base = sheet(), lit = sheet(), chain = new Set<string>();
  spots.forEach((s) => { if (!s.p.open) base.box(s); if (s.up) base.join(s); });
  // From the one chosen up to the top.
  for (let s = chosen; s; s = s.up) { chain.add(s.id); lit.box(s); if (s.up) lit.join(s); }

  useLayoutEffect(() => { const id = follow.current; if (id === null) return; follow.current = null; Array.from(tree.current?.querySelectorAll<HTMLElement>("[data-id]") ?? []).find((e) => e.dataset.id === id)?.focus(); });
  const pick = (s: Spot) => { setCursor(s.id); if (selected === undefined) setOwn(s.id); onSelect?.(s.p); }, fold = (s: Spot) => { if (!s.kids) return; setTurned((t) => ({ ...t, [s.id]: !s.folded })); };
  const at0 = byId[cursor ?? on ?? ""] ?? spots[0];
  const key = (e: KeyboardEvent) => {
    if (!at0) return;
    const i = spots.indexOf(at0);
    let to: Spot | undefined;
    if (e.key === "ArrowDown") to = spots[i + 1]; else if (e.key === "ArrowUp") to = spots[i - 1]; else if (e.key === "Home") to = spots[0]; else if (e.key === "End") to = spots[spots.length - 1];
    else if (e.key === "ArrowRight") { if (at0.folded) fold(at0); else to = spots.find((s) => s.up === at0); }
    else if (e.key === "ArrowLeft") { if (at0.kids && !at0.folded) fold(at0); else to = at0.up; }
    else if (e.key === "Enter" || e.key === " ") pick(at0);
    else return;
    e.preventDefault();
    if (to) { follow.current = to.id; setCursor(to.id); }
  };

  const total = root ? everyone(root) + 1 : 0, vacant = root ? (function count(p: OrgPerson): number { return (p.open ? 1 : 0) + (p.reports ?? []).reduce((n, r) => n + count(r), 0); })(root) : 0, sum = `${total - vacant} people${vacant ? `, ${vacant} open` : ""}`;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ position: "relative", width: `${W}ch`, height: "2.5em", marginTop: 4 }}><span style={at(0, 0, { fontWeight: 700 })}>{cut(title, W - sum.length - 2)}</span><span style={at(W - sum.length, 0, DIM)}>{root ? sum : ""}</span></div>
      {root ? (
        <div style={{ width: `${W}ch`, maxWidth: "100%", overflowX: "auto", overflowY: "hidden", paddingBottom: 4 }}>
          <div ref={tree} role="tree" aria-label={title} onKeyDown={key} style={{ position: "relative", width: `${wide}ch`, height: `${size.h}em`, margin: wide < W ? "0 auto" : undefined }}>
            <pre aria-hidden="true" style={{ ...PRE, position: "absolute", left: 0, top: 0 }}>{base.rows().map((r, y) => <span key={y} style={{ ...LINE, display: "block" }}>{r || " "}</span>)}</pre>
            {chosen ? <pre aria-hidden="true" data-copy="skip" style={{ ...PRE, position: "absolute", left: 0, top: 0, color: "var(--ascii-1, #2F81F7)", fontWeight: 700 }}>{lit.rows().map((r, y) => <span key={y} style={{ display: "block", height: "1em", clipPath: "inset(0 -1px)" }}>{r || " "}</span>)}</pre> : null}
            {spots.map((s) => {
              const me = on === s.id, more = s.kids ? ` ${s.folded ? "▸" : "▾"} ${s.below} ` : "";
              return (
                <div key={s.id} style={{ display: "contents" }}>
                  {s.p.open ? <span aria-hidden="true" style={{ position: "absolute", left: `${s.x + 0.5}ch`, top: `${s.y + 0.5}em`, width: `${s.w - 1}ch`, height: `${BH - 1}em`, boxSizing: "border-box", border: "1px dashed color-mix(in srgb, currentColor 50%, transparent)", borderRadius: 4 }} /> : null}
                  <div
                    role="treeitem" data-id={s.id} tabIndex={at0 === s ? 0 : -1} aria-level={s.level + 1} aria-posinset={s.pos} aria-setsize={s.set} aria-selected={me} aria-expanded={s.kids ? !s.folded : undefined} aria-label={`${s.p.open ? "Open: " : ""}${s.p.name}${s.p.role ? `, ${s.p.role}` : ""}${s.below ? `, ${s.below} below` : ""}`} onClick={() => pick(s)} onFocus={() => setCursor(s.id)}
                    style={{ position: "absolute", left: `${s.x + 0.5}ch`, top: `${s.y + 0.5}em`, width: `${s.w - 1}ch`, height: `${BH - 1}em`, cursor: "pointer", borderRadius: 4, outlineOffset: 2, background: me ? "color-mix(in srgb, var(--ascii-1, #2F81F7) 22%, transparent)" : undefined }}
                  >
                    <span aria-hidden="true" style={{ position: "absolute", left: "1.1ch", top: "0.6em", width: "0.5ch", height: "1.8em", background: HUES[(s.hue - 1 + 5) % 5], opacity: s.p.open ? 0.4 : 1 }} />
                    <span aria-hidden="true" style={{ position: "absolute", left: "2.5ch", top: "0.5em", whiteSpace: "pre", ...(s.p.open ? DIM : { fontWeight: 700 }) }}>{cut(s.p.name, s.w - 5)}</span>{" "}
                    <span aria-hidden="true" style={{ ...(me ? null : DIM), position: "absolute", left: "2.5ch", top: "1.55em", whiteSpace: "pre" }}>{cut(s.p.role ?? (s.p.open ? "open" : ""), s.w - 5 - (more ? more.length : 0))}</span>{" "}
                    {/* A press here folds. On the keyboard the left and right arrows do it. */}
                    {more ? <span aria-hidden="true" data-fold onClick={(e) => { e.stopPropagation(); fold(s); }} style={{ position: "absolute", right: "0.5ch", top: "1.55em", whiteSpace: "pre", ...(s.folded ? { fontWeight: 700 } : me ? null : DIM) }}><span style={{ position: "absolute", inset: "-0.6em -0.5ch -0.5em" }} />{more}</span> : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : <div style={{ ...DIM, padding: "0 0 2em" }}>Nobody here yet.</div>}
    </div>
  );
}
