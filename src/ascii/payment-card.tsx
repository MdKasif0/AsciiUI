"use client";
// AsciiUI · Payment card · https://asciiui.site/components/payment-card
// MIT licence. Free for personal and commercial use. No credit needed.

import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type FocusEvent } from "react";

export type CardBrand = "Visa" | "Mastercard" | "American Express" | "Discover";
export type CardDetails = { /** Digits only. */ number: string; name: string; /** MM/YY. */ expiry: string; cvc: string; brand: CardBrand | null; /** Every field is filled in and adds up. */ complete: boolean };
export type PaymentCardProps = {
  /** Called on every change. Pass the details to your payment provider from the browser. They should never reach your own server. */
  onChange?: (card: CardDetails) => void;
  /** The details, if you keep them yourself. */
  value?: Partial<Pick<CardDetails, "number" | "name" | "expiry" | "cvc">>;
  label?: string;
  /** The brands you take. Others are named and refused. */
  accept?: CardBrand[];
  /** What your provider said: "The bank turned this card down". */
  error?: string;
  disabled?: boolean;
  /** Width in characters, or "auto" to fill the container, up to 56. */
  width?: number | "auto";
  /** Colours for --ascii-1 to --ascii-4: --ascii-1 is the pattern and the focus, --ascii-2 done, --ascii-3 the chip, --ascii-4 a mistake. */
  palette?: string[];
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
const H = 17, FINE: CSSProperties = { ...PRE, fontSize: "0.5em" }, QUARTERS = " ▘▝▀▖▌▞▛▗▚▐▜▄▙▟█", CHIP = ["╭┬──┬╮", "├┤  ├┤", "╰┴──┴╯"], BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const BRANDS: [CardBrand, RegExp, number[]][] = [["Visa", /^4/, [16, 13, 19]], ["Mastercard", /^(5[1-5]|2(2[2-9]|[3-6]|7[01]|720))/, [16]], ["American Express", /^3[47]/, [15]], ["Discover", /^(6011|65|64[4-9])/, [16]]];
type Name = "number" | "name" | "expiry" | "cvc";
const digits = (s: string) => s.replace(/\D/g, "");
/** The check every card number carries in its last digit, which catches a slip of one digit. */
const adds = (n: string) => [...n].reverse().reduce((a, c, i) => { const v = +c * (i % 2 ? 2 : 1); return a + (v > 9 ? v - 9 : v); }, 0) % 10 === 0;
const group = (n: string, amex: boolean) => (amex ? [n.slice(0, 4), n.slice(4, 10), n.slice(10)] : n.match(/.{1,4}/g) ?? []).filter(Boolean).join(" ");

/** The card itself is the form: type the number, name, date and code where they are on a real one. Its pattern is drawn from the number, spaces and slashes come by themselves, and slips are caught. */
export default function PaymentCard({ onChange, value, label = "Card details", accept, error, disabled = false, width = "auto", palette, color, className }: PaymentCardProps) {
  const box = useRef<HTMLDivElement>(null), latest = useRef({ number: "", name: "", expiry: "", cvc: "" }), probe = useRef<HTMLSpanElement>(null), id = useId();
  const [autoCols, setAutoCols] = useState(48), [own, setOwn] = useState({ number: "", name: "", expiry: "", cvc: "" }), [on, setOn] = useState<Name | null>(null), [slips, setSlips] = useState<Partial<Record<Name, string>>>({});
  const W = Math.min(56, width === "auto" ? autoCols : Math.max(34, Math.round(width))), card = { ...own, ...value }, number = digits(card.number);

  useEffect(() => {
    if (width !== "auto") return;
    const el = box.current, p = probe.current;
    if (!el || !p) return;
    const ro = new ResizeObserver(() => { const ch = p.getBoundingClientRect().width / 10; if (ch > 0) setAutoCols(Math.max(34, Math.floor(el.clientWidth / ch + 0.01))); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);

  // Moving on to the next field happens before the next draw, so what was typed is kept here too.
  useEffect(() => { latest.current = { number: card.number, name: card.name, expiry: card.expiry, cvc: card.cvc }; }, [card.number, card.name, card.expiry, card.cvc]);

  const kind = (n: string) => BRANDS.find(([, r]) => r.test(n)), brand = kind(number), amex = brand?.[0] === "American Express", most = brand ? Math.max(...brand[2]) : 19, code = amex ? 4 : 3;
  /** What is wrong with a field, or nothing. Only asked when someone leaves it, so nobody is told off while typing. */
  const wrong = (k: Name, c: typeof card): string | undefined => {
    const n = digits(c.number), b = kind(n);
    if (k === "number") return !n ? undefined : b && accept && !accept.includes(b[0]) ? `Sorry, ${b[0]} isn't taken here` : (b ? !b[2].includes(n.length) : n.length < 12) ? "The number is too short" : !adds(n) ? "A digit is wrong in the number" : undefined;
    if (k === "expiry" && c.expiry) {
      const [m, y] = c.expiry.split("/").map(Number), now = new Date();
      return c.expiry.length < 5 || m < 1 || m > 12 ? "Write the date as month and year, 04/29" : 2000 + y < now.getFullYear() || (2000 + y === now.getFullYear() && m < now.getMonth() + 1) ? "This card has run out" : undefined;
    }
    if (k === "cvc" && c.cvc) return c.cvc.length < (b?.[0] === "American Express" ? 4 : 3) ? `The code has ${b?.[0] === "American Express" ? "4 digits, on the front" : "3 digits, on the back"}` : undefined;
  };
  const whole = (c: typeof card) => { const k = kind(digits(c.number)); return !!c.number && !!c.name.trim() && c.expiry.length === 5 && !!c.cvc && (["number", "expiry", "cvc"] as const).every((f) => !wrong(f, c)) && (!accept || !k || accept.includes(k[0])); };
  const [ready, setReady] = useState(false);
  const go = (k: Name) => box.current?.querySelector<HTMLInputElement>(`[data-field="${k}"]`)?.focus();
  const type = (k: Name, el: HTMLInputElement) => {
    const raw = el.value, spot = digits(raw.slice(0, el.selectionStart ?? raw.length)).length, short = raw.length < shown[k].length;
    let v = raw;
    if (k === "number") v = digits(raw).slice(0, Math.max(...(kind(digits(raw))?.[2] ?? [19])));
    // 4 can only be April, so it becomes 04. The slash comes and goes by itself.
    if (k === "expiry") { let d = digits(raw).slice(0, 6); if (/^[2-9]/.test(d)) d = "0" + d; if (d.length === 6) d = d.slice(0, 2) + d.slice(4); d = d.slice(0, 4); v = d.length > 2 || (d.length === 2 && !short) ? `${d.slice(0, 2)}/${d.slice(2)}` : d; }
    if (k === "cvc") v = digits(raw).slice(0, code);
    const next = { ...card, [k]: v }, b = kind(digits(next.number)), full = whole(next);
    latest.current = next;
    setOwn(next);
    setReady(full);
    if (slips[k]) setSlips({ ...slips, [k]: undefined });
    onChange?.({ ...next, brand: b?.[0] ?? null, complete: full });
    if (k === "number" && spot < v.length) requestAnimationFrame(() => { const s = group(v, b?.[0] === "American Express"); let i = 0; for (let n = 0; n < spot; i++) if (s[i] !== " ") n++; el.setSelectionRange(i, i); });
    // A finished field hands over to the next one.
    if (!short && !wrong(k, next) && (k === "number" ? b && v.length === b[2][0] : k === "expiry" && v.length === 5)) go(k === "number" ? "name" : "cvc");
  };
  const leave = (k: Name) => (e: FocusEvent<HTMLInputElement>) => { setOn(null); if (e.target.value) setSlips((s) => ({ ...s, [k]: wrong(k, latest.current) })); };

  const shown = { number: group(number, amex), name: card.name, expiry: card.expiry, cvc: card.cvc }, mask = amex ? "0000 000000 00000" : "0000 0000 0000 0000", big = Math.min(1.5, (W - 6) / 20), slip = error ?? slips.number ?? slips.expiry ?? slips.cvc, tag = brand?.[0] ?? "";
  // The pattern: a woven sheen, as on a banknote. Every digit turns or bends its waves a little, so no two cards look alike.
  const print = useMemo(() => {
    const d = [...number.padEnd(16, "0")].map(Number), turn = (i: number) => d.slice(i, i + 4).reduce((n, v) => (n * 3 + v) % 63, 7) / 10, [a, b, c, e] = [0, 4, 8, 12].map(turn), w = (W - 2) * 4, h = 22;
    const on = (x: number, y: number) => {
      const u = (x / w) * 9, v = y / 4, wave = Math.sin(u * 2.1 + a + 1.5 * Math.sin(v * 0.62 + u * 0.55 + b) + 0.8 * Math.sin(u * 1.3 - v * 0.8 + c)), weft = Math.sin(v * 1.9 - u * 0.9 + e + wave), fade = Math.min(1, Math.max(0, (x - 46) / 40)) * Math.min(1, (w - 4 - x) / 10) * Math.min(1, (y + 1) / 5) * Math.min(1, (h - y) / 5);
      return (0.08 + 0.5 * Math.max(0, wave) ** 2 + 0.32 * Math.max(0, weft) ** 3) * fade > (BAYER[(y % 4) * 4 + (x % 4)] + 0.5) / 16 ? 1 : 0;
    };
    return Array.from({ length: h / 2 }, (_, y) => Array.from({ length: w / 2 }, (_, x) => QUARTERS[on(x * 2, y * 2) | (on(x * 2 + 1, y * 2) << 1) | (on(x * 2, y * 2 + 1) << 2) | (on(x * 2 + 1, y * 2 + 1) << 3)]).join(""));
  }, [number, W]);

  const line = (k: Name, w: number): CSSProperties => ({ borderBottom: `${on === k ? 2 : 1}px solid ${slips[k] ? "var(--ascii-4, #CF222E)" : on === k ? "var(--ascii-1, #2F81F7)" : "color-mix(in srgb, currentColor 32%, transparent)"}`, width: `${w}ch` });
  const input = (k: Name, says: string, auto: string, x: number, y: number, w: number, more?: CSSProperties, hint = "") => (
    <>
    <span aria-hidden="true" style={at(x, y + 0.5, { color: "color-mix(in srgb, currentColor 30%, transparent)" })}><span style={{ visibility: "hidden" }}>{shown[k]}</span>{hint.slice(shown[k].length)}</span>
    <input
      data-field={k} aria-label={says} autoComplete={auto} inputMode={k === "name" ? undefined : "numeric"} autoCapitalize={k === "name" ? "words" : undefined} autoCorrect="off" spellCheck={false} disabled={disabled} aria-invalid={slips[k] ? true : undefined} aria-describedby={`${id}-note`}
      value={shown[k]} onChange={(e) => type(k, e.target)} onFocus={() => setOn(k)} onBlur={leave(k)}
      style={{ all: "unset", ...at(x, y), boxSizing: "border-box", height: "2em", font: "inherit", caretColor: "var(--ascii-1, #2F81F7)", cursor: disabled ? "not-allowed" : "text", ...line(k, w), ...more }}
    />
    </>
  );
  const ex = W - 21, cx = W - 9, done = ready && !slip;
  const vars = Object.fromEntries((palette ?? []).slice(0, 4).map((c, i) => [`--ascii-${i + 1}`, c]));

  return (
    <div ref={box} role="group" aria-label={label} data-copy="grid" className={className} style={{ ...SHEET, width: width === "auto" ? "100%" : undefined, color: color ?? "var(--ascii-fg, currentColor)", opacity: disabled ? 0.45 : undefined, ...vars }}>
      <span ref={probe} aria-hidden="true" style={{ ...PRE, position: "absolute", visibility: "hidden" }}>{"0000000000"}</span>
      <div style={{ position: "relative", width: `${W}ch`, height: `${H}em`, marginTop: 4 }}>
        {frame(W, H, slip ? BAD : done ? GOOD : undefined)}
        <pre aria-hidden="true" style={{ ...FINE, ...HOT, position: "absolute", left: "2ch", top: "5.5em", opacity: 0.85, pointerEvents: "none" }}>{print.map((r, y) => <span key={y} style={{ display: "block", height: "1em", clipPath: "inset(-0.4px -1px)" }}>{r}</span>)}</pre>
        <span aria-hidden="true" style={at(3, 1.5, { fontWeight: 700 })}>{label}</span>
        <span aria-hidden="true" style={at(W - 3 - Math.max(1, tag.length), 1.5, tag ? { fontWeight: 700 } : DIM)}>{tag}</span>
        <pre aria-hidden="true" style={{ ...PRE, ...at(3, 4), ...MARK }}>{CHIP.join("\n")}</pre>
        {/* The digits still to come lie under the field, so the number fills a shape that is already there. */}
        <span aria-hidden="true" style={at(3, 8.75)}><span style={{ fontSize: `${big}em`, color: "color-mix(in srgb, currentColor 26%, transparent)" }}><span style={{ visibility: "hidden" }}>{shown.number}</span>{mask.slice(shown.number.length)}</span></span>
        <input
          data-field="number" aria-label="Card number" autoComplete="cc-number" inputMode="numeric" autoCorrect="off" spellCheck={false} disabled={disabled} aria-invalid={slips.number ? true : undefined} aria-describedby={`${id}-note`} maxLength={most + 4}
          value={shown.number} onChange={(e) => type("number", e.target)} onFocus={() => setOn("number")} onBlur={leave("number")}
          style={{ all: "unset", position: "absolute", left: `${3 / big}ch`, top: `${8.25 / big}em`, boxSizing: "border-box", height: `${2 / big}em`, whiteSpace: "pre", font: "inherit", fontSize: `${big}em`, ...line("number", 19.5), caretColor: "var(--ascii-1, #2F81F7)", cursor: disabled ? "not-allowed" : "text" }}
        />
        {[["name on card", 3], ["expires", ex], ["code", cx]].map(([s, x]) => <span key={s} aria-hidden="true" style={at(+x, 12.25, DIM)}>{s}</span>)}
        {input("name", "Name on card", "cc-name", 3, 13.25, ex - 6, { textOverflow: "ellipsis" })}
        {input("expiry", "Expiry date, month and year", "cc-exp", ex, 13.25, 8, undefined, "MM/YY")}
        {input("cvc", "Security code", "cc-csc", cx, 13.25, 6, undefined, "0".repeat(code))}
      </div>
      <p id={`${id}-note`} role="status" style={{ margin: 0, padding: "0.5em 3ch 4px", lineHeight: 1.35, minHeight: "1.35em" }}>
        {slip ? <><span aria-hidden="true" style={BAD}>× </span>{slip}</> : done ? <><span aria-hidden="true" style={GOOD}>✓ </span>Everything adds up</> : <span style={DIM}>{on === "cvc" ? (amex ? "Four digits, on the front above the number" : "Three digits, on the back by the signature") : accept ? `We take ${accept.join(", ").replace(/, ([^,]*)$/, " and $1")}` : "\u00a0"}</span>}
      </p>
    </div>
  );
}
