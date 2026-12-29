# Changelog

What changed on asciiui.site, newest first. Runtime versions are the first
line of the files the copy prompt carries.

## 2026-12-29 — A page for every category

- Every category has a page of its own, such as `/components/loaders/`, `/components/charts/`, `/components/forms/` and `/animations/hero-backgrounds/`.
  Each shows everything in it and answers the questions people ask first.
- Pages open faster, on phones most of all. The home page is half the download it was, and the Components page answers in half the time.
- Links to the site have a new picture in chats and posts: its name in the dark disc of **Dune eclipse**, drawn by the site's own engine.
- The footer lists the categories people look for most, and the three tools.
- **Weather card**, **Line chart**, **Display title**, **Receipt**, **Drop zone**, **Hold button**, **Range slider**, **Text field** and
  **Toggle switch** redraw without counting as the page jumping, which Google measures. If you use one, copy it again.
- **Audio player** fetches nothing until someone presses Play, if you give it the tune's length and peaks.
- **404 screen** has an `as` prop, for when its title isn't the page's main heading.

## 2026-12-29 — Video to ASCII

- A new tool: **Video to ASCII**. Drop in a clip of up to a minute and it plays in characters, in six looks: Sharp, Classic, Blocks, Braille, Outline and Digital.
- It is real Python, with NumPy, running in your browser. Your video is never uploaded.
- Save the result as a video, a picture, plain text, or a web page: one small file that plays by itself.
- The Python file is yours to download. It plays videos in colour in a terminal, and writes the same web page.
- Headings across the site are set in Geist Pixel, a pixel typeface with softer, wider letters.
- The Tools page is redrawn: every tool works right there, at full size, with a table of what you can take from each.
- The site is now hosted on Cloudflare, and the Privacy page says so.

## 2026-12-28 — The latest release, first

- Templates, Components and Animations each open with a **New** section: the latest release in one place, before everything else. It stays for
  14 days, and steps aside when you search or filter.
- The nineteen new heroes are there on Templates, no longer at the end of one long list.
- The home page opens inside the new heroes, filling the whole screen, header included. The headline stays put in the middle while the scene behind it
  breaks into characters and becomes the next one: **Pond hero**, **Valley hero**, **Shield hero**, **River hero** and **Park hero**. Pick one below it, and take it from there.
- The header lists Templates first, then Animations, Components and Tools. The home page's main button now opens Templates. The large buttons across the site are redrawn: plain words, no square brackets.
- Further down the home page, **Glow hero** and **Alpine hero** are the two whole heroes to try.
- "ASCII that moves" on the home page now fills the screen, like the top of the page: **Orbit Earth** turns under the headline, with apps riding round it.
- "Pick one. Copy. Paste." is one large picture now: pick from eight new scenes, such as **Quiet coast** or **Grumpy pup**, and watch it go
  from its own source code to the running animation.
- "What you copy is what ships" has a turntable: **Record player** spins from edge to edge, beside the real prompt that draws it.
- "Selected components" on the home page is a wall you can use: **Seat map**, **Weather card**, **Audio player**, **Colour picker** and more, large and in colour.
- "Find it by category" shows a large live component for every category, on phones too.
- The home page ends in **Tokyo fireworks**, over the whole screen. Press the sky to send one up.
- A new footer: the four libraries with their counts, large, above the name in dots.
- The Templates, Animations and Components pages are redrawn, and open alike: eight of each to switch between by their pictures, one running
  large. Templates has filters by theme, and small cards that come alive when you point at them. All three have simpler filters and
  larger section names.
- A new logo: a terminal prompt drawn in pixels, in the header, the browser tab and on a phone's home screen.
- Search is a wide panel now: filter by templates, animations, components, tools or pages, and see each result in a picture before you open it.
- Install, Changelog, Showcase, About, Custom work, Pro, Licence and Privacy are redrawn to match, each with a scene of its own: a curtain
  opens on the free place in the showcase, and on Privacy an owl covers its eyes at the password.
- Each of the new heroes has a name of its own in place of "Acme", such as Ringvale, Corvane Capital and Shorelark, and so do the customers in
  their logo rows. All of them are invented: change one prop and it is yours.
- Templates show at once. Each card on the Templates page was a whole live page, and now it is a picture of one; live previews show the same
  picture until their scene has drawn.
- Every page is lighter by about 400 KB: the search menu was loading the code of all the animations just to list their names.

## 2026-12-28 — Nineteen new heroes, each over a painted scene

- Nineteen more templates, which makes forty-one. Each is a whole hero section with a new animated scene behind it, painted in thousands
  of coloured characters, with its own type, navigation, phone layout and Copy prompt.
- Landscapes: **Valley hero** for a friendly app, **Alpine hero** in three calm lines, **Grove hero** beside a mirrored lake, **Park hero**
  for something bright and public, **River hero** for slow travel, **Coast hero** with a search bar for a trip, and **Writer hero**, where one
  autumn tree has the hill to itself.
- For AI and technology: **Mind hero** around a glass brain, **Fibre hero** beside glass fibres with four lights to switch between,
  **Eclipse hero** inside a dark planet, **Orbit hero** with apps circling the Earth at night, and **Shield hero** over a dome that stops what
  hits it.
- For brands and shops: **Ramen hero** serves six bowls, and the broth, the words and the price change with each. **Track hero** has a wind
  dial and three finishes for its bike. **Glow hero** lights a room in six moods. **Spectrum hero** has a light and a dark mode. **Pond hero**
  carries a giant wordmark, **Capital hero** sets its words inside a marble arch, and **Pup hero** has a slider for how grumpy it looks.
- The scenes are animations of their own too, all hero backgrounds with room for a headline: **Misty valley**, **Marble arch**,
  **Quiet coast**, **Shield dome**, **Alpine meadow**, **Island grove**, **City park**, **Light fibres**, **Glass mind**, **Lily pond**,
  **Track bike**, **River cabin**, **Grumpy pup**, **Ramen bowl**, **Glass tiles**, **Lone tree**, **Dune eclipse**, **Orbit Earth** and
  **Pendant lamp**.
- New in the runtime: `asciiui-paint v1.0.0` turns a scene painted with ordinary canvas calls into characters, and `asciiui-core v1.3.0`
  can lay a soft wash of colour under them (`wash`, 0 to 1). Every animation you already have draws the same frames as before.
- Each template preview now loads only its own code.
- Fixed: on the first twenty-two templates the words covered the scene, so a mouse could not press its Pause button or play with the scene.
  Now both work. On **Trail hero**, **Agency hero** and **Cinema hero** the button also moved clear of what it sat on.

