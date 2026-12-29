import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Portrait } from "@/components/about/Portrait";
import { Columns, PageBody, PageButton, PageSection, TextLink } from "@/components/page/Page";
import { readPieceMeta } from "@/lib/animation-meta";
import { profileUrl } from "@/lib/credits";
import { CONTRIBUTOR, FOUNDER, type Person } from "@/lib/people";
import { pageMeta, site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "About AsciiUI and the people who make it",
  absoluteTitle: true,
  description: `The people behind AsciiUI: ${FOUNDER.name}, ${FOUNDER.role}, and ${CONTRIBUTOR.name}, ${CONTRIBUTOR.role}.`,
  path: "/about/",
});

const xUrl = (handle: string) => `https://x.com/${handle}`;

/** One person: the portrait, the name, the role, what they do here and where to find them. */
function Profile({ person, size, look, children }: { person: Person; size: number; look: { contrast: number; gamma: number; light?: number }; children: ReactNode }) {
  const accounts = [["X", `@${person.x}`, xUrl(person.x)], ["GitHub", `@${person.github}`, profileUrl(person.github)]];
  return (
    <li className="flex min-w-0 flex-col">
      <Portrait src={person.picture} alt={person.alt} name={person.name} size={size} {...look} />
      <h2 className="heading mt-3 text-[38px] leading-[0.95] sm:text-[clamp(30px,2.35vw,34px)]">{person.name}</h2>
      <p className="mt-[6px] text-[15px] text-ink">{person.role}</p>
      <p className="mt-[10px] mb-2 text-[15px] leading-[1.65] text-pretty text-ink-2">{children}</p>
      <ul className="mt-auto divide-y divide-line overflow-hidden rounded-md border border-line">
        {accounts.map(([where, handle, href]) => (
          <li key={where}>
            <a href={href} target="_blank" rel="noopener noreferrer" className="group/link grid grid-cols-[56px_minmax(0,1fr)_auto] items-baseline gap-1 px-2 py-[12px] text-[14px] transition-colors duration-150 hover:bg-panel hover:text-accent focus-visible:outline-offset-[-3px]">
              <span className="text-ink-2">{where}</span>
              <span className="truncate font-mono">{handle}</span>
              <span aria-hidden="true" className="font-mono text-ink-2 transition-colors duration-150 group-hover/link:text-accent">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </li>
  );
}

const JOIN = [
  ["Make a piece", "One file, React only, original art. A command sets up the file and registers it for you."],
  ["Send it in", "Open a pull request on GitHub. It's checked and reviewed in the open."],
  ["Get the credit", "Your handle goes on the piece's page and in the README, linked to your profile."],
] as const;

export default function AboutPage() {
  const scenes = ["koi-pond", "solar-eclipse", "pagoda-dusk", "aurora-ribbon"];
  const person = (p: Person) => ({ "@type": "Person", name: p.name, jobTitle: p.role, image: `${site.url}${p.picture}`, sameAs: [xUrl(p.x), profileUrl(p.github)] });
  return (
    <PageBody>
      {/* One screen: the title and the line about AsciiUI on the left, both people whole on the right. */}
      <div className="grid gap-x-6 gap-y-5 lg:grid-cols-12">
        <header className="flex min-w-0 flex-col lg:col-span-5">
          <h1 className="heading text-[clamp(54px,5.4vw,78px)] leading-[0.88]">Two people, <br className="sm:max-lg:hidden" />one <span className="text-accent">library</span>.</h1>
          {/* At the height of the accounts beside it. */}
          <p className="mt-3 text-[17px] leading-[1.6] text-pretty text-ink max-lg:max-w-[44ch] lg:mt-auto lg:flex lg:min-h-[95px] lg:items-center lg:text-[18px] xl:text-[20px]">
            AsciiUI is a free, open source library of original ASCII art for websites. These are the people who make it.
          </p>
        </header>
        <ul aria-label="The people" className="grid gap-x-3 gap-y-6 sm:grid-cols-2 lg:col-span-7">
          <Profile person={FOUNDER} size={1200} look={{ contrast: 0.95, gamma: 2.2, light: 1.15 }}>
            Founded AsciiUI and leads it from end to end: the design, the engine behind every animation, the components, and the site you are reading now.
          </Profile>
          <Profile person={CONTRIBUTOR} size={920} look={{ contrast: 1.3, gamma: 1.4 }}>
            The first to join AsciiUI, and a big part of how it looks today. An open source developer and AI engineer who designs and codes animated scenes like{" "}
            {scenes.map((s, i) => <span key={s}>{i > 0 && (i === scenes.length - 1 ? " and " : ", ")}<TextLink href={`/animations/${s}/`}>{readPieceMeta(s).name}</TextLink></span>)}.
          </Profile>
        </ul>
      </div>

      <PageSection id="join" wide title={<>You could be <span className="text-accent">next</span>.</>} lede="AsciiUI is open to anyone who likes making things out of characters.">
        <Columns items={JOIN} ordered />
        <div className="mt-4 flex flex-wrap justify-center gap-2"><PageButton href={`${site.github}/blob/main/CONTRIBUTING.md`}>Start Contributing</PageButton></div>
      </PageSection>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@type": "Organization", name: site.name, url: site.url, sameAs: [site.github], founder: person(FOUNDER), member: person(CONTRIBUTOR) }).replace(/</g, "\\u003c") }} />
    </PageBody>
  );
}
