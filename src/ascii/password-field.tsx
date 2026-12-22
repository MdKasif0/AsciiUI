"use client";
// AsciiUI · Password field · https://asciiui.site/components/password-field
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";

export type PasswordState = { /** 0 guessed at once, to 4 not in a lifetime. */ level: number; /** Long and strong enough to accept. */ ok: boolean; /** The one thing to do next. */ advice: string };
export type PasswordFieldProps = {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, state: PasswordState) => void;
  label?: string;
  /** The name it is sent under in a form. */
  name?: string;
  /** The fewest characters you accept. */
  minLength?: number;
  /** The weakest level you accept, 0 to 4. */
  least?: number;
  /** Words that must not help: the person's name, email or your product. */
  avoid?: string[];
  /** Offer to make a random one. */
  generate?: boolean;
  /** What is wrong, from your side: "You used this one before". */
  error?: string;
  disabled?: boolean;
  required?: boolean;
  /** Show the characters, if you decide that yourself. */
  reveal?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 64. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the focus, then strong, fair and weak. */
  palette?: string[];
  /** Cut the key at once, with no motion. */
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
const MARK: CSSProperties = { color: "var(--ascii-3, #BF8700)" };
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
const QUARTERS = " ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█", FINE: CSSProperties = { ...PRE, position: "absolute", left: 0, top: 0, fontSize: "0.5em" }, ROW: CSSProperties = { display: "block", height: "1em", clipPath: "inset(-0.4px -1px)", textShadow: "0.3px 0 currentColor, -0.3px 0 currentColor" };
const TALL = 5, NECK = 6.6, PITCH = 1.12, DEPTHS = [0.5, 0.95, 0.3, 0.75, 0.55, 1.05, 0.4, 0.85, 0.65, 0.35, 0.95, 0.5, 0.8, 0.3, 1, 0.6];
const COMMON = "password passwort welcome letmein qwerty azerty iloveyou monkey dragon football baseball sunshine princess superman batman master shadow admin login hello secret summer winter spring autumn monday friday love computer internet google michael jordan ashley charlie cheese pepper ginger flower freedom whatever trustno starwars pokemon liverpool arsenal chelsea".split(" ").sort((a, b) => b.length - a.length);
const LINES = "abcdefghijklmnopqrstuvwxyz 01234567890 qwertyuiop asdfghjkl zxcvbnm".split(" ").flatMap((r) => [r, [...r].reverse().join("")]);

type Weak = { kind: "common" | "own" | "run" | "repeat" | "year"; text: string };
/** How many guesses it takes, as a power of ten, and what in it helps the guesser. A guide from patterns people really use, not a promise. */
function measure(s: string, avoid: string[]): { power: number; weak: Weak | null } {
  const low = s.toLowerCase(), plain = [...low].map((c) => ({ "0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s", "!": "i" })[c] ?? c).join("");
  const own = avoid.flatMap((w) => w.toLowerCase().split(/[^\p{L}\d]+/u)).filter((w) => w.length > 2);
  let power = 0, weak: Weak | null = null;
  const seen = (kind: Weak["kind"], text: string, cost: number) => { power += cost; weak ??= { kind, text }; return text.length; };
  for (let i = 0; i < s.length;) {
    const word = own.find((w) => low.startsWith(w, i) || plain.startsWith(w, i)), usual = COMMON.find((w) => low.startsWith(w, i) || plain.startsWith(w, i)), same = /^(.)\1{2,}/.exec(low.slice(i))?.[0], year = /^(19|20)\d\d/.exec(s.slice(i))?.[0];
    // Letters that can be said aloud are taken for a word, and a word is one guess from a list, however long it is.
    const spoken = /^\p{L}+/u.exec(low.slice(i))?.[0] ?? "";
    let run = 0;
    for (const r of LINES) for (let k = 3; k <= 26 && i + k <= s.length && r.includes(low.slice(i, i + k)); k++) run = Math.max(run, k);
    if (word) i += seen("own", s.slice(i, i + word.length), 1);
    else if (usual) i += seen("common", s.slice(i, i + usual.length), 2.2);
    else if (same) i += seen("repeat", s.slice(i, i + same.length), 1.4);
    else if (run) i += seen("run", s.slice(i, i + run), 1.6);
    else if (year) i += seen("year", year, 2);
    else if (spoken.length > 3 && /[aeiouy]/.test(spoken)) { power += Math.min(spoken.length * 1.12, 3.6 + Math.max(0, spoken.length - 7) * 0.9); i += spoken.length; }
    else if (/[^\p{L}\d]/u.test(s[i]) && s.indexOf(s[i]) < i) { power += 0.5; i++; }
    else { power += /\d/.test(s[i]) ? 1 : /[a-z]/.test(s[i]) ? 1.12 : /[A-Z]/.test(s[i]) ? 1.35 : 1.5; i++; }
  }
  return { power, weak };
}