## 2026-12-28 — Ten animations for the parts every site has

- For what people do on your site: **Instant photo** is an upload that develops the visitor's own picture. **Good dog** asks for a rating,
  and takes the answer to heart. **Cookie bites** is a cookie notice where every yes takes a bite. **Streak garden** keeps a week of habits
  as pots on a window sill, where a missed day is something coming up, not a broken chain.
- For what you want to tell them: **Marble run** rolls a marble through your steps. **Pool race** swims your benchmark at its true speed.
  **Slide projector** shows kind words, or your work, one slide at a time. **Bookshelf** makes a page of links worth browsing.
- For the moments around it: **Nixie countdown** counts down to a launch, or to a time that comes round every day, in glowing glass tubes.
  **Plug and socket** notices when your visitor goes offline, and when they are back.
- Fixed: with an animation paused, or for a visitor who asks for less motion, a changed setting showed only at the next change. Now it
  shows at once, and a page that fades from dark to light gets dark ink. The runtime is now `asciiui-core v1.2.3`,
  `asciiui-stage v1.1.2` and `asciiui-media v1.2.1`; every other frame is the same as before.
- Fixed: a stopped, see-through animation kept its old ink when a site switched between light and dark at once, with no fade. Now it
  follows, whether the switch is a class, an attribute, a style or the system's own setting.
- Fixed: a stopped video in ASCII video, or in Image to ASCII, moved on by half a second with every changed setting. Now it stays on its
  frame, and Play goes on from there.
- Fixed: stopped the same way, Summit trail, Heartbeat line, Signal lost and Reaction-diffusion kept their old picture when a number or the
  pattern changed, and Wordmark assemble, paused, never came together. In Little town, the light under the pin now follows the pin's colour.
- Fixed: on an animation's page, the White and Checkerboard stages no longer show the poster through the animation, and a still animation
  gets dark ink there. A setting the page had switched on by itself, such as "Spin by itself" on Prize wheel, can be switched off.

## 2026-12-27 — Ten animations people can use

- To press: **Prize wheel** gives each prize a slice as wide as its chance, and can land on the one your server picked. **Gift box** opens
  on a code to copy. **Birthday cake** has candles in your number, to blow out. **Desk lamp** is a light switch with a cord, for a dark mode.
  **Paper shredder** deletes a file, and leaves a few seconds to undo it.
- That show something true: **Daylight map** draws the line between day and night over your offices, with the time in each. **Moon tonight**
  has the real phase for any date. **Data skyline** builds your numbers as a street of towers.
- For a page that is getting ready: **Stage curtain** opens on whatever you put behind it. **Speed dial** is a gauge for any number that
  moves.
- Fixed: on a computer too slow for full detail, dots, tiles and bricks left a blank margin at the sides, and labels slid off the art. The
  engine is now `asciiui-core v1.2.1`; every full-detail frame is the same as before.
- Fixed: the preset pictures on an animation's page no longer put a button inside a button.

## 2026-12-27 — A hundred components

- Ten more, which makes a hundred. Three for forms: **Schedule builder** writes a cron schedule, says it in words and shows the week it
  will run in. **Filter builder** holds conditions together with brackets, and comes with the function that does the filtering.
  **Poll** counts votes in tally strokes, with your own in colour.
- **Slide button** asks for a slide before it pays, sends or deletes, and says why if that fails.
- Four for app screens. **Event calendar** runs long events through their days, and turns to dots on a phone. **Page ruler** is pagination
  as a tape measure, with real links. **Compare slider** puts a before over an after, and never cuts a letter in half. **Avatar group**
  draws a small creature from each name, and their eyes follow the pointer.
- **Slope chart** shows who rose and who fell, by number or by rank. **Org chart** shows who answers to whom, folds, and becomes an
  outline on a phone.
- A cleaner header: plain links, a proper search box and GitHub as an icon. About is in the footer, and the home page opens straight on
  its headline.
- Fixed: Copy as text now includes what a dropdown is set to.

## 2026-12-22 — Ten more, for forms, waiting and the places people visit

- Beside a form: **Night owl** follows the typing and covers its eyes at the password. **Castle strength** builds a castle as a
  password gets stronger. **Bank card** fills in as a card is typed and turns over for the code. **Paper plane** folds the
  message once it is sent, and flies off when it arrives.
- When something takes a while: **Waiting line** shows your visitor's place in a queue. **Service rack** is a status page with a
  robot that goes to the service in trouble.
- For a page about something real: **Little town** drops a pin on your door, with your address and a directions link. **Record
  player** plays your track, with the needle where the music has got to. **Window seat** is the view from the plane, at the hour
  of the trip. **Balance scale** weighs two numbers against each other.

## 2026-12-22 — Ten animations that do a job

- Run by your own data: **Weather scene** has the weather, hour and temperature you give it. **Open sign** reads your opening
  hours and turns over at the minute you open or close. **Parcel run** drives an order to the door. **Goal flask** fills to your
  number, by volume. **Summit trail** puts your steps on a mountain path, with a climber at the one you are on.
- For a moment in your app: **Status coin** spins while you wait, then lands on a tick or a cross. **Voice orb** shows an
  assistant listening, thinking and speaking. **Vault door** opens when someone signs in.
- For the top of a page: **Autumn leaves**, a great tree that also comes in spring blossom and summer green, with a safe area
  for your headline.
- For 404s and coming soon pages: **Crane stack**, a one-button building game for keyboard, mouse or touch.

## 2026-12-22 — Ten more components, for sign-ups, checkouts and money

- Four form controls. **Colour picker** shows every colour a screen can make at a hue, marks where text stops being readable, and moves
  a faint colour to the nearest one that reads. **Availability grid** is a week of opening hours to paint. **Password field** cuts a
  key as you type and says the one thing to fix. **Payment card** is a card you type on, with a pattern drawn from its number.
- Two for app screens. **JSON viewer** folds, searches, and copies the path of any row. **Callout tip** marks up a word with a ring, a
  line and a note, and stays on the page.
- **Weather card** has a sky that rains, snows and flashes, and the days ahead on one shared scale.
- Three charts. **Waterfall chart** shows how one number became another, and lies on its side on a phone. **Sankey chart** draws where
  something comes from and where it ends up. **Treemap** shows what takes up the room, and goes inside.
- Fixed: menus and dialogs that open over a pure black page now have a black background too, not dark grey.

## 2026-12-22 — Ten more components, to sign, plan and book with

