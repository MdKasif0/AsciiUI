import type { Metadata } from "next";
import Link from "next/link";
import NotFound from "@/ascii/not-found";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page does not exist on AsciiUI.",
  robots: { index: false },
};

export default function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-content flex-col items-center px-2 py-8 sm:px-3 sm:py-12">
      {/* Font size keeps the 34-cell numerals inside a 375px screen. */}
      <div className="text-[clamp(9px,3.6vw,18px)]">
        <NotFound title="Page not found" message="This page drifted off the grid." href="/" linkLabel="Back home" />
      </div>
      <Link href="/components/" className="label mt-4 text-muted transition-colors duration-150 hover:text-text">
        Or browse all components →
      </Link>
    </section>
  );
}
