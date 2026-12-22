"use client";
// AsciiUI · Modal dialog · https://asciiui.site/components/modal-dialog
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";

export type ModalDialogProps = {
  /** Whether it is open. You keep this, and set it to false from onClose. */
  open?: boolean;
  /** Called with true for the confirm button, and false for cancel, Escape or a press outside. */
  onClose?: (confirmed: boolean) => void;
  title?: string;
  /** The message. A line break starts a new line. */
  body?: string;
  /** Anything else, under the message: a field, a list. */
  children?: ReactNode;
  /** The sign beside the message: "warn" for what can't be undone, "info", "ask", or "none". */
  sign?: "warn" | "info" | "ask" | "none";
  confirm?: string;
  /** The word on the cancel button. "" leaves it out. */
  cancel?: string;
  /** For something that can't be undone: the confirm button turns --ascii-4, and cancel has the focus first. */
  danger?: boolean;
  /** Draw it in the page instead of over it, for a picture or your own overlay. */
  inline?: boolean;
  /** Width in characters, or "auto" for as wide as it needs, up to 56. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the sign, --ascii-3 the warning, --ascii-4 danger. */
  palette?: string[];
  /** Speed of the opening: 2 is twice as fast. */
  speed?: number;
  /** Open and close at once. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", textAlign: "left", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const DUST: CSSProperties = { opacity: 0.3, display: "inline-block", height: "1em", overflow: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const MARK: CSSProperties = { color: "var(--ascii-3, #BF8700)" };
// Original signs, 9 by 10 pixels, two pixels to a character.
const SIGNS = {
  warn: ["....#....", "...###...", "...###...", "..##.##..", "..##.##..", ".###.###.", ".###.###.", "#########", "####.####", "#########"],
  info: [".#######.", "####.####", "####.####", "#########", "###..####", "####.####", "####.####", "####.####", "###...###", ".#######."],
  ask: [".#######.", "###...###", "##..#..##", "#####..##", "####..###", "###..####", "###..####", "#########", "###..####", ".#######."],
};

/** Words onto lines of at most n characters, keeping the line breaks. */
function wrap(text: string, n: number) {
  return text.split("\n").flatMap((para) => {
    const out: string[] = [];
    let line = "";
    for (const w of para.split(/\s+/).filter(Boolean)) { if (line && line.length + 1 + w.length > n) { out.push(line); line = w.slice(0, n); } else line = line ? `${line} ${w}` : w.slice(0, n); }
    return [...out, line];
  });
}
/** The colour really behind an element, so the dialog matches the page it opens over. */
function behind(el: Element | null): string {
  for (let e = el; e; e = e.parentElement ?? (e.getRootNode() as ShadowRoot).host ?? null) {
    const c = getComputedStyle(e).backgroundColor;
    if (c && c !== "transparent" && !/^rgba\(.*, 0\)$|\/ 0\)$/.test(c)) return c;
  }
  return "Canvas";
}