- Four form controls. **Signature pad** draws your hand in characters, thinner as the pen speeds up, and gives you an SVG; a name
  can be typed instead. **Seat map** draws a room from a few lines of letters and adds up what you choose. **Star rating** takes
  whole or half stars, or shows a score with the spread behind it. **Tag input** finishes your words, splits pasted lists and lets a
  removed tag crumble.
- Four for app screens. **Kanban board** makes room as you drag a card, works from the keyboard too, and says when a column is full.
  **Action menu** has shortcuts, ticks and menus inside menus, asks twice before anything final, and also opens on a right click.
  **Code block** has file tabs, lit lines with notes, diffs, and copies only the code. **Meeting planner** runs one cursor through
  every time zone and shows when everyone is at work.
- Two charts. **Gantt chart** draws what waits for what and works out who is behind. **Cohort grid** shows how many people came back,
  week by week, against the average.
- Copy as text now handles drawings finer than a character, such as the signature and the stars.

## 2026-12-21 — Every prop on the page, and old addresses that redirect

- Every component and animation page now lists its props: what each one does, its type and its default, read from the source file.
- Template pages link to three more templates, and their long prompt opens in full when you ask. Copy still takes all of it.
- Old addresses (`/components/matrix-rain/`, `/convert/` and so on) now redirect at the server.
- Search engines get the page, not its copies: the `.md` files, the registry and the feed ask not to be listed. They work as before.

## 2026-12-20 — Ten more components, for forms, dialogs and data

- Four more form controls. **Text field** lifts its label into the border, runs a heavy line round itself when you type, and
  has errors, a counter and a password mode. **Select menu** folds its list out of its own frame. **Range slider** has one or
  two handles, under a chart of what is in range. **Toggle switch** rolls a ball across a rippling track.
- **Tabs** slides a heavy bar under the open one. **Modal dialog** opens from a single line, keeps the keyboard inside and
  closes with Escape. **Audio player** draws the sound itself, and you can press anywhere on it to seek.
- **Data table** sorts, filters, ticks and turns pages. **Donut chart** shows how a total splits up, and reads out the part you
  point at. **Receipt** prints an order line by line and adds it up to the cent.
- Copy as text now copies these exactly as they look, and leaves out hidden panels.

## 2026-12-20 — Ten new components, and form controls

- A new category, [Form controls](/components/?c=forms), with three to start: **Code input** for one-time codes, with paste and
  autofill; **Date picker**, which draws one line round the days you pick; and **Drop zone** for uploads, with a bar per file.
- **Command palette** is a ⌘K menu with search and full keyboard control. **Chat thread** shows an AI assistant's steps and
  types its answer as it streams. **Accordion** unfolds answers line by line.
- **Pricing card** rolls its price in big digits as you switch plans. **Hold button** fills its frame while you hold it, for
  things you can't undo.
- **Line chart** draws up to four lines, with a crosshair you can move from the keyboard. **QR code** makes a real, scannable
  code in the page, and sends nothing anywhere.

## 2026-12-20 — Ten new animations

- For the top of a page: **Storm front** (rain over open fields, and lightning where you click), **Tokyo fireworks** (shells over
  a bay, a lattice tower and lantern boats) and **Circuit trace** (a chip with your label and signals running along its
  traces). All three take a safe area, so your headline stays readable.
- That show something real: **Pendulum clock** tells the time in any time zone, **Hourglass** runs from your own progress or a
  countdown, and **Heartbeat line** beats at the rate you give it, with steady, uneven and stopped states.
- For a season: **First snow** settles on the letters of your own words.
- For empty pages, 404s and waiting: **Web weaver** spins a web around your message, **Yarn cat** plays with a ball that follows
  the pointer, and **Jelly raid** is a small game for keyboard, mouse or touch that plays itself until someone presses Play.

## 2026-12-19 — Google Analytics, with an off switch

- The site now counts page views and copies with Google Analytics, which sets two cookies. [Privacy](/privacy/) lists
  everything that is sent and has a switch to turn it off. It stays off if your browser asks sites not to track you.
- What you search for now sits after the # in a library's address, so it never leaves your browser. Older links still work.

## 2026-12-19 — A new logo and share image

- AsciiUI has a new logo: a pixel A in yellow brackets, inside a dashed box. It's in the header beside the name, in the
  browser tab and on phone home screens.
- Links to asciiui.site now show the name over a sunset drawn in characters, in place of the old block lettering.

## 2026-12-19 — Pick one, copy, paste

- The home page now shows how AsciiUI works with real animations: press one of nine, see it drawn in its own source code,
  and watch it run.

## 2026-12-19 — About

- New page, [About](/about/), with the people behind AsciiUI, what they do and where to find them. Point at a
  portrait to see it drawn in characters. It is in the header too.

## 2026-12-19 — Tools

- New section, [Tools](/tools/), for making ASCII art from your own material. Everything runs in your browser and
  nothing is uploaded.
- Text to ASCII draws what you type in 50 styles at once, next to each other: letters from keyboard characters, blocks,
  box lines, shadows, dots and braille, seven real typefaces for any language, and binary, hex and Morse. The 39 ASCII
  fonts are original. Set the spacing, width, alignment, a frame and one colour or a blend.
- Copy it as plain text, Markdown, five kinds of code comment, JavaScript, Python, shell, HTML or a React component, or
  save it as TXT, PNG, SVG, HTML or a coloured terminal file.
- The Tools page shows both at work: drag a line across a picture to turn it into characters, or type a word and pick a font.
- The image and video converter moved here from `/convert/`, which now sends you on. It works as it did.
- On phones the header's links are behind a Menu button, with full-size rows in place of tiny text.

## 2026-12-19 — New pages for install, changelog, showcase, custom work, Pro and licence

- Install covers all three ways in, side by side: the prompt, the shadcn command and the script tag, each with the same
  animation running next to it. The Webflow, Framer and WordPress steps follow, then every setting.
- This changelog is grouped by day, shows the animations each release brought, links their names and folds long lists.
- Custom work draws your brand name in 3D as you type it. The name stays in the page and is never sent.
- Showcase explains how to get listed, Pro sets what is free today beside what is planned, and Licence gives the answer
  first and the full text last.
- Fixed: the header no longer makes pages scroll sideways on tablets and the smallest phones, and headings no longer
  squeeze "fi" and "fl" into one letter.

## 2026-12-19 — A simpler home page

- The large framed logo is gone from the home page's hero. The headline takes its place, larger and centred beside
  the Live Preview; the logo stays in the header and the footer.
