// The Templates section: whole sections of a page (a hero, for now) built on an animated piece. Pure data, no React,
// no Node: pages, the prompt and the zip script all read it. Each template's code is src/animations/templates/<slug>.tsx,
// next to the pieces it imports, so the folders match what users get (ascii/templates, ascii/pieces, ascii/runtime).

export type TemplateMeta = {
  slug: string;
  name: string;
  /** What kind of section it is. */
  kind: "Hero";
  /** One line for the card. */
  use: string;
  description: string;
  /** The animated piece it draws behind the content. */
  piece: string;
  /** The default export's name. */
  component: string;
  tags: string[];
  /** What is in it, for the detail page. */
  parts: string[];
  /** The start of every CSS class in it, so it cannot clash with the page's. */
  prefix: string;
  /** The props in the usage snippet: the ones most people change first. */
  example: string;
  /** Its props for words and links, for the README. */
  props: string[];
  /** Its CSS variables for colours and fonts. */
  cssVars: string[];
  /** The scene's own props, passed through `scene`. */
  sceneProps: string[];
};

export const TEMPLATES: TemplateMeta[] = [
  {
    slug: "meadow-hero",
    name: "Meadow hero",
    kind: "Hero",
    use: "A warm AI landing hero: three furry friends peek over a garden wall",
    description:
      "A complete landing-page hero for a friendly AI product. Navigation with search and account buttons, a release badge, a serif headline with an underlined accent word, a call to action, a note and a pill in the corners. Behind it, the Meadow wall scene in fine, colourful ASCII: three creatures peek over a sunlit stone wall, blink and follow the pointer while leaves sway and pollen drifts.",
    piece: "meadow-wall",
    component: "MeadowHero",
    tags: ["hero", "landing page", "ai", "warm", "colourful", "characters", "light"],
    parts: ["Navigation with the current page, search and account", "Release badge", "Two-line serif headline with an accent word", "Lede and a call to action", "Corner note and a Premium pill", "The animated Meadow wall scene, with its Pause button"],
    prefix: "mh-",
    example: `brand="Acme"
title="Smarter minds."
titleLead="a kinder"
titleAccent="tomorrow."
cta={{ label: "Explore Solutions", href: "/solutions" }}`,
    props: ["brand", "links", "current", "badge", "title", "titleLead", "titleAccent", "lede", "cta", "note", "badgeLink", "searchHref", "accountHref"],
    cssVars: ["--mh-paper", "--mh-ink", "--mh-accent", "--mh-serif", "--mh-sans"],
    sceneProps: ["wind", "pollen", "leftColor", "middleColor", "rightColor", "paperColor"],
  },
  {
    slug: "lakeside-hero",
    name: "Lakeside hero",
    kind: "Hero",
    use: "A calm wellness hero: a panda fishes from a boat on a misty lake",
    description:
      "A complete landing-page hero for a calm wellness or lifestyle product. A logo, pill navigation with the current page, a Get started button, a two-line serif headline with an italic accent and a drawn underline, a lede, a call to action and a Watch story button. Behind it, the Panda lake scene in fine, colourful ASCII: a panda in a straw hat fishes from a wooden boat with a rabbit friend, the boat bobs, the water ripples and reflects the hills, lotus flowers sway and blossom petals drift.",
    piece: "panda-lake",
    component: "LakesideHero",
    tags: ["hero", "landing page", "wellness", "calm", "colourful", "characters", "light", "nature"],
    parts: ["Logo and brand", "Pill navigation with the current page", "Get started button", "Serif headline with an italic accent and a drawn underline", "Lede, a call to action and a Watch story button", "The animated Panda lake scene, with its Pause button"],
    prefix: "lh-",
    example: `brand="Acme"
titleLead="Slower Living,"
titleAccent="Brighter Days."
cta={{ label: "Explore a Calmer Life", href: "/start" }}`,
    props: ["brand", "links", "current", "action", "titleLead", "titleAccent", "lede", "cta", "story"],
    cssVars: ["--lh-paper", "--lh-ink", "--lh-accent", "--lh-pill", "--lh-serif", "--lh-sans"],
    sceneProps: ["wind", "petals", "paperColor"],
  },
  {
    slug: "galleon-hero",
    name: "Galleon hero",
    kind: "Hero",
    use: "A bold game studio hero: a galleon sails a sunset cove",
    description:
      "A complete landing-page hero for a game studio or an adventure title. Centred navigation with the logo in the middle, a huge rounded three-line headline with a painted swoosh and sparks, a tagline with dots, and a glowing call to action with a gamepad icon. Behind it, the Galleon cove scene in fine, colourful ASCII: a tall ship with lit windows rides the swell at sunset, seen from a cave with waterfalls, drifting mist, swaying vines, glowing mushrooms, a gull and fireflies that follow the pointer.",
    piece: "galleon-cove",
    component: "GalleonHero",
    tags: ["hero", "landing page", "game", "fantasy", "colourful", "dark", "adventure"],
    parts: ["Centred navigation with the logo in the middle", "Three-line rounded headline", "Painted swoosh and sparks", "Tagline with dots", "Glowing call to action with a gamepad icon", "The animated Galleon cove scene, with its Pause button"],
    prefix: "gh-",
    example: `brand="LOGO_TYPE"
title={["Play", "Beyond", "Ordinary"]}
tagline={["Games", "Worlds", "Experiences"]}
cta={{ label: "Our games", href: "/games" }}`,
    props: ["brand", "links", "current", "title", "tagline", "cta"],
    cssVars: ["--gh-sky", "--gh-ink", "--gh-accent", "--gh-cta", "--gh-display", "--gh-sans"],
    sceneProps: ["mist", "fireflies", "skyColor"],
  },
  {
    slug: "branch-hero",
    name: "Branch hero",
    kind: "Hero",
    use: "A warm natural product hero: a little cabinet on a mossy, flowering branch",
    description:
      "A complete landing-page hero for a natural or home product. A logo, pill navigation with the current page, search and bag buttons, an eyebrow, a serif headline with an italic accent and a drawn underline, a lede, a call to action and a Watch story button. Behind it, the Bloom branch scene in fine, colourful ASCII: a small white cabinet with a wooden door sits on a mossy branch while leaves sway, blossoms nod, sun rays shimmer, dust drifts towards the pointer and a butterfly loops around.",
    piece: "bloom-branch",
    component: "BranchHero",
    tags: ["hero", "landing page", "product", "nature", "warm", "colourful", "light", "ecommerce"],
    parts: ["Logo and brand", "Pill navigation with the current page", "Search and bag buttons", "Eyebrow with a leaf", "Serif headline with an italic accent and a drawn underline", "Lede, a call to action and a Watch story button", "The animated Bloom branch scene, with its Pause button"],
    prefix: "bh-",
    example: `brand="Acme"
titleLead="Good Things Are Always"
titleAccent="Growing!"
cta={{ label: "Explore Collection", href: "/shop" }}`,
    props: ["brand", "links", "current", "eyebrow", "titleLead", "titleAccent", "lede", "cta", "story", "searchHref", "bagHref"],
    cssVars: ["--bh-paper", "--bh-ink", "--bh-accent", "--bh-gold", "--bh-pill", "--bh-serif", "--bh-sans"],
    sceneProps: ["wind", "rays", "paperColor"],
  },
  {
    slug: "dusk-hero",
    name: "Dusk hero",
    kind: "Hero",
    use: "A dreamy dusk hero: a lantern-lit island with a stone arch on a still lake",
    description:
      "A complete landing-page hero for a studio, a world or a story. A logo, centred navigation, an outlined action, a centred serif headline with an italic gold accent, a spaced tagline, an outlined call to action and a scroll mark. Behind it, the Lantern isle scene in fine, colourful ASCII: a ruined arch hung with vines and a tree strung with lanterns on a small island, the sunset fading behind the hills, stars round a crescent moon, lantern light trembling on the water, a rocking boat and fireflies that follow the pointer.",
    piece: "lantern-isle",
    component: "DuskHero",
    tags: ["hero", "landing page", "fantasy", "night", "dreamy", "colourful", "dark", "story"],
    parts: ["Logo and brand", "Centred navigation", "Outlined action button", "Centred serif headline with an italic gold accent", "Spaced tagline", "Outlined call to action and a scroll mark", "The animated Lantern isle scene, with its Pause button"],
    prefix: "dh-",
    example: `brand="Acme"
titleLead="A Place Between"
titleAccent="Day & Night"
cta={{ label: "Discover the World", href: "/world" }}`,
    props: ["brand", "links", "action", "titleLead", "titleAccent", "tagline", "cta"],
    cssVars: ["--dh-sky", "--dh-ink", "--dh-accent", "--dh-serif", "--dh-sans"],
    sceneProps: ["lanterns", "stars", "skyColor"],
  },
  {
    slug: "trail-hero",
    name: "Trail hero",
    kind: "Hero",
    use: "An outdoors hero: a hiker walks a sunlit trail between giant redwoods",
    description:
      "A complete landing-page hero for travel, outdoor or adventure brands. A logo, pill navigation with the current page, an outlined action, an eyebrow with dots, a two-line serif headline with an italic second line, a lede, a call to action, a Watch button, and a slide counter with arrows. Behind it, the Redwood trail scene in fine, colourful ASCII: shafts of light fall between giant trunks, a hiker walks the trail between ferns, dust glitters in the beams and the light follows the pointer.",
    piece: "redwood-trail",
    component: "TrailHero",
    tags: ["hero", "landing page", "travel", "outdoors", "forest", "colourful", "dark", "nature"],
    parts: ["Logo and brand", "Pill navigation with the current page", "Outlined action button", "Eyebrow with dots", "Two-line serif headline", "Lede, a call to action and a Watch button", "Slide counter and arrows", "The animated Redwood trail scene, with its Pause button"],
    prefix: "th-",
    example: `brand="Acme"
titleLead="Step Into"
titleAccent="Another World"
cta={{ label: "Explore Trails", href: "/trails" }}`,
    props: ["brand", "links", "current", "action", "eyebrow", "titleLead", "titleAccent", "lede", "cta", "story", "slides"],
    cssVars: ["--th-shade", "--th-ink", "--th-cream", "--th-serif", "--th-sans"],
    sceneProps: ["rays", "mist", "shadeColor"],
  },
  {
    slug: "podium-hero",
    name: "Podium hero",
    kind: "Hero",
    use: "A playful product line-up hero: snack bars float over a podium",
    description:
      "A complete landing-page hero for a product range. A logo, a pill group of links, an offer pill, a bag button and a dark action, then a huge bold product name with leaf flourishes, a spaced tagline and a call to action. Behind it, the Snack podium scene in fine, colourful ASCII: seven bars in bright wrappers fan out over a round podium, float gently, catch a sweeping gloss and rise when the pointer comes near, with fruit and oats in front.",
    piece: "snack-podium",
    component: "PodiumHero",
    tags: ["hero", "landing page", "product", "food", "ecommerce", "playful", "colourful", "light"],
    parts: ["Logo and brand", "Pill group of links with the current page", "Offer pill, bag button and a dark action", "Huge bold product name with leaf flourishes", "Spaced tagline and a call to action", "The animated Snack podium scene, with its Pause button"],
    prefix: "ph-",
    example: `brand="Acme"
title="Berry Oat"
tagline="Plant protein bars for every mood"
cta={{ label: "Explore Flavors", href: "/flavors" }}`,
    props: ["brand", "links", "current", "offer", "bagHref", "action", "title", "tagline", "cta"],
    cssVars: ["--ph-backdrop", "--ph-ink", "--ph-ink-2", "--ph-display", "--ph-sans"],
    sceneProps: ["float", "shine", "backdropColor"],
  },
  {
    slug: "agency-hero",
    name: "Agency hero",
    kind: "Hero",
    use: "A creative studio hero: a robot hand and a human hand almost touch",
    description:
      "A complete landing-page hero for a design or digital agency. A logo, links and a talk button, an eyebrow and a centred three-line headline with an italic middle line, then a short pitch, two actions and a scroll cue along the bottom. Behind it, the Reaching hands scene in fine, colourful ASCII on cream: a plated robot hand and a human hand reach for each other under a tilted orbit ring, sparks jump the gap and both lean in when the pointer comes between them.",
    piece: "reaching-hands",
    component: "AgencyHero",
    tags: ["hero", "landing page", "agency", "studio", "creative", "ai", "light", "editorial"],
    parts: ["Logo, links and a talk button", "Eyebrow with an accent dot", "Centred three-line headline with an italic middle line", "Pitch, two actions and a scroll cue", "The animated Reaching hands scene, with its Pause button"],
    prefix: "ag-",
    example: `brand="Acme"
title={["Creative", "Digital Agency", "Studio"]}
lede="We pair human craft with machine precision."
cta={{ label: "Start a project", href: "/contact" }}`,
    props: ["brand", "links", "current", "action", "eyebrow", "title", "lede", "cta", "secondary", "scrollLabel"],
    cssVars: ["--ag-paper", "--ag-ink", "--ag-ink-2", "--ag-accent", "--ag-serif", "--ag-sans"],
    sceneProps: ["spark", "drift", "paperColor"],
  },
  {
    slug: "studio-hero",
    name: "Studio hero",
    kind: "Hero",
    use: "A 3D tool hero: a glass ring glows orange on peach",
    description:
      "A complete landing-page hero for a design, 3D or creative software product. A logo, a pill group of links and a dark button, a release pill, a large two-tone headline, a pitch and two actions on the left, and three frosted feature cards on the right. Behind it, the Glass torus scene in fine, colourful ASCII: a raymarched glass ring turns slowly over silk waves, an orange glow burning inside it, and leans towards the pointer.",
    piece: "glass-torus",
    component: "StudioHero",
    tags: ["hero", "landing page", "saas", "3d", "design tool", "glass", "light", "warm"],
    parts: ["Logo, a pill group of links and a dark button", "Release pill", "Two-tone headline, pitch and two actions", "Three frosted feature cards", "The animated Glass torus scene, with its Pause button"],
    prefix: "sh-",
    example: `brand="Acme"
title={["Shape ideas", "into form"]}
cta={{ label: "Start for free", href: "/signup" }}`,
    props: ["brand", "links", "current", "action", "badge", "title", "lede", "cta", "secondary", "features"],
    cssVars: ["--sh-paper", "--sh-ink", "--sh-ink-2", "--sh-accent", "--sh-card", "--sh-sans"],
    sceneProps: ["spin", "glow", "paperColor"],
  },
  {
    slug: "market-hero",
    name: "Market hero",
    kind: "Hero",
    use: "An art marketplace hero: a girl with a camera on a lotus pond",
    description:
      "A complete landing-page hero for an art or collectibles marketplace. A logo, links, a search button and a connect button, an eyebrow, a big rounded two-tone headline, a pitch, two actions, a row of three stats and the currencies it takes. Behind it, the Lotus camera scene in fine, colourful ASCII: a girl in a pink sun hat takes photos among lily pads and lotus flowers, a bee loops past, a cat and a bunny watch, and petals drift away from the pointer.",
    piece: "lotus-camera",
    component: "MarketHero",
    tags: ["hero", "landing page", "marketplace", "art", "collectibles", "illustration", "playful", "colourful", "light"],
    parts: ["Logo, links, a search button and a connect button", "Eyebrow and a rounded two-tone headline", "Pitch and two actions", "Three stats and the currencies it takes", "The animated Lotus camera scene, with its Pause button"],
    prefix: "mk-",
    example: `brand="Acme"
title={["Collect the art", "you fall for"]}
stats={[{ value: "12k+", label: "Artworks" }]}
currencies={["ETH", "USDC"]}`,
    props: ["brand", "links", "current", "searchHref", "action", "eyebrow", "title", "lede", "cta", "secondary", "stats", "payLabel", "currencies"],
    cssVars: ["--mk-paper", "--mk-ink", "--mk-ink-2", "--mk-accent", "--mk-leaf", "--mk-card", "--mk-display", "--mk-sans"],
    sceneProps: ["petals", "sun", "paperColor"],
  },
  {
    slug: "ride-hero",
    name: "Ride hero",
    kind: "Hero",
    use: "An e-bike launch hero: a carbon bike under a lime arc of light",
    description:
      "A complete landing-page hero for an electric bike or any hardware product. A logo, links and a lime button, then an eyebrow, an uppercase two-line headline, a pitch and two actions at the top left, and three spec cards at the top right. Behind it, the Studio bike scene in fine, colourful ASCII on near black: an e-bike with a lime-lit battery stands on a wet studio floor under a glowing arc, its wheels turning, while mist drifts past rocks and ferns.",
    piece: "studio-bike",
    component: "RideHero",
    tags: ["hero", "landing page", "product", "e-bike", "hardware", "launch", "dark", "lime"],
    parts: ["Logo, links and a lime button", "Eyebrow and an uppercase two-line headline", "Pitch and two actions", "Three spec cards", "The animated Studio bike scene, with its Pause button"],
    prefix: "rh-",
    example: `brand="Acme"
title={["Ride further.", "Charge less."]}
specs={[{ value: "120", unit: "km", label: "Range on one charge" }]}`,
    props: ["brand", "links", "current", "action", "eyebrow", "title", "lede", "cta", "secondary", "specs"],
    cssVars: ["--rh-shade", "--rh-ink", "--rh-ink-2", "--rh-lime", "--rh-card", "--rh-display", "--rh-sans"],
    sceneProps: ["spin", "glow", "shadeColor"],
  },
  {
    slug: "motion-hero",
    name: "Motion hero",
    kind: "Hero",
    use: "A performance car hero: a silver coupe in lime light trails",
    description:
      "A complete landing-page hero for a car or any performance product. A logo, uppercase links and a slanted lime button, a centred eyebrow and a huge italic two-line headline with an outlined second line, then two actions and three specs along the bottom. Behind it, the Neon coupe scene in fine, colourful ASCII on black: a silver sports car with spinning wheels sits on a wet floor ringed by running light trails, lime shafts and smoke at the edges.",
    piece: "neon-coupe",
    component: "MotionHero",
    tags: ["hero", "landing page", "car", "automotive", "performance", "product", "dark", "lime"],
    parts: ["Logo, uppercase links and a slanted button", "Centred eyebrow and a huge two-line headline", "Two actions", "Three specs", "The animated Neon coupe scene, with its Pause button"],
    prefix: "mo-",
    example: `brand="Acme"
title={["Precision", "in motion"]}
specs={[{ value: "2.9 s", label: "0–100 km/h" }]}`,
    props: ["brand", "links", "current", "action", "eyebrow", "title", "cta", "secondary", "specs"],
    cssVars: ["--mo-shade", "--mo-ink", "--mo-ink-2", "--mo-lime", "--mo-display", "--mo-sans"],
    sceneProps: ["trails", "smoke", "shadeColor"],
  },
  {
    slug: "launch-hero",
    name: "Launch hero",
    kind: "Hero",
    use: "A product launch hero: a green and gold rocket lifts off",
    description:
      "A complete landing-page hero for a platform or product launch. A logo, a pill group of links and a gold button, then an eyebrow, a serif headline with a gold italic line, a pitch, two actions and three stats on the left, and three feature cards on the right. Behind it, the Rocket launch scene in fine, colourful ASCII on deep green: a ribbed rocket lifts off on flickering flames inside a gold orbit, its smoke billowing and lit by the fire, and the smoke parts around the pointer.",
    piece: "rocket-launch",
    component: "LaunchHero",
    tags: ["hero", "landing page", "saas", "launch", "startup", "rocket", "dark", "gold", "green"],
    parts: ["Logo, a pill group of links and a gold button", "Eyebrow and a serif headline with a gold line", "Pitch, two actions and three stats", "Three feature cards", "The animated Rocket launch scene, with its Pause button"],
    prefix: "ln-",
    example: `brand="Acme"
title={["Launch faster", "than ever"]}
stats={[{ value: "99.99%", label: "Uptime" }]}`,
    props: ["brand", "links", "current", "action", "eyebrow", "title", "lede", "cta", "secondary", "stats", "features"],
    cssVars: ["--ln-sky", "--ln-ink", "--ln-ink-2", "--ln-gold", "--ln-card", "--ln-serif", "--ln-sans"],
    sceneProps: ["thrust", "smoke", "skyColor"],
  },
  {
    slug: "fizz-hero",
    name: "Fizz hero",
    kind: "Hero",
    use: "A drinks brand hero: four fruit sodas splash on royal blue",
    description:
      "A complete landing-page hero for a drinks or snack brand. A logo, links and a cart button, a huge rounded headline across the top, three features down the left and two big actions with a line at the bottom. Behind it, the Soda splash scene in fine, colourful ASCII on royal blue: four fruit soda cans stand in a row with gloss sweeping across them, ice and fruit fly, bubbles rise, and the can nearest the pointer lifts.",
    piece: "soda-splash",
    component: "FizzHero",
    tags: ["hero", "landing page", "drinks", "food", "ecommerce", "product", "playful", "colourful", "blue"],
    parts: ["Logo, links and a cart button", "Huge rounded headline", "Three features", "Two big actions and a line", "The animated Soda splash scene, with its Pause button"],
    prefix: "fz-",
    example: `brand="Acme"
title={["Real fruit.", "Real fizz."]}
cta={{ label: "Shop the range", href: "/shop" }}`,
    props: ["brand", "links", "current", "cartHref", "title", "lede", "cta", "secondary", "features"],
    cssVars: ["--fz-backdrop", "--fz-ink", "--fz-ink-2", "--fz-accent", "--fz-display", "--fz-sans"],
    sceneProps: ["fizz", "splash", "backdropColor"],
  },
  {
    slug: "series-hero",
    name: "Series hero",
    kind: "Hero",
    use: "An editorial print hero: a school of great fish passes a red sun",
    description:
      "A complete landing-page hero for a lab, a studio or an editorial series. A logo, uppercase links and a join button, an eyebrow, a huge two-line headline, a pitch, two square actions and an issue line. Behind it, the Tuna wave print in fine, colourful ASCII on cream: big navy and silver fish swim in a tight stack past a grainy orange sun, their eyes following the pointer, while waves curl in and a girl with wild black hair looks out and blinks.",
    piece: "tuna-wave",
    component: "SeriesHero",
    tags: ["hero", "landing page", "editorial", "magazine", "research", "illustration", "print", "light", "colourful"],
    parts: ["Logo, uppercase links and a join button", "Eyebrow and a huge two-line headline", "Pitch and two square actions", "Issue line", "The animated Tuna wave print, with its Pause button"],
    prefix: "sr-",
    example: `brand="Acme Labs"
title={["Swarm", "mentality"]}
note="Issue 01 · Out now"`,
    props: ["brand", "links", "current", "action", "eyebrow", "title", "lede", "cta", "secondary", "note"],
    cssVars: ["--sr-paper", "--sr-ink", "--sr-ink-2", "--sr-accent", "--sr-display", "--sr-sans"],
    sceneProps: ["current", "foam", "paperColor"],
  },
  {
    slug: "editor-hero",
    name: "Editor hero",
    kind: "Hero",
    use: "A creative tool hero: a striped balloon drifts over a misty forest",
    description:
      "A complete landing-page hero for a video editor or any creative tool. A logo, a frosted pill group of links and an orange button, then at the bottom a wide centred three-word headline, a pitch, two actions and three feature pills. Behind it, the Balloon canopy scene in fine, colourful ASCII: seen from above, a hot air balloon in orange and cream stripes sways over a dense forest lit gold on one side, and rivers of mist part around the pointer.",
    piece: "balloon-canopy",
    component: "EditorHero",
    tags: ["hero", "landing page", "saas", "video", "creative tool", "travel", "dark", "green", "orange"],
    parts: ["Logo, a frosted pill group of links and a button", "Wide centred three-word headline", "Pitch and two actions", "Three feature pills", "The animated Balloon canopy scene, with its Pause button"],
    prefix: "eh-",
    example: `brand="Acme"
title={["Think", "Edit", "Create"]}
features={["Smart cuts", "Auto captions"]}`,
    props: ["brand", "links", "current", "action", "title", "lede", "cta", "secondary", "features"],
    cssVars: ["--eh-shade", "--eh-ink", "--eh-ink-2", "--eh-accent", "--eh-glass", "--eh-display", "--eh-sans"],
    sceneProps: ["mist", "drift", "shadeColor"],
  },
  {
    slug: "ink-hero",
    name: "Ink hero",
    kind: "Hero",
    use: "An independent studio hero: an engraved cloud of ink swirls",
    description:
      "A complete landing-page hero for an independent design studio. A serif logo, links and a hello button, an eyebrow, a serif headline with an italic second line, a pitch and a call to action, and a black band along the bottom listing services. Behind it, the Ink cloud engraving in fine ASCII on cream: a cloud of turning ink swirls trails tendrils past a grainy orange sun, birds cross the sky, and hatched mountains, black pines and a big shaggy figure stand on the horizon.",
    piece: "ink-cloud",
    component: "InkHero",
    tags: ["hero", "landing page", "studio", "agency", "illustration", "engraving", "editorial", "light", "ink"],
    parts: ["Serif logo, links and a hello button", "Eyebrow and a serif headline with an italic line", "Pitch and a call to action", "A black band listing services", "The animated Ink cloud engraving, with its Pause button"],
    prefix: "ih-",
    example: `brand="Acme"
title={["We draw ideas", "out of thin air"]}
services={["Branding", "Illustration", "Motion"]}`,
    props: ["brand", "links", "current", "action", "eyebrow", "title", "lede", "cta", "services", "bandNote"],
    cssVars: ["--ih-paper", "--ih-ink", "--ih-ink-2", "--ih-sun", "--ih-band", "--ih-serif", "--ih-sans"],
    sceneProps: ["wind", "birds", "paperColor"],
  },
  {
    slug: "kitchen-hero",
    name: "Kitchen hero",
    kind: "Hero",
    use: "A restaurant hero: a cheeseburger steams on a wooden board",
    description:
      "A complete landing-page hero for a restaurant or food brand. A logo, links and an order button, an eyebrow, a huge bold two-line headline, a pitch, two actions and three facts. Behind it, the Smash burger scene in fine, colourful ASCII on warm brown: a glossy sesame cheeseburger with lettuce, tomato and slowly dripping cheese sits on a round wooden board in shafts of warm light, steam leaning towards the pointer, with crumbs, a linen napkin and leaves around it.",
    piece: "smash-burger",
    component: "KitchenHero",
    tags: ["hero", "landing page", "restaurant", "food", "burger", "menu", "warm", "dark", "colourful"],
    parts: ["Logo, links and an order button", "Eyebrow and a huge bold headline", "Pitch and two actions", "Three facts", "The animated Smash burger scene, with its Pause button"],
    prefix: "kh-",
    example: `brand="Acme"
title={["Love at", "first bite."]}
cta={{ label: "Order now", href: "/order" }}`,
    props: ["brand", "links", "current", "action", "eyebrow", "title", "lede", "cta", "secondary", "facts"],
    cssVars: ["--kh-warm", "--kh-ink", "--kh-ink-2", "--kh-accent", "--kh-display", "--kh-sans"],
    sceneProps: ["steam", "rays", "warmColor"],
  },
  {
    slug: "flock-hero",
    name: "Flock hero",
    kind: "Hero",
    use: "An art studio hero: a painter at an easel among sheep on a green hill",
    description:
      "A complete landing-page hero for an art studio, shop or journal, on cream paper. A serif logo with a leaf, small capital links and a cart, an eyebrow between rules, a large italic serif headline with a painted underline, a pitch, a button and a tag line. Behind it, the Sheep hill scene in fine, colourful ASCII: a painter in a striped jumper works at an easel on a round green hill full of grazing sheep, with an oak, slim trees, drifting clouds, wild flowers, leaf shadows in the corner and a yellow sprig at the edge.",
    piece: "sheep-hill",
    component: "FlockHero",
    tags: ["hero", "landing page", "art", "studio", "shop", "sheep", "painter", "light", "colourful"],
    parts: ["Serif logo, links in small capitals and a cart", "Eyebrow and an italic serif headline with a painted underline", "Pitch, a button and a tag line", "The animated Sheep hill scene, with its Pause button"],
    prefix: "fk-",
    example: `brand="Acme & Co."
title={["Create from", "the heart."]}
cta={{ label: "Join the flock", href: "/join" }}`,
    props: ["brand", "links", "cart", "eyebrow", "title", "lede", "cta", "tags"],
    cssVars: ["--fk-paper", "--fk-ink", "--fk-ink-2", "--fk-accent", "--fk-line", "--fk-serif", "--fk-sans"],
    sceneProps: ["graze", "breeze", "paperColor"],
  },
  {
    slug: "koi-hero",
    name: "Koi hero",
    kind: "Hero",
    use: "A Japanese art hero: two koi circle a red sun over still water",
    description:
      "A complete landing-page hero for a gallery, shop or studio with a Japanese feel, on warm paper. A round red logo, links with the current one in a pill, an eyebrow after a red rule, a serif headline whose last word is red italic, a pitch, a button and a play link. Behind it, the Koi sun scene in fine, colourful ASCII: two red and white koi with long flowing fins circle a mottled red sun, with pink mist, a maple branch, a mossy rock, floating petals and rings on the water under the pointer.",
    piece: "koi-sun",
    component: "KoiHero",
    tags: ["hero", "landing page", "japanese", "art", "gallery", "koi", "red", "light", "colourful"],
    parts: ["Logo and links with a pill for the current page", "Eyebrow and a serif headline with a red italic word", "Pitch, a button and a play link", "The animated Koi sun scene, with its Pause button"],
    prefix: "ko-",
    example: `brand="Acme Studio"
title="Koi in"
accent="Bloom"
cta={{ label: "Read more", href: "/about" }}`,
    props: ["brand", "links", "current", "eyebrow", "title", "accent", "lede", "cta", "story"],
    cssVars: ["--ko-paper", "--ko-ink", "--ko-ink-2", "--ko-accent", "--ko-line", "--ko-serif", "--ko-sans"],
    sceneProps: ["swim", "petals", "paperColor"],
  },
  {
    slug: "cinema-hero",
    name: "Cinema hero",
    kind: "Hero",
    use: "A film hero: a traveller on a red bridge looks out at a lit inn at dusk",
    description:
      "A complete landing-page hero for a film, a series or a studio. A logo, links, search and menu buttons, the year after a rule, a huge serif title, a subtitle, a trailer button and a details link, a synopsis with its credit, and the previous and next titles at the foot. Behind it, the Lantern bridge scene in fine, colourful ASCII: a young traveller in a teal coat and a yellow scarf stands at a red bridge rail at dusk, looking across a lake at a tiered inn with glowing windows, under pink clouds, with a swinging paper lantern and falling cherry blossom.",
    piece: "lantern-bridge",
    component: "CinemaHero",
    tags: ["hero", "landing page", "film", "movie", "trailer", "story", "dusk", "dark", "colourful"],
    parts: ["Logo, links, search and menu", "Year, a huge serif title and a subtitle", "Trailer button and a details link", "Synopsis with a credit", "Previous and next titles", "The animated Lantern bridge scene, with its Pause button"],
    prefix: "ch-",
    example: `brand="Acme Pictures"
title="The Lantern Road"
cta={{ label: "Watch trailer", href: "/trailer" }}`,
    props: ["brand", "links", "current", "year", "title", "subtitle", "cta", "details", "synopsis", "credit", "prev", "next"],
    cssVars: ["--ch-night", "--ch-ink", "--ch-ink-2", "--ch-accent", "--ch-line", "--ch-serif", "--ch-sans"],
    sceneProps: ["petals", "glow", "skyColor"],
  },
  {
    slug: "standout-hero",
    name: "Standout hero",
    kind: "Hero",
    use: "A portfolio hero: red tentacles rise from a misty meadow at dawn",
    description:
      "A complete landing-page hero for a creative studio or portfolio. A pill logo, spaced capital links, generic social icons, a huge brush-script headline with painted accent strokes, a pitch and a button. Behind it, the Tentacle field scene in fine, colourful ASCII: three giant red tentacles with pale suckers rise and curl out of a misty meadow at golden dawn, with pines fading into the fog, a low sun and golden grass swaying in front.",
    piece: "tentacle-field",
    component: "StandoutHero",
    tags: ["hero", "landing page", "portfolio", "agency", "creative", "surreal", "tentacles", "dark", "colourful"],
    parts: ["Pill logo, spaced links and social icons", "A huge script headline with painted strokes", "Pitch and a button", "The animated Tentacle field scene, with its Pause button"],
    prefix: "so-",
    example: `brand="ACME"
title="stand out"
cta={{ label: "Explore work", href: "/work" }}`,
    props: ["brand", "links", "social", "title", "lede", "cta"],
    cssVars: ["--so-dark", "--so-ink", "--so-ink-2", "--so-accent", "--so-cream", "--so-script", "--so-sans"],
    sceneProps: ["sway", "mist", "skyColor"],
  },
  {
    slug: "valley-hero",
    name: "Valley hero",
    kind: "Hero",
    use: "A friendly app hero: a sunlit valley with misty hills and an old tree",
    description:
      "A complete landing-page hero for a product that saves people time, in morning light. Navigation with a login button, a badge, a large serif headline with two icon tiles set between its words and a green italic second line underlined with a brush stroke, a lede, two actions, three short benefits and a row of customer logos on the grass. Behind it, the Misty valley scene in fine, colourful ASCII: an old tree sways, mist lies between the hills, clouds and birds drift, and sunlight follows the pointer over the grass.",
    piece: "misty-valley",
    component: "ValleyHero",
    tags: ["hero", "landing page", "saas", "ai", "nature", "morning", "light", "green", "colourful"],
    parts: ["Navigation with a login button and a phone menu", "Badge", "Serif headline with two icon tiles and a brush underline", "Lede and two actions", "Three benefits", "Customer logos over the grass", "The animated Misty valley scene, with its Pause button"],
    prefix: "vh-",
    example: `brand="Ringvale"
title={["Automate", "sales calls"]}
accent="with smart AI."
cta={{ label: "Get started", href: "/signup" }}`,
    props: ["brand", "links", "action", "badge", "title", "accent", "lede", "cta", "secondary", "benefits", "trust", "logos"],
    cssVars: ["--vh-paper", "--vh-ink", "--vh-ink-2", "--vh-accent", "--vh-leaf", "--vh-line", "--vh-serif", "--vh-sans"],
    sceneProps: ["wind", "mist", "skyColor"],
  },
  {
    slug: "capital-hero",
    name: "Capital hero",
    kind: "Hero",
    use: "A classical finance hero: words inside a carved marble arch",
    description:
      "A complete landing-page hero for an investment firm, a law practice or a private bank. A frosted header with the current page in a pill, two buttons, a badge between two short rules, a serif headline with an underlined bronze italic line, a lede, two actions and four figures. Behind it, the Marble arch scene in fine ASCII: a coffered vault, Corinthian columns, laurel wreaths and two draped statues carved in characters, relit by a slow sun and by a warm lamp that follows the pointer.",
    piece: "marble-arch",
    component: "CapitalHero",
    tags: ["hero", "landing page", "finance", "investment", "law", "classical", "marble", "light", "luxury"],
    parts: ["Frosted navigation with a pill for the current page and two buttons", "Badge between two rules", "Serif headline with an underlined bronze line", "Lede and two actions", "Four figures with dividers", "The animated Marble arch scene, with its Pause button"],
    prefix: "cp-",
    example: `brand="Corvane Capital"
title="Capital for"
accent="what comes next"
cta={{ label: "Our approach", href: "/approach" }}`,
    props: ["brand", "links", "current", "login", "contact", "badge", "title", "accent", "lede", "cta", "secondary", "figures"],
    cssVars: ["--cp-paper", "--cp-ink", "--cp-ink-2", "--cp-accent", "--cp-line", "--cp-serif", "--cp-sans"],
    sceneProps: ["sun", "lamp", "stoneColor"],
  },
  {
    slug: "coast-hero",
    name: "Coast hero",
    kind: "Hero",
    use: "A travel hero with a search bar: a lighthouse bay at sunset",
    description:
      "A complete landing-page hero for stays, travel or local experiences. Navigation with the current page underlined and a contact button, a spaced eyebrow, a large cream serif headline with a gold brush stroke, a lede, a glass search bar with place, dates and guests, two actions and three promises. Behind it, the Quiet coast scene in fine, colourful ASCII: waves roll into a bay under a burning sunset, a lighthouse turns its beam and wildflowers lean in the wind.",
    piece: "quiet-coast",
    component: "CoastHero",
    tags: ["hero", "landing page", "travel", "booking", "search", "sea", "sunset", "dark", "colourful"],
    parts: ["Navigation with the current page underlined and a contact button", "Eyebrow, serif headline and a gold brush stroke", "Glass search bar with place, dates and guests", "Two actions", "Three promises with icons", "The animated Quiet coast scene, with its Pause button"],
    prefix: "qc-",
    example: `brand="Shorelark"
title="Find your"
accent="quiet coast"
cta={{ label: "Start your journey", href: "/stays" }}`,
    props: ["brand", "links", "current", "contact", "eyebrow", "title", "accent", "lede", "search", "cta", "story", "promises"],
    cssVars: ["--qc-paper", "--qc-ink", "--qc-ink-2", "--qc-accent", "--qc-line", "--qc-serif", "--qc-sans"],
    sceneProps: ["swell", "wind", "nightColor"],
  },
  {
    slug: "shield-hero",
    name: "Shield hero",
    kind: "Hero",
    use: "A security hero: a glowing shield dome above the clouds",
    description:
      "A complete landing-page hero for a security, monitoring or infrastructure product. Navigation with drop-down menus and two buttons, an outlined badge with a shield, a bold two-line headline whose last word is red over a drawn arc, a lede, two actions and four features between dividers. Behind it, the Shield dome scene in fine, colourful ASCII: a dome of hexagons glows red from inside above a sea of clouds, flares where attacks strike it, and a lone figure watches from the ridge over the city lights.",
    piece: "shield-dome",
    component: "ShieldHero",
    tags: ["hero", "landing page", "security", "ai", "saas", "dome", "night", "dark", "red"],
    parts: ["Navigation with drop-down menus and two buttons", "Outlined badge with a shield", "Two-line headline with a red word over a drawn arc", "Lede and two actions", "Four features with icons and dividers", "The animated Shield dome scene, with its Pause button"],
    prefix: "sd-",
    example: `brand="Halvenward"
title={["Shield everything", "the company"]}
accent="runs"
cta={{ label: "Book a demo", href: "/demo" }}`,
    props: ["brand", "links", "login", "demo", "badge", "title", "accent", "lede", "cta", "secondary", "features"],
    cssVars: ["--sd-paper", "--sd-ink", "--sd-ink-2", "--sd-accent", "--sd-solid", "--sd-line", "--sd-sans"],
    sceneProps: ["threat", "alarm", "nightColor"],
  },
  {
    slug: "alpine-hero",
    name: "Alpine hero",
    kind: "Hero",
    use: "A calm, three-line hero: an alpine meadow at first light",
    description:
      "A quiet landing-page hero with almost nothing on it: one short headline, two lines of text and a single button in the open sky. No navigation, so it drops into a page that already has one, or stands alone on a launch page. Behind it, the Alpine meadow scene in fine, colourful ASCII: pale cliffs catch the first sun, a stone hut stands on the slope and a field of poppies, daisies and cornflowers sways in front.",
    piece: "alpine-meadow",
    component: "AlpineHero",
    tags: ["hero", "landing page", "minimal", "calm", "launch", "mountains", "flowers", "light", "colourful"],
    parts: ["One short headline", "Two lines of text", "A single button", "The animated Alpine meadow scene, with its Pause button"],
    prefix: "al-",
    example: `title="Design with ease."
lede="Design smarter with AI that understands you, so you can take a breath."
cta={{ label: "Get started", href: "/signup" }}`,
    props: ["title", "lede", "cta"],
    cssVars: ["--al-paper", "--al-ink", "--al-ink-2", "--al-accent", "--al-line", "--al-sans"],
    sceneProps: ["wind", "skyColor"],
  },
  {
    slug: "grove-hero",
    name: "Grove hero",
    kind: "Hero",
    use: "A grounded product hero: autumn trees mirrored in a still lake",
    description:
      "A complete landing-page hero for a platform that wants to feel calm and solid. Navigation with drop-down menus and two buttons, a leaf badge, a heavy three-line headline that ends in green over a drawn stroke, a lede, two actions, three two-line features and customer logos on the water. Behind it, the Island grove scene in fine, colourful ASCII: red, gold and green trees stand round a white cottage, their reflections ripple in the lake and someone sits still in a small boat.",
    piece: "island-grove",
    component: "GroveHero",
    tags: ["hero", "landing page", "saas", "ai", "nature", "autumn", "lake", "light", "colourful"],
    parts: ["Navigation with drop-down menus and two buttons", "Badge with a leaf", "Heavy three-line headline with a green last line", "Lede and two actions", "Three two-line features with dividers", "Customer logos over the water", "The animated Island grove scene, with its Pause button"],
    prefix: "gr-",
    example: `brand="Arborel"
title={["Grow", "intelligence on"]}
accent="your own soil."
cta={{ label: "Start building", href: "/signup" }}`,
    props: ["brand", "links", "login", "demo", "badge", "title", "accent", "lede", "cta", "secondary", "features", "trust", "logos"],
    cssVars: ["--gr-paper", "--gr-ink", "--gr-ink-2", "--gr-accent", "--gr-line", "--gr-sans"],
    sceneProps: ["wind", "ripple", "skyColor"],
  },
  {
    slug: "park-hero",
    name: "Park hero",
    kind: "Hero",
    use: "A bright civic hero: a city park with a fountain and a skyline",
    description:
      "A complete landing-page hero for a customer, community or marketing product, under a clear blue sky. Navigation with a cream button and a round menu, an outlined badge, a light white headline whose last word is ringed in hand-drawn gold, a lede, two actions, three benefits and a row of customer logos. Behind it, the City park scene in fine, colourful ASCII: a fountain plays in a round pond, cyclists ride past, trees sway and glass towers catch the sun behind a park bench.",
    piece: "city-park",
    component: "ParkHero",
    tags: ["hero", "landing page", "saas", "marketing", "city", "park", "sky", "blue", "colourful"],
    parts: ["Navigation with a button and a round menu", "Outlined badge", "Light headline with a hand-drawn gold ring round the last word", "Lede and two actions", "Three benefits with dividers", "Customer logos with dividers", "The animated City park scene, with its Pause button"],
    prefix: "pk-",
    example: `brand="Kindlane"
title={["Turn happy customers", "into instant"]}
accent="trust."
cta={{ label: "Get started", href: "/signup" }}`,
    props: ["brand", "links", "more", "action", "badge", "title", "accent", "lede", "cta", "demo", "benefits", "logos"],
    cssVars: ["--pk-paper", "--pk-ink", "--pk-dark", "--pk-accent", "--pk-line", "--pk-sans"],
    sceneProps: ["wind", "fountain", "skyColor"],
  },
  {
    slug: "fibre-hero",
    name: "Fibre hero",
    kind: "Hero",
    use: "An editorial AI hero: glass fibres that burn in four colours of light",
    description:
      "A complete landing-page hero for an AI product, a lab or a studio, laid out like a magazine spread. A sunburst logo with a version tag, pill navigation, a staggered capital headline with one italic serif word and two slashes, a lede, two actions, an index of links with hairlines, and a counter that switches the whole page between four lights. Behind it, the Light fibres scene in fine, colourful ASCII: a bundle of glass fibres hangs in warm air, light runs down each one and its tip burns white-hot.",
    piece: "light-fibres",
    component: "FibreHero",
    tags: ["hero", "landing page", "ai", "editorial", "studio", "glow", "abstract", "light", "interactive"],
    parts: ["Sunburst logo with a version tag", "Pill navigation and a button", "Staggered headline with an italic serif word", "Lede and two actions", "An index of links with hairlines", "A counter that switches between four lights", "Share and scroll buttons", "The animated Light fibres scene, with its Pause button"],
    prefix: "fb-",
    example: `brand="FILAMIR"
title={["Where AI", "merges"]}
accent="with"
titleEnd={["your", "vision."]}
cta={{ label: "Get started", href: "/signup" }}`,
    props: ["brand", "version", "links", "current", "action", "title", "accent", "titleEnd", "lede", "cta", "secondary", "lights", "next"],
    cssVars: ["--fb-paper", "--fb-ink", "--fb-ink-2", "--fb-accent", "--fb-pill", "--fb-line", "--fb-serif", "--fb-sans"],
    sceneProps: ["flow", "sway", "light", "airColor"],
  },
  {
    slug: "mind-hero",
    name: "Mind hero",
    kind: "Hero",
    use: "A frontier AI hero: a glass brain with thoughts glowing inside",
    description:
      "A complete landing-page hero for an AI lab, a research group or a thoughtful product. A quartered logo, navigation with a drop-down menu, a sign-in button and an access button with a glowing dot, a cream badge, a three-line serif headline that ends in bronze italics, a lede, two actions and three qualities in soft icon tiles. Behind it, the Glass mind scene in fine, colourful ASCII: a brain of clear glass glows orange and gold from within, light races along its folds, and it brightens where the pointer passes.",
    piece: "glass-mind",
    component: "MindHero",
    tags: ["hero", "landing page", "ai", "research", "brain", "glass", "glow", "light", "editorial"],
    parts: ["Quartered logo, a drop-down menu and two buttons", "Badge with a spark", "Three-line serif headline that ends in bronze italics", "Lede and two actions", "Three qualities in soft icon tiles", "The animated Glass mind scene, with its Pause button"],
    prefix: "md-",
    example: `brand="Thoughtmere"
title={["AI that", "understands"]}
accent="before it responds"
cta={{ label: "Start your journey", href: "/signup" }}`,
    props: ["brand", "links", "login", "access", "badge", "title", "accent", "lede", "cta", "secondary", "qualities"],
    cssVars: ["--md-paper", "--md-ink", "--md-ink-2", "--md-accent", "--md-glow", "--md-line", "--md-serif", "--md-sans"],
    sceneProps: ["thought", "ember", "airColor"],
  },
  {
    slug: "pond-hero",
    name: "Pond hero",
    kind: "Hero",
    use: "A quiet studio hero: a lily pond, a giant wordmark and a radio",
    description:
      "A complete landing-page hero for an archive, a studio, a journal or a quiet shop. A lotus logo, lower-case navigation with a dot under the current page, a giant cream wordmark that a koi swims behind, a glass radio card with working controls, an italic serif headline, a short text and one cream button. Press play and the radio makes its own pond: lapping water and drops that ring, with no audio file. Behind it, the Lily pond scene in fine, colourful ASCII: light nets over deep green water, lotus flowers sit on their pads, koi swim and rings spread where you touch.",
    piece: "lily-pond",
    component: "PondHero",
    tags: ["hero", "landing page", "studio", "journal", "water", "koi", "green", "glass", "interactive"],
    parts: ["Lotus logo, lower-case navigation, search and menu", "Giant wordmark over the water", "A glass radio card that plays, seeks, skips and repeats", "Italic serif headline, text and a button", "The animated Lily pond scene, with its Pause button"],
    prefix: "pd-",
    example: `brand="nuphar"
title="the shallow end"
lede="A small archive of sunlight, silt and things that drift."
cta={{ label: "Enter the archive", href: "/archive" }}`,
    props: ["brand", "wordmark", "links", "current", "search", "radio", "tracks", "title", "lede", "cta"],
    cssVars: ["--pd-paper", "--pd-ink", "--pd-ink-2", "--pd-accent", "--pd-leaf", "--pd-line", "--pd-serif", "--pd-sans"],
    sceneProps: ["ripple", "sun", "koi", "waterColor"],
  },
  {
    slug: "track-hero",
    name: "Track hero",
    kind: "Hero",
    use: "A bike launch hero: one track bike, a wind dial and three finishes",
    description:
      "A complete landing-page hero for one product: a bike, a watch, a machine. A round logo, navigation with a drop-down menu, a garage pill with a count, a spaced series title between two rules, a wind reading, the model and its price, a save button, a compass, a table of specs, three finishes and a wind ruler. The ruler sets the wind: the wheels spin up, the silk flies and the compass turns. The finishes repaint the frame. Behind it, the Track bike scene in fine, colourful ASCII: a polished fixed-gear bike in front of a wall-high red word.",
    piece: "track-bike",
    component: "TrackHero",
    tags: ["hero", "landing page", "product", "shop", "bike", "sport", "red", "interactive", "bold"],
    parts: ["Round logo, a drop-down menu and a garage pill", "Series title between two red rules", "Wind reading, model, price and a save button", "Compass, a table of specs and three finishes that repaint the bike", "A wind ruler that spins the wheels up", "The animated Track bike scene, with its Pause button"],
    prefix: "tk-",
    example: `brand="VELORN"
series="Tempo"
model={{ name: "Keirin track", text: "One gear. No brakes. No opinions." }}
price={{ label: "In your garage", amount: "€3,800", href: "/buy" }}`,
    props: ["brand", "links", "garage", "series", "model", "price", "winds", "wind", "specs", "finishes"],
    cssVars: ["--tk-paper", "--tk-ink", "--tk-ink-2", "--tk-accent", "--tk-line", "--tk-condensed", "--tk-sans"],
    sceneProps: ["wind", "finish", "word", "paint", "wallColor"],
  },
  {
    slug: "river-hero",
    name: "River hero",
    kind: "Hero",
    use: "A slow-travel hero: a log cabin above an autumn river",
    description:
      "A complete landing-page hero for stays, retreats or slow travel. A blob logo with a star, navigation with a drop-down menu and two buttons, a peach badge with a mountain, a large two-line serif headline with one burnt-orange italic word over a hand-drawn stroke, a lede and a single button. Behind it, the River cabin scene in fine, colourful ASCII: autumn trees glow round a log cabin with lit windows, smoke rises, a river winds past the rocks and leaves fall.",
    piece: "river-cabin",
    component: "RiverHero",
    tags: ["hero", "landing page", "travel", "retreat", "autumn", "cabin", "river", "light", "colourful"],
    parts: ["Blob logo, a drop-down menu and two buttons", "Peach badge with a mountain", "Two-line serif headline with an underlined italic word", "Lede and a single button", "The animated River cabin scene, with its Pause button"],
    prefix: "rv-",
    example: `brand="Slowbrook"
title="Made for travellers who’d rather"
accent="drift"
titleEnd="than rush."
cta={{ label: "Find your stay", href: "/stays" }}`,
    props: ["brand", "links", "login", "book", "badge", "title", "accent", "titleEnd", "lede", "cta"],
    cssVars: ["--rv-paper", "--rv-ink", "--rv-ink-2", "--rv-accent", "--rv-line", "--rv-serif", "--rv-sans"],
    sceneProps: ["wind", "flow", "skyColor"],
  },
  {
    slug: "pup-hero",
    name: "Pup hero",
    kind: "Hero",
    use: "A character hero: a grumpy pup, and a slider for how grumpy",
    description:
      "A complete landing-page hero for a game, an app or a brand with a character. Pill navigation on both sides of a centred logo, a badge, a three-line heavy headline that ends in yellow, a text, two actions, a crowd of small portraits, and three cards with pictures. A slider under the text sets how grumpy the pup is, from a smirk to fury, and he changes his face as you drag. Behind it, the Grumpy pup scene in fine, colourful ASCII: a fluffy puppy in a red knitted sweater whose eyes follow the pointer. The small pictures are drawn in the file, so there is nothing to host.",
    piece: "grumpy-pup",
    component: "PupHero",
    tags: ["hero", "landing page", "game", "character", "dog", "red", "playful", "bold", "interactive"],
    parts: ["Pill navigation around a centred logo", "Badge with a paw", "Three-line heavy headline that ends in yellow", "Text and two actions", "A slider that sets how grumpy he is", "A crowd of small portraits", "Three cards with pictures", "The animated Grumpy pup scene, with its Pause button"],
    prefix: "pu-",
    example: `brand="Grumpkin"
title={["Sit.", "Stay."]}
accent="Judge."
cta={{ label: "Start now", href: "/play" }}`,
    props: ["brand", "links", "current", "more", "search", "badge", "title", "accent", "lede", "cta", "secondary", "grump", "moods", "crowd", "news", "cards"],
    cssVars: ["--pu-paper", "--pu-ink", "--pu-ink-2", "--pu-accent", "--pu-cream", "--pu-dark", "--pu-line", "--pu-display", "--pu-sans"],
    sceneProps: ["grump", "roomColor"],
  },
  {
    slug: "ramen-hero",
    name: "Ramen hero",
    kind: "Hero",
    use: "A restaurant hero: six bowls to pick from, each with its own broth",
    description:
      "A complete landing-page hero for a restaurant, a food brand or a product with flavours. A steaming logo, navigation, a ticket that counts what you add, a departure line, a heavy condensed name with an italic serif line under it, a text, a price, a save button, a row of six small bowls with their times, a list of what is aboard and a pager. Pick a bowl, or press the arrows, and the word on the wall, the broth and every line change with it. Behind it, the Ramen bowl scene in fine, colourful ASCII: oil drifts on a clear soup, steam bends round the pointer and cherry petals fall.",
    piece: "ramen-bowl",
    component: "RamenHero",
    tags: ["hero", "landing page", "restaurant", "food", "menu", "japan", "warm", "interactive", "product"],
    parts: ["Steaming logo, navigation and a ticket that counts", "Departure line, a heavy name and an italic line", "Text, price, add button and save button", "Six small bowls with their times", "A list of toppings with counts", "A pager for the bowls", "The animated Ramen bowl scene, with its Pause button"],
    prefix: "rm-",
    example: `brand="SUZUMEN"
start={1}
add="Add to ticket"
ticket={{ label: "Ticket", href: "/checkout" }}`,
    props: ["brand", "links", "current", "ticket", "bowls", "start", "toppings", "add"],
    cssVars: ["--rm-paper", "--rm-ink", "--rm-ink-2", "--rm-accent", "--rm-line", "--rm-condensed", "--rm-serif", "--rm-sans", "--rm-mono"],
    sceneProps: ["steam", "word", "broth", "paperColor"],
  },
  {
    slug: "spectrum-hero",
    name: "Spectrum hero",
    kind: "Hero",
    use: "A bright brand hero: glass tiles in every colour, with a dark mode",
    description:
      "A complete landing-page hero for a design system, a brand tool or any colourful product. A round-cut S logo, navigation with a drop-down menu, a switch between light and dark, two buttons, an outlined badge, a large two-line headline whose last word runs from red to orange, a lede, two actions and three facts with icons. Behind it, the Glass tiles scene in fine, colourful ASCII: a floor of glass tiles in every colour of the spectrum floats on a slow swell, edges catch the light, and the tiles rise under the pointer. Press the sun and the whole hero turns to night.",
    piece: "glass-tiles",
    component: "SpectrumHero",
    tags: ["hero", "landing page", "saas", "design system", "brand", "colourful", "glass", "dark mode", "interactive"],
    parts: ["Logo, a drop-down menu, a light and dark switch and two buttons", "Outlined badge with a star", "Two-line headline with a red to orange word", "Lede and two actions", "Three facts with icons", "The animated Glass tiles scene, with its Pause button"],
    prefix: "sp-",
    example: `brand="Swatchen"
title="Bring every brand shade into"
accent="harmony"
cta={{ label: "Start your system", href: "/signup" }}`,
    props: ["brand", "links", "login", "start", "badge", "title", "accent", "lede", "cta", "secondary", "facts", "night"],
    cssVars: ["--sp-paper", "--sp-ink", "--sp-ink-2", "--sp-accent", "--sp-line", "--sp-fill", "--sp-on-fill", "--sp-glass", "--sp-haze", "--sp-sans"],
    sceneProps: ["lift", "paperColor"],
  },
  {
    slug: "writer-hero",
    name: "Writer hero",
    kind: "Hero",
    use: "A calm writing app hero: one autumn tree on a hill",
    description:
      "A complete landing-page hero for a writing tool, a reader or any calm product. A pill logo with a star, navigation with two buttons, an outlined badge, a large two-line headline with one orange word, a lede, two actions, map coordinates with thin crosses and a row of logos. Behind it, the Lone tree scene in fine, colourful ASCII: one autumn tree on a hill lets its leaves go, clouds drift behind and halftone arcs mark the sky.",
    piece: "lone-tree",
    component: "WriterHero",
    tags: ["hero", "landing page", "writing", "ai", "calm", "tree", "autumn", "light", "minimal"],
    parts: ["Pill logo, navigation and two buttons", "Outlined badge with a star", "Two-line headline with one orange word", "Lede and two actions", "Coordinates with thin crosses", "A row of logos", "The animated Lone tree scene, with its Pause button"],
    prefix: "wr-",
    example: `brand="Quillmere"
title="The AI"
accent="workspace"
titleEnd="for one thing at a time."
cta={{ label: "Explore Quillmere", href: "/signup" }}`,
    props: ["brand", "links", "login", "start", "badge", "title", "accent", "titleEnd", "lede", "cta", "secondary", "place", "logos"],
    cssVars: ["--wr-paper", "--wr-ink", "--wr-ink-2", "--wr-accent", "--wr-line", "--wr-sans", "--wr-mono"],
    sceneProps: ["wind", "paperColor"],
  },
  {
    slug: "eclipse-hero",
    name: "Eclipse hero",
    kind: "Hero",
    use: "A cinematic AI hero: a dark planet rises over violet dunes",
    description:
      "A complete landing-page hero for an AI platform, an infrastructure product or a launch. A bolt logo, navigation with a pill on the current page, two buttons, a trust line with three round marks, a two-line headline whose last word glows peach, a lede, two actions and four numbers with icons between hairlines. Behind it, the Dune eclipse scene in fine, colourful ASCII: a dark planet with a burning rim rises behind dunes of violet sand, light creeps along the ridges and a dotted orbit turns around it.",
    piece: "dune-eclipse",
    component: "EclipseHero",
    tags: ["hero", "landing page", "ai", "platform", "space", "planet", "dark", "purple", "cinematic"],
    parts: ["Bolt logo, navigation and two buttons", "Trust line with three round marks", "Two-line headline with a peach word", "Lede and two actions", "Four numbers with icons", "The animated Dune eclipse scene, with its Pause button"],
    prefix: "ec-",
    example: `brand="Eclivane"
title="Intelligence designed to"
accent="evolve"
cta={{ label: "Get started", href: "/signup" }}`,
    props: ["brand", "links", "current", "login", "trust", "title", "accent", "lede", "cta", "secondary", "stats"],
    cssVars: ["--ec-paper", "--ec-ink", "--ec-ink-2", "--ec-accent", "--ec-line", "--ec-sans"],
    sceneProps: ["light", "wind", "glowColor", "nightColor"],
  },
  {
    slug: "orbit-hero",
    name: "Orbit hero",
    kind: "Hero",
    use: "A bold AI agents hero: the Earth at night with app tiles in orbit",
    description:
      "A complete landing-page hero for AI agents, an automation product or an integrations platform. A petal logo, navigation with a drop-down menu, two buttons, a badge with a glowing star, a heavy two-line headline whose last word is red over a brush stroke, a lede and two actions. Behind it, the Orbit Earth scene in fine, colourful ASCII: the Earth turns at night with its cities lit, a red rim burns around it, app tiles travel on two orbits and red clouds roll in from both sides.",
    piece: "orbit-earth",
    component: "OrbitHero",
    tags: ["hero", "landing page", "ai", "agents", "automation", "earth", "space", "red", "dark"],
    parts: ["Petal logo, a drop-down menu and two buttons", "Badge with a glowing star", "Heavy two-line headline with a red word over a brush stroke", "Lede and two actions", "The animated Orbit Earth scene, with its Pause button"],
    prefix: "ob-",
    example: `brand="Orbelo"
title={["Agents that think", "Work that"]}
accent="ships"
cta={{ label: "Get started", href: "/signup" }}`,
    props: ["brand", "links", "login", "badge", "title", "accent", "lede", "cta", "secondary"],
    cssVars: ["--ob-paper", "--ob-ink", "--ob-ink-2", "--ob-accent", "--ob-line", "--ob-sans"],
    sceneProps: ["spin", "apps", "glowColor", "nightColor"],
  },
  {
    slug: "glow-hero",
    name: "Glow hero",
    kind: "Hero",
    use: "An interior shop hero: six moods that change the light in the room",
    description:
      "A complete landing-page hero for a lighting, furniture or home brand, laid over a glass board on the wall of a real-feeling room. A script logo, navigation, search and a bag, an icon rail, a hand-drawn script word, a line, a button, six moods, and four lamps with prices. The moods work: Warm, Bright, Mood, Nature, Focus and Relax change the lamplight and the sun in the room behind, down to evening. The arrows light one lamp at a time. Behind it, the Pendant lamp scene in fine, colourful ASCII: an alabaster lamp swings over a sage wall, leaves move in the window light and a wool chair catches the glow.",
    piece: "pendant-lamp",
    component: "GlowHero",
    tags: ["hero", "landing page", "shop", "interior", "lamp", "furniture", "green", "warm", "interactive"],
    parts: ["Script logo, navigation, search and a bag", "Icon rail", "Hand-drawn script word, a line and a button", "Six moods that light the room", "Four lamps with prices, and arrows that light one at a time", "The animated Pendant lamp scene, with its Pause button"],
    prefix: "gw-",
    example: `brand="Glimmora"
word="glow"
title="Thoughtful lighting for warmer, brighter spaces."
cta={{ label: "Explore collection", href: "/shop" }}`,
    props: ["brand", "links", "current", "kicker", "word", "title", "cta", "store", "moods", "mood", "lamps"],
    cssVars: ["--gw-paper", "--gw-ink", "--gw-dark", "--gw-accent", "--gw-cream", "--gw-line", "--gw-script", "--gw-sans"],
    sceneProps: ["lamp", "sun", "lampColor", "pick", "panel", "drop", "roomColor"],
  },
];

export const templateBySlug = (slug: string) => TEMPLATES.find((t) => t.slug === slug);

/** Where the zip of a template is served (written by scripts/templates.ts). */
export const zipPath = (slug: string) => `/templates/${slug}.zip`;
