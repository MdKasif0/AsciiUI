"use client";
// AsciiUI · Poll · https://asciiui.site/components/poll
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";

export type PollOption = { id: string; label: string; /** Votes so far, without the visitor's own. */ votes?: number };
export type PollProps = {
  question?: string;
  options?: PollOption[];
  /** What the visitor voted for, if you keep it yourself. null before they have. */
  value?: string[] | null;
  /** A vote they cast earlier. */
  defaultValue?: string[] | null;
  /** Called with the ids they chose. Send it to your server here. */
  onVote?: (ids: string[]) => void;
  /** Let them take their vote back. Called with nothing chosen. */
  onUndo?: () => void;
  /** How many they may choose. */
  most?: number;
  /** "after" they vote, or "always". */
  results?: "after" | "always";
  /** No more votes: shows the result and who won. */
  closed?: boolean;
  /** A few words at the foot: "Closes on Friday". */
  note?: string;
  /** Width in characters, or "auto" to fill the container, up to 72. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the visitor's own vote, --ascii-2 the winner. */
  palette?: string[];
  /** How fast the votes are counted out: 2 is twice as fast. */
  speed?: number;
  /** Show the count at once. */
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
const GOOD: CSSProperties = { color: "var(--ascii-2, #2DA44E)" };
const HIDE: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)", whiteSpace: "nowrap" };
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
const NONE: PollOption[] = [];
/** Words on lines of n characters. */
const wrap = (s: string, n: number) => s.split(/\s+/).reduce<string[]>((out, w) => { const p = out[out.length - 1]; if (p !== undefined && (p + " " + w).length <= n) out[out.length - 1] = `${p} ${w}`; else out.push(cut(w, n)); return out; }, []);
/** Room for n strokes: every fifth lies across the four before it, then a space. */
const wide = (n: number) => { const g = Math.floor(n / 5), r = n % 5; return g * 5 + r - (r ? 0 : g ? 1 : 0); };

