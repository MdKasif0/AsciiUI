"use client";
// AsciiUI · Action menu · https://asciiui.site/components/action-menu
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

export type MenuItem = {
  label: string;
  /** What onSelect is given. The label, if you leave it out. */
  id?: string;
  /** The shortcut shown at the right: "⌘D". It is only shown; your app listens for it. */
  keys?: string;
  /** A second line for what is not obvious. */
  note?: string;
  /** For what can't be undone: red, and it asks a second time. */
  danger?: boolean;
  disabled?: boolean;
  /** Gives it a tick to turn on and off. */
  checked?: boolean;
  /** A menu of its own. */
  items?: (MenuItem | "-")[];
};
export type ActionMenuProps = {
  /** The entries. "-" draws a line between groups. */
  items?: (MenuItem | "-")[];
  onSelect?: (id: string, item: MenuItem) => void;
  /** The words on the button. */
  label?: string;
  /** Anything put inside is an area that opens the menu on a right click, a long press or Shift+F10, instead of a button. */
  children?: ReactNode;
  /** Whether it is open, if you decide that yourself. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The entries opened into at first, by place: [2] opens the third entry's menu. */
  defaultPath?: number[];
  /** Whether it floats over the page. False keeps it in the page, under its button. */
  float?: boolean;
  /** Words on a dangerous entry when it asks again. */
  confirm?: string;
  /** Width of the menu in characters. */
  width?: number;
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 marks where you are, --ascii-4 is for danger. */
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
const BAD: CSSProperties = { color: "var(--ascii-4, #CF222E)" };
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
/** The colour really behind an element, so what is laid over the page hides what is under it. */
function behind(el: Element | null): string {
  for (let e = el; e; e = e.parentElement ?? (e.getRootNode() as ShadowRoot).host ?? null) {
    const c = getComputedStyle(e).backgroundColor;
    if (c && c !== "transparent" && !/^rgba\(.*, 0\)$|\/ 0\)$/.test(c)) return c;
  }
  return "Canvas";
}
const ROW = 1.75, RULE = 1;

