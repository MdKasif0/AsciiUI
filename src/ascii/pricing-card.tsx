"use client";
// AsciiUI · Pricing card · https://asciiui.site/components/pricing-card
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

export type PricingPlan = { name: string; monthly: number; yearly?: number; note?: string; features: string[]; cta?: string; href?: string };

export type PricingCardProps = {
  /** Two to four plans. monthly and yearly are both prices per month; yearly is the price when paid for a year. */
  plans?: PricingPlan[];
  /** The plan shown first, counting from 0. */
  defaultPlan?: number;
  /** The plan shown, if you keep it yourself. */
  plan?: number;
  onPlanChange?: (index: number) => void;
  /** How it is billed at first. */
  defaultBilling?: "monthly" | "yearly";
  /** How it is billed, if you keep it yourself. */
  billing?: "monthly" | "yearly";
  onBillingChange?: (billing: "monthly" | "yearly") => void;
  /** Called when a visitor presses a plan's button. Not needed for plans with an href. */
  onSelect?: (plan: PricingPlan, billing: "monthly" | "yearly") => void;
  /** An ISO currency code. */
  currency?: string;
  /** Sets how the price is written: "en-US", "de-DE". */
  locale?: string;
  /** Width in characters, or "auto" to fill the container, up to 60. */
  width?: number | "auto";
  /** What the card is, for screen readers. */
  title?: string;
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the chosen plan's tab, --ascii-2 the ticks and the saving. */
  palette?: string[];
  /** Speed of the rolling digits: 2 is twice as fast. */
  speed?: number;
  /** Change at once, with no rolling. */
  paused?: boolean;
  color?: string;
  className?: string;
};

const FONT = "var(--ascii-font, ui-monospace, Menlo, Consolas, monospace)";
const PRE: CSSProperties = { margin: 0, whiteSpace: "pre", lineHeight: 1, letterSpacing: 0, fontVariantLigatures: "none", fontFamily: FONT };
const BUTTON: CSSProperties = { fontFamily: "inherit", fontSize: "inherit", fontWeight: "inherit", lineHeight: 1, letterSpacing: 0, color: "inherit", whiteSpace: "pre", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", position: "relative" };
const DIM: CSSProperties = { color: "var(--ascii-dim, color-mix(in srgb, currentColor 62%, transparent))" };
// Frames: half strength as one layer, and clipped to the row, so strokes that overlap where they join never show as darker dots.
const LINE: CSSProperties = { color: "var(--ascii-line, currentColor)", opacity: "var(--ascii-line, 0.5)" as unknown as number, display: "inline-block", height: "1em", overflowX: "visible", overflowY: "clip", verticalAlign: "top" };
const HOT: CSSProperties = { color: "var(--ascii-1, #2F81F7)" };
const GOOD: CSSProperties = { color: "var(--ascii-2, #2DA44E)" };
// An original 5×7 pixel set: the digits, and what a price needs around them. Two pixels to a character.
const GLYPHS: Record<string, string> = {
  0: ".###. #...# #..## #.#.# ##..# #...# .###.", 1: "..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.", 2: ".###. #...# ....# ...#. ..#.. .#... #####", 3: "##### ...#. ..#.. ...#. ....# #...# .###.",
  4: "...#. ..##. .#.#. #..#. ##### ...#. ...#.", 5: "##### #.... ####. ....# ....# #...# .###.", 6: "..##. .#... #.... ####. #...# #...# .###.", 7: "##### ....# ...#. ..#.. .#... .#... .#...",
  8: ".###. #...# #...# .###. #...# #...# .###.", 9: ".###. #...# #...# .#### ....# ...#. .##..", $: "..#.. .#### #.#.. .###. ..#.# ####. ..#..", "€": "..##. .#..# ###.. .#... ###.. .#..# ..##.",
  "£": "..##. .#..# .#... ###.. .#... .#... #####", "¥": "#...# .#.#. ..#.. ##### ..#.. ##### ..#..", "₹": "##### ...#. ##### ...#. ###.. ..#.. ...#.", ".": ". . . . . . #", ",": ".. .. .. .. .. .# #.", " ": ".. .. .. .. .. .. ..",
};
const ROLL = 420;
const ease = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - (1 - p) ** 3);
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(0, n - 1)) + "…" : s);
function wrap(text: string, n: number) {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(/\s+/)) { if (line && line.length + 1 + w.length > n) { out.push(line); line = cut(w, n); } else line = line ? `${line} ${w}` : cut(w, n); }
  return [...out, line];
}