- Whole heroes come first, in a section of their own. Dusk hero is a before and after: drag the line between the picture and its
  ASCII version, and switch between ten styles. Standout hero and Ride hero come alive when you point at them.
- The animations section after that is pared back to one line, one button and Medusa swimming on the bare page, with no
  window around it. The four tiles and the second button are gone, and the tools are a single quiet row.
- Everything below that is rebuilt around one idea per screen. How it works is three words, "Pick one. Copy. Paste.",
  set like a poster. In the prompt section, Network globe turns inside its own prompt, whose words wrap around it. Six
  selected components share a grid with the first one large. The index is a list of every category, and pointing at one
  shows a component from it running beside the list. The page ends on Cabin sunset, edge to edge, and a single button.
- Orbiting box is redrawn. It was a wireframe whose edges broke into loose dashes; it is now a solid cube under one
  light, with closed edges, shaded faces and a small moon that leaves a trail. The props are the same.
- Fixed: with reduced motion on, the Play buttons on the home page and the Animations page now start the animation.
- The footer is quieter: plain link columns and one line of small print above the halftone logo.

## 2026-12-19 — Cabin sunset

- A new hero background, Cabin sunset: mountains, pines and a log cabin drawn in pale line glyphs, with a striped
  gold sun setting into the valley between the peaks. Clouds of dots drift, smoke curls from the chimney, the
  windows flicker with firelight, a few birds cross the sun and its reflection shimmers on the lake. Your pointer
  sends ripples across the water and the smoke leans towards it. Props for the clouds, the smoke, the birds and the
  sun's colour; it loops every 24 seconds.

## 2026-12-19 — Rounded corners everywhere

- Every box on the site has rounded corners now, from one scale: 8px buttons, inputs and filter chips, 12px code
  blocks and small panels, 16px cards, windows and dialogs, 24px for the large framed sections, and pill-shaped
  tags. The component and animation cards each have their own rounded border, with a gap between them, and a
  window inside a card steps down one size so the curves stay concentric. Switches made of joined buttons
  (Black / White / Checkerboard, npm / pnpm) round only their outer ends. The components and pieces you copy are
  unchanged.
- The block-letter masthead on the home page and in the footer is the new logo now, in the same dashed frame and
  corner marks.
- The home page's Live Preview shows Meadow hero, Firefly field, Galleon hero, Ink hero and Job queue: three
  templates running in the window, the animation and the component, each with its own line and a link to its page.
- A new footer: the brand line and three link columns over a hairline with the colophon and Back to top, then the
  logo printed in halftone dots across the full width, cropped by the bottom edge. The yellow prompt and i's stay
  yellow; move across it and the dots part around the pointer and warm to yellow, click and a ring runs through
  them. It is still under reduced motion and draws nothing while nothing moves.
- A new Privacy page: the answer up front in four facts (no cookies, no accounts, the 8 kinds of click counted, six
  months kept), an On this page index, the events in a proper table, what is never collected as its own cards, a
  last-updated date and a way to ask on GitHub. It now says the site is hosted on Netlify, which it is; it said
  Cloudflare before.

## 2026-12-19 — A favicon from the new logo

- The favicon is the new logo's A: off-white on black, with the yellow prompt and the cursor cut through it, drawn a
  little bolder so it still reads at 16 px.

## 2026-12-19 — Template previews show on the live site

- The template previews were blank on asciiui.site: every page was sent with `X-Frame-Options: DENY`, which also
  stopped the site from showing its own template pages in a frame. Pages may now be framed by AsciiUI itself
  (`frame-ancestors 'self'`, `X-Frame-Options: SAMEORIGIN`) and still by no other site.

## 2026-12-18 — Templates, with twenty-two heroes

- **Templates.** A new section for whole parts of a page over an animated ASCII scene. Each one
  has a live preview at desktop and phone size, a Copy prompt that carries every file, and a zip
  download with the same files, a README and the licence. The first is **Meadow hero**: a landing
  hero for a friendly AI product, with navigation, a release badge, a serif headline with an
  underlined accent word, a call to action and two corner notes.
- **Meadow wall** (hero backgrounds), the scene behind it: three furry friends peek over a sunlit
  stone wall in fine, colourful glyphs on cream paper. They blink and follow your pointer, a cat
  looks out of a hole, and leaves, vines and grass sway while pollen drifts.
- **Lakeside hero**, a calm wellness hero with pill navigation and an italic serif accent, over
  **Panda lake** (hero backgrounds): a panda in a straw hat fishes from a wooden boat with a rabbit
  friend on a misty lake. The boat bobs, the water mirrors the hills, the float sends out rings,
  lotus flowers sway and blossom petals drift.
- **Galleon hero**, a bold game studio hero with a huge rounded headline and a glowing call to
  action, over **Galleon cove** (hero backgrounds): a tall ship with lit windows rides a sunset sea,
  seen from a cave with waterfalls, drifting mist, swaying vines, glowing mushrooms, a gull and
  fireflies that gather round your pointer.
- **Branch hero**, a warm natural-product hero, over **Bloom branch**: a little white cabinet with
  a wooden door sits on a mossy, flowering branch while leaves sway, sun rays shimmer, dust drifts
  towards your pointer and a butterfly loops around.
- **Dusk hero**, a dreamy centred hero, over **Lantern isle**: a ruined arch and a lantern tree on a
  small island at dusk, with stars, a crescent moon, lantern light trembling on the water, a rocking
  boat and fireflies.
- **Trail hero**, an outdoors hero with a slide counter, over **Redwood trail**: a hiker walks a
  sunlit trail between giant redwoods as shafts of light and glittering dust follow your pointer.
- **Podium hero**, a playful product hero, over **Snack podium**: seven snack bars in bright
  wrappers float over a podium, catch a sweeping gloss and rise when your pointer comes near.
- **Agency hero**, a creative studio hero with a centred three-line headline, over **Reaching hands**:
  a plated robot hand and a human hand reach for each other under an orbit ring while sparks jump
  the gap, and both lean in when your pointer comes between them.
- **Studio hero**, a 3D tool hero with frosted feature cards, over **Glass torus**: a glass ring with
  an orange glow inside turns over silk waves on peach and leans towards your pointer.
- **Market hero**, an art marketplace hero with stats and currencies, over **Lotus camera**: a girl
  in a pink sun hat takes photos on a lotus pond, with a bee, a butterfly, a cat and a bunny.
