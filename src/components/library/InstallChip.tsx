"use client";

import { useSyncExternalStore } from "react";
import { CopyButton } from "@/components/CopyButton";
import { installCommand, registryName } from "@/lib/install";

// Which item the hero's featured frame shows, so the install command beside it always matches the piece on screen.
let current: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l));

export function setFeatured(slug: string) {
  if (slug === current) return;
  current = slug;
  listeners.forEach((l) => l());
}

/** The shadcn command for the featured item, in a dashed box with a Copy button. */
export function InstallChip({ kind, fallback }: { kind: "component" | "animation"; fallback: string }) {
  const slug = useSyncExternalStore(subscribe, () => current ?? fallback, () => fallback);
  const command = installCommand(registryName(kind, slug));
  // When it doesn't fit, the start gives way and the item's own file name stays in view.
  const cut = command.lastIndexOf("/r/") + 1;
  return (
    <div className="flex h-[44px] min-w-0 flex-1 items-center gap-1 rounded-[4px] border border-dashed border-ink/60 pr-[4px] pl-2">
      <code className="ascii flex min-w-0 flex-1 text-[13px] text-ink-2" title={command}>
        <span aria-hidden="true" className="shrink-0 text-accent">$ </span>
        <span className="min-w-0 truncate">{command.slice(0, cut)}</span>
        <span className="shrink-0 text-ink">{command.slice(cut)}</span>
      </code>
      <CopyButton size="sm" variant="ghost" text={command} label="Copy" announce="Install command copied" dialogTitle="Install command" event={{ name: "copy_install", slug }} />
    </div>
  );
}
