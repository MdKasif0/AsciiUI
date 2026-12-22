"use client";
// AsciiUI · Code block · https://asciiui.site/components/code-block
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type CodeFile = {
  /** Its name, on its tab. */
  name: string;
  code: string;
  /** Lines to light, counted from 1: "3-5, 8". */
  highlight?: string;
  /** Words beside a line, by its number: { 4: "runs once" }. */
  notes?: Record<number, string>;
};
export type CodeBlockProps = {
  /** One file, or several with a tab each. */
  files?: CodeFile[];
  /** Which tab is open, if you decide that yourself. */
  active?: number;
  defaultActive?: number;
  onActiveChange?: (index: number) => void;
  /** Read a line that starts with + or - as added or removed. The marks are not copied, and neither are removed lines. */
  diff?: boolean;
  /** Number the lines. */
  numbers?: boolean;
  /** Put a colour on words, strings, numbers and comments. */
  tint?: boolean;
  /** Fold a file longer than this many lines behind a button. */
  maxLines?: number;
  /** Called after the code is on the clipboard. */
  onCopy?: (file: CodeFile) => void;
  /** Width in characters, or "auto" to fill the container, up to 100. Long lines scroll. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: words, added lines and strings, numbers, removed lines. */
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
const LEAD = 1.5;
const WORDS = /^(?:abstract|and|as|async|await|break|case|catch|class|const|continue|def|default|delete|do|elif|else|enum|except|export|extends|false|finally|fn|for|from|func|function|go|if|impl|implements|import|in|interface|is|let|match|mod|mut|new|nil|None|not|null|of|or|package|pass|private|protected|pub|public|raise|readonly|return|self|static|struct|super|switch|this|throw|trait|True|False|true|try|type|typeof|undefined|use|using|var|void|while|with|yield|SELECT|FROM|WHERE|JOIN|ON|ORDER|GROUP|BY|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|LIMIT)$/;
// Comments first, then strings, numbers and words. Enough for most languages, and never wrong in a way that hides code.
const PARTS = /(\/\/.*|\/\*.*?(?:\*\/|$)|(?:^|\s)#(?![0-9a-f]{3,8}\b).*|<!--.*?-->|--\s.*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`)|(\b\d[\d_.]*\w*)|([A-Za-z_$][\w$]*)|([^\w\s])/g;
/** One line in its colours. */
function paint(line: string) {
  const out: [string, CSSProperties?][] = [];
  let end = 0;
  for (const m of line.matchAll(PARTS)) {
    if (m.index > end) out.push([line.slice(end, m.index)]);
    end = m.index + m[0].length;
    out.push([m[0], m[1] ? { ...DIM, fontStyle: "italic" } : m[2] ? GOOD : m[3] ? { color: "var(--ascii-3, #BF8700)" } : m[4] && WORDS.test(m[4]) ? HOT : m[5] ? DIM : undefined]);
  }
  out.push([line.slice(end)]);
  return out.map(([t, s], i) => (s ? <span key={i} style={s}>{t}</span> : t));
}
const ranges = (s = "") => new Set(s.split(",").flatMap((p) => { const [a, b = a] = p.split("-").map(Number); return a > 0 ? Array.from({ length: Math.min(9999, b - a + 1) }, (_, i) => a + i) : []; }));

/** Code to read and take: a tab for each file, numbered lines, lit ones with a note beside them, a diff if you want one, and a button that copies only the code. */
export default function CodeBlock({ files = [], active, defaultActive = 0, onActiveChange, diff = false, numbers = true, tint = true, maxLines, onCopy, width = "auto", palette, color, className }: CodeBlockProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), id = useId();
  const [autoCols, setAutoCols] = useState(64), [own, setOwn] = useState(defaultActive), [copied, setCopied] = useState<"" | "yes" | "no">(""), [whole, setWhole] = useState(false);
  const W = Math.min(100, width === "auto" ? autoCols : Math.max(28, Math.round(width))), which = Math.max(0, Math.min(files.length - 1, active ?? own)), file: CodeFile = files[which] ?? { name: "", code: "" };

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(""), 1800); return () => clearTimeout(t); }, [copied]);

  let count = 0;
  const every = file.code.replace(/\n$/, "").split("\n").map((raw) => { const mark = diff && /^[+-]/.test(raw) ? raw[0] : "", text = diff ? raw.replace(/^[+\- ]/, "") : raw; return { mark, text: text.replace(/\t/g, "  "), raw: text, n: mark === "-" ? 0 : ++count }; });
  const folds = maxLines !== undefined && every.length > maxLines + 2 && !whole, lines = folds ? every.slice(0, maxLines) : every, lit = ranges(file.highlight);
  const nw = numbers ? String(count).length : 0, gut = (numbers ? nw + 2 : 0) + (diff ? 2 : 0) + 2, longest = Math.max(...every.map((l) => l.text.length)), H = lines.length * LEAD + 1;

  const open = (i: number) => { if (active === undefined) setOwn(i); setCopied(""); setWhole(false); onActiveChange?.(i); };
  const key = (e: KeyboardEvent) => { const to = { ArrowRight: (which + 1) % files.length, ArrowLeft: (which + files.length - 1) % files.length, Home: 0, End: files.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault(); open(to); e.currentTarget.querySelectorAll<HTMLElement>("[role=tab]")[to]?.focus(); };
  const copy = async () => {
    const text = every.filter((l) => l.mark !== "-").map((l) => l.raw).join("\n");
    try { await navigator.clipboard.writeText(text); }
    catch {
      // Pages without https have no clipboard to write to, so the old way: select it and copy the selection.
      const t = document.createElement("textarea");
      t.value = text; t.style.cssText = "position:fixed;opacity:0";
      document.body.append(t); t.select();
      const ok = document.execCommand("copy");
      t.remove();
      if (!ok) return setCopied("no");
    }
    setCopied("yes");
    onCopy?.(file);
  };

  const word = copied === "yes" ? "✓ Copied" : copied === "no" ? "Can't copy" : "Copy", many = files.length > 1, room = W - word.length - 8;
  // Tabs shrink together until they fit beside the button.
  let each = 40;
  while (each > 4 && files.reduce((a, f) => a + Math.min(each, f.name.length) + 3, 0) > room) each--;
  const names = files.map((f) => cut(f.name, each)), x = names.map((_, i) => 3 + names.slice(0, i).reduce((a, n) => a + n.length + 3, 0));
  const tone = (l: (typeof every)[number]) => (l.mark === "+" ? "var(--ascii-2, #2DA44E)" : l.mark === "-" ? "var(--ascii-4, #CF222E)" : lit.has(l.n) ? "var(--ascii-1, #2F81F7)" : "");
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ position: "relative", width: `${W}ch`, height: `${Math.ceil(H) + 4}em`, marginBlock: 4 }}>
        {frame(W, Math.ceil(H) + 4, undefined, [[2, 0, 1], [2, W - 1, 1], ...(folds ? [[Math.ceil(H) + 3, 2, `Show all ${every.length} lines`.length + 2] as [number, number, number]] : [])])}
        <pre aria-hidden="true" style={{ ...PRE, ...at(0, 2) }}><span style={LINE}>{`├${"─".repeat(W - 2)}┤`}</span></pre>
        <div role={many ? "tablist" : undefined} aria-label={many ? "Files" : undefined} onKeyDown={many ? key : undefined}>
          {names.map((n, i) => {
            const on = i === which;
            return many ? (
              <button key={i} id={`${id}-${i}`} type="button" role="tab" aria-selected={on} aria-controls={`${id}-code`} aria-label={files[i].name} tabIndex={on ? 0 : -1} onClick={() => open(i)} style={{ ...BUTTON, ...at(x[i], 1), ...(on ? { fontWeight: 700 } : DIM) }}>
                <span aria-hidden="true" style={{ position: "absolute", inset: "-0.8em -1.5ch" }} />{n}{on ? <span aria-hidden="true" style={{ ...HOT, position: "absolute", left: "-1ch", top: "1em" }}>{"━".repeat(n.length + 2)}</span> : null}
              </button>
            ) : <span key={i} style={at(3, 1, { fontWeight: 700 })}>{n}</span>;
          })}
        </div>
        <button type="button" aria-label={`Copy ${file.name || "the code"}`} onClick={copy} style={{ ...BUTTON, ...at(W - 3 - word.length, 1), ...(copied ? { fontWeight: 700 } : DIM) }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.8em -2ch" }} />{word}</button>

        <div id={`${id}-code`} role={many ? "tabpanel" : "group"} aria-label={`${file.name}, ${every.length} lines`} tabIndex={longest + gut + 3 > W ? 0 : undefined} style={{ position: "absolute", left: "1ch", top: "3em", width: `${W - 2}ch`, height: `${H}em`, overflowX: "auto", overflowY: "hidden", scrollbarWidth: "none", outlineOffset: -2 }}>
          <code style={{ display: "block", font: "inherit", width: "max-content", minWidth: "100%", padding: "0.5em 0" }}>
            {lines.map((l, i) => {
              const c = tone(l), note = l.n ? file.notes?.[l.n] : undefined;
              return (
                <span key={i} style={{ display: "block", position: "relative", height: `${LEAD}em`, lineHeight: `${LEAD}em`, whiteSpace: "pre", background: c ? `color-mix(in srgb, ${c} 14%, transparent)` : undefined }}>
                  {c ? <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: "0.4ch", background: c }} /> : null}
                  <span aria-hidden="true" style={{ ...DIM, userSelect: "none", WebkitUserSelect: "none", ...(c ? { color: "inherit" } : null) }}>{numbers ? ` ${(l.n ? String(l.n) : "").padStart(nw)}  ` : "  "}{diff ? <span style={{ color: c || undefined, fontWeight: 700 }}>{`${l.mark || " "} `}</span> : null}</span>
                  {l.mark === "-" ? <del style={{ textDecoration: "none", opacity: 0.75 }}>{l.text}</del> : tint ? paint(l.text) : l.text}{"   "}
                  {note ? <span style={{ ...DIM, userSelect: "none", WebkitUserSelect: "none" }}><span aria-hidden="true" style={HOT}>╌ </span>{note}{"  "}</span> : null}
                  {"\n"}
                </span>
              );
            })}
          </code>
        </div>
        {folds ? <button type="button" onClick={() => setWhole(true)} style={{ ...BUTTON, ...at(3, Math.ceil(H) + 3), fontWeight: 700 }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.8em -1ch" }} />{`Show all ${every.length} lines`}</button> : null}
      </div>
      <span role="status" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{copied === "yes" ? `${file.name} copied` : copied === "no" ? "The browser did not allow copying" : ""}</span>
    </div>
  );
}