- **Ride hero**, an e-bike launch hero with spec cards, over **Studio bike**: an e-bike with a
  lime-lit battery turns its wheels on a wet studio floor under a glowing arc.
- **Motion hero**, a performance car hero, over **Neon coupe**: a silver coupe on a wet floor ringed
  by running lime light trails, with smoke at the edges.
- **Launch hero**, a product launch hero with stats and feature cards, over **Rocket launch**: a
  green and gold rocket lifts off inside a gold orbit, its smoke lit by the fire.
- **Fizz hero**, a drinks brand hero, over **Soda splash**: four fruit soda cans on royal blue with
  flying ice and fruit, rising bubbles, and a can that lifts towards your pointer.
- **Series hero**, an editorial hero with a huge headline, over **Tuna wave**: a print of great fish
  passing an orange sun, eyes following your pointer, with curling waves and a startled girl.
- **Editor hero**, a creative tool hero with feature pills, over **Balloon canopy**: a striped hot air
  balloon drifts over a forest seen from above while mist flows between the trees.
- **Ink hero**, an independent studio hero with a band of services, over **Ink cloud**: an engraved
  cloud of turning ink swirls, an orange sun, birds, mountains, pines and a shaggy figure.
- **Kitchen hero**, a restaurant hero, over **Smash burger**: a sesame cheeseburger with dripping
  cheese steams on a wooden board in warm shafts of light.
- **Flock hero**, an art studio hero on cream paper with an italic serif headline, over **Sheep hill**: a
  painter in a striped jumper at an easel on a round green hill full of grazing sheep, under an oak.
- **Koi hero**, a Japanese art hero with a red italic accent word, over **Koi sun**: two red and white koi
  with long fins circle a painted red sun, with pink mist, a maple branch, petals and rings on the water.
- **Cinema hero**, a film hero with a synopsis and previous and next titles, over **Lantern bridge**: a
  traveller in a teal coat and a yellow scarf at a red bridge rail at dusk, looking at a lit inn on a hill.
- **Standout hero**, a portfolio hero with a brush-script headline, over **Tentacle field**: three red
  tentacles rise and curl out of a misty meadow at golden dawn, among pines fading into fog.
- Template cards hold one still frame; only the featured preview and detail pages run live.
- A new logo in the header: heavy letters with a prompt and a blinking cursor in the A, code braces
  in the c, yellow dots on the i's and a selection box in the U.
- The header has a Templates link; on phones its links are a little smaller and Search is an icon,
  so the bar stays on one line.

## 2026-12-18 — Yellow on every page

- Every page title has one yellow word, and section numbers are yellow: Changelog, Install, MCP,
  Pro, Privacy, Licence, Showcase, Custom and the converter.
- Copy prompt is the yellow button on every component and animation page.
- The 404's label is yellow.

## 2026-12-18 — Yellow, and a new library front

- **Colour.** Yellow is now the site's accent: primary buttons, the current page in the
  header, selected filters and tabs, and the block cursors.
- **Components and Animations.** Both pages open with a larger heading, bracketed buttons,
  a framed facts box and the featured piece in a window with a title bar. The Components
  page has a setting sun drawn in text beside its title.
- **Home.** Yellow carries through every section: the section numbers, one word in each heading,
  the first dot of each window, the fact icons, the Index numbers and the footer's markers.
- **Animations.** The featured piece has its own play bar: a clock, a yellow scrubber over the
  first 30 seconds and Pause. Search and filters are rounded and bracketed, on both libraries.

## 2026-12-18 — Start here and selected components

- **Home.** The closing section is a framed panel: "Pick one. Copy. Paste." in large type, a
  button to browse and one that copies a sample prompt, three small windows for the steps,
  Aurora range running live, and a facts strip with the real counts.
- **Selected components.** Hand-picked live cards in rounded frames, with filters for loaders,
  text effects, buttons, cards and interface, each showing its strongest pieces first.

## 2026-12-18 — The prompt, the index and the footer

- **Home.** "The prompt" section now shows the real Wave bars prompt in a window, wrapped
  and numbered, beside the component in a second window, with a facts strip for its file,
  size, dependencies and the byte-for-byte check.
- **Index.** Each category is a rounded row with its own drawn sign, its first components
  and its count, under a ridge drawing; Everything closes the list.
- **Footer.** Mono, in four bracketed columns with the colophon in a dashed box, the masthead
  in corner marks, and a bottom bar.

## 2026-12-18 — A terminal front page

- **Home.** A new hero: the masthead in a dashed frame, a prompt-style headline, and a
  live preview window that runs a real component from each of five categories, with a
  menu to switch between them. A facts row underneath gives the counts.
- **Animations on the home page.** Medusa now runs in a window with its own clock and
  Pause button, beside four ways in (loaders, backgrounds, components, animations, each
  with its real count) and a card for the image to ASCII converter.
- **How it works.** Three cards with a drawn window each (the library, the copied prompt,
  your AI tool adding the file) and arrows between them, then a facts strip.
- **Header.** Mono, with bracketed links and a `>` prompt before the wordmark.
- **Headings.** Page titles and section headings are set in VT323, a pixel terminal face,
  self-hosted like the other fonts. Body text, labels and card names stay in Instrument
  Sans. Nothing you copy or install changes.

## 2026-12-18 — A finer finish

- **Components.** 21 of the 25 basic components lose their heavy ░▒▓ fills for hairlines
  and space: a dotted track on the bar chart, ■ tiles in the contribution graph, a
  status-page strip in uptime bars, joined strokes in the orbiting box and line spinner,
  a quiet bracket button that fills in on hover, an empty tray in empty inbox. Props are
  unchanged.
- **Animations.** Terrain wave, Horizon grid, Aurora ribbon, Solar eclipse, Pulse wave,
  Torus knot and Flashlight draw in Braille under their own preset, so the form reads
  instead of a wall of letters. Every other preset and style still applies.
- **Posters.** Orbit loader, Scramble reveal and Text effects show their effect at work
  instead of an empty frame. Text effects takes `seek` with `paused` for a still. Six
  pieces get the social card their page already pointed to.

## 2026-12-17 — Brand, transitions and scroll

- **Ignite title.** Your headline, cut from your site's own font, catches fire from the
  base of its letters, burns for about two seconds, then settles to embers glowing along
  its outlines. Replays on hover or focus, loops, or burns once. The real text stays in
  the page. `text`, `replay`, `font`, `weight`.