/** A button that opens a list of things to do, with shortcuts, ticks and menus inside menus. Or a right-click menu for whatever you put in it. */
export default function ActionMenu({ items = [], onSelect, label = "Actions", children, open, defaultOpen = false, onOpenChange, defaultPath = [], float = true, confirm = "Press again to", width = 28, palette, color, className }: ActionMenuProps) {
  const box = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null), menus = useRef<HTMLDivElement>(null), hold = useRef(0), typed = useRef({ text: "", at: 0 }), before = useRef<HTMLElement | null>(null);
  const [own, setOwn] = useState(defaultOpen), [ownPath, setOwnPath] = useState(defaultPath), [at0, setAt0] = useState<number | null>(null), [sure, setSure] = useState<string | null>(null), [ground, setGround] = useState("Canvas"), [spot, setSpot] = useState<{ x: number; y: number } | null>(null), [fit, setFit] = useState({ x: 0, up: false, stack: false });
  const shown = open ?? own, trail = ownPath, W = Math.max(18, Math.round(width));
  const inside = (p: number[]): (MenuItem | "-")[] => p.reduce<(MenuItem | "-")[]>((list, i) => { const v = list[i]; return v && v !== "-" ? v.items ?? [] : []; }, items);

  const show = (to: boolean, focus = true) => {
    if (to) { setGround(behind(box.current)); before.current = document.activeElement as HTMLElement | null; }
    else if (focus) (trigger.current ?? before.current)?.focus({ preventScroll: true });
    setOwnPath([]); setAt0(null); setSure(null);
    if (open === undefined) setOwn(to);
    if (to !== shown) onOpenChange?.(to);
  };
  const row = (depth: number, i: number) => menus.current?.querySelector<HTMLElement>(`[data-item="${depth}-${i}"]`);
  const step = (list: (MenuItem | "-")[], from: number, by: number) => { for (let k = 1; k <= list.length; k++) { const i = (((from + by * k) % list.length) + list.length) % list.length; if (list[i] !== "-") return i; } return from; };

  // Room is measured once it is on the page: it opens upward near the bottom, slides left at the edge, and menus in menus replace each other where two don't fit side by side.
  useLayoutEffect(() => {
    const el = menus.current?.firstElementChild as HTMLElement | null, home = box.current;
    if (!shown || !el || !home) return;
    const place = () => {
      const r = el.getBoundingClientRect(), b = home.getBoundingClientRect(), left = b.left + (spot?.x ?? 0), top = spot ? b.top + spot.y : trigger.current?.getBoundingClientRect().bottom ?? b.bottom, room = document.documentElement.clientWidth;
      setGround(behind(home));
      const next = { x: float ? Math.min(0, room - 8 - (left + r.width)) : 0, up: top + r.height > innerHeight - 8 && top - r.height > 40, stack: Math.max(0, left + Math.min(0, room - 8 - left - r.width)) + r.width * 2 > room - 8 };
      setFit((f) => (f.x === next.x && f.up === next.up && f.stack === next.stack ? f : next));
    };
    place();
    addEventListener("resize", place);
    return () => removeEventListener("resize", place);
  }, [shown, spot, float]);

  const mine = open === undefined && float;
  useEffect(() => {
    if (!shown || !mine) return;
    const away = (e: PointerEvent) => { if (!e.composedPath().includes(menus.current!) && !e.composedPath().includes(trigger.current!)) show(false, false); };
    addEventListener("pointerdown", away);
    return () => removeEventListener("pointerdown", away);
  });

  const choose = (depth: number, i: number, focus: boolean) => {
    const p = [...trail.slice(0, depth), i], item = inside(trail.slice(0, depth))[i];
    if (!item || item === "-" || item.disabled) return;
    if (item.items) { setOwnPath(p); setAt0(null); if (focus) requestAnimationFrame(() => row(depth + 1, step(item.items!, -1, 1))?.focus()); return; }
    const id = item.id ?? item.label;
    if (item.danger && sure !== id) return setSure(id);
    onSelect?.(id, item);
    if (item.checked === undefined) show(false);
  };
  const key = (e: KeyboardEvent, depth: number, i: number) => {
    const list = inside(trail.slice(0, depth)), item = list[i] as MenuItem, go = (n: number) => { e.preventDefault(); setSure(null); row(depth, n)?.focus(); };
    if (e.key === "ArrowDown") go(step(list, i, 1));
    else if (e.key === "ArrowUp") go(step(list, i, -1));
    else if (e.key === "Home" || e.key === "PageUp") go(step(list, -1, 1));
    else if (e.key === "End" || e.key === "PageDown") go(step(list, 0, -1));
    else if (e.key === "ArrowRight" && item.items) { e.preventDefault(); choose(depth, i, true); }
    else if ((e.key === "ArrowLeft" || e.key === "Escape") && depth) { e.preventDefault(); e.stopPropagation(); back(depth); }
    else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); show(false); }
    else if (e.key === "Tab") show(false);
    else if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey) {
      // Typing a few letters goes to the entry that starts with them.
      const t = typed.current;
      t.text = e.timeStamp - t.at < 600 ? t.text + e.key.toLowerCase() : e.key.toLowerCase();
      t.at = e.timeStamp;
      const order = list.map((_, k) => (i + k + (t.text.length > 1 ? 0 : 1)) % list.length), to = order.find((k) => list[k] !== "-" && (list[k] as MenuItem).label.toLowerCase().startsWith(t.text));
      if (to !== undefined) go(to);
    }
  };
  const back = (depth: number) => { const i = trail[depth - 1]; setOwnPath(trail.slice(0, depth - 1)); setSure(null); requestAnimationFrame(() => row(depth - 1, i)?.focus()); };
  const first = () => requestAnimationFrame(() => row(0, step(items, -1, 1))?.focus());
  const from = (x: number, y: number) => { const b = box.current!.getBoundingClientRect(); setSpot({ x: x - b.left, y: y - b.top }); show(true); first(); };

  const name = cut(label, 30), B = name.length + 6;
  /** One menu. A line between groups takes one row, an entry one and three quarters, and one more if it explains itself. */
  const panel = (depth: number) => {
    const list = inside(trail.slice(0, depth)), parent = depth ? (inside(trail.slice(0, depth - 1))[trail[depth - 1]] as MenuItem) : null, folded = fit.stack && depth > 0, tops: number[] = [], ticks = list.some((v) => v !== "-" && v.checked !== undefined) ? 2 : 0;
    let y = 0.75 + (folded ? ROW + 0.25 : 0);
    list.forEach((v) => { tops.push(y); y += v === "-" ? RULE : ROW + (v.note ? 1 : 0); });
    const H = Math.ceil(y + 0.75), over = parent && !folded ? tops0(depth) : 0;
    return (
      <div key={depth} role="menu" aria-label={parent?.label ?? label} style={{ position: "absolute", left: folded ? 0 : `${depth * (W - 1)}ch`, top: `${over}em`, width: `${W}ch`, height: `${H}em`, background: !float ? undefined : `linear-gradient(${ground}, ${ground}) 50% / calc(100% - 1ch) calc(100% - 1em) no-repeat`, whiteSpace: "pre", zIndex: depth }}>
        {frame(W, H)}
        {folded ? <button type="button" onClick={() => back(depth)} style={{ ...BUTTON, ...at(1, 0.75), width: `${W - 2}ch`, height: `${ROW}em`, lineHeight: `${ROW}em`, ...DIM }}>{` ‹ ${cut(parent!.label, W - 8)}`}</button> : null}
        {list.map((v, i) => {
          if (v === "-") return <span key={i} role="separator" style={at(1, tops[i], LINE)}>{"─".repeat(W - 2)}</span>;
          const id = v.id ?? v.label, on = at0 === depth * 100 + i || trail[depth] === i, ask = sure === id, right = v.items ? "›" : v.keys ?? "", text = ask ? `${confirm} ${v.label.toLowerCase()}` : v.label;
          return (
            <button
              key={i} type="button" data-item={`${depth}-${i}`} tabIndex={-1} role={v.checked === undefined ? "menuitem" : "menuitemcheckbox"} aria-checked={v.checked} aria-disabled={v.disabled || undefined} aria-haspopup={v.items ? "menu" : undefined} aria-expanded={v.items ? trail[depth] === i : undefined} aria-label={`${text}${v.keys && !ask ? ` ${v.keys}` : ""}${v.note ? `. ${v.note}` : ""}`}
              onClick={(e) => choose(depth, i, e.detail === 0)} onKeyDown={(e) => key(e, depth, i)} onFocus={() => setAt0(depth * 100 + i)}
              onPointerEnter={(e) => { if (e.pointerType === "touch") return; e.currentTarget.focus({ preventScroll: true }); setSure(null); if (trail.length > depth || v.items) setOwnPath(v.items && !v.disabled && !fit.stack ? [...trail.slice(0, depth), i] : trail.slice(0, depth)); }}
              style={{ ...BUTTON, ...at(1, tops[i]), width: `${W - 2}ch`, height: `${ROW + (v.note ? 1 : 0)}em`, outline: "none", cursor: v.disabled ? "not-allowed" : "pointer", opacity: v.disabled ? 0.45 : undefined, background: on ? (v.danger ? "color-mix(in srgb, var(--ascii-4, #CF222E) 20%, transparent)" : "color-mix(in srgb, currentColor 12%, transparent)") : undefined }}
            >
              {on ? <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "0.5ch", background: v.danger ? "var(--ascii-4, #CF222E)" : "var(--ascii-1, #2F81F7)" }} /> : null}
              {ticks && v.checked ? <span aria-hidden="true" style={at(2, (ROW - 1) / 2, HOT)}>✓</span> : null}
              <span style={at(2 + ticks, (ROW - 1) / 2, v.danger ? { ...BAD, fontWeight: 700 } : on ? { fontWeight: 700 } : undefined)}>{cut(text, W - 5 - ticks - (ask ? 0 : right.length ? right.length + 1 : 0))}</span>
              {right && !ask ? <span aria-hidden="true" style={at(W - 4 - right.length, (ROW - 1) / 2, DIM)}>{right}</span> : null}
              {v.note ? <span aria-hidden="true" style={at(2 + ticks, ROW - 0.1, DIM)}>{cut(v.note, W - 6 - ticks)}</span> : null}
            </button>
          );
        })}
      </div>
    );
  };
  /** How far down a menu inside a menu starts: level with the entry it came from. */
  const tops0 = (depth: number): number => { let sum = 0; for (let d = 0; d < depth; d++) { const list = inside(trail.slice(0, d)); for (let i = 0; i < trail[d]; i++) { const v = list[i]; sum += v === "-" ? RULE : ROW + (v.note ? 1 : 0); } } return sum; };
  const levels = Array.from({ length: trail.filter((_, d) => inside(trail.slice(0, d + 1)).length > 0).length + 1 }, (_, d) => d);
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: children ? undefined : float ? `${B}ch` : `${W * 2 - 1}ch`, maxWidth: "100%", color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      {children ? (
        <div
          tabIndex={0} role="group" aria-label={`${label}: right-click, or Shift+F10`} onContextMenu={(e) => { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); from(e.clientX || r.left + 16, e.clientY || r.top + 16); }}
          onKeyDown={(e) => { if (e.target === e.currentTarget && (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey))) { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(); from(r.left + 16, r.top + 16); } }}
          onTouchStart={(e) => { const t = e.touches[0], { clientX, clientY } = t; clearTimeout(hold.current); hold.current = window.setTimeout(() => from(clientX, clientY), 500); }} onTouchMove={() => clearTimeout(hold.current)} onTouchEnd={() => clearTimeout(hold.current)}
          style={{ outlineOffset: 2, WebkitTouchCallout: "none" }}
        >{children}</div>
      ) : (
        <button
          ref={trigger} type="button" aria-haspopup="menu" aria-expanded={shown} onClick={(e) => { show(!shown); if (!shown && e.detail === 0) first(); }} onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!shown) show(true); if (e.key === "ArrowDown") first(); else requestAnimationFrame(() => row(0, step(items, 0, -1))?.focus()); } else if (e.key === "Escape" && shown) show(false); }}
          style={{ ...BUTTON, display: "block", width: `${B}ch`, height: "3em", marginBlock: 4 }}
        >
          {frame(B, 3, shown ? HOT : undefined)}
          <span style={at(2, 1, { fontWeight: 700 })}>{name}</span><span aria-hidden="true" style={at(B - 3, 1, shown ? HOT : DIM)}>{shown ? "▴" : "▾"}</span>
        </button>
      )}
      {shown ? (
        <div ref={menus} style={{ zIndex: 20, ...(float ? { position: "absolute" } : { position: "relative", marginTop: 2, width: `${W * 2 - 1}ch` }), left: (spot?.x ?? 0) + fit.x, ...(!float ? {} : fit.up ? { bottom: spot ? `calc(100% - ${spot.y}px)` : "calc(3em + 8px)" } : { top: spot ? spot.y : "calc(3em + 6px)" }) }}>
          {/* The first one gives the block its height, so it can open upward. */}
          <div style={{ width: `${W}ch`, height: `${Math.ceil(items.reduce((a, v) => a + (v === "-" ? RULE : ROW + (v.note ? 1 : 0)), 1.5))}em` }}>{levels.filter((d) => !fit.stack || d === levels.length - 1).map(panel)}</div>
        </div>
      ) : null}
    </div>
  );
}
