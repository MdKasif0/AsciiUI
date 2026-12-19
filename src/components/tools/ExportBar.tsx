"use client";

import { useState } from "react";
import { CopyButton } from "@/components/CopyButton";
import { buttonClasses } from "@/components/ui/Button";
import { track } from "@/lib/analytics";
import { toLines, type Art } from "@/tools/art";
import { CELL, download, fitSize, paint, TEXT_FORMATS, toAnsi, toHtml, toHtmlPage, toReact, toSvg, toText, type Paper, type TextFormat } from "@/tools/export";
import { resolveFamily } from "@/tools/typeface";
import { Field, Select } from "./controls";

const PAD = 1.2;
const SIZES = [[12, "Small"], [24, "Medium"], [48, "Large"]] as const;
type Copy = TextFormat | "html" | "react";
const COPIES: [Copy, string][] = [...(Object.keys(TEXT_FORMATS) as TextFormat[]).map((k): [Copy, string] => [k, TEXT_FORMATS[k].label]), ["html", "HTML, with colours"], ["react", "React component"]];

/** Everything a tool's result can leave as: copied in a dozen forms, or saved as a file. Nothing is sent anywhere. */
export function ExportBar({ art, paper, name, label, tool, children }: {
  art: Art;
  /** The ink and the background for pictures and HTML; a null paper is see-through. */
  paper: Paper;
  /** File name, without its ending. */
  name: string;
  /** What the art shows, for screen readers of the exported HTML, SVG and component. */
  label: string;
  tool: string;
  children?: React.ReactNode;
}) {
  const [copy, setCopy] = useState<Copy>("plain"), [size, setSize] = useState<number>(24), [image, setImage] = useState<"" | "done" | "no">("");
  const empty = !toLines(art).some(Boolean), used = fitSize(art, size, PAD);
  const px = `${Math.round(art.w * Math.round(used * CELL) + used * PAD * 2)} × ${Math.round(art.h * Math.round(used * art.lh) + used * PAD * 2)}`;

  const text = () => (copy === "html" ? toHtml(art, paper, label) : copy === "react" ? toReact(art, label) : toText(art, copy));
  const png = async () => {
    const family = resolveFamily("var(--font-jetbrains-mono)"), c = document.createElement("canvas");
    await document.fonts.load(`${used}px ${family}`);
    paint(c, art, paper, used, PAD, family);
    return new Promise<Blob>((done, fail) => c.toBlob((b) => (b ? done(b) : fail(new Error("No picture"))), "image/png"));
  };
  const save = async (kind: "txt" | "png" | "svg" | "html" | "ans") => {
    if (kind === "png") download(await png(), `${name}.png`);
    else if (kind === "svg") download(toSvg(art, paper, label), `${name}.svg`, "image/svg+xml");
    else if (kind === "html") download(toHtmlPage(art, paper, label), `${name}.html`, "text/html;charset=utf-8");
    else if (kind === "ans") download(toAnsi(art), `${name}.ans`);
    else download(`${toText(art)}\n`, `${name}.txt`);
    track("tool_export", `${tool}-${kind}`);
  };
  const copyImage = async () => {
    // The promise goes in whole: Safari drops a clipboard write that waits first.
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": png() })]); setImage("done"); track("tool_export", `${tool}-image`); }
    catch { setImage("no"); }
    setTimeout(() => setImage(""), 2500);
  };
  const quiet = buttonClasses({ variant: "quiet", className: "h-[40px]" });

  return (
    <section aria-label="Copy or save" className="rounded-lg border border-line bg-panel p-2 sm:p-3">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] lg:gap-4">
        <Field label="Copy as">
          <div className="flex gap-1">
            <Select label="Copy as" options={COPIES} value={copy} onChange={setCopy} className="min-w-0 flex-1" />
            <CopyButton variant="quiet-primary" className="h-[40px] min-w-[88px]" disabled={empty} getText={text} label="Copy" announce="The art is copied" dialogTitle="Your art" event={{ name: "tool_export", slug: `${tool}-copy-${copy}` }} />
          </div>
        </Field>
        <Field label="Save as">
          <div className="flex flex-wrap gap-1">
            {(["txt", "png", "svg", "html", "ans"] as const).map((k) => (
              <button key={k} type="button" disabled={empty} className={quiet} onClick={() => void save(k)} title={k === "ans" ? "Text with colour codes, for a terminal" : undefined}>
                {k === "ans" ? "ANSI" : k.toUpperCase()}<span className="sr-only"> file</span>
              </button>
            ))}
          </div>
        </Field>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <button type="button" disabled={empty} className={quiet} onClick={() => void copyImage()}>{image === "done" ? "✓ Copied" : "Copy as image"}</button>
        {children}
        <label className="flex items-center gap-1 text-[14px] text-ink-2 sm:ml-auto"><span className="tabular-nums">Picture: {px} px</span>
          <Select label="Picture size" options={SIZES} value={size as 12 | 24 | 48} onChange={setSize} className="w-auto!" />
        </label>
        <span role="status" className="w-full text-[14px] text-ink-2 empty:hidden">{image === "no" ? "This browser can't copy pictures. Save the PNG instead." : image === "done" ? <span className="sr-only">The picture is copied</span> : ""}</span>
      </div>
    </section>
  );
}