/** A real modal dialog, so the focus stays inside and Escape closes it. It opens as a line that widens, then parts into a box. */
export default function ModalDialog({ open = false, onClose, title = "Are you sure?", body = "", children, sign = "none", confirm = "OK", cancel = "Cancel", danger = false, inline = false, width = "auto", palette, speed = 1, paused = false, color, className }: ModalDialogProps) {
  const here = useRef<HTMLSpanElement>(null), probe = useRef<HTMLSpanElement>(null), dialog = useRef<HTMLDialogElement>(null), card = useRef<HTMLDivElement>(null), extra = useRef<HTMLDivElement>(null);
  const id = useId();
  const [room, setRoom] = useState(52), [shown, setShown] = useState(open), [paper, setPaper] = useState("Canvas"), [ink, setInk] = useState("CanvasText"), [more, setMore] = useState(0);
  if (open && !shown) setShown(true);
  const W = Math.max(24, Math.min(width === "auto" ? 56 : Math.round(width), inline && width !== "auto" ? 200 : room)), n = W - 4;

  // Measure the room there is: the container in the page, or the window over it.
  useEffect(() => {
    const el = inline ? here.current?.parentElement : document.documentElement, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setRoom(Math.floor((el.clientWidth - (inline ? 0 : 24)) / ch + 0.01)); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [inline, shown]);

  // Your own children keep their natural height, rounded up to whole rows so the frame still joins.
  const has = children !== undefined && children !== null;
  useEffect(() => {
    const el = extra.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setMore(Math.ceil(el.scrollHeight / parseFloat(getComputedStyle(el).fontSize) - 0.05)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [has, shown]);

  useEffect(() => {
    if (!shown) return;
    const d = dialog.current, c = card.current, still = paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (open && d && !d.open) {
      const from = here.current?.parentElement ?? null;
      setPaper(behind(from));
      if (from) setInk(getComputedStyle(from).color);
      d.showModal();
      d.querySelector<HTMLElement>(danger && cancel ? "[data-cancel]" : "[autofocus], input, textarea, select, [data-confirm]")?.focus();
    }
    // Opening: a line widens, then parts up and down. Closing is the same, backwards and quicker.
    const line = "calc(50% - 0.5em)", steps = [{ clipPath: `inset(${line} 50% ${line} 50%)` }, { clipPath: `inset(${line} 0 ${line} 0)`, offset: 0.42 }, { clipPath: "inset(0 0 0 0)" }];
    const done = () => { if (!open) { d?.close(); setShown(false); } };
    const a = still ? undefined : c?.animate(open ? steps : [steps[2], { ...steps[1], offset: 0.58 }, steps[0]], { duration: (open ? 340 : 190) / Math.max(0.1, speed), easing: "steps(16, end)", fill: "forwards" });
    if (a) a.onfinish = () => { if (open) a.cancel(); done(); }; else { const t = setTimeout(done); return () => clearTimeout(t); }
    return () => { a.onfinish = null; a.cancel(); };
  }, [open, shown, danger, cancel, paused, speed]);

  // The page behind holds still while the dialog is over it.
  useEffect(() => {
    if (!shown || inline) return;
    const root = document.documentElement, before = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = before; };
  }, [shown, inline]);

  const art = sign === "none" ? null : SIGNS[sign], aw = art ? 12 : 0, text = body ? wrap(body, n - 6 - aw + (art ? 1 : 0)) : [], tall = Math.max(art ? 5 : 0, text.length), drop = art && text.length < 5 ? Math.floor((5 - text.length) / 2) : 0;
  const heavy = danger ? { color: "var(--ascii-4, #CF222E)" } : undefined, head = title.length > n - 6 ? title.slice(0, n - 7) + "…" : title;
  const side = <span aria-hidden="true" style={LINE}>│</span>, dust = (k = 2) => <span aria-hidden="true" style={DUST}>{"▒".repeat(k)}</span>, blank = <span aria-hidden="true">{side}{" ".repeat(n)}{side}{dust()}{"\n"}</span>;
  const buttons = [...(cancel ? [{ word: cancel, yes: false }] : []), { word: confirm, yes: true }], used = buttons.reduce((a, b) => a + b.word.length + 6, 0) + (buttons.length - 1) * 2, lead = Math.max(1, n - used - 3);
  const starts = buttons.map((_, i) => 1 + lead + buttons.slice(0, i).reduce((a, b) => a + b.word.length + 8, 0));
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const measure = <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>;

  const panel = (
    <div ref={card} data-copy="grid" style={{ position: "relative", width: `${W}ch`, fontFamily: FONT }}>
      {/* The page's own colour under the box, but not under its shadow. */}
      {inline ? null : <span aria-hidden="true" style={{ position: "absolute", inset: "calc(4px + 0.5em) 2.5ch calc(4px + 1.5em) 0.5ch", background: paper }} />}
      <pre style={{ ...PRE, position: "relative", paddingTop: 4 }}>
        <span aria-hidden="true"><span style={LINE}>╭─ </span></span><span id={`${id}-title`} role="heading" aria-level={2} style={{ fontWeight: 700 }}>{head}</span><span aria-hidden="true"><span style={LINE}>{` ${"─".repeat(Math.max(0, n - 3 - head.length))}╮`}</span>{"  \n"}</span>
        {blank}
        {Array.from({ length: tall }, (_, y) => {
          const s = text[y - drop] ?? "";
          return (
            <span key={y}>
              {side}{"   "}
              {art ? <span aria-hidden="true" style={{ ...(sign === "warn" ? MARK : HOT), textShadow: "0.4px 0 currentColor, -0.4px 0 currentColor" }}>{Array.from({ length: 9 }, (_, x) => { const a = art[2 * y]?.[x] === "#", b = art[2 * y + 1]?.[x] === "#"; return a && b ? "█" : a ? "▀" : b ? "▄" : " "; }).join("")}{"  "}</span> : null}
              <span>{s}</span><span aria-hidden="true">{" ".repeat(Math.max(0, n - 3 - (art ? 11 : 0) - s.length))}{side}{dust()}{"\n"}</span>
            </span>
          );
        })}
        {tall ? blank : null}
      </pre>
      {has ? (
        <div style={{ position: "relative", height: `${more + 1}em` }}>
          <pre aria-hidden="true" style={{ ...PRE, position: "absolute", inset: 0 }}>{Array.from({ length: more + 1 }, (_, y) => <span key={y}>{side}{" ".repeat(n)}{side}{dust()}{"\n"}</span>)}</pre>
          <div ref={extra} style={{ position: "absolute", left: "4ch", width: `${n - 6}ch`, top: 0 }}>{children}</div>
        </div>
      ) : null}
      <pre style={{ ...PRE, position: "relative", paddingBottom: 4 }}>
        <span aria-hidden="true">
          {[0, 1, 2].map((r) => (
            <span key={r}>
              {side}{" ".repeat(lead)}
              {buttons.map((b, i) => {
                const w = b.word.length + 4, [l, m, e] = b.yes ? [["┏", "━", "┓"], ["┃", "", "┃"], ["┗", "━", "┛"]][r] : [["╭", "─", "╮"], ["│", "", "│"], ["╰", "─", "╯"]][r], st = b.yes ? heavy : LINE;
                return <span key={i}>{i ? "  " : ""}<span style={st}>{l}{m.repeat(w)}{r === 1 ? null : e}</span>{r === 1 ? <><span style={{ fontWeight: b.yes ? 700 : 400 }}>{`  ${b.word}  `}</span><span style={st}>{e}</span></> : null}</span>;
              })}
              {" ".repeat(Math.max(0, n - lead - used))}{side}{dust()}{"\n"}
            </span>
          ))}
          <span style={LINE}>{`╰${"─".repeat(n)}╯`}</span>{dust()}{"\n"}{"  "}{dust(W - 2)}
        </span>
        {buttons.map((b, i) => (
          <button key={i} type="button" data-confirm={b.yes || undefined} data-cancel={!b.yes || undefined} aria-label={b.word} onClick={() => onClose?.(b.yes)} style={{ ...BUTTON, position: "absolute", left: `${starts[i]}ch`, top: 0, width: `${b.word.length + 6}ch`, height: "3em", outlineOffset: 2 }}>
            <span aria-hidden="true" style={{ position: "absolute", inset: "0.5em 0.5ch", background: `color-mix(in srgb, ${b.yes && danger ? "var(--ascii-4, #CF222E)" : "currentColor"} ${b.yes ? (danger ? 26 : 14) : 0}%, transparent)` }} />
          </button>
        ))}
      </pre>
    </div>
  );

  if (inline) return <div className={className} style={{ position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}><span ref={here} hidden />{measure}{shown ? <div role="group" aria-labelledby={`${id}-title`}>{panel}</div> : null}</div>;
  return (
    <>
      <span ref={here} hidden />
      {shown ? (
        <dialog ref={dialog} aria-labelledby={`${id}-title`} className={className} onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); onClose?.(false); }}
          // A browser may close it by itself, after Escape twice in a row: say so, or it would count as open still.
          onClose={(e) => { if (open && e.target === e.currentTarget) onClose?.(false); }}
          style={{ position: "fixed", inset: 0, width: "100%", height: "100%", maxWidth: "none", maxHeight: "none", margin: 0, padding: 0, border: 0, background: "none", overflow: "auto", color: color ?? `var(--ascii-fg, ${ink})`, ...vars }}>
          {measure}
          {/* The page fades back behind a field of dots. */}
          <div onClick={(e) => { if (e.target === e.currentTarget) onClose?.(false); }} style={{ minHeight: "100%", display: "grid", placeItems: "center", padding: "24px 12px", boxSizing: "border-box", backgroundColor: `color-mix(in srgb, ${paper} 78%, transparent)`, backgroundImage: "radial-gradient(color-mix(in srgb, currentColor 22%, transparent) 1px, transparent 1.5px)", backgroundSize: "10px 16px" }}>{panel}</div>
        </dialog>
      ) : null}
    </>
  );
}
