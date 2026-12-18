import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SectionRail } from "@/components/editorial/Editorial";
import { EVENTS, type EventName } from "@/lib/analytics";
import { buttonClasses } from "@/components/ui/Button";
import { pageMeta, site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Privacy",
  description: "What AsciiUI counts, in plain English: page views and a few button clicks, with no cookies and no personal data.",
  path: "/privacy/",
});

/** The day this page last changed. Change it with the page. */
const UPDATED = { iso: "2026-12-19", label: "19 December 2026" };

// One line per event the site sends (src/lib/analytics.ts). The `satisfies` keeps this list and the code in step.
const WHEN = {
  copy_prompt: "You click Copy prompt on a component, animation or template.",
  copy_install: "You copy an install command from an Install tab.",
  copy_html: "You copy the script-tag HTML for an animation.",
  install_mcp: "You copy the setup for the MCP server. The name sent is the tool (Claude Code, Cursor or VS Code), not a piece.",
  export_png: "You save a frame of an animation as a PNG.",
  export_webm: "You record an animation as a video.",
  convert_used: "You try your own image or video in a piece. Only the fact that you did: your file never leaves your browser.",
  download_template: "You download a template as a zip.",
} satisfies Record<EventName, string>;

const SENT: [string, string][] = [
  ["The page", "Its address, without anything after ? or # (so your searches are never sent), and its title."],
  ["Where you came from", "The site that linked you here, if your browser says."],
  ["Your setup", "Browser, operating system, device type, screen size and language, worked out from what every browser sends."],
  ["Roughly where", "The country, which Umami works out from the request."],
];

const NEVER = [
  "Cookies, or anything stored on your device.",
  "Your name, email or any account: there are no accounts.",
  "What you type, search for or copy. Only that you clicked copy, and which piece.",
  "The images or videos you try in a piece. They stay in your browser.",
  "Anything at all if your browser asks sites not to track you (Do Not Track).",
  "Ads, ad trackers, or data sold or shared with anyone.",
];

/** The page at a glance: every figure is one the sections below spell out. */
const FACTS: [string, string][] = [
  ["0", "cookies set, so there is no banner to click"],
  ["0", "accounts, names or emails, because there is no sign-up"],
  [String(EVENTS.length), "kinds of click counted, each one listed below"],
  ["6 mo", "how long the counts are kept, then they are gone"],
];

const SECTIONS = [
  ["page-view", "When you open a page"],
  ["clicks", "When you click"],
  ["never", "What is never collected"],
  ["storage", "Where it goes"],
  ["questions", "Questions"],
] as const;

