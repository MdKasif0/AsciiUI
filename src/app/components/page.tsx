import type { Metadata } from "next";
import { Panel } from "@/components/ui/Panel";

export const metadata: Metadata = { title: "Components" };

export default function ComponentsPage() {
  return (
    <section className="mx-auto max-w-content px-2 py-6 sm:px-3 sm:py-8">
      <p className="label mb-2 text-muted">Library</p>
      <h1 className="text-hero-sm font-medium tracking-tight">Components</h1>
      <Panel className="mt-4" title="Status">
        <p className="text-muted">No components yet. The first ones land in the next step.</p>
      </Panel>
    </section>
  );
}