/** A vote counted the way it is by hand: strokes in fives, chalked up one after another, with the visitor's own in colour. */
export default function Poll({ question = "Your question", options = NONE, value, defaultValue = null, onVote, onUndo, most = 1, results = "after", closed = false, note, width = "auto", palette, speed = 1, paused = false, color, className }: PollProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), id = useId();
  const [autoCols, setAutoCols] = useState(56), [own, setOwn] = useState<string[] | null>(defaultValue), [picked, setPicked] = useState<string[]>(defaultValue ?? []), [drawn, setDrawn] = useState(1);
  const W = Math.min(72, width === "auto" ? autoCols : Math.max(28, Math.round(width))), mine = value === undefined ? own : value, voted = !!mine?.length, shown = voted || closed || results === "always";

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  // The strokes are chalked up when the result appears.
  const open = useRef(shown);
  useEffect(() => {
    const before = open.current;
    open.current = shown;
    if (!shown || before || paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, p = 0, last = 0;
    const tick = (now: number) => { p += last ? (Math.min(now - last, 60) * speed) / 900 : 0; last = now; setDrawn(Math.min(1, p)); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); setDrawn(1); };
  }, [shown, paused, speed]);

  const chosen = mine ?? picked, count = (o: PollOption) => (o.votes ?? 0) + (mine?.includes(o.id) ? 1 : 0), sum = options.reduce((a, o) => a + count(o), 0), top = Math.max(1, ...options.map(count));
  // One stroke is one vote while they all fit; past that it stands for 2, 5, 10, 20 and so on.
  const N = W - 4, step = (() => { for (let k = 1; ; k *= 10) for (const m of [1, 2, 5]) if (wide(Math.round(top / (k * m)) + 1) <= N) return k * m; })();
  const vote = () => { if (!picked.length || voted || closed) return; if (value === undefined) setOwn(picked); onVote?.(picked); };
  const undo = () => { if (value === undefined) setOwn(null); setPicked([]); onUndo?.(); };
  const choose = (oid: string) => setPicked((p) => (most === 1 ? [oid] : p.includes(oid) ? p.filter((v) => v !== oid) : p.length < most ? [...p, oid] : p));

  const head = wrap(question, W), big = Math.max(0, ...options.map(count)), ROW = shown ? 4 : 2.25, y0 = head.length * 1.25 + (shown ? 0.75 : 1);
  const tops = options.reduce<number[]>((out) => [...out, out.length ? out[out.length - 1] + ROW : y0], []), foot = (tops[tops.length - 1] ?? y0 + 1.5 - ROW) + ROW + 0.25;
  const people = `${sum.toLocaleString("en-US")} ${sum === 1 ? "vote" : "votes"}`, said = `${people}${step > 1 && shown ? `, a stroke is ${step}` : ""}${note ? `. ${note}` : ""}`;
  const ask = most === 1 ? "Vote" : `Vote (${picked.length} of ${most})`, last = voted && !closed && (onUndo || value === undefined) ? "change" : "";
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <fieldset aria-describedby={`${id}n`} style={{ position: "relative", border: 0, padding: 0, margin: "4px 0", minWidth: 0, width: `${W}ch`, height: `${foot + (shown ? 2.25 : 4)}em` }}>
        <legend style={HIDE}>{question}</legend>
        {head.map((l, i) => <span key={i} aria-hidden="true" style={at(0, i * 1.25, { fontWeight: 700 })}>{l}</span>)}
        {options.length ? null : <span style={at(0, y0, DIM)}>Nothing to vote on yet.</span>}
        {options.map((o, i) => {
          const y = tops[i], on = chosen.includes(o.id), me = !!mine?.includes(o.id), n = count(o), pc = sum ? Math.round((n / sum) * 100) : 0, win = shown && n === big && n > 0, first = shown && closed && win;
          // Whole strokes, and never none for an option someone chose.
          const total = n ? Math.max(1, Math.round(n / step)) : 0, live = Math.ceil(total * (1 - (1 - drawn) ** 2)), right = `${pc}%`, full = !on && most > 1 && picked.length >= most;
          return (
            <div key={o.id}>
              {shown ? (
                <>
                  <span style={at(0, y, win ? { fontWeight: 700 } : undefined)}><span aria-hidden="true" style={me ? HOT : first ? GOOD : DIM}>{first ? "✓ " : me ? "● " : "  "}</span>{cut(o.label, W - 10)}<span style={HIDE}>{`: ${pc}%, ${n} votes${me ? ", your vote" : ""}${first ? ", the winner" : ""}`}</span></span>
                  <span aria-hidden="true" style={at(W - right.length, y, win ? { fontWeight: 700 } : DIM)}>{right}</span>
                  <span aria-hidden="true">
                    {Array.from({ length: Math.ceil(live / 5) }, (_, g) => {
                      const k = Math.min(5, live - g * 5), own = me && g === Math.ceil(total / 5) - 1 && live === total, mark = total % 5 || 5;
                      return (
                        <span key={g} style={at(2 + g * 5, y + 1.5, { height: "1.7em", overflow: "hidden", width: "5ch", ...(win ? undefined : DIM) })}>
                          {Array.from({ length: Math.min(4, k) }, (_, s) => <span key={s} style={{ position: "absolute", left: `${s}ch`, top: 0, ...(own && mark === s + 1 ? HOT : null) }}>{[0, 1].map((r) => <span key={r} style={{ display: "block", height: "1em", clipPath: "inset(0 -1px)" }}>│</span>)}</span>)}
                          {k === 5 ? <span style={{ position: "absolute", left: "-0.35ch", top: "0.38em", transform: "rotate(-12deg)", ...(own && mark === 5 ? HOT : null) }}>─────</span> : null}
                        </span>
                      );
                    })}
                    {n ? null : <span style={at(2, y + 1.6, DIM)}>none yet</span>}
                  </span>
                </>
              ) : (
                <label style={{ ...at(0, y - 0.6), display: "block", width: `${W}ch`, height: "2.2em", cursor: full ? "not-allowed" : "pointer", opacity: full ? 0.5 : 1 }}>
                  <input type={most === 1 ? "radio" : "checkbox"} name={`${id}o`} checked={on} disabled={full} onChange={() => choose(o.id)} style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%", margin: 0, appearance: "none", WebkitAppearance: "none", cursor: "inherit", borderRadius: 3, outlineColor: "var(--ascii-1, #2F81F7)", background: on ? "color-mix(in srgb, var(--ascii-1, #2F81F7) 16%, transparent)" : "none" }} />
                  <span style={{ position: "absolute", left: "1ch", top: "0.6em", pointerEvents: "none", ...(on ? { fontWeight: 700 } : null) }}><span aria-hidden="true" style={on ? HOT : DIM}>{most === 1 ? (on ? "(●) " : "( ) ") : on ? "[×] " : "[ ] "}</span>{cut(o.label, W - 6)}</span>
                </label>
              )}
            </div>
          );
        })}
        <span aria-hidden="true" style={at(0, foot - 0.25, { ...LINE, position: "absolute" })}>{"─".repeat(W)}</span>
        {shown ? null : <button type="button" disabled={!picked.length} onClick={vote} style={{ ...BUTTON, ...at(W - ask.length - 4, foot + 1.1), padding: "0.6em 2ch", marginTop: "-0.1em", cursor: picked.length ? "pointer" : "default", ...(picked.length ? { background: "color-mix(in srgb, var(--ascii-1, #2F81F7) 82%, #000)", color: "#fff", fontWeight: 700 } : { ...DIM, background: "color-mix(in srgb, currentColor 12%, transparent)" }), borderRadius: 3 }}>{ask}</button>}
        <span id={`${id}n`} style={at(0, foot + (shown ? 1 : 1.6), DIM)}>{cut(shown ? said : note ?? (most === 1 ? "Choose one" : `Choose up to ${most}`), W - (shown ? last.length + 2 : ask.length + 6))}</span>
        {last ? <button type="button" onClick={undo} style={{ ...BUTTON, ...at(W - 6, foot + 1), borderBottom: "1px solid color-mix(in srgb, currentColor 60%, transparent)" }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.7em -1ch" }} />change</button> : null}
        <span role="status" style={HIDE}>{voted ? `Your vote is counted. ${people}` : ""}</span>
      </fieldset>
    </div>
  );
}
