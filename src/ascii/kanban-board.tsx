"use client";
// AsciiUI · Kanban board · https://asciiui.site/components/kanban-board
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

export type KanbanColumn = { id: string; title: string; /** The most cards it should hold. Its count turns amber when it is full and red past that. */ limit?: number };
export type KanbanCard = { id: string; column: string; title: string; /** A short word under the title, with a mark in its own colour. */ tag?: string; /** Who has it: initials, or a name. */ who?: string };
export type KanbanBoardProps = {
  columns?: KanbanColumn[];
  /** The cards, in order from the top of their column, if you keep them yourself. */
  cards?: KanbanCard[];
  defaultCards?: KanbanCard[];
  /** Every card in its new order, and the one that moved. */
  onChange?: (cards: KanbanCard[], moved: KanbanCard) => void;
  /** A card was pressed, not dragged. */
  onOpen?: (card: KanbanCard) => void;
  /** What the board is for. */
  label?: string;
  /** Words in an empty column. */
  empty?: string;
  /** Show the cards and let nobody move them. */
  readOnly?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 120. Columns that don't fit are reached by scrolling. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: a held card, a done mark, a full column, one past its limit. */
  palette?: string[];
  /** How fast cards slide into place: 2 is twice as fast. */
  speed?: number;
  /** Cards move at once. */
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
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const INKS = ["var(--ascii-1, #2F81F7)", "var(--ascii-3, #BF8700)", "var(--ascii-2, #2DA44E)", "var(--ascii-4, #CF222E)", "#8E63CE"];
/** The colour really behind an element, so what is laid over the page hides what is under it. */
function behind(el: Element | null): string {
  for (let e = el; e; e = e.parentElement ?? (e.getRootNode() as ShadowRoot).host ?? null) {
    const c = getComputedStyle(e).backgroundColor;
    if (c && c !== "transparent" && !/^rgba\(.*, 0\)$|\/ 0\)$/.test(c)) return c;
  }
  return "Canvas";
}
/** Words on lines of n characters, three at most. */
function wrap(s: string, n: number) {
  const out = [""];
  for (const w of s.split(/\s+/)) { const l = out[out.length - 1]; if (!l) out[out.length - 1] = cut(w, n); else if (l.length + 1 + w.length <= n) out[out.length - 1] = `${l} ${w}`; else out.push(cut(w, n)); }
  return out.length > 3 ? [out[0], out[1], cut(out.slice(2).join(" "), n)] : out;
}
type Place = { column: string; at: number };

