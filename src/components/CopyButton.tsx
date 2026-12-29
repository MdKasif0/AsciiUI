"use client";

import { useEffect, useRef, useState } from "react";
import { Button, type ButtonProps } from "@/components/ui/Button";
import { track, type EventName } from "@/lib/analytics";

type CopyButtonProps = Omit<ButtonProps, "onClick" | "children" | "active"> & {
  /** The finished text, passed in ready-made so the clipboard write happens inside the click itself. */
  text?: string;
  /** Or read the text at click time (e.g. the frame on screen). Must be synchronous. */
  getText?: () => string;
  /** Or the address of a text file (/prompts/<slug>.txt), read when the button is reached for, so a page of a hundred cards doesn't carry a hundred prompts. */
  src?: string;
  label?: string;
  /** What screen readers hear after a copy, e.g. "Prompt copied". */
  announce?: string;
  /** Title of the fallback dialog. */
  dialogTitle?: string;
  /** Counted on click (src/lib/analytics.ts): the copy then works, or the fallback dialog opens. */
  event?: { name: EventName; slug: string };
};

/** The text files read so far, and the ones on their way. */
const texts = new Map<string, string>(), reading = new Map<string, Promise<string>>();
function read(src: string) {
  const file = reading.get(src) ?? fetch(src).then((r) => { if (!r.ok) throw new Error(`${src}: ${r.status}`); return r.text(); }).then((t) => (texts.set(src, t), t));
  reading.set(src, file);
  file.catch(() => reading.delete(src)); // the next try asks again
  return file;
}

/** Puts text on the clipboard. The call itself always happens inside the click, with the text still on its way if need be: Safari drops a write that waits first. */
function write(value: string | Promise<string>): Promise<void> {
  if (typeof value === "string") return navigator.clipboard.writeText(value);
  if (typeof ClipboardItem === "undefined") return value.then((t) => navigator.clipboard.writeText(t));
  return navigator.clipboard.write([new ClipboardItem({ "text/plain": value.then((t) => new Blob([t], { type: "text/plain" })) })]);
}

/**
 * Shows "✓ Copied" for 2s: a check mark and a word, never a colour change. If the browser refuses the clipboard, opens a
 * dialog with the text selected for a manual copy.
 */
export function CopyButton({ text, getText, src, label = "Copy", announce = "Copied to clipboard", dialogTitle = "Copy this text", event, ...props }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lost, setLost] = useState(false);
  const [fallback, setFallback] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(t);
  }, [copied]);

  const readAhead = () => { if (src) read(src).catch(() => {}); };
  const copy = () => {
    const value = src ? (texts.get(src) ?? read(src)) : getText ? getText() : (text ?? "");
    if (event) track(event.name, event.slug);
    // The clipboard said no: show the text. The file never came: say so on the button.
    const fail = () => Promise.resolve(value).then(setFallback, () => setLost(true));
    setLost(false);
    if (!navigator.clipboard?.writeText) return void fail();
    setBusy(true);
    write(value).then(() => setCopied(true), fail).finally(() => setBusy(false));
  };

  return (
    <>
      <Button {...props} aria-busy={busy || undefined} onPointerEnter={readAhead} onFocus={readAhead} onClick={copy}>
        {copied ? "✓ Copied" : lost ? "Try again" : label}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? announce : lost ? "The text didn’t load. Check your connection and try again." : ""}
      </span>
      {fallback !== null && <CopyDialog title={dialogTitle} text={fallback} onClose={() => setFallback(null)} />}
    </>
  );
}

/** Modal with the text pre-selected, for browsers that refuse the clipboard. */
function CopyDialog({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    area.current?.focus();
    area.current?.select();
    return () => d.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-labelledby="copy-dialog-title"
      className="m-auto w-[min(720px,calc(100vw-32px))] overflow-hidden rounded-lg border border-line bg-panel p-0 text-ink backdrop:bg-stage/80"
    >
      <div className="flex items-center justify-between gap-2 border-b border-line px-2 py-1">
        <h2 id="copy-dialog-title" className="label text-ink-2">
          {title}
        </h2>
        <Button size="sm" variant="ghost" onClick={onClose}>
          Close
        </Button>
      </div>
      <div className="p-2">
        <p className="mb-1 text-ink-2">Your browser blocked the clipboard. The text is selected: press Ctrl+C or ⌘C.</p>
        <textarea
          ref={area}
          readOnly
          value={text}
          spellCheck={false}
          className="h-[50vh] w-full resize-none rounded-md border border-line bg-stage p-1 font-mono text-[13px] leading-normal text-ink outline-none focus-visible:border-ink"
        />
      </div>
    </dialog>
  );
}