/** A key as rows of quarter blocks, `wide` characters long: the ring you hold, and a blade that is either blank or cut. A pixel is 0.15 by 0.25. */
function drawKey(wide: number, cut: boolean) {
  const end = wide * 0.6 - 0.2, px = (i: number, j: number) => {
    const x = (i + 0.5) * 0.15, y = (j + 0.5) * 0.25, ring = Math.hypot(x - 2.5, y - 2.5);
    if (ring < 2.35 && Math.hypot(x - 1.75, y - 2.5) > 0.8) return 1;
    if (x < 4.4 || x > end) return 0;
    if (x < NECK - 0.5) return y > 1.25 && y < 3.75 && !(x > 5.2 && x < 5.5) ? 1 : 0;
    // The blade: a groove along it, a slanted tip, and a notch for each character along the top.
    const n = (x - NECK) / PITCH, k = Math.floor(n), side = Math.abs(n - k - 0.5), dip = cut && n >= 0 && x < end - 1.6 ? Math.max(0, DEPTHS[k % 16] * Math.min(1, (0.62 - side) * 3)) : 0;
    return y > 1.5 + dip + Math.max(0, x - end + 1) * 0.9 && y < 3.5 - Math.max(0, x - end + 0.8) && !(y > 2.75 && y < 3 && x < end - 1.2) ? 1 : 0;
  };
  return Array.from({ length: TALL * 2 }, (_, y) => Array.from({ length: wide * 2 }, (_, x) => QUARTERS[px(x * 2, y * 2) | (px(x * 2 + 1, y * 2) << 1) | (px(x * 2, y * 2 + 1) << 2) | (px(x * 2 + 1, y * 2 + 1) << 3)]).join(""));
}
/** Four groups of five, from letters and digits that can't be mistaken for each other. */
function random() {
  const set = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789", out: string[] = [];
  while (out.length < 20) for (const v of crypto.getRandomValues(new Uint8Array(40))) if (v < 216 && out.length < 20) out.push(set[v % 54]);
  return [0, 5, 10, 15].map((i) => out.slice(i, i + 5).join("")).join("-");
}

