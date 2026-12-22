"use client";
// AsciiUI · Select menu · https://asciiui.site/components/select-menu
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type SelectOption = {
  value: string;
  label?: string;
  /** A short note on the right: a price, a code, a delay. */
  hint?: string;
  /** Options that share a group sit together under its name. */
  group?: string;
  disabled?: boolean;
};

export type SelectMenuProps = {
  options?: SelectOption[];
  /** What the choice is about, set into the border. */
  label?: string;
  /** The chosen value, if you keep it yourself. */
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, option: SelectOption) => void;
  /** Shown until something is chosen. */
  placeholder?: string;
  /** The name it is sent under in a form. */
  name?: string;
  disabled?: boolean;
  /** Whether the list is out, if you keep it yourself. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Lay the list over what follows. false pushes it down instead. */
  float?: boolean;
  /** Options in view before the list scrolls. */
  maxRows?: number;
  /** Width in characters, or "auto" to fill the container, up to 64. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 marks the option you are on. */
  palette?: string[];
  /** Speed of the list folding out: 2 is twice as fast. */
  speed?: number;
  /** Open and close at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);

/** The colour really behind an element, so a list laid over the page hides what is under it. */
function behind(el: Element | null): string {
  for (let e = el; e; e = e.parentElement ?? (e.getRootNode() as ShadowRoot).host ?? null) {
    const c = getComputedStyle(e).backgroundColor;
    if (c && c !== "transparent" && !/^rgba\(.*, 0\)$|\/ 0\)$/.test(c)) return c;
  }
  return "Canvas";
}

