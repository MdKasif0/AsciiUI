"use client";

import type { AsciiMeta } from "@/ascii/meta";
import { CopyButton } from "@/components/CopyButton";
import { cn } from "@/lib/cn";
import { isNew } from "@/lib/new";
import { isPopular } from "@/lib/popularity";
import { promptSrc } from "@/lib/prompt-src";
import { ArtPreview } from "./ArtPreview";
import { CardFrame, Tag } from "./Shell";

/** A component live on a black stage, its name and description underneath, and "Copy prompt" beside them. `tag` is off in the New section; `lead` is the large first card. */
export function LibraryCard({ meta, tag = true, lead = false }: { meta: AsciiMeta; tag?: boolean; lead?: boolean }) {
  return (
    <CardFrame
      name={meta.name}
      href={`/components/${meta.slug}/`}
      note={meta.description}
      stage={<ArtPreview slug={meta.slug} maxFont={lead ? 34 : 19} className={cn("aspect-[4/3] p-3", lead && "lg:absolute lg:inset-0 lg:aspect-auto lg:p-6")} inert />}
      aside={<>
        {tag && isNew("component", meta.slug) ? <Tag strong>New</Tag> : isPopular("component", meta.slug) && <Tag>Popular</Tag>}
        <CopyButton size="sm" src={promptSrc(meta.slug)} label="Copy prompt" announce={`Prompt for ${meta.name} copied`} dialogTitle={`Prompt for ${meta.name}`} event={{ name: "copy_prompt", slug: meta.slug }} />
      </>}
    />
  );
}