/** A field for a new password that cuts a key as you type: a notch for each character, and a colour for how long it would hold. Says the one thing to change next. */
export default function PasswordField({ value, defaultValue = "", onChange, label = "New password", name, minLength = 10, least = 2, avoid = [], generate = true, error, disabled = false, required, reveal, width = "auto", palette, paused = false, color, className }: PasswordFieldProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), field = useRef<HTMLInputElement>(null), id = useId();
  const [autoCols, setAutoCols] = useState(46), [own, setOwn] = useState(defaultValue), [bare, setBare] = useState(false), [focused, setFocused] = useState(false), [calm, setCalm] = useState(true), [made, setMade] = useState(false);
  const W = Math.min(64, width === "auto" ? autoCols : Math.max(28, Math.round(width))), text = value ?? own, open = reveal ?? bare;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(28, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  useEffect(() => { const m = matchMedia("(prefers-reduced-motion: reduce)"), on = () => setCalm(m.matches); on(); m.addEventListener("change", on); return () => m.removeEventListener("change", on); }, []);

  /** Pure, so what is sent with a change is exactly what is shown for it. */
  const judge = (s: string): PasswordState & { hold: string } => {
    const { power, weak } = measure(s, avoid), level = !s ? 0 : power < 6 ? 0 : power < 8.5 ? 1 : power < 11 ? 2 : power < 12.5 ? 3 : 4, more = minLength - s.length;
    // At ten thousand guesses a second, which is what a well-kept password list allows.
    const secs = 10 ** (power - 4) / 2, hold = secs < 60 ? "seconds" : secs < 3600 ? "minutes" : secs < 86400 ? "hours" : secs < 2.6e6 ? "days" : secs < 3.2e7 ? "months" : secs < 3.2e9 ? "years" : "centuries";
    // The part that gives it away is only spelled out while the password itself is on show.
    const it = (hidden: string) => (open && weak ? `“${weak.text}”` : hidden);
    const advice = !s ? `At least ${minLength} characters. Three odd words work well.` : more > 0 ? `${more} more character${more === 1 ? "" : "s"}.` : weak && level < 4 ? { common: `${it("A word in it")} is one of the first guesses.`, own: `${it("Part of it")} is easy to find out about you.`, run: `${it("A run of keys in it")} is easy to guess.`, repeat: `${it("Repeating a character")} adds almost nothing.`, year: `${it("A year")} is tried early.` }[weak.kind] : level < 3 ? "Another word would make it much stronger." : "Let a password manager remember it.";
    return { level, ok: more <= 0 && level >= least, advice, hold };
  };
  const { level, ok, advice, hold } = judge(text), set = (s: string, by = false) => { if (value === undefined) setOwn(s); setMade(by); const j = judge(s); onChange?.(s, { level: j.level, ok: j.ok, advice: j.advice }); };

  const K = W - 2, blank = useMemo(() => drawKey(K, false), [K]), keyed = useMemo(() => drawKey(K, true), [K]);
  const total = K * 0.6, notches = Math.floor((total - NECK - 1.8) / PITCH), done = text.length >= notches ? 1 : text ? (NECK + text.length * PITCH) / total : 0, tone = !text ? DIM : level < 1 ? BAD : level < 2 ? BAD : level < 3 ? MARK : GOOD;
  const slide = paused || calm ? undefined : "clip-path 180ms cubic-bezier(.2,.7,.2,1), color 180ms", word = ["Guessed at once", "Weak", "Fair", "Good", "Strong"][level], edge = error ? BAD : focused ? HOT : undefined, title = label.slice(0, W - 14);
  const right = text && !error ? (hold === "seconds" ? "lasts seconds" : `lasts ${hold}`) : "";
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div aria-hidden="true" style={{ position: "relative", width: `${K}ch`, height: `${TALL}em`, margin: "4px 1ch 0.75em" }}>
        <pre style={{ ...FINE, opacity: 0.2, clipPath: `inset(0 0 0 ${done * 100}%)`, transition: slide }}>{blank.map((r, y) => <span key={y} style={ROW}>{r}</span>)}</pre>
        <pre style={{ ...FINE, ...tone, clipPath: `inset(0 ${(1 - done) * 100}% 0 0)`, transition: slide }}>{keyed.map((r, y) => <span key={y} style={ROW}>{r}</span>)}</pre>
      </div>
      <div style={{ position: "relative", width: `${W}ch`, height: "4em" }}>
        {frame(W, 4, edge, [[0, 2, title.length + 2]])}
        <label htmlFor={id} style={at(3, 0, focused ? { fontWeight: 700 } : DIM)}>{title}</label>
        <input
          ref={field} id={id} name={name} type={open ? "text" : "password"} value={text} disabled={disabled} required={required} minLength={minLength} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={error ? true : undefined} aria-describedby={`${id}-note`}
          onChange={(e) => set(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          style={{ all: "unset", ...at(3, 1), boxSizing: "border-box", width: `${W - 12}ch`, height: "2em", font: "inherit", caretColor: "var(--ascii-1, #2F81F7)", cursor: disabled ? "not-allowed" : "text" }}
        />
        <button type="button" aria-label={open ? "Hide the password" : "Show the password"} disabled={disabled || reveal !== undefined} onClick={() => setBare(!bare)} style={{ ...BUTTON, ...at(W - 7, 1.5, DIM) }}><span aria-hidden="true" style={{ position: "absolute", inset: "-1em -1ch" }} />{open ? "hide" : "show"}</button>
      </div>
      <div style={{ position: "relative", width: `${W}ch`, paddingBottom: 4 }}>
        <div aria-hidden="true" style={{ position: "relative", height: "1.25em", marginTop: "0.5em" }}>
          {error ? <span style={at(3, 0)}><span style={BAD}>× </span>{error}</span> : text ? <><span style={at(3, 0)}><span style={tone}>{ok ? "✓ " : "● "}</span><b>{word}</b></span><span style={at(W - 3 - right.length, 0, DIM)}>{right}</span></> : <span style={at(3, 0, DIM)}>A key, not cut yet</span>}
        </div>
        <p id={`${id}-note`} role="status" style={{ margin: 0, padding: "0.25em 3ch 0", lineHeight: 1.35, minHeight: "2.7em", ...DIM }}>{error ? <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clipPath: "inset(50%)" }}>{error}</span> : null}{made ? "Made for you, and shown so you can save it." : advice}</p>
        {generate && !disabled ? <button type="button" onClick={() => { set(random(), true); setBare(true); field.current?.focus(); }} style={{ ...BUTTON, margin: "0.5em 3ch 0.25em" }}><span aria-hidden="true" style={{ position: "absolute", inset: "-0.6em -1ch" }} /><span style={HOT}>+</span> <span style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>{made ? "make another" : "make one for me"}</span></button> : null}
      </div>
    </div>
  );
}