/** A board of cards in columns. Drag a card, or pick it up with Space and move it with the arrow keys; full columns say so. */
export default function KanbanBoard({ columns = [], cards, defaultCards = [], onChange, onOpen, label = "Board", empty = "Nothing here", readOnly = false, width = "auto", palette, speed = 1, paused = false, color, className }: KanbanBoardProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), scroller = useRef<HTMLDivElement>(null), press = useRef<{ id: string; x: number; y: number; dx: number; dy: number; touch: boolean } | null>(null), spots = useRef(new Map<string, DOMRect>()), refocus = useRef<string | null>(null);
  const [autoCols, setAutoCols] = useState(84), [own, setOwn] = useState(defaultCards), [held, setHeld] = useState<{ id: string; to: Place; mouse?: { x: number; y: number } } | null>(null), [over, setOver] = useState<string | null>(null), [said, setSaid] = useState(""), [ground, setGround] = useState("Canvas"), [stop, setStop] = useState<string | null>(null);
  const all = cards ?? own, W = Math.min(120, width === "auto" ? autoCols : Math.max(24, Math.round(width)));
  const n = Math.max(1, columns.length), C = Math.max(Math.min(24, W - 4), Math.floor((W - (n - 1) * 2) / n)), slides = C * n + (n - 1) * 2 > W;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(24, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  const inColumn = (id: string) => all.filter((c) => c.column === id), card = all.find((c) => c.id === held?.id), tags = [...new Set(all.flatMap((c) => c.tag ?? []))].sort();
  /** The cards of a column as they would lie if the one held were let go now. */
  const lay = (id: string) => { const list = inColumn(id).filter((c) => c.id !== held?.id); if (card && held?.to.column === id) list.splice(held.to.at, 0, card); return list; };

  // Cards slide from where they were to where they are.
  useLayoutEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const base = root.getBoundingClientRect(), still = paused || matchMedia("(prefers-reduced-motion: reduce)").matches, next = new Map<string, DOMRect>();
    root.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
      const id = el.dataset.card!, r = new DOMRect(el.offsetLeft + (el.offsetParent as HTMLElement).offsetLeft, el.offsetTop + (el.offsetParent as HTMLElement).offsetTop), was = spots.current.get(id);
      next.set(id, r);
      if (!still && was && base.width && (was.x !== r.x || was.y !== r.y)) {
        // A card that changes column passes over the others, and hides them as it goes.
        const time = { duration: 190 / Math.max(0.1, speed), easing: "cubic-bezier(.2,.7,.2,1)" }, z = was.x !== r.x ? 3 : 0, back = behind(root);
        el.animate([{ transform: `translate(${was.x - r.x}px, ${was.y - r.y}px)`, zIndex: z }, { transform: "none", zIndex: z }], time);
        if (z) el.querySelector("[data-back]")?.animate([{ background: back }, { background: back }], time);
      }
      if (refocus.current === id) { refocus.current = null; el.focus({ preventScroll: true }); el.scrollIntoView({ block: "nearest", inline: "nearest" }); }
    });
    spots.current = next;
  });

  const name = (id: string) => columns.find((c) => c.id === id)?.title ?? id;
  const drop = (id: string, to: Place) => {
    const c = all.find((v) => v.id === id)!, rest = inColumn(to.column).filter((v) => v.id !== id), moved = { ...c, column: to.column };
    rest.splice(to.at, 0, moved);
    setHeld(null);
    if (c.column === to.column && inColumn(c.column).indexOf(c) === to.at) return setSaid(`${c.title}, put back`);
    const next = columns.flatMap((k) => (k.id === to.column ? rest : inColumn(k.id).filter((v) => v.id !== id))), lost = all.filter((v) => !columns.some((k) => k.id === v.column));
    if (cards === undefined) setOwn([...next, ...lost]);
    setSaid(`${c.title} moved to ${name(to.column)}, ${to.at + 1} of ${rest.length}`);
    onChange?.([...next, ...lost], moved);
  };

  const down = (e: PointerEvent<HTMLElement>, id: string) => {
    if (readOnly || e.button || held) return;
    // On a touch screen the card scrolls the page and only its handle lifts it.
    const touch = e.pointerType === "touch";
    if (touch && !(e.target as HTMLElement).closest("[data-grip]")) return;
    const r = e.currentTarget.getBoundingClientRect();
    press.current = { id, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, touch };
    setGround(behind(box.current));
  };
  const dragging = !!held?.mouse;
  useEffect(() => {
    const move = (e: globalThis.PointerEvent) => {
      const p = press.current, root = scroller.current, home = box.current;
      if (!p || !root || !home) return;
      if (!dragging && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5) return;
      const rects = [...root.querySelectorAll<HTMLElement>("[data-column]")], b = home.getBoundingClientRect(), edge = root.getBoundingClientRect();
      const el = rects.reduce((a, k) => { const far = (v: HTMLElement) => { const r = v.getBoundingClientRect(); return Math.abs(e.clientX - (r.left + r.width / 2)); }; return far(k) < far(a) ? k : a; });
      const y = e.clientY - p.dy, list = [...el.querySelectorAll<HTMLElement>("[data-card]")].filter((c) => c.dataset.card !== p.id), top = el.getBoundingClientRect().top;
      let sum = 0;
      const first = el.querySelector<HTMLElement>("[data-first]")!.offsetTop, spot = list.findIndex((c) => { const mid = top + first + sum + c.offsetHeight / 2; sum += c.offsetHeight; return y < mid; });
      if (e.clientX > edge.right - 24) root.scrollLeft += 8; else if (e.clientX < edge.left + 24) root.scrollLeft -= 8;
      setHeld({ id: p.id, to: { column: el.dataset.column!, at: spot < 0 ? list.length : spot }, mouse: { x: e.clientX - b.left - p.dx, y: e.clientY - b.top - p.dy } });
    };
    const up = () => { const p = press.current; press.current = null; if (p && held?.mouse) { refocus.current = p.id; drop(p.id, held.to); } else if (p) { const c = all.find((v) => v.id === p.id); if (c) onOpen?.(c); } };
    const off = () => { press.current = null; setHeld((h) => (h?.mouse ? null : h)); };
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape" && press.current) off(); };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", off);
    addEventListener("keydown", esc);
    return () => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", off); removeEventListener("keydown", esc); };
  });

  const key = (e: KeyboardEvent, c: KanbanCard) => {
    const lifted = held?.id === c.id, k = columns.findIndex((v) => v.id === (lifted ? held.to.column : c.column)), list = lay(columns[k].id), i = list.findIndex((v) => v.id === c.id);
    const dx = { ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0, dy = { ArrowUp: -1, ArrowDown: 1 }[e.key] ?? 0;
    if (e.key === " " && !readOnly) {
      e.preventDefault();
      refocus.current = c.id;
      if (lifted) drop(c.id, held.to); else { setGround(behind(box.current)); setHeld({ id: c.id, to: { column: c.column, at: i } }); setSaid(`${c.title}, picked up. Arrow keys move it, Space lets go, Escape puts it back`); }
    } else if (e.key === "Escape" && lifted) { e.preventDefault(); refocus.current = c.id; setHeld(null); setSaid(`${c.title}, put back`); }
    else if (e.key === "Enter") { e.preventDefault(); if (lifted) { refocus.current = c.id; drop(c.id, held.to); } else onOpen?.(c); }
    else if (dx || dy) {
      e.preventDefault();
      if (lifted) {
        const to = columns[k + dx], room = to ? lay(to.id).length : 0, next = dx ? (to ? { column: to.id, at: Math.min(i, room) } : null) : i + dy >= 0 && i + dy < list.length ? { column: columns[k].id, at: i + dy } : null;
        if (next) { refocus.current = c.id; setHeld({ id: c.id, to: next }); setSaid(`${name(next.column)}, place ${next.at + 1}`); }
      } else {
        let q = k + dx;
        while (dx && columns[q] && !lay(columns[q].id).length) q += dx;
        const near = dx ? columns[q] && lay(columns[q].id) : list, to = near?.[dx ? Math.min(i, near.length - 1) : i + dy];
        if (to) { setStop(to.id); const el = scroller.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(to.id)}"]`); el?.focus(); }
      }
    }
  };

  const first = all.find((c) => c.id === stop) ?? columns.flatMap((c) => lay(c.id))[0];
  /** The face of a card: its frame, its title on as many lines as it needs, and the tag and owner under it. */
  const face = (c: KanbanCard, state?: "held" | "over") => {
    const lines = wrap(c.title, C - 4 - (readOnly ? 0 : 2)), meta = c.tag || c.who, h = lines.length * 1.25 + (meta ? 1.5 : 0) + 1.75, who = c.who ? cut(c.who, 10) : "", ink = c.tag ? INKS[tags.indexOf(c.tag) % INKS.length] : undefined;
    return { h, art: (
      <>
        <span aria-hidden="true" data-back="" style={{ position: "absolute", inset: "0.5em 0.5ch", background: state === "held" ? ground : undefined }} />
        {/* Drawn a row at a time but never a fraction of one: the sides are a rule the height of the card. */}
        <span aria-hidden="true" style={at(0, 0, { ...LINE, position: "absolute", ...(state ? { opacity: 1, color: state === "held" ? "var(--ascii-1, #2F81F7)" : undefined } : null) })}>{(state === "held" ? "┏━┓" : "╭─╮")[0] + (state === "held" ? "━" : "─").repeat(C - 2) + (state === "held" ? "┓" : "╮")}</span>
        {[0, C - 1].map((x) => <span key={x} aria-hidden="true" style={at(x, 1, { ...LINE, position: "absolute", height: `${h - 2}em`, ...(state ? { opacity: 1, color: state === "held" ? "var(--ascii-1, #2F81F7)" : undefined } : null) })}>{Array.from({ length: Math.ceil(h) - 2 }, () => (state === "held" ? "┃" : "│")).join("\n")}</span>)}
        <span aria-hidden="true" style={at(0, h - 1, { ...LINE, position: "absolute", ...(state ? { opacity: 1, color: state === "held" ? "var(--ascii-1, #2F81F7)" : undefined } : null) })}>{(state === "held" ? "┗" : "╰") + (state === "held" ? "━" : "─").repeat(C - 2) + (state === "held" ? "┛" : "╯")}</span>
        <span style={at(2, 0.9, { lineHeight: 1.25, fontWeight: state ? 700 : undefined })}>{lines.join("\n")}</span>
        {meta ? <span aria-hidden="true" style={at(2, h - 2, DIM)}>{c.tag ? <><span style={{ color: ink }}>●</span>{` ${cut(c.tag, C - 8 - who.length)}`}</> : null}</span> : null}
        {who ? <span aria-hidden="true" style={at(C - 2 - who.length, h - 2, DIM)}>{who}</span> : null}
        {readOnly ? null : <span aria-hidden="true" data-grip="" style={at(C - 4, 0.9, { ...DIM, lineHeight: 1.25, opacity: state ? 1 : 0.6, cursor: "grab", touchAction: "none" })}><span style={{ position: "absolute", inset: "-0.8em -1.5ch" }} />{" ∷"}</span>}
      </>
    ) };
  };
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div ref={scroller} style={{ position: "relative", display: "flex", gap: "2ch", alignItems: "stretch", width: `${W}ch`, padding: "4px 0", overflowX: slides ? "auto" : undefined, overflowY: slides ? "hidden" : undefined, scrollSnapType: slides && !held ? "x proximity" : undefined }}>
        {columns.map((k) => {
          const list = lay(k.id), full = k.limit !== undefined && list.length >= k.limit, past = k.limit !== undefined && list.length > k.limit, count = k.limit !== undefined ? `${list.length}/${k.limit}` : `${list.length}`, here = held?.to.column === k.id;
          return (
            <section key={k.id} data-column={k.id} aria-label={`${k.title}, ${list.length} ${list.length === 1 ? "card" : "cards"}${k.limit !== undefined ? `, limit ${k.limit}` : ""}`} style={{ position: "relative", flex: "none", width: `${C}ch`, scrollSnapAlign: "start" }}>
              <pre aria-hidden="true" style={PRE}><span style={{ fontWeight: 700 }}>{cut(k.title, C - count.length - 4)}</span>{" ".repeat(Math.max(1, C - cut(k.title, C - count.length - 4).length - count.length - (full ? 2 : 0)))}<span style={past ? { color: "var(--ascii-4, #CF222E)" } : full ? { color: "var(--ascii-3, #BF8700)" } : DIM}>{full ? "▲ " : ""}{count}</span>{"\n"}<span style={here ? { color: "var(--ascii-1, #2F81F7)" } : LINE}>{(here ? "━" : "─").repeat(C)}</span></pre>
              <ul data-first="" style={{ listStyle: "none", margin: 0, padding: "0.5em 0 0" }}>
                {list.map((c) => {
                  const mine = held?.id === c.id, state = mine ? "held" as const : over === c.id && !held ? "over" as const : undefined, { h, art } = face(c, state);
                  return (
                    <li key={c.id} style={{ margin: 0 }}>
                      <div
                        data-card={c.id} role="button" aria-roledescription={readOnly ? undefined : "card you can move"} aria-label={`${c.title}${c.tag ? `, ${c.tag}` : ""}${c.who ? `, ${c.who}` : ""}`} tabIndex={first?.id === c.id ? 0 : -1}
                        onPointerDown={(e) => down(e, c.id)} onPointerEnter={() => setOver(c.id)} onPointerLeave={() => setOver(null)} onFocus={() => setStop(c.id)} onKeyDown={(e) => key(e, c)} onBlur={() => { if (mine && !dragging && !refocus.current) setHeld(null); }} onClick={(e) => { if (e.detail === 0 || readOnly) onOpen?.(c); }}
                        style={{ position: "relative", height: `${h + 0.25}em`, whiteSpace: "pre", outlineOffset: 0, cursor: readOnly ? (onOpen ? "pointer" : "default") : "grab", userSelect: "none", WebkitUserSelect: "none" }}
                      >
                        {mine && dragging ? <span aria-hidden="true" style={{ position: "absolute", inset: "0.4em 0.5ch 0.65em", border: "1px dashed var(--ascii-1, #2F81F7)", borderRadius: 6 }} /> : art}
                      </div>
                    </li>
                  );
                })}
                {list.length ? null : <li style={{ ...DIM, height: "4em", lineHeight: "4em", textAlign: "center" }}>{empty}</li>}
              </ul>
            </section>
          );
        })}
      </div>
      {held?.mouse && card ? <div aria-hidden="true" style={{ position: "absolute", left: held.mouse.x, top: held.mouse.y, width: `${C}ch`, height: `${face(card).h}em`, whiteSpace: "pre", pointerEvents: "none", zIndex: 5, cursor: "grabbing" }}>{face(card, "held").art}</div> : null}
      <span role="status" style={HIDE}>{said}</span>
    </div>
  );
}
