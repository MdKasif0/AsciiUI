"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";

const FILTERS = ["All", "Buttons", "Cards", "Loaders", "Dividers"] as const;

export function InteractiveDemo() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1">
        {FILTERS.map((f) => (
          <Chip key={f} selected={filter === f} onClick={() => setFilter(f)}>
            {f}
          </Chip>
        ))}
      </div>
      <div>
        <Button active={copied} onClick={() => setCopied(true)} aria-live="polite">
          {copied ? "Copied ✓" : "Copy prompt"}
        </Button>
      </div>
    </div>
  );
}
