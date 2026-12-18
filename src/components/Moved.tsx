"use client";

import Link from "next/link";
import { useEffect } from "react";

/** The page at an old URL: a refresh in the head for no-JS, a replace for everyone else, and a plain link. */
export function Moved({ to, name }: { to: string; name: string }) {
  useEffect(() => { location.replace(to + location.search + location.hash); }, [to]);
  return (
    <div className="mx-auto max-w-content px-2 py-10 sm:px-3">
      <meta httpEquiv="refresh" content={`0; url=${to}`} />
      <link rel="canonical" href={to} />
      <h1 className="heading text-title">{name} moved to Animations</h1>
      <p className="mt-2 text-ink-2">
        It is now a full animation with its own settings. <Link href={to} className="text-ink underline underline-offset-4">Open {name}</Link>
      </p>
    </div>
  );
}
