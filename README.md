<div align="center">

<a href="https://asciiui.site"><img src=".github/readme/logo.svg" alt="The AsciiUI logo: a yellow terminal prompt drawn in pixels" width="132"></a>

<br>

<a href="https://asciiui.site"><img src=".github/readme/banner.webp" alt="AsciiUI, with its yellow pixel prompt: ASCII art for your website. Below the name, a yellow sun sets behind mountains and a lit cabin by a lake, all drawn in characters." width="100%"></a>

<br>

**Free, original ASCII art for real websites: templates, animations, components and tools.**<br>
Find one you like, copy its prompt, and your AI coding tool adds it to your project.

[**Website**](https://asciiui.site) · [Templates](https://asciiui.site/templates/) · [Animations](https://asciiui.site/animations/) · [Components](https://asciiui.site/components/) · [Tools](https://asciiui.site/tools/) · [Contribute](CONTRIBUTING.md)

</div>

<br>

## Scenes made of characters

On the site, each scene is drawn live on a canvas, one character at a time. Click any of them to open it, change its colours, style
and speed, and take it with you.

<table>
<tr>
<td align="center" width="33%"><a href="https://asciiui.site/animations/orbit-earth/"><picture><source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/orbit-earth-still.webp"><img src=".github/readme/orbit-earth.webp" alt="The Earth at night with a red rim, and app tiles riding round it" width="100%"></picture></a><br><sub>Orbit Earth</sub></td>
<td align="center" width="33%"><a href="https://asciiui.site/animations/quiet-coast/"><picture><source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/quiet-coast-still.webp"><img src=".github/readme/quiet-coast.webp" alt="Surf rolling into a bay at sunset, below a small lighthouse" width="100%"></picture></a><br><sub>Quiet coast</sub></td>
<td align="center" width="33%"><a href="https://asciiui.site/animations/lily-pond/"><picture><source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/lily-pond-still.webp"><img src=".github/readme/lily-pond.webp" alt="A koi swimming between lily pads and pink lotus flowers" width="100%"></picture></a><br><sub>Lily pond</sub></td>
</tr>
<tr>
<td align="center" width="33%"><a href="https://asciiui.site/animations/record-player/"><picture><source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/record-player-still.webp"><img src=".github/readme/record-player.webp" alt="A record turning on a wooden turntable" width="100%"></picture></a><br><sub>Record player</sub></td>
<td align="center" width="33%"><a href="https://asciiui.site/animations/river-cabin/"><picture><source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/river-cabin-still.webp"><img src=".github/readme/river-cabin.webp" alt="A log cabin with lit windows among autumn trees, above a river" width="100%"></picture></a><br><sub>River cabin</sub></td>
<td align="center" width="33%"><a href="https://asciiui.site/animations/tokyo-fireworks/"><picture><source media="(prefers-reduced-motion: reduce)" srcset=".github/readme/tokyo-fireworks-still.webp"><img src=".github/readme/tokyo-fireworks.webp" alt="Fireworks bursting over a city bay at night" width="100%"></picture></a><br><sub>Tokyo fireworks</sub></td>
</tr>
</table>

## How it works

<a href="https://asciiui.site"><img src=".github/readme/how.webp" alt="Pick one: eight scenes to choose from. Copy: one click copies a prompt with the full source inside. Paste: your AI coding tool adds that exact file to your project. Below, one large scene is half its own source code and half the running animation." width="100%"></a>

The preview, the prompt and the code you install all come from the same source file, so what you see is what you get.

```mermaid
flowchart LR
  S["One source file"] --> V["Live preview"]
  S --> P["Copy prompt"]
  S --> R["shadcn registry"]
  S --> T["Script tag"]
  S --> L["llms.txt"]
  P --> Y["Your website"]
  R --> Y
  T --> Y
  L --> Y
```

## Get started

**With an AI coding tool.** Open any page on [asciiui.site](https://asciiui.site), click **Copy prompt** and paste it into Claude Code,
Cursor, Copilot or another tool.

**With the shadcn CLI.** One command adds the file, and the engine if it needs one:

```bash
npx shadcn@latest add https://asciiui.site/r/campfire.json
```

```tsx
import Campfire from "@/components/ascii/pieces/campfire";

export default function Hero() {
  return <Campfire className="h-96 w-full" />;
}
```

**On any website, without React.** Paste this into your HTML:

```html
<script type="module" src="https://asciiui.site/v1/asciiui.js"></script>
<ascii-piece name="campfire"></ascii-piece>
```

The [install guide](https://asciiui.site/install/) covers each way in full.

## What's inside

<img src=".github/readme/charts.webp" alt="100 components: Interface 21, Form controls 18, Data 14, Live data 10, Cards and frames 7, Loaders 6, Explainers 6, Lettering 5, Text effects 4, Buttons 5, Dividers 2, Empty states 2. 134 animations: Hero backgrounds 64, Interaction and states 31, Brand and content 28, Transitions and loaders 11. 41 page templates, 10 glyph styles, 50 text styles." width="100%">

<sub>Counted from the source and drawn with the library's own [Bar chart](https://asciiui.site/components/bar-chart/).</sub>

| | What you get |
| :-- | :-- |
| [**41 templates**](https://asciiui.site/templates/) | Whole hero sections over a live scene, each with its own type, navigation and phone layout. Copy one prompt or download the zip. |
| [**134 animations**](https://asciiui.site/animations/) | Hero backgrounds, logos, image cards, transitions and 404 scenes, in 10 glyph styles. |
| [**100 components**](https://asciiui.site/components/) | Loaders, buttons, cards, charts, forms, live data and lettering. Each is one React file. |
| [**3 tools**](https://asciiui.site/tools/) | Turn [videos](https://asciiui.site/tools/video-to-ascii/), [images](https://asciiui.site/tools/image-to-ascii/) or [text](https://asciiui.site/tools/text-to-ascii/) into ASCII in your browser. Nothing is uploaded. |

### Templates

<table>
<tr>
<td width="50%"><a href="https://asciiui.site/templates/pond-hero/"><img src=".github/readme/pond-hero.webp" alt="Pond hero: a headline over dark water with koi, lily pads and lotus flowers" width="100%"></a></td>
<td width="50%"><a href="https://asciiui.site/templates/coast-hero/"><img src=".github/readme/coast-hero.webp" alt="Coast hero: a travel headline and a search bar over a bay at sunset" width="100%"></a></td>
</tr>
<tr>
<td width="50%"><a href="https://asciiui.site/templates/shield-hero/"><img src=".github/readme/shield-hero.webp" alt="Shield hero: a headline over a glowing dome under a night sky" width="100%"></a></td>
<td width="50%"><a href="https://asciiui.site/templates/river-hero/"><img src=".github/readme/river-hero.webp" alt="River hero: a headline over a cabin and a river in autumn" width="100%"></a></td>
</tr>
</table>

<sub>The brands, customers and figures in the templates are invented. Change the words and they are yours.</sub>

### Components

<a href="https://asciiui.site/components/"><img src=".github/readme/components.webp" alt="Seven components on one wall: Seat map, Weather card, Password field, Payment card, Audio player, Sankey chart and Colour picker" width="100%"></a>

## Made for real pages

- **Nothing extra to install.** Components import only React. Animations add a small canvas engine, two files you can read.
- **Easy on the browser.** Motion stops when it's off screen or the tab is hidden, and the engine lowers its own quality
  if frames get slow.
- **Accessible.** Animations hold a still picture for visitors who prefer reduced motion and have a Pause button. Art
  that carries meaning has a name for screen readers, and charts include a hidden table.
- **Light or dark.** Components take your text colour. Animations can go transparent and darken their ink on a light page.
- **Honest data.** Charts draw only the numbers you give them, with an empty state when there are none.
- **Original.** All the art is made for AsciiUI.

## Run it locally

You need Node.js 24 and pnpm 11 (`corepack enable` sets up pnpm).

```bash
pnpm install
pnpm dev            # http://localhost:3000
```

```bash
pnpm build          # writes the static site to out/
pnpm preview        # serves out/ on http://localhost:3000
```

<details>
<summary><b>All commands</b></summary>

<br>

| Command | What it does |
| :-- | :-- |
| `pnpm lint` and `pnpm exec tsc --noEmit` | Lint and type checks |
| `pnpm check:prompts` | Every prompt carries its files byte for byte, with the licence header, and this README's numbers are right |
| `pnpm check:posters` | Every animation has posters made from its current source |
| `pnpm test:visual` | Builds, then runs the screenshot and content tests in your installed Chrome |
| `pnpm test:visual --update` | Refreshes the screenshots after you approve a change |
| `pnpm new:component <slug>` | Starts a component from a template and registers it |
| `pnpm new:piece <slug>` | Starts an animation from a template and registers it |
| `pnpm posters <slug>` | Draws an animation's posters and social card |
| `pnpm stills <slug>` | Draws the pictures of a template |
| `pnpm readme` | Redraws the scenes, charts and screenshots in this README (needs ffmpeg and img2webp) |
| `pnpm clip <slug>` | Makes an MP4 of an animation and a draft post for X (needs ffmpeg) |
| `pnpm clip:new` | Makes clips for every animation added since the last git tag |
| `pnpm stats` | Updates the "Most copied" order from Umami (needs `.env.local`) |

</details>

<details>
<summary><b>Where things are</b></summary>

<br>

| Folder | What's in it |
| :-- | :-- |
| `src/ascii/` | The components, one file each |
| `src/animations/pieces/` | The animations, one file each |
| `src/animations/runtime/` | The canvas engine they share |
| `src/animations/templates/` | The page templates |
| `src/tools/` | The text to ASCII engine, and the page's side of Video to ASCII |
| `public/python/` | `ascii_video.py`, the Python that Video to ASCII runs in the browser |
| `src/app/` | The website's pages |
| `packages/mcp/` | An MCP server for AI tools, not on npm yet |

</details>

Built with Next.js 16 (static export), React 19, TypeScript and Tailwind CSS v4. How it all works inside is in
[docs/INTERNALS.md](docs/INTERNALS.md), and how the site gets onto Cloudflare is in [DEPLOY.md](DEPLOY.md).

## Contribute

New components and animations are welcome. One command gives you a working starting point:

```bash
pnpm new:piece tide-lines --name "Tide lines" --job "Hero backgrounds" --author your-github-handle
```

[CONTRIBUTING.md](CONTRIBUTING.md) walks you through the rest. Your handle goes on your piece's page and in the list below.

## Contributors

<table>
<tr>
<td align="center" width="50%" valign="top">
<a href="https://github.com/MdKasif0"><img src="https://github.com/MdKasif0.png?size=160" alt="" width="80"></a><br>
<b>Md Kasif Uddin</b><br>
Developer and Founder<br>
<a href="https://github.com/MdKasif0">GitHub</a> · <a href="https://x.com/md_kasif_uddin">X</a>
</td>
<td align="center" width="50%" valign="top">
<a href="https://github.com/sarthakbystander"><img src="https://github.com/sarthakbystander.png?size=160" alt="" width="80"></a><br>
<b>Sarthak Bystander</b><br>
Founding Contributor<br>
<a href="https://github.com/sarthakbystander">GitHub</a> · <a href="https://x.com/_sarthak_buddy">X</a>
</td>
</tr>
</table>

- [@MdKasif0](https://github.com/MdKasif0): the library, the engine and the site
- [@sarthakbystander](https://github.com/sarthakbystander): Aurora ribbon, Firefly swarm, Horizon grid, Koi pond,
  Magnetic field, Pagoda dusk, Pulse wave, Solar eclipse, Terrain wave and Torus knot

## Licence and privacy

The code and art are [MIT](LICENSE): use them in any project, commercial or not, with no credit needed. Keep the two-line
header in each file. The fonts (JetBrains Mono, Geist Pixel, Instrument Sans and VT323) keep their own open licence, OFL 1.1.
[Read it in plain English](https://asciiui.site/license/).

The website counts page views and a few clicks with Google Analytics, which sets two cookies. You can turn it off on the
privacy page, and it stays off if your browser asks sites not to track you.
[See exactly what is sent](https://asciiui.site/privacy/).