/** A select whose list folds out of its own bottom border, row by row. Arrow keys, typing a name, Enter and Escape all work. */
export default function SelectMenu({ options = [], label = "Choose one", value, defaultValue, onChange, placeholder = "Choose…", name, disabled = false, open, onOpenChange, float = true, maxRows = 6, width = "auto", palette, speed = 1, paused = false, color, className }: SelectMenuProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), button = useRef<HTMLButtonElement>(null), scroller = useRef<HTMLDivElement>(null), typed = useRef({ text: "", at: 0 });
  const id = useId();
  const [autoCols, setAutoCols] = useState(40);
  const [ownOpen, setOwnOpen] = useState(false), [own, setOwn] = useState(defaultValue), [active, setActive] = useState(-1), [top, setTop] = useState(0), [paper, setPaper] = useState("Canvas");
  const out = (open ?? ownOpen) && !disabled, picked = value ?? own;
  const W = Math.min(64, width === "auto" ? autoCols : Math.max(20, Math.round(width))), n = W - 2;

  // Groups in the order they first appear, each under its name.
  const groups = [...new Set(options.map((o) => o.group))], rows: ({ name: string } | { i: number; o: SelectOption })[] = groups.flatMap((g) => [...(g ? [{ name: g }] : []), ...options.flatMap((o, i) => (o.group === g ? [{ i, o }] : []))]);
  const order = rows.flatMap((r) => ("i" in r && !r.o.disabled ? [r.i] : [])), chosen = options.findIndex((o) => o.value === picked), now = active >= 0 && options[active] ? active : chosen >= 0 ? chosen : order[0] ?? -1;
  const lines = rows.length * 2 + 1, seen = Math.min(lines, maxRows * 2 + 1), [shown, setShown] = useState(out ? seen : 0), target = out ? seen : 0;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(20, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // The list folds out two rows at a time and back twice as fast.
  useEffect(() => {
    if (shown === target) return;
    const still = paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setShown((s) => (still ? target : s < target ? Math.min(target, s + 1) : Math.max(target, s - 2))), still ? 0 : 16 / Math.max(0.1, speed));
    return () => clearTimeout(t);
  }, [shown, target, paused, speed]);

  // Keep the option you are on in view, inside the list only.
  const row = rows.findIndex((r) => "i" in r && r.i === now);
  useEffect(() => {
    const el = scroller.current;
    if (!el || !out || row < 0) return;
    const em = parseFloat(getComputedStyle(el).fontSize), a = row * 2 * em, b = a + 3 * em, view = seen * em;
    if (a < el.scrollTop) el.scrollTop = row === 1 ? 0 : a; else if (b > el.scrollTop + view) el.scrollTop = b - view;
  }, [row, out, seen]);

  useEffect(() => {
    if (!out) return;
    const away = (e: PointerEvent) => { if (!e.composedPath().includes(box.current as EventTarget)) { setOwnOpen(false); onOpenChange?.(false); } };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [out, onOpenChange]);

  const show = (o: boolean) => { if (o) { setPaper(behind(box.current)); setActive(-1); } setOwnOpen(o); onOpenChange?.(o); };
  const pick = (i: number) => {
    const o = options[i];
    if (!o || o.disabled) return;
    if (value === undefined) setOwn(o.value);
    if (o.value !== picked) onChange?.(o.value, o);
    show(false);
    button.current?.focus();
  };
  const key = (e: KeyboardEvent) => {
    const k = order.indexOf(now), step = (to: number) => { e.preventDefault(); if (!out) show(true); setActive(order[Math.max(0, Math.min(order.length - 1, to))] ?? -1); };
    if (e.key === "ArrowDown") step(out ? k + 1 : k);
    else if (e.key === "ArrowUp") step(out ? k - 1 : k);
    else if (e.key === "Home") step(0);
    else if (e.key === "End") step(order.length - 1);
    else if (e.key === "Escape" && out) { e.preventDefault(); show(false); }
    else if (e.key === "Tab" && out) show(false);
    else if ((e.key === "Enter" || (e.key === " " && !typed.current.text)) && out) { e.preventDefault(); pick(now); }
    else if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey && !e.altKey) {
      // Typing jumps to the first name that starts that way; the same letter again moves to the next one.
      const t = typed.current, text = (e.timeStamp - t.at < 700 ? t.text : "") + e.key.toLowerCase(), same = [...text].every((c) => c === text[0]);
      typed.current = { text, at: e.timeStamp };
      const find = same ? text[0] : text, from = same ? k + 1 : Math.max(0, k), hit = [...order.slice(from), ...order.slice(0, from)].find((i) => (options[i].label ?? options[i].value).toLowerCase().startsWith(find));
      if (hit !== undefined) { if (!out) show(true); setActive(hit); }
    }
  };

  const side = <span aria-hidden="true" style={LINE}>│</span>, sel = options[chosen], title = cut(label, W - 8), hint = sel?.hint ? cut(sel.hint, 12) : "";
  const text = cut(sel ? sel.label ?? sel.value : placeholder, n - 8 - (hint ? hint.length + 1 : 0)), rim = out ? HOT : LINE, lid = "╭─ ";
  const thumb = lines > seen ? { h: Math.max(2, (seen * seen) / lines), y: ((seen - Math.max(2, (seen * seen) / lines)) * top) / (lines - seen) } : null;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {name ? <input type="hidden" name={name} value={picked ?? ""} disabled={disabled} /> : null}
      <button
        ref={button} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={out} aria-controls={`${id}-list`} aria-activedescendant={out && now >= 0 ? `${id}-${now}` : undefined} aria-label={`${label}: ${sel ? sel.label ?? sel.value : "nothing chosen"}`}
        disabled={disabled} onClick={() => show(!out)} onKeyDown={key} style={{ ...BUTTON, display: "block", fontFamily: FONT, fontVariantLigatures: "none", marginTop: 4, cursor: disabled ? "not-allowed" : "pointer" }}
      >
        <span aria-hidden="true">
          <span style={rim}>{lid}</span><span style={out ? { fontWeight: 700 } : DIM}>{title}</span><span style={rim}>{` ${"─".repeat(W - 5 - title.length)}╮`}</span>{"\n"}
          <span style={rim}>│</span><span style={{ position: "relative", top: "0.5em" }}>{"  "}<span style={sel ? undefined : DIM}>{text}</span>{" ".repeat(Math.max(1, n - 6 - text.length - hint.length))}<span style={DIM}>{hint}</span>{" "}<span style={out ? HOT : DIM}>{out ? "▴" : "▾"}</span>{"  "}</span><span style={rim}>│</span>{"\n"}
          <span style={rim}>{`│${" ".repeat(n)}│`}</span>{"\n"}
          <span style={rim}>{shown ? `├${"─".repeat(n)}┤` : `╰${"─".repeat(n)}╯`}</span>
        </span>
      </button>
      <div style={{ position: float ? "absolute" : "relative", left: 0, top: float ? "calc(4em + 4px)" : undefined, zIndex: 20, background: float && shown ? paper : undefined, visibility: shown ? "visible" : "hidden", width: `${W}ch`, fontFamily: FONT, marginBottom: float ? 0 : 4 }}>
        <div style={{ position: "relative", height: `${shown}em`, overflow: "hidden" }}>
          <div ref={scroller} id={`${id}-list`} role="listbox" aria-label={label} tabIndex={-1} onScroll={(e) => setTop(e.currentTarget.scrollTop / parseFloat(getComputedStyle(e.currentTarget).fontSize))} onPointerDown={(e) => e.preventDefault()} style={{ height: `${seen}em`, overflowY: thumb ? "auto" : "hidden", overflowX: "hidden", scrollbarWidth: "none", overscrollBehavior: "contain" }}>
            <pre style={{ ...PRE, position: "relative", isolation: "isolate" }}>
              <span aria-hidden="true">{side}{" ".repeat(n)}{side}{"\n"}</span>
              {rows.map((r, y) => {
                if ("name" in r) return <span key={y} aria-hidden="true">{side}{"  "}<span style={DIM}>{cut(r.name, n - 4).padEnd(n - 2)}</span>{side}{"\n"}{side}{" ".repeat(n)}{side}{y < rows.length - 1 ? "\n" : ""}</span>;
                const on = r.i === now, mark = r.i === chosen, h = cut(r.o.hint ?? "", 14), t = cut(r.o.label ?? r.o.value, n - 8 - (h ? h.length + 1 : 0));
                return (
                  <span key={y}>
                    {side}
                    <span id={`${id}-${r.i}`} role="option" aria-selected={mark} aria-disabled={r.o.disabled || undefined} aria-label={`${r.o.label ?? r.o.value}${r.o.hint ? `, ${r.o.hint}` : ""}`} onPointerMove={() => { if (!r.o.disabled && active !== r.i) setActive(r.i); }} onClick={() => pick(r.i)} style={{ position: "relative", cursor: r.o.disabled ? "not-allowed" : "pointer", ...(r.o.disabled ? { opacity: 0.45, textDecoration: "line-through" } : null) }}>
                      <span aria-hidden="true" style={{ position: "absolute", inset: "-0.5em 0", zIndex: -1, ...(on ? { background: "color-mix(in srgb, currentColor 14%, transparent)", boxShadow: "inset 0.6ch 0 0 var(--ascii-1, #2F81F7)" } : null) }} />
                      {" "}<span style={HOT}>{mark ? "●" : " "}</span>{" "}<span style={mark || on ? { fontWeight: 700 } : undefined}>{t}</span>{" ".repeat(Math.max(1, n - 5 - t.length - h.length))}<span style={DIM}>{h}</span>{"  "}
                    </span>
                    {side}<span aria-hidden="true">{"\n"}{side}{" ".repeat(n)}{side}{y < rows.length - 1 ? "\n" : ""}</span>
                  </span>
                );
              })}
              {rows.length ? null : <span>{side}<span style={DIM}>{"  Nothing to choose from".slice(0, n).padEnd(n)}</span>{side}</span>}
            </pre>
          </div>
          {thumb ? <span aria-hidden="true" style={{ position: "absolute", right: "0.35ch", top: `${thumb.y}em`, width: "0.3ch", height: `${thumb.h}em`, background: "currentColor" }} /> : null}
        </div>
        {shown ? <pre aria-hidden="true" style={{ ...PRE, height: "1em" }}><span style={LINE}>{`╰${"─".repeat(n)}╯`}</span></pre> : null}
      </div>
    </div>
  );
}
