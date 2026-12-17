import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The day of the build, for the "New" tag (src/lib/new.ts): the same value on the server and in the browser.
  env: { NEXT_PUBLIC_BUILD_DATE: new Date().toISOString().slice(0, 10) },
  // Fully static site: `next build` writes plain HTML/CSS/JS to /out.
  output: "export",
  // Emit /components/index.html so any static host serves clean URLs.
  trailingSlash: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
