// The category pages: /components/loaders/, /animations/hero-backgrounds/ and so on, one for each category and job.
// Pure data (plain Node reads it too), typed by category, so a new one can't be left out. Each page has its own words:
// never copy an answer from one to another. Say only what the files really do, and check a claim against the code first.
import type { Job } from "../animations/catalog.ts";
import type { AsciiCategory } from "../ascii/meta.ts";

export type Question = {
  q: string;
  a: string;
  /** Where to read on: the link's words, then its address. */
  more?: readonly [label: string, href: string];
};

export type CategoryPage = {
  /** Its address, under /components/ or /animations/. Never the slug of a component or a piece (check:prompts). */
  slug: string;
  /** For search results, up to 50 characters: " · AsciiUI" follows. */
  title: string;
  /** For search results, up to 160 characters. */
  description: string;
  /** The page's own first line. "ASCII" in it is drawn in yellow. */
  heading: string;
  /** The sentence under it. {n} is how many the category holds. */
  lede: string;
  questions: readonly Question[];
};

export const COMPONENT_PAGES: Record<AsciiCategory, CategoryPage> = {
  loaders: {
    slug: "loaders",
    title: "ASCII loaders and spinners for React",
    description: "Free ASCII loaders for React: a line spinner, a progress bar, wave bars, a bouncing ball and typing dots. Real text in any colour. Copy one into your site.",
    heading: "ASCII loaders.",
    lede: "{n} spinners, bars and dots for the wait, drawn in characters and running live.",
    questions: [
      { q: "What is an ASCII loader?", a: "A loading animation made of text characters instead of a picture or an icon. It is real text, so it takes the colour and size of the words around it and stays sharp on every screen." },
      { q: "How do I show real progress?", a: "Use the Block progress bar and give it a value from 0 to 100. Without a value it plays a loop, for a wait you can't measure." },
      { q: "What do screen readers hear?", a: "The label, such as Loading, which you can change. The moving characters are hidden from them, and the progress bar also reports its value." },
      { q: "I want something bigger. Where is it?", a: "Whole loading scenes, such as an hourglass or a delivery van that follows your progress, are among the animations.", more: ["Loading animations", "/animations/loaders/"] },
    ],
  },
  text: {
    slug: "text-effects",
    title: "ASCII text effects for React",
    description: "Free ASCII text effects for React: a typewriter, glitch text, a scramble reveal and a block-letter banner, all running live. Copy one prompt into your site.",
    heading: "ASCII text effects.",
    lede: "{n} ways for words to arrive: typed, scrambled, glitched, or standing in block letters.",
    questions: [
      { q: "How do I make a typewriter effect in React?", a: "Give the Typewriter one line, or a list of lines to type in turn. It can loop, and it can show the rest of the line faintly while it types." },
      { q: "Which characters can the banner draw?", a: "A to Z, 0 to 9, the space, the dash, the full stop and the exclamation mark. For any other alphabet or typeface, draw your words with the text tool.", more: ["Text to ASCII", "/tools/text-to-ascii/"] },
      { q: "What do screen readers hear?", a: "The finished words, once. The letters that type and scramble on the way are hidden from them." },
    ],
  },
  buttons: {
    slug: "buttons",
    title: "ASCII buttons for React",
    description: "Free ASCII buttons for React: bracket, boxed, loading, hold to confirm and slide to confirm, with focus, press and busy states. Copy one prompt into your site.",
    heading: "ASCII buttons.",
    lede: "{n} buttons drawn in characters, with real focus, press and busy states.",
    questions: [
      { q: "Are they real buttons?", a: "Yes. The Bracket, Boxed, Loading and Hold buttons are a button element, so forms, focus, Enter and Space work as usual. The Slide button is a slider, and the arrow keys move it too." },
      { q: "How do I stop people from deleting something by accident?", a: "Use the Hold button. Nothing happens until it has been held down, for 1.4 seconds unless you say otherwise. The Slide button asks for a slide all the way across instead." },
      { q: "Can a button show progress?", a: "The Loading button fills while it works. Give it a progress from 0 to 1, or leave that out and it fills at an estimated pace." },
    ],
  },
  cards: {
    slug: "cards",
    title: "ASCII cards and terminal windows for React",
    description: "Free ASCII cards for React: terminal windows, an install demo, pricing, receipts, tickets and the weather, drawn in box lines around your own content.",
    heading: "ASCII cards.",
    lede: "{n} terminal windows, price lists, receipts and tickets, drawn in box lines around your own words.",
    questions: [
      { q: "How do I show a terminal on my website?", a: "Use the Terminal window for lines that stay still, or the Terminal install demo to have your commands typed out one after another. Both take your own lines, prompt and title." },
      { q: "Will the box lines join up?", a: "Yes. The art is set at a line height of 1 in a monospace font, so the lines meet. If your font has no box-drawing characters, set --ascii-font to one that does, such as JetBrains Mono." },
      { q: "Can I use my own currency?", a: "Yes. The Pricing card and the Receipt write every amount for the currency and the locale you give them." },
    ],
  },
  dividers: {
    slug: "dividers",
    title: "ASCII dividers and section breaks for React",
    description: "Free ASCII dividers for React: a rolling wave and a scissors cut line between the parts of a page, with your own words set into the line. Copy one prompt.",
    heading: "ASCII dividers.",
    lede: "{n} breaks between sections that still look drawn.",
    questions: [
      { q: "What is an ASCII divider?", a: "A line between two parts of a page, made of characters instead of a plain rule. These two move: the wave rolls and the scissors travel along the cut." },
      { q: "How wide are they?", a: "As many characters as you ask for in cols. The wave starts at 72 and the cut line at 64." },
      { q: "Can I put words in the line?", a: "Yes, both take a label. The cut line says “cut here” until you change it." },
    ],
  },
  empty: {
    slug: "empty-states",
    title: "ASCII 404 pages and empty states for React",
    description: "A free ASCII 404 page and an empty inbox for React, with your own words, link and button. Copy one prompt, and a dead end still looks like part of your site.",
    heading: "ASCII empty states.",
    lede: "Something kind to show when there is nothing there: a 404 page and an empty inbox.",
    questions: [
      { q: "How do I add an ASCII 404 page in Next.js?", a: "Copy the 404 screen into your project and return it from app/not-found.tsx. Its title, message and link are props." },
      { q: "Are there animated 404 pages?", a: "Yes, among the animations: a screen that keeps losing its signal, and two small games to play while you are lost.", more: ["Interactive animations", "/animations/interactive/"] },
      { q: "Can the empty state offer something to do?", a: "Yes. Give the Empty inbox a label and an action, and it shows a button under its message." },
    ],
  },
  data: {
    slug: "charts",
    title: "ASCII charts and graphs for React",
    description: "Free ASCII charts for React: bar, line, donut, Gantt, Sankey, waterfall, treemap and sparkline, with a data table and a QR code. Real text, your own data.",
    heading: "ASCII charts.",
    lede: "{n} charts, tables and plans drawn in characters, from one line of text to a whole panel.",
    questions: [
      { q: "How do I make an ASCII bar chart in React?", a: "Pass the Bar chart a list of labels and values. The longest bar stands for your largest value, or for the max you set, and each number is printed after its bar." },
      { q: "Are they images?", a: "No. Every chart is text, with no canvas and no SVG, so it takes your page's font and colour and stays sharp at any zoom." },
      { q: "Can screen readers read them?", a: "Yes. Most charts carry the same numbers in a hidden table. The Gantt chart is a list of tasks, and each tile of the Treemap is a button that says its name and value." },
      { q: "What happens when there is no data?", a: "The chart says so. None of them makes numbers up: what you see on this page is sample data that is not part of the code you copy." },
    ],
  },
  live: {
    slug: "live-data",
    title: "Live ASCII charts and dashboards for React",
    description: "Free live ASCII charts for React: log streams, a process monitor, candles, latency, funnels and maps for dashboards, fed with your own numbers as they come in.",
    heading: "Live ASCII data.",
    lede: "{n} monitors, streams and rankings for dashboards, fed with your own numbers as they come in.",
    questions: [
      { q: "How do I stream data into them?", a: "The Log stream and the Latency spread give you a push function through a ref, so a new line or sample doesn't render your page again. The others redraw when their props change." },
      { q: "Do they fetch anything themselves?", a: "No. None of them makes a network request. You pass the numbers in, from wherever you get them." },
      { q: "Do they fit a phone?", a: "Yes. Leave the width at “auto” and each one measures its container and draws as many characters as fit." },
    ],
  },
  explain: {
    slug: "diagrams",
    title: "ASCII diagrams and flowcharts for React",
    description: "Free ASCII diagrams for React: flowcharts, job queues, release gates, caches, git history and org charts that can play step by step. Copy one into your docs.",
    heading: "ASCII diagrams.",
    lede: "{n} diagrams that walk a reader through how something works.",
    questions: [
      { q: "How do I draw a flowchart?", a: "Give the Flow map your boxes and the connections between them. It works out the columns, unless you place a box yourself, and sends packets along the lines." },
      { q: "Can I control which step is showing?", a: "Yes. The diagrams that play take a step, so you can tie them to scrolling, a slider or your own buttons. Leave it out and they run by themselves." },
      { q: "Can I use them in documentation?", a: "Yes. Each is one file with no dependencies except React, so it works in MDX as well as in a page. Screen readers get it as a table, or as a tree for the Org chart." },
    ],
  },
  lettering: {
    slug: "lettering",
    title: "ASCII lettering and big text for React",
    description: "Free ASCII lettering for React: big display titles, a split-flap board, a status ticker, a countdown and a credits roll, with your own words in them.",
    heading: "ASCII lettering.",
    lede: "{n} ways to set words large: titles, departure boards, tickers and countdowns.",
    questions: [
      { q: "How do I turn my own words into big ASCII letters?", a: "The Display title draws a headline in dots, blocks or outlines and scales it to fit the width. If you want letters to paste somewhere as text, use the text tool instead.", more: ["Text to ASCII", "/tools/text-to-ascii/"] },
      { q: "Can search engines read a drawn title?", a: "Yes. The real words are on the page too, in the heading level you choose, so search engines and screen readers get the headline and not the characters it is drawn with." },
      { q: "Which time zone does the countdown use?", a: "The one you write in its date, so everyone counts down to the same moment. Under the digits it shows that moment in the reader's own time zone." },
    ],
  },
  interface: {
    slug: "interface",
    title: "ASCII UI: tabs, menus, dialogs and more for React",
    description: "Free ASCII UI parts for React: tabs, menus, dialogs, a command palette, kanban, code blocks, calendars and chats in a terminal look, with keyboard support.",
    heading: "ASCII interfaces.",
    lede: "{n} parts for app screens: tabs, menus, dialogs, boards, code and chats, all drawn in characters.",
    questions: [
      { q: "Can I build a whole terminal-style app with these?", a: "Yes. They share four colours, --ascii-1 to --ascii-4, so parts from different files look like one design. The form controls and the live charts take the same four.", more: ["Form controls", "/components/forms/"] },
      { q: "Do they work from the keyboard?", a: "Yes. The arrow keys move through tabs, menus, trees and the command palette, and the dialog is a real dialog element: focus stays inside it and Escape closes it." },
      { q: "Can I control them from my own state?", a: "Most take a value and a change handler, such as index and onIndexChange on the tabs. Leave both out and the component keeps its own state." },
    ],
  },
  forms: {
    slug: "forms",
    title: "ASCII form inputs and controls for React",
    description: "Free ASCII form controls for React: text fields, selects, sliders, date pickers, ratings, passwords, cards and signatures, with real inputs underneath.",
    heading: "ASCII forms.",
    lede: "{n} fields, menus, sliders and pickers drawn in characters, with real inputs underneath.",
    questions: [
      { q: "Do they work in an ordinary form?", a: "Yes. Most take a name and send their value with the form, as any input does. The others, such as the Date picker and the Payment card, hand it to your own code." },
      { q: "Is anything people enter sent anywhere?", a: "No. None of them makes a network request. Files, passwords and card numbers stay on the page until your own code sends them." },
      { q: "Do autofill and password managers still work?", a: "Yes. The Password field, the Payment card and the Code input tell the browser what they hold, so it can offer a saved card, a new password or the code from a message." },
    ],
  },
};

