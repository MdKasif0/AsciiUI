import type { AsciiCategory } from "@/ascii/meta";
import type { Job } from "@/animations/catalog";
import type { StyleName } from "@/animations/runtime/ascii-stage";

/** The line under each section heading on /components. Typed by category, so a new one needs a note. */
export const CATEGORY_NOTES: Record<AsciiCategory, string> = {
  loaders: "Spinners, bars and dots for the wait.",
  text: "Words that type, scramble and glitch into place.",
  buttons: "Buttons drawn in characters, with real focus and press states.",
  cards: "Windows, cards and tickets to hold your content.",
  dividers: "Breaks between sections that still look drawn.",
  empty: "Something kind to show when there is nothing yet.",
  data: "Charts, tables and plans, from one line of text to a whole panel.",
  live: "Rankings, streams and monitors you feed with your own data.",
  explain: "Diagrams that walk through how a system works.",
  lettering: "Display type, boards and tickers set in characters.",
  interface: "Menus, tabs, dialogs, boards, code, JSON, notes and chats for app screens.",
  forms: "Text, passwords, cards, colours, hours, dates, files and signatures, with real inputs underneath.",
};

/** The line under each section heading on /animations. */
export const JOB_NOTES: Record<Job, string> = {
  "Hero backgrounds": "Full-bleed scenes to sit behind a headline.",
  "Brand and content": "Your logo, images and video, redrawn in glyphs.",
  "Transitions and loaders": "Motion for waits, reveals and page changes.",
  "Interaction and states": "Pieces that answer the cursor, and error pages worth a pause.",
};

/** The component that leads each category, large, and the piece that leads each job: in the libraries and on the category pages. */
export const COMPONENT_LEADS = ["orbiting-box", "block-banner", "slide-button", "weather-card", "treemap", "process-monitor", "org-chart", "display-title", "event-calendar", "seat-map"];
export const PIECE_LEADS = ["tokyo-fireworks", "little-town", "stage-curtain", "night-owl"];

/** A few characters of each look, for its filter chip. */
export const STYLE_SWATCHES: Record<StyleName, string> = {
  classic: ":=#@", detailed: "il8@", blocks: "░▒▓█", braille: "⣀⣤⣶⣿", dots: "·•●",
  dither: "▚▞▚", tiles: "▪■▪", bricks: "▬▬", phosphor: ".:+", sparse: ". ·",
};
