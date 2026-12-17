import Link from "next/link";
import { LICENSE_SENTENCE } from "@/lib/license";
import { cn } from "@/lib/cn";

/** The licence sentence each detail page shows under its title: the same words as the header in every file. */
export function LicenseLine({ className }: { className?: string }) {
  return (
    <p className={cn("text-[13px] text-ink-2", className)}>
      {LICENSE_SENTENCE}{" "}
      <Link href="/license/" className="text-ink underline underline-offset-2 hover:no-underline">
        About the licence
      </Link>
    </p>
  );
}