/** One character of the price, sliding from its old drawing to its new one: o goes from 0 to 8 pixel rows. */
function slide(from: string, to: string, o: number) {
  const b = (GLYPHS[to] ?? GLYPHS[" "]).split(" "), a = (GLYPHS[from] ?? "").split(" "), w = b[0].length;
  const stack = [...(a[0]?.length === w ? a : Array(7).fill(".".repeat(w))), ".".repeat(w), ...b];
  const on = (y: number, x: number) => stack[y + o]?.[x] === "#";
  return Array.from({ length: 4 }, (_, r) => Array.from({ length: w }, (_, x) => { const p = on(2 * r, x), q = 2 * r + 1 < 7 && on(2 * r + 1, x); return p && q ? "█" : p ? "▀" : q ? "▄" : " "; }).join(""));
}

/** Plans as folder tabs on one card: the price in big digits that roll to the next plan's, a monthly or yearly switch, and one button. */
export default function PricingCard({ plans = [], defaultPlan = 0, plan, onPlanChange, defaultBilling = "monthly", billing, onBillingChange, onSelect, currency = "USD", locale = "en-US", width = "auto", title = "Plans and prices", palette, speed = 1, paused = false, color, className }: PricingCardProps) {
  const box = useRef<HTMLDivElement>(null), probe = useRef<HTMLSpanElement>(null), tabs = useRef<HTMLSpanElement>(null);
  const id = useId();
  const [autoCols, setAutoCols] = useState(46);
  const [ownPlan, setOwnPlan] = useState(defaultPlan), [ownBilling, setOwnBilling] = useState(defaultBilling);
  const W = Math.min(60, width === "auto" ? autoCols : Math.max(30, Math.round(width))), n = W - 2;
  const at = Math.max(0, Math.min(plans.length - 1, plan ?? ownPlan)), how = billing ?? ownBilling, p = plans[at] as PricingPlan | undefined;
  const price = p ? (how === "yearly" ? p.yearly ?? p.monthly : p.monthly) : 0;
  const text = new Intl.NumberFormat(locale, { style: "currency", currency, minimumFractionDigits: Number.isInteger(price) ? 0 : 2, maximumFractionDigits: 2 }).format(price).replace(/\s/g, " ");
  // The price before this one, and how far the digits have rolled: 1 is there.
  const [roll, setRoll] = useState({ text, from: text, p: 1 });
  if (roll.text !== text) setRoll({ text, from: roll.text, p: 0 });
  const rolling = roll.p < 1;

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, q = probe.current;
    if (!el || !q) return;
    const ro = new ResizeObserver(() => { const ch = q.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(30, Math.floor(el.clientWidth / ch))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  useEffect(() => {
    if (!rolling) return;
    const still = paused || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 100) : 0;
      last = now;
      setRoll((r) => ({ ...r, p: still ? 1 : Math.min(1, r.p + (dt * speed) / (ROLL + 200)) }));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [rolling, paused, speed, text]);

  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));
  const shell: CSSProperties = { position: "relative", minWidth: 0, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", ...vars };
  const measure = <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>;
  const side = <span aria-hidden="true" style={LINE}>│</span>, blank = <span aria-hidden="true">{side}{" ".repeat(n)}{side}{"\n"}</span>;
  if (!p) return <div ref={box} className={className} style={shell}>{measure}<pre style={{ ...PRE, paddingBlock: 4 }}><span aria-hidden="true" style={LINE}>{`╭${"─".repeat(n)}╮`}</span>{"\n"}{side}<span style={DIM}>{"  No plans yet".padEnd(n)}</span>{side}{"\n"}<span aria-hidden="true" style={LINE}>{`╰${"─".repeat(n)}╯`}</span></pre></div>;

  const choose = (i: number) => { setOwnPlan(i); onPlanChange?.(i); };
  const bill = (b: "monthly" | "yearly") => { setOwnBilling(b); onBillingChange?.(b); };
  const key = (e: KeyboardEvent) => {
    const to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: plans.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const i = (to + plans.length) % plans.length;
    choose(i);
    tabs.current?.querySelectorAll<HTMLElement>("[role=tab]")[i]?.focus();
  };

  // Tabs share the width; the last takes what is left over. The chosen one is open at the bottom.
  const tw = plans.map((_, i) => Math.floor((n - plans.length + 1) / plans.length) + (i === plans.length - 1 ? (n - plans.length + 1) % plans.length : 0));
  const joint = (i: number, row: 0 | 2) => {
    // Between tab i-1 and tab i (or at either edge of the card).
    const l = i - 1 === at, r = i === at, a = i === 0, z = i === plans.length;
    if (row === 0) return a ? (r ? "┏" : "╭") : z ? (l ? "┓" : "╮") : r ? "┏" : l ? "┓" : "┬";
    return a ? (r ? "┃" : "├") : z ? (l ? "┃" : "┤") : r ? "┛" : l ? "┗" : "┴";
  };
  const near = (i: number) => (i === at || i - 1 === at ? HOT : LINE);
  const head = (row: 0 | 2) => (
    <span aria-hidden="true">
      {plans.map((_, i) => <span key={i}><span style={near(i)}>{joint(i, row)}</span><span style={i === at ? HOT : LINE}>{(i === at ? (row ? " " : "━") : "─").repeat(tw[i])}</span></span>)}
      <span style={near(plans.length)}>{joint(plans.length, row)}</span>{"\n"}
    </span>
  );

  // Rolls from the right, like a meter; each digit starts a little after the one beside it.
  const chars = [...text], old = roll.from.padStart(text.length).slice(-text.length), ms = roll.p * (ROLL + 200);
  const digits = chars.map((c, i) => slide(old[i], c, old[i] === c ? 8 : Math.round(ease((ms - (chars.length - 1 - i) * 60) / ROLL) * 8)));
  const save = p.yearly !== undefined && p.yearly < p.monthly ? Math.round((1 - p.yearly / p.monthly) * 100) : 0, anyYearly = plans.some((x) => x.yearly !== undefined);
  const priceW = digits.reduce((a, d) => a + d[0].length + 1, 0) - 1, asideW = n - priceW - 7;
  const aside = asideW >= 9 ? ["", ...(price > 0 ? [how === "yearly" ? "a month, paid yearly" : "a month"] : []), ...wrap(p.note ?? "", asideW)].map((s) => cut(s, asideW)) : [];
  if (aside.length > 4) aside.shift();
  while (aside.length < 4) aside.push("");
  const rows = Math.max(...plans.map((x) => x.features.flatMap((f) => wrap(f, n - 7)).length)), list = p.features.flatMap((f) => wrap(f, n - 7).map((s, k) => ({ s, k })));
  const label = cut(p.cta ?? `Choose ${p.name}`, n - 10), bw = n - 4, cl = Math.floor((bw - 2 - label.length) / 2), full = `${label}, ${p.name}, ${text} a month`;
  // The button lies over three rows of plain text, so the card still copies as whole lines.
  const cta: CSSProperties = { ...BUTTON, position: "absolute", left: "3ch", top: 0, width: `${bw}ch`, height: "3em" };
  const face = <span aria-hidden="true" style={{ position: "absolute", inset: "0.5em 0.5ch", background: "color-mix(in srgb, currentColor 14%, transparent)" }} />;
  const option = (b: "monthly" | "yearly", name: string) => (
    <button type="button" role="radio" aria-checked={how === b} onClick={() => bill(b)} style={BUTTON}>
      <span aria-hidden="true" style={{ position: "absolute", inset: "-0.5em -1ch" }} />
      <span aria-hidden="true" style={how === b ? HOT : DIM}>{how === b ? "◉ " : "○ "}</span><span style={how === b ? undefined : DIM}>{name}</span>
    </button>
  );
  const saving = save && n >= 33 ? `save ${save}%` : "";

  return (
    <div ref={box} role="group" aria-label={title} className={className} style={shell}>
      {measure}
      <pre style={{ ...PRE, paddingBlock: 4 }}>
        <span ref={tabs} role="tablist" aria-label={title} onKeyDown={key}>
          {head(0)}
          {plans.map((x, i) => {
            const name = cut(x.name, tw[i] - 2), l = Math.floor((tw[i] - name.length) / 2);
            return (
              <span key={i}>
                <span aria-hidden="true" style={near(i)}>{i === at || i - 1 === at ? "┃" : "│"}</span>
                <button type="button" role="tab" id={`${id}-t${i}`} aria-selected={i === at} aria-controls={`${id}-p`} tabIndex={i === at ? 0 : -1} onClick={() => choose(i)} style={{ ...BUTTON, ...(i === at ? { fontWeight: 700 } : { ...DIM, fontWeight: 400 }) }}>
                  <span aria-hidden="true" style={{ position: "absolute", inset: "-0.8em 0" }} />{" ".repeat(l)}{name}{" ".repeat(tw[i] - l - name.length)}
                </button>
              </span>
            );
          })}
          <span aria-hidden="true"><span style={near(plans.length)}>{at === plans.length - 1 ? "┃" : "│"}</span>{"\n"}</span>
          {head(2)}
        </span>
        <span role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${at}`}>
          {blank}
          <span role="img" aria-label={`${text} ${how === "yearly" ? "a month, paid yearly" : "a month"}${p.note ? `, ${p.note}` : ""}`}>
            <span aria-hidden="true">
              {[0, 1, 2, 3].map((r) => <span key={r}>{side}{"  "}<span>{digits.map((d) => d[r]).join(" ")}</span>{"   "}<span style={DIM}>{aside[r].padEnd(Math.max(0, asideW))}</span>{" ".repeat(Math.max(0, n - 5 - priceW - Math.max(0, asideW)))}{side}{"\n"}</span>)}
            </span>
          </span>
          {blank}
          {anyYearly ? (
            <span role="radiogroup" aria-label="Billing">
              {side}{"  "}{option("monthly", "Monthly")}{"   "}{option("yearly", "Yearly")}{"  "}<span style={GOOD}>{saving}</span>{" ".repeat(Math.max(0, n - 24 - saving.length))}{side}{"\n"}
            </span>
          ) : null}
          <span aria-hidden="true">{side}{"  "}<span style={LINE}>{"─".repeat(n - 4)}</span>{"  "}{side}{"\n"}</span>
          {blank}
          <span role="list">
            {Array.from({ length: rows }, (_, i) => {
              const f = list[i], s = f?.s ?? "";
              return <span key={i} role={f && !f.k ? "listitem" : undefined}>{side}{"  "}<span aria-hidden="true" style={GOOD}>{f && !f.k ? "✓  " : "   "}</span>{s}{" ".repeat(n - 5 - s.length)}{side}{"\n"}</span>;
            })}
          </span>
          {blank}
          <span style={{ position: "relative", display: "block" }}>
            <span aria-hidden="true">
              {side}{`  ┏${"━".repeat(bw - 2)}┓  `}{side}{"\n"}
              {side}{`  ┃${" ".repeat(cl)}`}<b style={{ fontWeight: 700 }}>{label}</b>{`${" ".repeat(bw - 2 - cl - label.length)}┃  `}{side}{"\n"}
              {side}{`  ┗${"━".repeat(bw - 2)}┛  `}{side}{"\n"}
            </span>
            {p.href ? <a href={p.href} aria-label={full} style={cta}>{face}</a> : <button type="button" aria-label={full} onClick={() => onSelect?.(p, how)} style={cta}>{face}</button>}
          </span>
        </span>
        <span aria-hidden="true" style={LINE}>{`╰${"─".repeat(n)}╯`}</span>
      </pre>
    </div>
  );
}