export const ANIMATION_PAGES: Record<Job, CategoryPage> = {
  "Hero backgrounds": {
    slug: "hero-backgrounds",
    title: "Animated ASCII hero backgrounds for React",
    description: "Animated ASCII backgrounds for hero sections: koi ponds, night cities, storms, planets and matrix rain. Change the look, then copy a prompt or a script tag.",
    heading: "ASCII hero backgrounds.",
    lede: "{n} full-bleed scenes to sit behind a headline, painted in characters and always moving.",
    questions: [
      { q: "How do I use one as a website background?", a: "Give the scene a box that fills your section and put your words on top. Its prompt sets that up in your project, and on a site without React one script tag does." },
      { q: "Will my headline stay readable?", a: "Most scenes take a safeArea, the part of the picture your words cover. The characters there thin out and dim." },
      { q: "Do they slow a page down?", a: "They stop while they are off screen or the tab is hidden. On a slow device a scene drops its glow first, then draws fewer characters, to keep up." },
      { q: "Is there one with the headline and buttons already in place?", a: "Yes. The templates are whole hero sections over these scenes, with a menu, words and buttons to change.", more: ["Hero templates", "/templates/"] },
    ],
  },
  "Brand and content": {
    slug: "brand",
    title: "ASCII animations for logos, images and video",
    description: "Turn your logo, photos and video into moving ASCII art on your website, or show the time, the weather and your own numbers in it. Free, for React or HTML.",
    heading: "Your brand in ASCII.",
    lede: "{n} pieces that show what is yours: a logo, photos, a film, the time, the weather or your numbers.",
    questions: [
      { q: "Can I animate my own logo?", a: "Yes. The 3D logo takes an SVG or a PNG with transparency, or just your brand's name, and turns it into a lit solid that leans toward the cursor." },
      { q: "Are my pictures uploaded anywhere?", a: "No. ASCII image and ASCII video read your file in the visitor's browser and draw it there." },
      { q: "Can I turn a picture into ASCII without writing code?", a: "Yes, with the free tools: drop in a picture, a clip or a few words, and save the result.", more: ["ASCII tools", "/tools/"] },
    ],
  },
  "Transitions and loaders": {
    slug: "loaders",
    title: "ASCII loading animations and transitions",
    description: "ASCII loading animations that follow your real progress: a ring, an hourglass, a delivery van, and a curtain that opens on your content. Free, for any site.",
    heading: "ASCII loading animations.",
    lede: "{n} scenes for waits, reveals and page changes, driven by your real progress.",
    questions: [
      { q: "How do I show real progress?", a: "Pass a progress from 0 to 1 to the Orbit loader, the Hourglass or the Parcel run, and the scene follows it. The first two can also run by themselves over a duration you set." },
      { q: "Can one open onto my own content?", a: "Yes. The Stage curtain opens on whatever you put behind it, Scramble reveal wipes into your image, and Image dissolve moves from one picture to the next." },
      { q: "I only need a small spinner. Where is it?", a: "Among the components: spinners, bars and dots the size of a word, for a button or a line of text.", more: ["Small loaders", "/components/loaders/"] },
    ],
  },
  "Interaction and states": {
    slug: "interactive",
    title: "Interactive ASCII animations for React",
    description: "ASCII animations that answer the cursor, the keyboard and your forms: 404 games, a watchful owl, a vault door and a gift box. Free, for React or plain HTML.",
    heading: "Interactive ASCII.",
    lede: "{n} pieces that answer the cursor, the keyboard or your form, and error pages worth a pause.",
    questions: [
      { q: "Which ones suit a 404 page?", a: "Signal lost shows your code on a screen that keeps losing its picture. Jelly raid and Crane stack are small games: they play themselves until someone presses Play, and report the score to your page." },
      { q: "Which ones suit a form?", a: "Night owl follows what people type and covers its eyes at the password. Castle strength grows as a password gets stronger. Paper plane folds a message up and flies off once it is sent." },
      { q: "Can people play the games on a phone?", a: "Yes. In Jelly raid a finger steers the boat, and in Crane stack a tap drops the floor." },
    ],
  },
};

export const componentPage = (slug: string) => (Object.keys(COMPONENT_PAGES) as AsciiCategory[]).find((c) => COMPONENT_PAGES[c].slug === slug);
export const animationPage = (slug: string) => (Object.keys(ANIMATION_PAGES) as Job[]).find((j) => ANIMATION_PAGES[j].slug === slug);

/** The page of a component's category or a piece's job. */
export const componentCategoryPath = (c: AsciiCategory) => `/components/${COMPONENT_PAGES[c].slug}/`;
export const animationJobPath = (j: Job) => `/animations/${ANIMATION_PAGES[j].slug}/`;
