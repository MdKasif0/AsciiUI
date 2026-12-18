import type { Metadata } from "next";
import Link from "next/link";
import NotFound from "@/ascii/not-found";
import { CropMarks, GridLines } from "@/components/editorial/Editorial";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page does not exist on AsciiUI.",
  robots: { index: false },
};

export default function NotFoundPage() {
  return (
    <section className="relative overflow-hidden">
      <GridLines />
      <div className="relative mx-auto max-w-content px-2 pt-6 pb-10 sm:px-3 sm:pt-8 sm:pb-14">
        <div className="label flex items-center justify-between gap-2 border-b border-line pb-2 text-ink-2">
          <span>Error</span>
          <span className="nums text-accent">404</span>
        </div>
        <div className="relative mt-6 flex justify-center rounded-lg border border-line bg-stage px-2 py-8 sm:mt-8 sm:py-12">
          <CropMarks />
          {/* Font size keeps the 34-cell numerals inside a 375px screen. */}
          <div className="text-[clamp(9px,3.6vw,18px)]">
            <NotFound title="Page not found" message="This page drifted off the grid." href="/" linkLabel="Back home" />
          </div>
        </div>
        <div className="label mt-3 flex flex-wrap justify-between gap-2 text-ink-2">
          <span>Nothing lives at this address.</span>
          <Link href="/components/" className="transition-colors duration-150 hover:text-ink">
            Browse all components
          </Link>
        </div>
      </div>
    </section>
  );
}
