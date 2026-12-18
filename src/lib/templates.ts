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
];

export const templateBySlug = (slug: string) => TEMPLATES.find((t) => t.slug === slug);

/** Where the zip of a template is served (written by scripts/templates.ts). */
export const zipPath = (slug: string) => `/templates/${slug}.zip`;
