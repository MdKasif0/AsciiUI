import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { SectionRail } from "@/components/editorial/Editorial";
import { Breadcrumb } from "@/components/page/Page";
import { AnalyticsChoice } from "@/components/GoogleAnalytics";
import { EVENTS, UMAMI_WEBSITE_ID, type EventName } from "@/lib/analytics";
import { buttonClasses } from "@/components/ui/Button";
import { pageMeta, site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Privacy",
  description: "What AsciiUI counts, in plain English: page views and a few button clicks with Google Analytics, how to turn it off, and what is never collected.",
  path: "/privacy/",
});

// This page describes Google Analytics only. Umami runs for everyone, so switching it on needs its own words here first.
if (UMAMI_WEBSITE_ID) throw new Error("/privacy doesn't describe Umami: update src/app/privacy/page.tsx before setting NEXT_PUBLIC_UMAMI_WEBSITE_ID.");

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
  convert_used: "You try your own image or video in a piece or a tool. Only the fact that you did: your file never leaves your browser.",
  download_template: "You download a template as a zip.",
  tool_export: "You copy or save what a tool made. Only the tool and the kind of file, such as text-to-ascii-png: never your words or your picture.",
} satisfies Record<EventName, string>;

const SENT: [string, string][] = [
  ["The page", "Its address and title. The address includes a filter you picked, such as ?c=loaders, but never what you searched for."],
  ["Where you came from", "The site or page that linked you here, if your browser says."],
  ["Your setup", "Browser, operating system, device type, screen size and language."],
  ["Roughly where", "Your country, region and city, which Google works out from your internet address."],
  ["A random number", "Kept in two cookies, _ga and one starting with _ga_, so a second visit isn't counted as a new person. They last six months after your latest visit."],
  ["What you do there", "How long you stay, reaching the end of a page, and following a link to another site, downloading a file, playing a video or starting a form."],
];

const NEVER = [
  "Anything at all, once you turn it off above.",
  "Anything at all if your browser asks sites not to track you (Do Not Track or Global Privacy Control), unless you turn it on yourself.",
  "Your name, email or any account: there are no accounts.",
  "What you type, search for or copy. Only that you clicked copy, and which piece.",
  "The words, images or videos you try in a tool or a piece. They stay in your browser.",
  "Anything for ads. There are none here, and Google's ad cookies and ad personalisation are switched off.",
];

/** The page at a glance: every figure is one the sections below spell out. */
const FACTS: [string, string][] = [
  ["2", "cookies, both from Google Analytics, gone when you turn it off"],
  ["0", "accounts, names or emails, because there is no sign-up"],
  [String(EVENTS.length), "kinds of click the site counts, each one listed below"],
  ["6 mo", "how long the cookies last after your latest visit"],
];

const SECTIONS = [
  ["choice", "Your choice"],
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
      <Breadcrumb page="Privacy" />

      <header className="mt-4 grid gap-4 lg:grid-cols-12 lg:gap-6">
        <div className="lg:col-span-8">
          <h1 className="heading text-[clamp(40px,4.4vw,64px)] leading-[1.02] text-balance">
            We count visits and copies, never <span className="text-accent">names</span>.
          </h1>
          <p className="mt-3 max-w-[58ch] text-[16px] leading-[1.7] text-ink-2 sm:text-[18px]">
            AsciiUI uses Google Analytics to see which pages people read and which pieces they copy. It sets two cookies, and you can turn it off below.
          </p>
        </div>
        <div className="flex flex-col justify-end gap-2 lg:col-span-4">
          <p className="text-[14px] leading-[1.7] text-ink-2 sm:text-[15px]">
            The site works the same with it off. Visits only count on asciiui.site, never on test copies of the site.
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
            <AnalyticsChoice />
            <p className="mt-2 max-w-[68ch] text-[14px] leading-[1.7] text-ink-2 sm:text-[15px]">
              Your choice is kept in this browser and nowhere else. Change it here whenever you like.
            </p>
          </Section>

          <Section n={1}>
            <p className="mb-3 max-w-[68ch] text-[15px] leading-[1.7] text-ink sm:text-[16px]">With Google Analytics on, this goes to Google:</p>
            <dl className="grid gap-1 sm:grid-cols-2 sm:gap-2">
              {SENT.map(([k, v]) => (
                <div key={k} className="rounded-lg border border-line p-2 sm:p-3">
                  <dt className="text-[16px] font-medium text-ink">{k}</dt>
                  <dd className="mt-1 text-[14px] leading-[1.65] text-ink-2 sm:text-[15px]">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section n={2}>
            <p className="max-w-[68ch] text-[15px] leading-[1.7] text-ink sm:text-[16px]">
              With Google Analytics on, each of these sends its name and the slug of the piece (its name in the address, like box-card), with the same page details as a page view. Nothing else.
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

          <Section n={3}>
            <ul className="grid gap-1 sm:grid-cols-2 sm:gap-2">
              {NEVER.map((n) => (
                <li key={n} className="flex items-start gap-2 rounded-lg border border-line p-2 sm:p-3">
                  <span aria-hidden="true" className="grid size-3 shrink-0 place-items-center rounded-full border border-line text-[13px] leading-none text-ink-2">×</span>
                  <span className="text-[15px] leading-[1.6] text-ink">{n}</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section n={4}>
            <div className="grid gap-2 rounded-lg border border-line bg-panel p-2 sm:p-4 lg:grid-cols-12 lg:gap-4">
              <p className="text-[15px] leading-[1.75] text-ink sm:text-[16px] lg:col-span-7">
                The counts are stored by Google, on its own servers, under{" "}
                <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:no-underline">Google&apos;s privacy terms <span aria-hidden="true">↗</span></a>. Records of single visits are deleted after about 14 months at most; only totals stay. We use them to decide what to make next.
              </p>
              <p className="text-[14px] leading-[1.75] text-ink-2 sm:text-[15px] lg:col-span-5 lg:border-l lg:border-line lg:pl-4">
                The site is hosted on Netlify, which handles each request like any web host. Fonts and images come from asciiui.site itself. The <Link href="/mcp/" className="text-ink underline underline-offset-2 hover:no-underline">MCP server</Link> runs on your machine and sends nothing about your project.
              </p>
            </div>
          </Section>

          <Section n={5}>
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
