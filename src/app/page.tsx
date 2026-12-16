import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";

export default function Home() {
  return (
    <section className="mx-auto max-w-content px-2 py-8 sm:px-3 sm:py-12">
      <p className="label mb-2 text-muted">Free · Copy a prompt · Paste into your AI tool</p>
      <h1 className="max-w-[18ch] text-hero-sm font-medium tracking-tight sm:text-hero">
        ASCII art UI components for your website.
      </h1>
      <p className="mt-3 max-w-[60ch] text-muted">
        Browse a component, watch the live preview, click “Copy prompt”. Paste it into your AI coding
        tool and get that exact component in your own site.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href="/components/" className={buttonClasses({ variant: "primary" })}>
          Browse components
        </Link>
        <Link href="/styleguide/" className={buttonClasses({ variant: "secondary" })}>
          Styleguide
        </Link>
      </div>
    </section>
  );
}