- **Image dissolve.** A gallery of your own images, each changing to the next through an
  ordered-dither sweep that runs left, up or out from the pointer. Captions fade with the
  change, arrow keys and swipes move between images, and an image that can't be read
  says why. `images`, `holdSeconds`, `direction`, `crop`.
- **Scroll morph.** Two to four stages, words or images, in a tall section the stage sticks
  in. Between stages the glyphs scramble, then resolve from the centre out, tied to the
  scroll, so scrolling back runs it in reverse. Captions, a progress row and
  `onStageChange`. `stages`, `progressSource`, `scrollLength`, `ink`.
- **Fluid hero** gains `fade` (how fast the trail cools), `viscosity`, `autopilot` (a pen
  that draws slow loops while no one is touching it) and `safeArea` (ink fades faster
  there). Its defaults look as before, plus the pen.

## 2026-12-17 — Cosmos and motion lab

- **Ringed planet.** A banded giant hangs right of centre against still stars. Its cloud
  bands drift at their own speeds by latitude, the planet throws its shadow across the
  rings and the rings shade the planet, and a small moon passes in front and behind.
  Labels read its rotation and ring radius. `lightAngle`, `tilt`, `bands` ("amber", "ice"
  or "rose"), `callouts`, `safeArea`.
- **Accretion disk.** A black hole with a thin photon ring and a hot disc drawn twice, its
  far side bent up over the top. The side turning towards you burns brighter and bluer,
  streaks race faster near the centre, and stars near the edge smear into arcs. `tilt`,
  `spin`, `temperature`, `safeArea`.
- **Reaction-diffusion.** Coral, spots, mazes or worms grow out of the letters of your text
  and never repeat; the pointer paints more chemical. `text`, `pattern`, `reset`.
- **Interference lab** (was Ripple field, same address). Two to five sources send out
  waves and the frame draws their sum. Drag a source, click to add one, double-click to
  remove it; labels read the wavelength and the phase difference. New props `sources`,
  `wavelength`, `damping`, `callouts` and `safeArea`; `drops`, `spacing`, `follow` and
  `fade` are gone.
- No runtime change.

## 2026-12-17 — Living things

- **Murmuration.** Up to 1,500 starlings flock at dusk, each one a small stroke drawn at its
  heading. Every cycle they gather into your word, hold it for two and a half seconds, and
  scatter. Your pointer is a hawk they flee. `text`, `cycleSeconds`, `count`, `trigger`
  ("auto", "hover" or "scroll"), `onFormed`.
- **Deep whale.** A whale bigger than the frame crosses through shafts of light, plankton at
  three depths parting around it, with labels for its depth in metres and its speed in
  knots. `callouts`, `depthStart`, `scheme` ("abyss" or "teal").
- **Koi pond, rebuilt.** Three to five koi now glide on their own paths under lily pads and
  petals, over caustics, and come to a resting pointer; clicks and falling petals drop
  ripples that bend the light. New props `fish`, `colors`, `ripples` and `safeArea` replace
  `swimSpeed`, `scale`, `pattern`, `markingColor` and `waterColor`.
- **Firefly field** (was Firefly swarm, same address). Fireflies glow on their own rhythms
  over swaying grass at dusk, and now and then a few fall into step. Your pointer is a
  lantern. New props `wind` and `sync`; `trail`, `glowColor` and `accentColor` are gone.
- No runtime change.

## 2026-12-17 — Weather and elements

- **Campfire.** Flames rise from a heat field that cools as it climbs, embers drift up and
  wink out, sparks pop now and then, and the firelight breathes across the logs and the
  ground. Point near it to fan the flames. `intensity`, `embers`, `smoke`.
- **Rain on glass.** Drops swell, merge and slide down in fits and starts, and each one
  holds a small upside-down picture of the blurred city behind. `rainRate`, `scheme`
  ("city", "neon" or "dusk"), `lightning`.
- **Cloudscape.** Three rows of cloud drift at their own pace, lit from the sun's side,
  with rays where the sun gets through; the upper middle stays calm for a headline.
  `timeOfDay` runs from dawn through noon to dusk.
- **Growing tree.** A tree grows from a seed by space colonisation, its branches as thick
  as what they carry, and leafs out at the end: blossom in spring, turning and falling
  leaves in autumn. It grows with the page's scroll or on a loop. `progressSource`,
  `season`, `seed`.
- Every piece here takes `safeArea`. No runtime change.

## 2026-12-17 — Four hero landscapes

- **Aurora range.** Northern lights fold over four ridges of mountains, lit from
  above, and a still lake mirrors them. `aurora`, `scheme` ("aurora" or "dawn"), `lake`.
- **Lighthouse coast.** A beam turns every 8 seconds and shows only where it meets
  mist and wave crests; a ship's light crosses the horizon once a loop. `beamSeconds`, `mist`.
- **Night city.** Three layers of skyline, windows on their own schedule, your words in
  flickering neon boxes, rain and a wet street that smears every light. `signs`, `rain`, `density`.
- **Desert highway.** A road through the dunes to a low sun, its centre line rushing
  towards you, from noon through dusk to night. `timeOfDay`, or `followScroll` to let the
  page's scroll set it; `tailLights`.
- All four take `safeArea` (in % of the stage): glyphs there thin out and dim, so a
  headline over them stays readable. All four loop seamlessly; piece meta now says how
  long (`loopSeconds`) and at what frame rate (`fps`). No runtime change.

## 2026-12-17 — Interface

- **A new Interface category**: five keyboard-first parts for docs, onboarding and app screens,
  each a real control or list underneath for screen readers.
  - **File tree**: a project's structure with `├──` `└──` branch lines and folders ending in `/`.
    Folders open and close by click, Enter and the arrow keys (a `tree` with `aria-expanded`), and
    a folder's rows draw in from the top over 150 ms. Notes sit in a dim column on the right, or
    under their names when that column won't fit; `highlight` marks a path from the root down.
  - **Diff view**: a line diff computed in the file (longest common subsequence, no packages), with
    old and new line numbers, `−` and `+` lines, changed words inverted, long unchanged runs
    folded, unified or split, and a Copy button for the new text. `play` replays the edit hunk by
    hunk: removed lines go, added lines type in.
  - **Keycaps**: shortcuts as three-row keycaps sized to their labels, with `Mod` drawn as ⌘ on a Mac
    and Ctrl elsewhere. Press a listed shortcut and its keys press down and flash; the page's own
    shortcuts still run.
  - **Stepper**: `●━━━◉───○` steps with labels under each node, or down the side when they won't
    fit across. A new current step fills the line with `━` over 400 ms before its node changes;
    done steps get ✓ and the current one `aria-current`.
  - **Toast stack**: `<ToastStack />` and `useToast()` with `toast({ title, body, tone, duration })`.
    Each toast is a box with its title in the top border and a bar in the bottom one that drains as
    time runs out. New toasts slide in a row at a time, older ones show only their top edge, hover
    or focus stops every timer, Escape closes the newest, and each has a close button.
