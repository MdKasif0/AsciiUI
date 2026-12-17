"use client";
// AsciiUI · Toast stack · https://asciiui.site/components/toast-stack
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useRef, useSyncExternalStore, type CSSProperties, type FocusEvent } from "react";

export type ToastInput = { title: string; body?: string; tone?: "info" | "success" | "warn" | "error"; duration?: number };

export type ToastStackProps = {
  /** Which corner or edge the stack sits at; "inline" puts it in the page where you render it. */
  position?: "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right" | "inline";
  /** Toast width in characters. */
  width?: number;
  /** Toasts shown in full; older ones show only their top edge (up to as many again). */
  visible?: number;
  /** What the stack is, for screen readers. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: info, success, warn, error. */
  palette?: string[];
  /** Frames per second at most, for the time-left bars. */
  fps?: number;
  /** How fast time runs out: 2 is twice as fast. */
  speed?: number;
  /** Stop every timer. */
  paused?: boolean;
  color?: string;
  className?: string;
};

type Toast = Required<Omit<ToastInput, "body">> & { body?: string; id: number; left: number };
const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const HIDDEN: CSSProperties = { position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap", border: 0 };
const DIM: CSSProperties = { color: "var(--ascii-dim, currentColor)", opacity: "var(--ascii-dim, 0.45)" as unknown as number };
const TONE = { info: "var(--ascii-1,#2F81F7)", success: "var(--ascii-2,#2DA44E)", warn: "var(--ascii-3,#BF8700)", error: "var(--ascii-4,#CF222E)" };
const CLOSE: CSSProperties = { font: "inherit", lineHeight: 1, color: "inherit", background: "transparent", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "absolute", top: 0, width: "3ch", height: "1em", outlineOffset: 1 };
const PLACE: Record<string, CSSProperties> = {
  "top-left": { top: 16, left: 16 }, "top-center": { top: 16, left: "50%", transform: "translateX(-50%)" }, "top-right": { top: 16, right: 16 },
  "bottom-left": { bottom: 16, left: 16 }, "bottom-center": { bottom: 16, left: "50%", transform: "translateX(-50%)" }, "bottom-right": { bottom: 16, right: 16 },
};
const ring = (e: FocusEvent<HTMLElement>) => { e.currentTarget.style.outline = e.type === "focus" ? "1px solid currentColor" : ""; };

// One store for the page: useToast() adds to it, every <ToastStack /> shows it.
let list: Toast[] = [], nextId = 1, said = { polite: "", assertive: "" };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
const remove = (id?: number) => { list = id === undefined ? [] : list.filter((t) => t.id !== id); emit(); };
function add(t: ToastInput) {
  const toast: Toast = { title: t.title, body: t.body, tone: t.tone ?? "info", duration: t.duration ?? 5000, id: nextId++, left: 0 };
  toast.left = toast.duration > 0 ? toast.duration : Infinity;
  list = [...list, toast];
  said = { ...said, [toast.tone === "error" ? "assertive" : "polite"]: `${toast.title}${toast.body ? `. ${toast.body}` : ""}` };
  emit();
  return toast.id;
}

/** toast({ title, body, tone, duration }) shows a toast (duration in ms; 0 stays until closed); dismiss(id) closes one, dismiss() all. */
export function useToast() {
  return { toast: add, dismiss: remove };
}

/** Words onto lines of at most n characters. */
function wrap(text: string, n: number) {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const w of para.split(/\s+/).filter(Boolean)) {
      for (let word = w; word; ) {
        if (!line && word.length > n) { out.push(word.slice(0, n)); word = word.slice(n); continue; }
        if ((line ? line.length + 1 : 0) + word.length <= n) { line = line ? `${line} ${word}` : word; word = ""; } else { out.push(line); line = ""; }
      }
    }
    out.push(line);
  }
  return out;
}

