"use client";

import { useId, type CSSProperties, type ReactNode } from "react";
import { buttonClasses, segment } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { runs, type Art } from "@/tools/art";
import type { Ink } from "@/tools/render";

// The controls every tool shares, and the <pre> that shows a drawing at whatever size fits.

const field = "h-[40px] w-full rounded-sm border border-line bg-stage px-[12px] text-[15px] text-ink outline-none transition-colors duration-150 hover:border-ink-2 focus-visible:border-accent";

export function Field({ label, value, children, className }: { label: string; value?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <div className="flex items-baseline justify-between gap-1 text-[14px]"><span className="text-ink-2">{label}</span>{value !== undefined && <span className="text-ink tabular-nums">{value}</span>}</div>
      {children}
    </div>
  );
}

/** A few choices joined into one switch. */
export function Switch<T extends string | number>({ label, options, value, onChange }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex">
      {options.map(([v, name]) => (
        <button key={String(v)} type="button" aria-pressed={v === value} onClick={() => onChange(v)} className={buttonClasses({ variant: "quiet", active: v === value, className: cn(segment, "h-[40px] min-w-0 flex-1 px-1") })}>{name}</button>
      ))}
    </div>
  );
}

export function Select<T extends string | number>({ label, options, value, onChange, className }: { label: string; options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void; className?: string }) {
  return (
    <select aria-label={label} className={cn(field, className)} value={String(value)} onChange={(e) => onChange(options.find(([v]) => String(v) === e.target.value)![0])}>
      {options.map(([v, name]) => <option key={String(v)} value={String(v)}>{name}</option>)}
    </select>
  );
}

export function Range({ label, min, max, step = 1, value, onChange, show }: { label: string; min: number; max: number; step?: number; value: number; onChange: (v: number) => void; show?: string }) {
  return (
    <Field label={label} value={show ?? value}>
      <input type="range" aria-label={label} aria-valuetext={show} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="h-3 w-full accent-accent" />
    </Field>
  );
}

export function Check({ label, checked, onChange, note }: { label: string; checked: boolean; onChange: (v: boolean) => void; note?: string }) {
  const id = useId();
  return (
    <div>
      <label className="flex min-h-4 cursor-pointer items-center justify-between gap-2 text-[15px] text-ink">
        {label}
        <input type="checkbox" checked={checked} aria-describedby={note ? id : undefined} onChange={(e) => onChange(e.target.checked)} className="size-[18px] accent-accent" />
      </label>
      {note && <p id={id} className="text-[13px] leading-[1.5] text-ink-2">{note}</p>}
    </div>
  );
}

export function TextField({ label, value, onChange, ...rest }: { label: string; value: string; onChange: (v: string) => void; maxLength?: number; placeholder?: string }) {
  return <input type="text" aria-label={label} value={value} autoComplete="off" spellCheck={false} onChange={(e) => onChange(e.target.value)} className={cn(field, "font-mono")} {...rest} />;
}

export function Colour({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <input type="color" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-[40px] w-full min-w-0 cursor-pointer overflow-hidden rounded-sm border border-line bg-stage" />;
}

const PAIRS: [string, string, string][] = [["Ember", "#ffd15c", "#e0492f"], ["Lagoon", "#7ef0d4", "#2f6fe0"], ["Orchid", "#ffb3e6", "#7a4be0"], ["Meadow", "#e4f58a", "#1f9d61"]];

/** Colour for the whole drawing: the page's own ink, one colour, or a blend of two. */
export function InkControl({ ink, onChange }: { ink: Ink; onChange: (i: Ink) => void }) {
  return (
    <Field label="Colour">
      <Switch label="Colour" options={[["auto", "Plain"], ["one", "One"], ["gradient", "Blend"]] as const} value={ink.mode} onChange={(mode) => onChange({ ...ink, mode })} />
      {ink.mode === "one" && <Colour label="Colour" value={ink.from} onChange={(from) => onChange({ ...ink, from })} />}
      {ink.mode === "gradient" && (
        <>
          <div className="grid grid-cols-2 gap-1">
            <Colour label="First colour" value={ink.from} onChange={(from) => onChange({ ...ink, from })} />
            <Colour label="Second colour" value={ink.to} onChange={(to) => onChange({ ...ink, to })} />
          </div>
          <div role="group" aria-label="Blends to start from" className="grid grid-cols-4 gap-1">
            {PAIRS.map(([name, from, to]) => {
              const on = ink.from === from && ink.to === to;
              return <button key={name} type="button" aria-label={name} title={name} aria-pressed={on} onClick={() => onChange({ ...ink, from, to })} className={cn("h-3 rounded-xs border transition-colors duration-150", on ? "border-ink" : "border-line hover:border-ink-2")} style={{ background: `linear-gradient(90deg, ${from}, ${to})` }} />;
            })}
          </div>
          <Select label="Direction" options={[["across", "Left to right"], ["down", "Top to bottom"], ["diagonal", "Corner to corner"]] as const} value={ink.dir} onChange={(dir) => onChange({ ...ink, dir })} />
        </>
      )}
    </Field>
  );
}

/**
 * A drawing as real, selectable text that fills its container: the size comes from the container's width, with no script.
 * `min` is the smallest size before it scrolls sideways instead.
 */
export function ArtText({ art, min = 0, max, label, className }: { art: Art; min?: number; max: number; label?: string; className?: string }) {
  // Braille comes from another font, a little wider than the rest.
  const wide = art.blank === " " ? 0.602 : 0.69, rows = runs(art);
  const style: CSSProperties = { fontSize: `clamp(${min}px, calc(100cqw / ${Math.max(1, art.w) * wide}), ${max}px)`, lineHeight: art.lh };
  return (
    <div className={cn("w-full min-w-0 [container-type:inline-size]", className)}>
      <pre className="ascii mx-auto w-max max-w-none" style={style} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
        {rows.map((row, y) => (
          <span key={y}>{row.map((r, i) => (r.fg || r.bg ? <span key={i} style={{ color: r.fg || undefined, background: r.bg || undefined }}>{r.text}</span> : r.text))}{y < rows.length - 1 ? "\n" : ""}</span>
        ))}
      </pre>
    </div>
  );
}
