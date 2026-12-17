// Pages that moved. Each old URL keeps a tiny static page that sends the visitor on (the site is a static
// export, so there is no server redirect of our own), and public/_redirects does it at the host first.
// check:prompts keeps this list, those pages and public/_redirects in step.

/** Animated scenes that were components and are now animation pieces. */
export const MOVED: Record<string, string> = {
  "matrix-rain": "/animations/matrix-rain/",
  starfield: "/animations/starfield/",
  "ripple-field": "/animations/ripple-field/",
  "drifting-dunes": "/animations/drifting-dunes/",
};