function Section({ n, children }: { n: number; children: ReactNode }) {
  const [id, title] = SECTIONS[n];
  return (
    <section aria-labelledby={id} className="scroll-mt-12">
      <SectionRail index={String(n + 1).padStart(2, "0")} title={title} id={id} />
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-content px-2 pt-4 pb-10 sm:px-3 sm:pt-6 sm:pb-14">
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-1 font-mono text-[14px] text-ink-2 sm:text-[15px]">
          <li><Link href="/" className="transition-colors duration-150 hover:text-ink">Home</Link></li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-medium text-ink">Privacy</li>
        </ol>
      </nav>

      <header className="mt-4 grid gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-8">
          <h1 className="heading text-[clamp(40px,4.4vw,64px)] leading-[1.02] text-balance">
            We count page views and copies. <span className="text-accent">Nothing</span> about you.
          </h1>
          <p className="mt-3 max-w-[58ch] text-[16px] leading-[1.7] text-ink-2 sm:text-[18px]">
            AsciiUI uses Umami, a privacy-friendly analytics tool, to see which pages people read and which pieces they copy. That is how the &ldquo;Most copied&rdquo; order works.
          </p>
        </div>
        <div className="flex flex-col justify-end gap-2 lg:col-span-4">
          <p className="text-[14px] leading-[1.7] text-ink-2 sm:text-[15px]">
            Umami sets no cookies and doesn&apos;t follow you to other websites, so there is no cookie banner to click. Numbers only count on asciiui.site, never on test copies of the site.
          </p>
          <p className="font-mono text-[13px] text-ink-2">
            Last updated <time dateTime={UPDATED.iso} className="text-ink">{UPDATED.label}</time>
          </p>
        </div>
      </header>

      {/* At a glance */}
      <dl className="mt-6 grid grid-cols-2 gap-1 sm:mt-8 lg:grid-cols-4 lg:gap-2">
        {FACTS.map(([value, label]) => (
          <div key={label} className="flex flex-col-reverse justify-end gap-1 rounded-lg border border-line bg-panel p-2 sm:p-3">
            <dt className="text-[14px] leading-[1.5] text-ink-2 sm:text-[15px]">{label}</dt>
            <dd className="heading nums text-[clamp(36px,3.6vw,52px)] leading-none text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-6 sm:mt-10 lg:grid-cols-12 lg:gap-6">
        {/* On this page */}
        <nav aria-label="On this page" className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-12">
            <p className="text-[13px] text-ink-2">On this page</p>
            <ol className="mt-2 flex flex-col border-l border-line">
              {SECTIONS.map(([id, title], n) => (
                <li key={id}>
                  <a href={`#${id}`} className="-ml-px flex items-baseline gap-1 border-l border-transparent py-[6px] pl-2 text-[15px] text-ink-2 transition-colors duration-150 hover:border-accent hover:text-ink">
                    <span aria-hidden="true" className="nums font-mono text-[12px] text-accent">{String(n + 1).padStart(2, "0")}</span>
                    {title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <div className="flex min-w-0 flex-col gap-8 lg:col-span-9 lg:gap-10">
          <Section n={0}>
            <dl className="grid gap-1 sm:grid-cols-2 sm:gap-2">
              {SENT.map(([k, v]) => (
                <div key={k} className="rounded-lg border border-line p-2 sm:p-3">
                  <dt className="text-[16px] font-medium text-ink">{k}</dt>
                  <dd className="mt-1 text-[14px] leading-[1.65] text-ink-2 sm:text-[15px]">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section n={1}>
            <p className="max-w-[68ch] text-[15px] leading-[1.7] text-ink sm:text-[16px]">
              Each of these sends its name and the slug of the piece (its name in the address, like box-card), with the same page details as a page view. Nothing else.
            </p>
            <div className="mt-3 overflow-hidden rounded-lg border border-line">
              <table className="w-full border-collapse text-left">
                <caption className="sr-only">Click events and when they are sent</caption>
                <thead className="bg-panel">
                  <tr className="text-[13px] text-ink-2">
                    <th scope="col" className="w-[46%] px-1 py-[12px] font-normal sm:w-[36%] sm:px-3">Event</th>
                    <th scope="col" className="px-2 py-[12px] font-normal sm:px-3">Sent when</th>
                  </tr>
                </thead>
                <tbody>
                  {EVENTS.map((e) => (
                    <tr key={e} className="border-t border-line align-top">
                      <th scope="row" className="px-1 py-[14px] font-normal sm:px-3">
                        <code className="rounded-xs border border-line bg-panel px-[6px] py-[2px] font-mono text-[11px] whitespace-nowrap text-ink sm:text-[12px]">{e}</code>
                      </th>
                      <td className="py-[14px] pr-1 pl-1 text-[14px] leading-[1.65] text-ink-2 sm:px-3 sm:text-[15px]">{WHEN[e]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section n={2}>
            <ul className="grid gap-1 sm:grid-cols-2 sm:gap-2">
              {NEVER.map((n) => (
                <li key={n} className="flex items-start gap-2 rounded-lg border border-line p-2 sm:p-3">
                  <span aria-hidden="true" className="grid size-3 shrink-0 place-items-center rounded-full border border-line text-[13px] leading-none text-ink-2">×</span>
                  <span className="text-[15px] leading-[1.6] text-ink">{n}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section n={3}>
            <div className="grid gap-2 rounded-lg border border-line bg-panel p-2 sm:p-4 lg:grid-cols-12 lg:gap-4">
              <p className="text-[15px] leading-[1.75] text-ink sm:text-[16px] lg:col-span-7">
                The counts are stored by Umami Cloud and kept for six months. Only totals are ever used: the site shows an order of the most copied pieces and a Popular tag, never numbers, and only once there are enough copies that no single visit stands out.
              </p>
              <p className="text-[14px] leading-[1.75] text-ink-2 sm:text-[15px] lg:col-span-5 lg:border-l lg:border-line lg:pl-4">
                The site is hosted on Netlify, which handles each request like any web host. Fonts and images come from asciiui.site itself. The <Link href="/mcp/" className="text-ink underline underline-offset-2 hover:no-underline">MCP server</Link> runs on your machine and sends nothing about your project.
              </p>
            </div>
          </Section>

          <Section n={4}>
            <div className="flex flex-col gap-2 rounded-lg border border-line p-2 sm:flex-row sm:items-center sm:justify-between sm:p-4">
              <p className="max-w-[56ch] text-[15px] leading-[1.7] text-ink sm:text-[16px]">
                Something unclear, or something you think should not be counted? Ask in the open, where the answer helps the next person too.
              </p>
              <a href={`${site.github}/issues`} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "secondary", className: "shrink-0" })}>
                Open an issue on GitHub <span aria-hidden="true">↗</span>
              </a>
            </div>
          </Section>
        </div>
      </div>
    </div>
  );
}