/** Notifications as character boxes: the title in the top border, a bar in the bottom one that drains as time runs out. */
export default function ToastStack({ position = "bottom-right", width = 40, visible = 3, title = "Notifications", palette, fps = 20, speed = 1, paused = false, color, className }: ToastStackProps) {
  const toasts = useSyncExternalStore(subscribe, () => list, () => list);
  const live = useSyncExternalStore(subscribe, () => said, () => said);
  const stack = useRef<HTMLElement>(null), bars = useRef(new Map<number, HTMLElement>()), seen = useRef(new Set<number>());
  const W = Math.max(20, Math.round(width)), bottom = position.startsWith("bottom") || position === "inline";
  const shown = toasts.slice(-Math.max(1, visible) * 2), full = new Set(shown.slice(-Math.max(1, visible)).map((t) => t.id));
  const ordered = bottom ? shown : [...shown].reverse();

  // Time runs out while the stack is on screen and nobody is hovering or focusing it; each bar is redrawn through its ref.
  useEffect(() => {
    const el = stack.current;
    if (!el || !toasts.length) return;
    let raf = 0, last = 0, hold = el.matches(":hover") || el.contains(document.activeElement);
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (last && now - last < 1000 / fps - 2) return;
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      for (const t of list) {
        if (!hold && !paused && !document.hidden) t.left -= dt * speed;
        if (t.left <= 0) { remove(t.id); continue; }
        const bar = bars.current.get(t.id), n = W - 2;
        if (bar && Number.isFinite(t.left)) { const k = Math.ceil((t.left / t.duration) * n); bar.children[0].textContent = "▬".repeat(k); bar.children[1].textContent = "▭".repeat(n - k); }
      }
    };
    const on = () => { hold = true; }, off = () => { hold = el.matches(":hover") || el.contains(document.activeElement); };
    // Escape closes the newest toast, unless something else on the page already handled it.
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape" && !e.defaultPrevented && list.length) remove(list[list.length - 1].id); };
    raf = requestAnimationFrame(tick);
    el.addEventListener("pointerenter", on); el.addEventListener("pointerleave", off); el.addEventListener("focusin", on); el.addEventListener("focusout", off);
    document.addEventListener("keydown", esc);
    return () => { cancelAnimationFrame(raf); el.removeEventListener("pointerenter", on); el.removeEventListener("pointerleave", off); el.removeEventListener("focusin", on); el.removeEventListener("focusout", off); document.removeEventListener("keydown", esc); };
  }, [toasts, fps, speed, paused, W]);

  // A new toast slides in from the edge one row at a time.
  useEffect(() => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const t of toasts) {
      if (seen.current.has(t.id)) continue;
      seen.current.add(t.id);
      const el = stack.current?.querySelector<HTMLElement>(`[data-toast="${t.id}"]`), rows = el ? Math.round(el.offsetHeight / parseFloat(getComputedStyle(el).fontSize)) : 0;
      if (el && rows && !reduce) el.animate([{ transform: `translateY(${bottom ? rows : -rows}em)` }, { transform: "translateY(0)" }], { duration: rows * 45, easing: `steps(${rows}, end)` });
    }
  }, [toasts, bottom]);

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const place: CSSProperties = position === "inline" ? { position: "relative" } : { position: "fixed", zIndex: 50, ...PLACE[position] };
  return (
    <>
      <div role="status" aria-live="polite" style={HIDDEN}>{live.polite}</div>
      <div role="status" aria-live="assertive" style={HIDDEN}>{live.assertive}</div>
      <section ref={stack} aria-label={title} className={className} style={{ ...place, width: `${W}ch`, maxWidth: position === "inline" ? "100%" : "calc(100vw - 32px)", fontFamily: FONT, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
        {toasts.length > shown.length ? <p style={{ ...PRE, ...DIM, marginBottom: 4 }}>+{toasts.length - shown.length} more</p> : null}
        <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {ordered.map((t) => {
            const tone = { color: TONE[t.tone] }, n = W - 2, head = `─ ${t.title.length > W - 9 ? t.title.slice(0, W - 10) + "…" : t.title} `, body = t.body ? wrap(t.body, W - 4) : [];
            const k = Number.isFinite(t.left) ? Math.ceil((t.left / t.duration) * n) : n;
            return (
              <li key={t.id} data-toast={t.id} style={{ position: "relative", height: full.has(t.id) ? undefined : "1em", overflow: full.has(t.id) ? undefined : "hidden" }}>
                <span style={HIDDEN}>{`${t.tone}: ${t.title}${t.body ? `. ${t.body}` : ""}`}</span>
                <pre aria-hidden="true" style={PRE}>
                  <span style={tone}>{`┌${head}${"─".repeat(Math.max(0, n - head.length - 4))}    ┐`}</span>{"\n"}
                  {body.map((line, i) => <span key={i}><span style={tone}>│</span>{` ${line.padEnd(W - 4)} `}<span style={tone}>│</span>{"\n"}</span>)}
                  <span ref={(el) => { if (el) bars.current.set(t.id, el); else bars.current.delete(t.id); }} style={tone}>{"└"}<span>{Number.isFinite(t.left) ? "▬".repeat(k) : "─".repeat(n)}</span><span style={DIM}>{Number.isFinite(t.left) ? "▭".repeat(n - k) : ""}</span>{"┘"}</span>
                </pre>
                <button type="button" aria-label={`Dismiss: ${t.title}`} onClick={() => remove(t.id)} onFocus={ring} onBlur={ring} style={{ ...CLOSE, ...tone, left: `${W - 4}ch` }}>×</button>
              </li>
            );
          })}
        </ol>
      </section>
    </>
  );
}
