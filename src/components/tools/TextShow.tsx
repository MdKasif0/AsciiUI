"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { chip } from "@/components/Compare";
import { toText } from "@/tools/export";
import { fontById } from "@/tools/fonts";
import { renderText } from "@/tools/render";
import { ArtCanvas } from "./ArtCanvas";

// Text to ASCII on the Tools page: the tool itself, small. What is typed is drawn at once and can be copied.

const FONTS = ["poster", "shadow", "soft", "slab", "contour", "marquee", "beads", "braille-large", "fade", "keycaps"].map((id) => fontById(id)!);
const PAPER = { ink: "#e8e5de", paper: null };

export function TextShow() {
  const [text, setText] = useState("Hello"), [font, setFont] = useState(FONTS[0]);
  const word = text.trim() || "Hello";
  const { art } = renderText(word, font, { gap: 1, leading: 1, align: "center", max: 0, frame: "none", fill: "", ink: { mode: "auto", from: "", to: "", dir: "across" }, type: { rows: 8, style: "sharp", family: "monospace" } });
  return (
    <>
      <div className="flex flex-col overflow-hidden rounded-xl border border-line bg-stage lg:aspect-[1280/1175]">
        <div className="grid h-[240px] items-center px-3 sm:h-[420px] sm:px-5 lg:h-auto lg:min-h-0 lg:flex-1">{art.ch.some((c) => c.trim() && c !== "\u2800") ? <ArtCanvas art={art} paper={PAPER} min={2} max={22} label={`${word} in the ${font.name} font`} /> : <p role="status" className="mx-auto max-w-[36ch] text-center text-[15px] leading-[1.6] text-ink-2">These fonts have the letters on an English keyboard. Open the tool to set this in a real typeface.</p>}</div>
        <div className="flex items-center gap-2 border-t border-line p-1 pl-2">
          <label htmlFor="show-text" className="font-mono text-[18px] text-accent"><span aria-hidden="true">&gt;</span><span className="sr-only">Your text</span></label>
          <input id="show-text" value={text} maxLength={14} autoComplete="off" spellCheck={false} placeholder="Type a word" onChange={(e) => setText(e.target.value)} className="h-[48px] min-w-0 flex-1 bg-transparent font-mono text-[18px] text-ink outline-none placeholder:text-ink-2" />
          <CopyButton variant="quiet" className="h-[40px]" text={toText(art)} label="Copy" announce="Art copied" dialogTitle="Copy this art" event={{ name: "tool_export", slug: "text-to-ascii" }} />
        </div>
      </div>
      <div role="group" aria-label="Font" className="mt-2 flex gap-[6px] max-sm:overflow-x-auto max-sm:[scrollbar-width:none] sm:grid sm:grid-cols-5">
        {FONTS.map((f) => <button key={f.id} type="button" aria-pressed={f === font} onClick={() => setFont(f)} className={chip(f === font)}>{f.name}</button>)}
      </div>
    </>
  );
}