- Detail pages keep the preview clickable for any component with a focusable part, not only
  buttons and links.

## 2026-12-17 — Lettering

- **A new Lettering category**: five pieces of type that move, for headlines, launches
  and announcements. The text always comes from props and is in the page for screen
  readers and search; each pauses on hover and focus and keeps still under reduced motion.
  - **Display title**: a headline in an original 5×7 pixel font (A–Z, 0–9 and
    `. , ! ? - & : / '`) as dots, solid half-row blocks or a single box-line stroke. It
    picks 3×, 2× or 1× pixels to fit, wraps words, and reveals once: decode, print, burn
    (embers in --ascii-3 that cool) or rise.
  - **Split-flap board**: messages on framed flaps with a hairline hinge; every cell steps
    through its charset in order to the next letter, 30 ms apart per column. Long rows wrap
    onto more rows on narrow screens.
  - **Status ticker**: a seamless marquee of labelled items in their tone's colour, ◆
    between them and an optional blinking ● LIVE. It eases to a stop on hover or focus,
    brings a focused link into view, and is a wrapped static list under reduced motion.
  - **Countdown**: days, hours, minutes and seconds in block digits that roll up as they
    change, the end time in the reader's own zone, and the done text burning in at zero.
    Dashes until the clock is read after mount.
  - **Credits roll**: roles right-aligned against a centre gutter, names to the left, a
    short rule between sections; it scrolls under a fade, loops without a seam, and the
    arrow keys scroll it while it is paused.

## 2026-12-17 — Explainers

- **A new Explainers category**: five animated diagrams that explain how a system works.
  Each takes `step` (controlled, for scroll stories) or plays on its own, holds on hover
  and focus, shows its last frame under reduced motion, and carries a summary for screen
  readers and a visually hidden table.
  - **Flow map**: services laid out in columns, edges routed around boxes, packets at a
    pace set by each edge's requests per second. Click or focus a service to light its
    upstream and downstream path. A status change flashes that box twice.
  - **Rollout gates**: the traffic split, a step ladder, a chart per gate against its
    dashed limit, and checks that tick one by one. The first breach in the data rolls
    the release back to 0%.
  - **Cache path**: requests from regions to an edge cache. Hits come back from the edge
    and misses go on to origin. A table shows each path's freshness, its TTL draining and
    its hits, with a hit ratio computed from the run.
  - **Job queue**: a seeded run of a queue, workers with progress bars, failures backing
    off 2 s, 4 s and 8 s in a retry lane, a dead-letter box and live counters.
  - **Git graph**: commit history in lanes, one colour per branch, merges curving in and
    out, and tags in brackets. New commits drop in at the top. Above six lanes the rest
    fold into the last one, and a footer says how many.

## 2026-12-17 — Live data, part 2

- **Five more live data components** in the Live data category, each with a main finding
  for screen readers and a visually hidden table of the same numbers.
  - **Bullet meter**: KPIs against targets, with poor, ok and good bands in ░ ▒ ▓ three
    rows tall, the value as a bar that fills once on first view, and the target as a ┃
    through all three rows.
  - **Stat strip**: KPI tiles with the value three rows high, counting up once on first
    view, its change as ▲ or ▼ in its sign's colour (`lowerIsBetter` turns that round)
    and a sparkline. Tiles wrap to two columns, then one.
  - **Funnel**: centred bars placed to the half character, the drop between each pair of
    stages, and the biggest drop marked and named.
  - **Bubble plot**: points sized by area and coloured by group, labels that step aside
    for each other, log axes, and `frames` that move between named sets with the name
    large behind the emptiest corner.
  - **Dot map**: a world map in dots from Natural Earth 110m land (public domain;
    `pnpm land:mask` writes the mask into the component), places sized by weight, a ping
    from each in turn, and great-circle paths with a dot travelling along them.

## 2026-12-17 — Live data, part 1

- **Five live data components**, in a new Live data category. They draw only the data
  you pass, update while they run, describe their main finding to screen readers and
  render a visually hidden table of the same numbers.
  - **Ranked bars**: a bar chart race. Bars ease to each period's values in
    eighth-blocks, rows that change rank slide past each other one line at a time (the
    one falling is shaded while it moves), and the period stands in large block digits.
  - **Latency spread**: per service, p5–p95 whiskers, a p25–p75 box, the median and p99
    against a dashed limit line; `push(name, value)` drops a dot that settles into the
    spread.
  - **Candles**: an OHLC chart with a price axis on round ticks, the last price as a
    dashed line and tag, volume underneath, and a `tick` prop that moves only the last
    candle.
  - **Process monitor**: CPU, memory and swap meters in low, mid and high bands and a
    process table sorted by the header you click, with a seeded `useDemoSystem` hook for
    demo data.
  - **Log stream**: a live tail with aligned times, coloured levels and the filter
    inverted; new lines slide in, and hover or focus holds the view with a count of
    what arrived and a button to jump to the latest.
- Colour comes only from `--ascii-fg`, `--ascii-dim` and `--ascii-1` to `--ascii-4`
  (the four that use colour also take a `palette` prop), so each one works on light and dark pages.

## 2026-12-17 — Search opens as a blueprint

- **Cmd+K search draws itself.** On opening, a dotted construction frame with corner
  handles and guides is drawn around the panel, its size and a running clock count in
  as a readout, each part is boxed and measured in the margin, and the panel wipes in
  while the drawing clears: about 0.6 s, and you can type from the first frame. Skipped
  under reduced motion; on phones the margin measurements are left out.
- Search no longer lists each animation twice.

## 2026-12-17 — Data components, light pages, image to ASCII converter

- **Data components.** Sparkline, Bar chart, Contribution graph and Uptime bars draw
  the numbers you pass (nothing invented), show a clear empty state, and render a
  visually hidden table for screen readers. Decimals follow your data unless you set them.
- **Terminal install demo.** Types commands at a human pace with seeded gaps, prints
  output, blinks a block cursor and copies only the commands. Reduced motion shows the
  finished transcript.
