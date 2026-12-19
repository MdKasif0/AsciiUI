"use client";

import { memo, useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { CopyButton } from "@/components/CopyButton";
import { buttonClasses, segment } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { FRAME_LABELS, type FrameName } from "@/tools/art";
import { FONTS, fontById, GROUPS, prepare, type Font, type GroupId } from "@/tools/fonts";
import { renderText, type Ink, type TextOptions } from "@/tools/render";
import { hasFont, resolveFamily, TYPE_STYLES, type TypeStyle } from "@/tools/typeface";
import { ArtCanvas } from "./ArtCanvas";
import { ArtText, Check, Field, InkControl, Range, Select, Switch, TextField } from "./controls";
import { ExportBar } from "./ExportBar";

// Text to ASCII: what is typed is drawn at once, in the chosen font on the stage and in every other font beside it.

const START = "Hello!", FIRST = "soft", LIMIT = 300;
const PAGES = { black: { ink: "#e8e5de", paper: "#000000" }, white: { ink: "#141416", paper: "#ffffff" } } as const;
const WIDTHS = [[0, "No limit"], [60, "60 characters"], [80, "80 characters"], [100, "100 characters"], [120, "120 characters"], [160, "160 characters"]] as const;
const GROUP_IDS = Object.keys(GROUPS) as GroupId[];

/** False on the server and for the first render, then true: typefaces are drawn on a canvas. */
const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

export function TextTool() {
  const [text, setText] = useState(START), [id, setId] = useState(FIRST), [group, setGroup] = useState<GroupId | "all">("all");
  const [gap, setGap] = useState(1), [leading, setLeading] = useState(1), [align, setAlign] = useState<TextOptions["align"]>("left"), [max, setMax] = useState<number>(0);
  const [frame, setFrame] = useState<FrameName | "none">("none"), [fill, setFill] = useState(""), [ink, setInk] = useState<Ink>({ mode: "auto", from: "#ffd15c", to: "#e0492f", dir: "across" });
  const [rows, setRows] = useState(16), [style, setStyle] = useState<TypeStyle>("sharp");
  const [page, setPage] = useState<keyof typeof PAGES>("black"), [clear, setClear] = useState(false);
  const mounted = useMounted(), [family, setFamily] = useState("monospace"), list = useRef<HTMLDivElement>(null);

  // A link to this page can carry the words and the font after the #, which browsers never send to a server.
  useEffect(() => {
    const read = () => {
      const q = new URLSearchParams(location.hash.slice(1)), t = q.get("text"), f = q.get("font");
      if (t) setText(t.slice(0, LIMIT));
      if (f && fontById(f)) setId(f);
    };
    read();
    window.addEventListener("hashchange", read);
    // Typefaces need the site's own fonts loaded before a canvas can draw with them.
    const mono = resolveFamily("var(--font-jetbrains-mono)");
    void Promise.all([document.fonts.load(`40px ${mono}`), ...FONTS.flatMap((x) => (x.type ? [document.fonts.load(`${x.type.weight} 40px ${resolveFamily(x.type.family)}`)] : []))]).catch(() => {}).then(() => setFamily(mono));
    return () => window.removeEventListener("hashchange", read);
  }, []);

  // A typeface this device doesn't have would only repeat another one, so it is left out.
  const fonts = useMemo(() => FONTS.filter((f) => !f.type?.test || !mounted || hasFont(f.type.test)), [mounted]);
  const chosen = fontById(id)!, ready = !chosen.type || (mounted && family !== "monospace"), font = ready ? chosen : fontById(FIRST)!;
  const shown = useDeferredValue(text), options: TextOptions = { gap, leading, align, max, frame, fill, ink, type: { rows, style, family } };
  const { art, missing } = renderText(shown || " ", font, options);
  const inGroup = group === "all" ? fonts : fonts.filter((f) => f.group === group);
  const say = shown.trim().replace(/\s+/g, " ") || "ASCII art", boxless = font.blank !== undefined || (!!font.type && style === "braille");
  const at = fonts.findIndex((f) => f.id === id);
  const choose = (next: Font) => {
    setId(next.id);
    if (group !== "all" && next.group !== group) setGroup("all");
    requestAnimationFrame(() => { // keep the picked font in view in the list, without moving the page
      const box = list.current, el = box?.querySelector<HTMLElement>(`[data-font="${next.id}"]`);
      if (box && el) box.scrollTop = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2;
    });
  };
  const go = (n: number) => choose(fonts[(at + n + fonts.length) % fonts.length]);
  // The tiles draw the first word or so, so each one stays readable.
  const taste = useDeferredValue((shown.trim().split(/\s+/)[0] || START).slice(0, 8));
  const quiet = buttonClasses({ variant: "quiet", className: "h-[40px]" });

  return (
    <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start">
      {/* On phones and tablets the fonts come right after the stage: this column's parts join the page's grid. */}
      <div className="flex min-w-0 flex-col gap-2 max-lg:contents">
        <div>
          <label htmlFor="tool-text" className="text-[15px] text-ink">Your text</label>
          <textarea
            id="tool-text" value={text} rows={Math.min(5, Math.max(1, text.split("\n").length))} maxLength={LIMIT} spellCheck={false} autoComplete="off" placeholder="Type something" onChange={(e) => setText(e.target.value)}
            className="mt-1 block w-full resize-none rounded-md border border-line bg-panel px-2 py-[14px] font-mono text-[18px] leading-[1.5] text-ink transition-colors duration-150 outline-none hover:border-ink-2 focus-visible:border-accent sm:text-[20px]"
          />
        </div>

        <div className="min-w-0 overflow-hidden rounded-lg border border-line">
          <div className="flex min-h-[56px] items-center justify-between gap-2 border-b border-line bg-panel py-1 pr-1 pl-2">
            <p className="min-w-0 truncate text-[15px] text-ink"><span className="font-medium">{chosen.name}</span> <span className="text-ink-2 tabular-nums max-sm:hidden">{art.w} × {art.h} characters</span></p>
            <div className="flex shrink-0">
              <button type="button" aria-label="Previous font" className={cn(quiet, segment)} onClick={() => go(-1)}>‹</button>
              <button type="button" aria-label="Next font" className={cn(quiet, segment)} onClick={() => go(1)}>›</button>
            </div>
          </div>
          {/* tabIndex: wide art scrolls with the keyboard too. */}
          <div tabIndex={0} role="region" aria-label="Your art" className="grid min-h-[280px] items-center overflow-x-auto overflow-y-hidden px-2 py-4 focus-visible:outline-offset-[-2px] sm:min-h-[400px] sm:px-4" style={{ background: PAGES[page].paper, color: PAGES[page].ink }}>
            {shown.trim() ? <ArtCanvas art={art} paper={PAGES[page]} label={say} /> : <p className="text-center text-[15px]">Type something above.</p>}
          </div>
        </div>
        <p role="status" className="text-[14px] leading-[1.6] text-ink-2 empty:hidden">
          {missing.length > 0 && <>{font.name} has no {missing.slice(0, 6).join(" ")}{missing.length > 6 && ` or ${missing.length - 6} more`}, so {missing.length === 1 ? "it is" : "they are"} left out. <button type="button" className="text-ink underline underline-offset-[3px]" onClick={() => choose(fontById("type-mono")!)}>Use a typeface instead</button></>}
        </p>

        <div className="min-w-0 max-lg:order-2">
        <ExportBar art={art} paper={{ ink: PAGES[page].ink, paper: clear ? null : PAGES[page].paper }} name={`ascii-${say.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32) || "text"}`} label={say} tool="text-to-ascii">
          <CopyButton variant="quiet" className="h-[40px]" getText={() => `${location.origin}${location.pathname}#${new URLSearchParams({ text, font: id })}`} label="Copy a link to this" announce="Link copied" dialogTitle="A link to this art" />
        </ExportBar></div>

        <section aria-label="Settings" className="grid min-w-0 max-lg:order-3 gap-x-4 gap-y-3 rounded-lg border border-line p-2 sm:grid-cols-2 sm:p-3 xl:grid-cols-3">
          {font.type ? (
            <>
              <Range label="Height" min={5} max={40} value={rows} onChange={setRows} show={`${rows} rows`} />
              <Field label="Drawn with"><Select label="Drawn with" options={(Object.keys(TYPE_STYLES) as TypeStyle[]).map((s) => [s, TYPE_STYLES[s].label] as const)} value={style} onChange={setStyle} /></Field>
            </>
          ) : font.spaced && <Range label="Letter spacing" min={0} max={5} value={gap} onChange={setGap} />}
          <Range label="Line spacing" min={0} max={4} value={leading} onChange={setLeading} />
          <Field label="Align lines"><Switch label="Align lines" options={[["left", "Left"], ["center", "Centre"], ["right", "Right"]] as const} value={align} onChange={setAlign} /></Field>
          <Field label="Widest line"><Select label="Widest line" options={WIDTHS} value={max as 0} onChange={setMax} /></Field>
          <Field label="Frame" value={boxless ? "Not with braille" : undefined}><Select label="Frame" options={(["none", "light", "rounded", "heavy", "double", "ascii", "stars"] as const).map((f) => [f, FRAME_LABELS[f]] as const)} value={frame} onChange={setFrame} /></Field>
          {font.fill && <Field label="Draw with"><TextField label="Draw with" value={fill} maxLength={2} placeholder={font.fill} onChange={setFill} /></Field>}
          <InkControl ink={ink} onChange={setInk} />
          <Field label="Page"><Switch label="Page" options={[["black", "Black"], ["white", "White"]] as const} value={page} onChange={setPage} /><Check label="See-through in files" checked={clear} onChange={setClear} /></Field>
        </section>
      </div>

      <aside aria-label="Fonts" className="min-w-0 max-lg:order-1 overflow-hidden rounded-lg border border-line lg:sticky lg:top-10">
        <div className="border-b border-line bg-panel p-2">
          <div className="flex items-baseline justify-between gap-1 text-[15px]"><h2 className="text-ink">Fonts</h2><span className="text-ink-2 tabular-nums">{inGroup.length}</span></div>
          <div role="group" aria-label="Kind of font" className="mt-1 flex flex-wrap gap-[6px]">
            {(["all", ...GROUP_IDS] as const).map((g) => (
              <button key={g} type="button" aria-pressed={g === group} onClick={() => setGroup(g)} className={buttonClasses({ variant: "quiet", active: g === group, className: "h-[32px] px-[10px]" })}>{g === "all" ? "All" : GROUPS[g].name}</button>
            ))}
          </div>
          <p className="mt-1 min-h-[42px] text-[13px] leading-[1.6] text-ink-2">{group === "all" ? "Every font, drawing your first word. Pick one." : GROUPS[group].note}</p>
        </div>
        <div ref={list} className="relative grid max-h-[420px] gap-px overflow-y-auto overscroll-contain bg-line max-lg:grid-cols-2 lg:max-h-[calc(100svh-268px)]">
          {inGroup.map((f) => <Tile key={f.id} font={f} text={taste} family={family} live={mounted && family !== "monospace"} on={f.id === id} onPick={setId} />)}
        </div>
      </aside>
    </div>
  );
}

/** One font, drawing the first word of the text. */
const Tile = memo(function Tile({ font, text, family, live, on, onPick }: { font: Font; text: string; family: string; live: boolean; on: boolean; onPick: (id: string) => void }) {
  const ready = !font.type || live;
  // A font that has none of these letters shows a sample of its own.
  const none = !prepare(text, font).text.trim(), word = none ? "Abc" : text;
  const { art } = useMemo(() => renderText(ready ? word : " ", ready ? font : FONTS[0], { gap: 1, leading: 1, align: "left", max: 0, frame: "none", fill: "", ink: { mode: "auto", from: "", to: "", dir: "across" }, type: { rows: 8, style: "sharp", family } }), [font, word, family, ready]);
  return (
    <button type="button" data-font={font.id} aria-pressed={on} onClick={() => onPick(font.id)}
      className={cn("group flex min-w-0 flex-col justify-between gap-1 px-2 py-[12px] text-left transition-colors duration-150 focus-visible:outline-offset-[-2px]", on ? "bg-accent text-stage" : "bg-stage text-ink hover:bg-panel")}>
      <span className={cn("text-[13px]", !on && "text-ink-2 group-hover:text-ink")}>{font.name}{none && ", without these letters"}</span>
      <span className="flex h-[72px] w-full items-center overflow-hidden"><ArtText art={art} max={Math.min(font.group === "code" ? 12 : 9, 72 / art.h)} className="[&>pre]:mx-0" /></span>
    </button>
  );
});
