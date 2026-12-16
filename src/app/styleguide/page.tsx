import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { Panel } from "@/components/ui/Panel";
import { CATEGORIES, registry } from "@/ascii/registry";
import { InteractiveDemo } from "./InteractiveDemo";

// Temporary page: remove once the component library has real pages.
export const metadata: Metadata = {
  title: "Styleguide",
  robots: { index: false, follow: false },
};

const COLOURS = [
  { name: "--bg", value: "#08080A", note: "Page background" },
  { name: "--surface", value: "#0E0E11", note: "Panels" },
  { name: "--border", value: "#222228", note: "1px rules" },
  { name: "--text", value: "#EDEDE8", note: "Primary text" },
  { name: "--muted", value: "#8A8A93", note: "Secondary text" },
  { name: "--accent", value: "#FFB000", note: "Active, copied, cursor" },
] as const;

const ALIGNMENT_TEST = [
  "┌──────────┬──────────┐",
  "│ ░░▒▒▓▓██ │ abc 0123 │",
  "└──────────┴──────────┘",
].join("\n");

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="border-t border-border py-4 sm:py-6">
      <h2 className="label mb-3 text-muted">{label}</h2>
      {children}
    </section>
  );
}

export default function StyleguidePage() {
  return (
    <div className="mx-auto max-w-content px-2 py-6 sm:px-3 sm:py-8">
      <p className="label mb-2 text-muted">Temporary · Internal</p>
      <h1 className="mb-4 text-hero-sm font-medium tracking-tight sm:mb-6 sm:text-hero">Styleguide</h1>

      <Section label="Colours">
        <ul className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
          {COLOURS.map((c) => (
            <li key={c.name} className="bg-bg">
              <div className="h-8 border-b border-border" style={{ background: `var(${c.name})` }} />
              <div className="p-1 sm:p-2">
                <p className="text-[15px]">{c.name}</p>
                <p className="label mt-1 text-muted">{c.value}</p>
                <p className="mt-1 text-[12px] text-muted">{c.note}</p>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      <Section label="Type">
        <div className="flex flex-col gap-3">
          <div>
            <p className="label mb-1 text-muted">Hero · 56px / 32px mobile</p>
            <p className="text-hero-sm font-medium tracking-tight sm:text-hero">Calm terminal.</p>
          </div>
          <div>
            <p className="label mb-1 text-muted">Body · 15px</p>
            <p className="max-w-[60ch] text-body">
              A free library of ASCII art UI components. Every preview and every copied prompt comes
              from the same source file.
            </p>
          </div>
          <div>
            <p className="label mb-1 text-muted">Label · 12px uppercase, wide tracking</p>
            <p className="label">Copy prompt · Live preview</p>
          </div>
          <div>
            <p className="label mb-1 text-muted">Weights · variable 100–800</p>
            <p className="flex flex-wrap gap-x-3 gap-y-1">
              {[300, 400, 500, 600, 700, 800].map((w) => (
                <span key={w} style={{ fontWeight: w }}>
                  {w}
                </span>
              ))}
            </p>
          </div>
        </div>
      </Section>

      <Section label="Buttons">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button active>Copied ✓</Button>
          <Button size="sm">Small</Button>
          <Button disabled>Disabled</Button>
        </div>
      </Section>

      <Section label="Chips">
        <div className="flex flex-wrap items-center gap-1">
          <Chip>Default</Chip>
          <Chip selected>Selected</Chip>
          <Chip>Box drawing</Chip>
          <Chip>React</Chip>
        </div>
      </Section>

      <Section label="Interactive · chip toggle and copy success">
        <InteractiveDemo />
      </Section>

      <Section label="Panel">
        <div className="grid gap-2 md:grid-cols-2">
          <Panel title="Preview" actions={<Chip>v1</Chip>}>
            <p className="text-muted">Surface, 1px border, square corners, no shadow.</p>
          </Panel>
          <Panel>
            <p className="text-muted">A panel without a header bar.</p>
          </Panel>
        </div>
      </Section>

      <Section label={`ASCII components · ${registry.length}`}>
        <div className="grid gap-2 lg:grid-cols-2">
          {registry.map(({ slug, name, category, description, animated, cols, rows, usage, Component }) => (
            <Panel
              key={slug}
              className="min-w-0"
              title={name}
              actions={
                <>
                  <Chip>{CATEGORIES[category]}</Chip>
                  {animated && <Chip>Animated</Chip>}
                </>
              }
              flush
            >
              <div className="flex min-h-20 items-center overflow-x-auto overflow-y-hidden border-b border-border px-2 py-3 sm:px-3">
                <Component className="py-1" />
              </div>
              <div className="flex flex-col gap-1 p-2 sm:px-3">
                <p className="text-[13px] text-muted">{description}</p>
                <p className="label text-muted">
                  src/ascii/{slug}.tsx · {cols}×{rows}
                </p>
                <code className="block overflow-x-auto whitespace-pre text-[12px] text-muted">{usage}</code>
              </div>
            </Panel>
          ))}
        </div>
      </Section>

      <Section label="Alignment test · line-height 1">
        <Panel title="Box drawing + blocks">
          <div className="overflow-x-auto overflow-y-hidden">
            <pre data-testid="alignment-test" className="ascii py-1 text-[15px] sm:text-[24px]">
              {ALIGNMENT_TEST}
            </pre>
          </div>
        </Panel>
        <p className="mt-2 text-[12px] text-muted">
          Lines must join with no gaps between rows and no drift between columns.
        </p>
      </Section>
    </div>
  );
}