- **Light backgrounds.** Every piece takes `transparent`; on a light page its ink turns
  dark at the same contrast, and glow, scanlines and grain switch off. New Printed page
  preset (dark ink, dot shading, multiply). Detail pages have a Black / White /
  Checkerboard stage switch. Each piece has a light poster, and `pnpm posters` checks
  its ink contrast on white.
- **Image to ASCII art converter** at `/convert/`: drop, paste or pick a sample image or
  video, style it with the full panel, save a PNG or a 6 s WebM, copy a still as text,
  or take it to your site as an ASCII video piece. Files stay in the browser.
- **Script tag runs components too**: `<ascii-piece name="sparkline" props='…'>`, and
  component pages have an HTML tab.
- **Runtime.** `asciiui-core v1.2.0` (light backdrops, `blend`, `transparent`, the Printed
  page preset, `stageOf(canvas).text()`), `asciiui-media v1.2.0` (inverts brightness on
  paper; a `.mov` file with no type plays as video; no error after dispose).
  Both keep the licence header from v1.1.1, and `asciiui-stage` stays v1.1.1. Frames on dark
  backgrounds are unchanged.

## 2026-12-17 — Changelog, showcase and contributions

- **This changelog** is now a page, `/changelog/`, with an RSS feed at `/changelog.xml`. Pieces added from now on
  carry a "New" tag on their cards for 14 days.
- **Made with AsciiUI**: `/showcase/` will show real sites that use AsciiUI, each with its owner's permission.
  Submit yours with the form on that page.
- **Contributions.** `CONTRIBUTING.md`, `pnpm new:piece` and `pnpm new:component` to start from a working
  template, a pull request checklist, and checks with a preview on every pull request. Every detail page now
  says who made it.
- **Custom work**: `/custom/` describes a custom ASCII hero for your brand and how to ask for one.

## 2026-12-17 — Licence, Cloudflare, screenshot tests, privacy-friendly analytics

- **Licence on every piece.** Every file you copy or install carries a two-line MIT
  header, and every detail page says the same under its title, linking to a new
  plain-English `/license` page with the third-party licences. Runtime v1.1.1
  (`asciiui-core`, `asciiui-stage`, `asciiui-media`): the header is the only change.
- **Hosting moves to Cloudflare** (Workers Static Assets), with long caching for hashed
  files, short caching for HTML, registry JSON and llms.txt, and CORS for `/r`, `/v1`
  and llms files. Poster URLs now carry a content hash.
- **Screenshot tests.** Playwright checks every detail page, the copy prompt, the
  registry, the script tag and the reduced-motion poster on every pull request.
- **Analytics without cookies.** Umami counts page views and copies, nothing about
  you (`/privacy`). A "Most copied" order and "Popular" tags appear once there are
  enough copies.

## 2026-12-17 — Four install channels

- **shadcn registry.** Every component and piece installs with
  `npx shadcn@latest add https://asciiui.site/r/<name>.json`; pieces bring the runtime
  once, as registry dependencies. Detail pages open on an Install tab (npm, pnpm,
  yarn, bun).
- **Script tag for any website.** `<ascii-piece name="…">` from
  `https://asciiui.site/v1/asciiui.js`, with guides for Webflow, Framer and WordPress at
  `/install/`, and an HTML tab on every animation page that carries the panel's settings.
- **llms.txt**, **llms-full.txt** and a markdown twin of every detail page
  (`/components/<slug>.md`, `/animations/<slug>.md`).
- **MCP server** `asciiui-mcp` (search, read and install pieces from your AI tool), setup at `/mcp/`.
- **Runtime v1.1.0.** The engine moved to `core.ts` (`asciiui-core v1.1.0`), with no
  framework: `createStage(canvas, field, options)`. `ascii-stage.tsx`
  (`asciiui-stage v1.1.0`) is now a thin React wrapper, and `media-field.ts`
  (`asciiui-media v1.1.0`) imports its types from the core. Frames are unchanged: every
  piece's canvas pixels match the old runtime, paused at a seek, in four styles and
  under reduced motion. Version lines now sit on each file's second line, after its
  first statement, because the shadcn CLI drops comments above it.

## 2026-12-17 — One design system, scenes moved, posters checked

- **One design system** on every page: five colours (stage, panel, line, ink,
  ink-2) and no amber. Selected and active states invert to ink on stage;
  copying shows "✓ Copied". Interface text is Instrument Sans in sentence case;
  JetBrains Mono is only in ASCII art and code. No "→" after link text.
- **Scenes moved to Animations.** Matrix rain, Starfield, Ripple field and
  Drifting dunes are now animation pieces on the canvas runtime, with their
  own settings. Components keeps 20 static, text and small UI components. The
  old URLs (`/components/matrix-rain/` and so on) redirect. Cmd+K finds
  animations too.
- **Home hero**: the block-letter masthead with no background behind it.
- **Posters are made locally and checked at build.** `pnpm posters` renders
  them with Playwright (dev dependency only) at 1200 wide, paused at each
  piece's posterT, and records a hash of each piece's source;
  `pnpm build` fails if one is missing or out of date.

## 2026-12-17 — Animations audit

- **Smaller pages.** The `/animations` grid no longer ships any piece code:
  each piece loads (next/dynamic) only when a card first plays, and the home
  page's Medusa only when it nears the screen. Grid JS went from 215.9 KB to
  186.5 KB gzipped, a detail page from 221.4 KB to 203.1 KB plus its piece
  (2–3.5 KB).
- **Runtime v1.0.1** (`asciiui-stage`): a `seek` given before the font has
  loaded is kept, so `paused seek={t}` shows that moment; a font that loads
  late rebuilds the glyphs; glow works without `ctx.filter`; screen readers
  read callouts only when they are your content (`readCallouts`).
- **Media v1.0.1** (`asciiui-media`): the timer that pauses a hidden video now
  stops with it.
- **Scramble reveal** runs its wipe on the stage clock, so a paused, sought
  frame is the moment asked for.
- **Copy prompt**: says how to point the piece at the font (`--ascii-font`),
  and, for pieces that show media, where to get the demo file.
- **Detail page**: video export records WebM or, in Safari, MP4, and says when
  a browser can do neither; a note explains when a palette overrides a piece's
  colour settings.
- **Social**: every piece page has its own 1200 × 630 card, and the three hero
  backgrounds a 4 s muted clip as og:video.
- Plainer words in a few piece descriptions and tags.

## 2026-12 — Animations section

- `/animations` grid and a detail page per piece, with Copy prompt carrying
  your settings; four new pieces (Network globe, Orbit loader, Signal lost,
  Flashlight).
