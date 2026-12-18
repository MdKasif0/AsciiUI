import type { Metadata } from "next";
import Link from "next/link";
import { GridLines, SectionRail } from "@/components/editorial/Editorial";
import { EVENTS, type EventName } from "@/lib/analytics";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "Privacy",
  description: "What AsciiUI counts, in plain English: page views and a few button clicks, with no cookies and no personal data.",
  path: "/privacy/",
});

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

export default function PrivacyPage() {
  return (
    <section className="relative overflow-hidden">
      <GridLines />
      <div className="relative mx-auto max-w-content px-2 pt-6 pb-10 sm:px-3 sm:pt-8 sm:pb-14">
        <div className="label flex items-center justify-between gap-2 border-b border-line pb-2 text-ink-2">
          <span>Privacy</span>
          <span>No cookies</span>
        </div>
        <div className="grid grid-cols-1 gap-4 pt-4 lg:grid-cols-12 lg:gap-3">
          <div className="lg:col-span-7">
            <h1 className="heading text-title text-balance">We count page views and copies. <span className="text-accent">Nothing</span> about you.</h1>
            <p className="mt-2 max-w-[56ch] text-lede text-ink-2">
              AsciiUI uses Umami, a privacy-friendly analytics tool, to see which pages people read and which pieces they copy. That is how the &ldquo;Most copied&rdquo; order works.
            </p>
          </div>
          <p className="text-small text-ink-2 lg:col-span-5 lg:pt-1">
            Umami sets no cookies and doesn&apos;t follow you to other websites, so there is no cookie banner to click. Numbers only count on asciiui.site, never on test copies of the site.
          </p>
        </div>

        <div className="mt-6">
          <SectionRail index="01" title="When you open a page" />
          <dl className="mt-3 grid grid-cols-1 border border-line sm:grid-cols-2 lg:grid-cols-4">
            {SENT.map(([k, v]) => (
              <div key={k} className="border-b border-line p-2 last:border-b-0 sm:[&:nth-child(odd)]:border-r lg:border-r lg:border-b-0 lg:last:border-r-0">
                <dt className="text-body text-ink">{k}</dt>
                <dd className="mt-1 text-small text-ink-2">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="mt-6">
          <SectionRail index="02" title="When you click" meta={`${EVENTS.length} events`} />
          <p className="mt-3 max-w-[70ch] text-body">Each of these sends its name and the slug of the piece (its name in the address, like box-card), with the same page details as a page view. Nothing else.</p>
          <ul className="mt-3 border border-line">
            {EVENTS.map((e) => (
              <li key={e} className="grid grid-cols-1 gap-1 border-b border-line p-2 last:border-b-0 sm:grid-cols-12 sm:gap-3">
                <code className="font-mono text-[12px] text-ink sm:col-span-3">{e}</code>
                <span className="text-small text-ink-2 sm:col-span-9">{WHEN[e]}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <SectionRail index="03" title="What is never collected" />
          <ul className="mt-3 grid grid-cols-1 gap-x-3 sm:grid-cols-2">
            {NEVER.map((n) => (
              <li key={n} className="border-b border-line py-1 text-body">{n}</li>
            ))}
          </ul>
        </div>

        <div className="mt-6">
          <SectionRail index="04" title="Where it goes" />
          <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-12">
            <p className="text-body lg:col-span-7">
              The counts are stored by Umami Cloud and kept for six months. Only totals are ever used: the site shows an order of the most copied pieces and a Popular tag, never numbers, and only once there are enough copies that no single visit stands out.
            </p>
            <p className="text-small text-ink-2 lg:col-span-5">
              The site is hosted on Cloudflare, which handles each request like any web host. Fonts and images come from asciiui.site itself. The <Link href="/mcp/" className="text-ink underline underline-offset-2 hover:no-underline">MCP server</Link> runs on your machine and sends nothing about your project.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
