"use client";
// AsciiUI · Tag input · https://asciiui.site/components/tag-input
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type TagInputProps = {
  /** The tags, if you keep them yourself. */
  value?: string[];
  defaultValue?: string[];
  onChange?: (tags: string[]) => void;
  /** What the tags are for, set into the border. */
  label?: string;
  placeholder?: string;
  /** Tags to offer. As you type, the first that fits is finished for you in grey: Tab or → takes it. */
  suggestions?: string[];
  /** The most tags allowed, counted in the border. */
  max?: number;
  /** Return a reason to refuse a tag, or nothing to take it. */
  validate?: (tag: string) => string | undefined;
  /** What is half typed, if you drive the field yourself. */
  text?: string;
  onTextChange?: (text: string) => void;
  /** Sends each tag in a form under this name. */
  name?: string;
  disabled?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 80. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 marks a tag, --ascii-4 a refused one. */
  palette?: string[];
  /** Speed of a tag forming and breaking up: 2 is twice as fast. */
  speed?: number;
  /** Tags come and go at once. */
  paused?: boolean;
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
const SHADES = "·░▒▓";
const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** A field that turns words into tags. Enter or a comma sets one, Backspace marks the last and then takes it away, pasted lists are split. */
export default function TagInput({ value, defaultValue = [], onChange, label = "Tags", placeholder = "Add a tag", suggestions = [], max, validate, text, onTextChange, name, disabled = false, width = "auto", palette, speed = 1, paused = false, color, className }: TagInputProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), field = useRef<HTMLInputElement>(null), id = useId();
  const [autoCols, setAutoCols] = useState(48), [own, setOwn] = useState(defaultValue), [ownText, setOwnText] = useState(""), [marked, setMarked] = useState(-1), [focused, setFocused] = useState(false), [note, setNote] = useState<{ text: string; bad?: boolean; tag?: string } | null>(null);
  const tags = value ?? own, typed = text ?? ownText, full = max !== undefined && tags.length >= max;
  const W = Math.min(80, width === "auto" ? autoCols : Math.max(24, Math.round(width))), room = W - 4;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(24, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Tags on their way in or out. A tag that left keeps its place until it has broken up into dust.
  const [seen, setSeen] = useState(tags), [forms, setForms] = useState<{ tag: string; i: number; out: boolean; step: number }[]>([]);
  if (seen.join("\n") !== tags.join("\n")) {
    const came = tags.filter((t) => !seen.includes(t)), went = seen.flatMap((t, i) => (tags.includes(t) ? [] : [{ tag: t, i, out: true, step: 0 }]));
    setSeen(tags);
    setForms(paused ? [] : [...forms.filter((f) => f.out && !tags.includes(f.tag)), ...went, ...came.map((tag) => ({ tag, i: 0, out: false, step: 0 }))]);
  }
  useEffect(() => {
    if (!forms.length) return;
    const quick = paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t = setTimeout(() => setForms((f) => (quick ? [] : f.map((x) => ({ ...x, step: x.step + 1 })).filter((x) => x.step < 5))), quick ? 0 : 42 / Math.max(0.1, speed));
    return () => clearTimeout(t);
  }, [forms, paused, speed]);

  const type = (t: string) => { setOwnText(t); onTextChange?.(t); setMarked(-1); if (note?.bad) setNote(null); };
  const save = (next: string[], say: string) => { if (value === undefined) setOwn(next); setNote({ text: say }); onChange?.(next); };
  const add = (raw: string[]) => {
    const next = [...tags];
    let wrong: { text: string; bad: true; tag?: string } | null = null;
    for (const r of raw) {
      const t = r.trim().replace(/\s+/g, " "), twin = next.find((x) => same(x, t));
      if (!t) continue;
      const no = twin ? `${twin} is already there` : max !== undefined && next.length >= max ? `That's all ${max}` : validate?.(t);
      if (no) { wrong = { text: no, bad: true, tag: twin }; continue; }
      next.push(t);
    }
    if (next.length > tags.length) { save(next, `Added ${next.slice(tags.length).join(", ")}`); setOwnText(""); onTextChange?.(""); }
    if (wrong) setNote(wrong);
  };
  const remove = (i: number) => { save(tags.filter((_, j) => j !== i), `Removed ${tags[i]}`); setMarked(-1); field.current?.focus(); };

  const left = suggestions.filter((s) => !tags.some((t) => same(t, s))), query = typed.trim().toLowerCase(), hit = query ? left.find((s) => s.toLowerCase().startsWith(typed.trimStart().toLowerCase())) : undefined, ghost = hit ? hit.slice(typed.trimStart().length) : "";
  const offers = query ? left.filter((s) => s.toLowerCase().includes(query)) : left;
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    const end = e.currentTarget.selectionStart === typed.length, first = e.currentTarget.selectionEnd === 0;
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter" || e.key === ",") { if (typed.trim() || e.key === ",") { e.preventDefault(); add([typed]); } }
    else if ((e.key === "Tab" && !e.shiftKey || e.key === "ArrowRight" && end) && ghost && hit) { e.preventDefault(); add([hit]); }
    else if (e.key === "Backspace" && !typed && tags.length) { e.preventDefault(); if (marked < 0) setMarked(tags.length - 1); else remove(marked); }
    else if (e.key === "Delete" && marked >= 0) { e.preventDefault(); remove(marked); }
    else if (e.key === "ArrowLeft" && first && !typed && tags.length) { e.preventDefault(); setMarked(marked < 0 ? tags.length - 1 : Math.max(0, marked - 1)); }
    else if (e.key === "ArrowRight" && marked >= 0) { e.preventDefault(); setMarked(marked + 1 < tags.length ? marked + 1 : -1); }
    else if (e.key === "Escape") { setMarked(-1); if (typed) type(""); }
  };

  // Tags are set like words on lines: two rows to a line, a new line when one no longer fits.
  const list = tags.map((t, i) => ({ t, i, gone: false }));
  forms.filter((f) => f.out).forEach((f) => list.splice(Math.min(f.i, list.length), 0, { t: f.tag, i: -1, gone: true }));
  let x = 0, y = 0;
  const spots: { s: string; w: number; x: number; y: number; i: number; gone: boolean; tag: string }[] = [];
  for (const { t, i, gone } of list) { const s = cut(t, room - 5), w = s.length + 5; if (x && x + w > room) { x = 0; y++; } spots.push({ s, w, x, y, i, gone, tag: t }); x += w + 1; }
  if (x + Math.max(12, Math.min(typed.length + ghost.length + 1, room)) > room) { x = 0; y++; }
  const H = (y + 1) * 2 + 1, title = cut(label, W - 16), count = max !== undefined ? ` ${tags.length} of ${max} ` : "";
  const break_ = (s: string, tag: string) => { const f = forms.find((v) => v.tag === tag); if (!f) return s; const k = f.out ? 4 - f.step : f.step; return [...s].map((c, n) => { const d = k - ((n * 7 + s.length) % 3); return c === " " ? c : d >= 2 ? c : d < -1 ? " " : SHADES[Math.max(0, Math.min(3, d + 1))]; }).join(""); };
  // As many offers as fit on one line.
  let used = 0;
  const offered = full ? [] : offers.filter((s) => { if (used + s.length + 4 > W - 4) return false; used += s.length + 4; return true; });
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      {name ? tags.map((t) => <input key={t} type="hidden" name={name} value={t} disabled={disabled} />) : null}
      <div onPointerDown={(e) => { if (e.target === e.currentTarget && !disabled) { e.preventDefault(); field.current?.focus(); } }} style={{ position: "relative", width: `${W}ch`, height: `${H + 1}em`, marginTop: 4, cursor: disabled ? "not-allowed" : "text" }}>
        {frame(W, H + 1, focused ? HOT : undefined, [[0, 2, title.length + 2], ...(count ? [[H, W - 2 - count.length, count.length] as [number, number, number]] : [])])}
        <span aria-hidden="true" style={at(3, 0, focused ? { fontWeight: 700 } : DIM)}>{title}</span>
        {count ? <span aria-hidden="true" style={at(W - 2 - count.length, H, full ? { fontWeight: 700 } : DIM)}>{count}</span> : null}
        <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
          {spots.map((p) => {
            const on = p.i === marked && p.i >= 0, twin = note?.bad && note.tag === p.tag;
            return (
              <li key={p.tag} aria-hidden={p.gone || undefined} style={at(2 + p.x, 1.25 + p.y * 2, { height: "1.5em", lineHeight: "1.5em", width: `${p.w}ch`, background: on ? "var(--ascii-1, #2F81F7)" : "color-mix(in srgb, currentColor 13%, transparent)", color: on ? "#fff" : undefined, boxShadow: twin ? "inset 0 0 0 1px var(--ascii-4, #CF222E)" : on || p.gone ? undefined : "inset 0.5ch 0 0 var(--ascii-1, #2F81F7)", ...(p.gone ? { background: "none", pointerEvents: "none" } : null) })}>
                {"  "}{break_(p.s, p.tag)}
                {p.gone ? null : <button type="button" tabIndex={-1} aria-label={`Remove ${p.tag}`} disabled={disabled} onClick={() => remove(p.i)} style={{ ...BUTTON, position: "absolute", right: 0, top: 0, width: "3ch", height: "1.5em", lineHeight: "1.5em", textAlign: "center", opacity: on ? 1 : 0.62 }}>×</button>}
              </li>
            );
          })}
        </ul>
        {ghost && !disabled ? <span aria-hidden="true" style={at(2 + x + typed.length, 1.5 + y * 2, { ...DIM, opacity: 0.75, pointerEvents: "none" })}>{cut(ghost, room - x - typed.length)}</span> : null}
        <input
          ref={field} type="text" role="textbox" aria-label={`${label}: add one`} aria-describedby={`${id}-help`} autoComplete="off" autoCapitalize="none" spellCheck={false} disabled={disabled} readOnly={full} value={typed} placeholder={full ? "" : placeholder}
          onChange={(e) => { const parts = e.target.value.split(/[,\n\t]/); if (parts.length > 1) add(parts); else type(e.target.value); }} onPaste={(e) => { const t = e.clipboardData.getData("text"); if (/[,\n\t]/.test(t)) { e.preventDefault(); add(t.split(/[,\n\t]/)); } }}
          onKeyDown={key} onFocus={() => setFocused(true)} onBlur={() => { setFocused(false); setMarked(-1); }}
          style={{ all: "unset", ...at(2 + x, 1.25 + y * 2), boxSizing: "border-box", width: `${Math.max(1, room - x)}ch`, height: "1.5em", font: "inherit", lineHeight: "1.5em", caretColor: marked >= 0 || full ? "transparent" : "var(--ascii-1, #2F81F7)" }}
        />
      </div>
      <div style={{ position: "relative", width: `${W}ch`, minHeight: "2em", paddingBottom: 4, whiteSpace: "pre" }}>
        <span id={`${id}-help`} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{`${tags.length ? `${tags.length} so far: ${tags.join(", ")}. ` : ""}Press Enter after each one. Backspace takes the last one away.`}</span>
        <span role="status" style={note?.bad ? at(3, 0.5) : { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{note?.bad ? <><span aria-hidden="true" style={BAD}>× </span>{cut(note.text, W - 7)}</> : note?.text}</span>
        {note?.bad ? null : offered.map((s, i) => (
          <button key={s} type="button" aria-label={`Add ${s}`} disabled={disabled} onPointerDown={(e) => e.preventDefault()} onClick={() => { add([s]); field.current?.focus(); }} style={{ ...BUTTON, ...at(3 + offered.slice(0, i).reduce((a, b) => a + b.length + 4, 0), 0.5) }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.6em -1ch" }} /><span style={HOT}>+</span><span style={DIM}>{` ${s}`}</span></button>
        ))}
      </div>
    </div>
  );
}
