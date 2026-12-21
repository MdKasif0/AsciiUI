"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CodeTabs } from "@/app/components/[slug]/CodeTabs";
import { CopyButton } from "@/components/CopyButton";
import { buttonClasses } from "@/components/ui/Button";
import { track } from "@/lib/analytics";

/**
 * A template's detail page below its title: the live preview, Copy prompt (the accent) and Download zip beside it,
 * then the Prompt / Code / Usage tabs. The prompt's text comes to the browser once and serves both copy buttons.
 */
export function TemplateWorkspace({ slug, name, prompt, code, usage, zip, preview, piece, aside }: {
  slug: string;
  name: string;
  prompt: string;
  code: string;
  usage: string;
  zip: { href: string; size: string };
  preview: ReactNode;
  piece: { name: string; href: string };
  aside: ReactNode;
}) {
  const event = { name: "copy_prompt" as const, slug: `template:${slug}` };
  return (
    <>
      <div className="mt-3">{preview}</div>
      <div className="mt-2 flex flex-wrap items-center gap-1">
        <CopyButton variant="primary" size="md" text={prompt} label="Copy prompt" announce="Prompt copied" dialogTitle={`${name}: prompt`} event={event} />
        <a href={zip.href} download className={buttonClasses({ variant: "secondary", size: "md" })} onClick={() => track("download_template", slug)}>
          Download zip <span className="nums text-ink-2">{zip.size}</span>
        </a>
        <a href={`/templates/${slug}/preview/`} target="_blank" rel="noopener" className={buttonClasses({ variant: "ghost", size: "md" })}>
          Open full screen <span aria-hidden="true">↗</span>
        </a>
        <Link href={piece.href} className={buttonClasses({ variant: "ghost", size: "md", className: "sm:ml-auto" })}>
          Background: {piece.name}
        </Link>
      </div>
      <div className="mt-6 grid gap-3 lg:grid-cols-12">
        <div className="lg:col-span-4">{aside}</div>
        <CodeTabs
          name={name}
          className="min-w-0 lg:col-span-8"
          tabs={[
            { id: "prompt", label: "Prompt", text: prompt, hint: "Paste into Claude Code, Cursor or any AI coding tool. It carries every file, so nothing is fetched.", event, long: true },
            { id: "code", label: "Code", text: code, hint: `ascii/templates/${slug}.tsx: the section. It imports the background piece and the runtime (both in the prompt and the zip).` },
            { id: "usage", label: "Usage", text: usage, hint: "Change the words and links with props; the colours are CSS variables at the top of the file." },
          ]}
        />
      </div>
    </>
  );
}
