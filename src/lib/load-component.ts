"use client";
// How a page gets the code of the components it shows. Each one is a file of its own, so a page carries only its own.
import dynamic from "next/dynamic";
import { createContext, createElement, lazy, useContext, type ComponentType, type Ref } from "react";
import { META } from "@/ascii/meta";

/** Props every ASCII component accepts. Animated ones also take speed and paused. */
export type BaseAsciiProps = { color?: string; className?: string; speed?: number; paused?: boolean };

/**
 * With the page: for what it opens with. The page's HTML asks for the file early, and the component wakes up in place.
 * Every import() is written out, inside dynamic(), so the bundler can tell which file that is.
 */
const WITH_PAGE: Record<string, ComponentType<BaseAsciiProps>> = {
  "line-spinner": dynamic(() => import("@/ascii/line-spinner")),
  "block-banner": dynamic(() => import("@/ascii/block-banner")),
  "bracket-button": dynamic(() => import("@/ascii/bracket-button")),
  "terminal-window": dynamic(() => import("@/ascii/terminal-window")),
  "wave-divider": dynamic(() => import("@/ascii/wave-divider")),
  "block-progress-bar": dynamic(() => import("@/ascii/block-progress-bar")),
  "bouncing-ball": dynamic(() => import("@/ascii/bouncing-ball")),
  "wave-bars": dynamic(() => import("@/ascii/wave-bars")),
  "typewriter": dynamic(() => import("@/ascii/typewriter")),
  "boxed-button": dynamic(() => import("@/ascii/boxed-button")),
  "orbiting-box": dynamic(() => import("@/ascii/orbiting-box")),
  "typing-dots": dynamic(() => import("@/ascii/typing-dots")),
  "glitch-text": dynamic(() => import("@/ascii/glitch-text")),
  "loading-button": dynamic(() => import("@/ascii/loading-button")),
  "box-card": dynamic(() => import("@/ascii/box-card")),
  "scramble-reveal": dynamic(() => import("@/ascii/scramble-reveal")),
  "ticket-stub": dynamic(() => import("@/ascii/ticket-stub")),
  "scissors-cut-line": dynamic(() => import("@/ascii/scissors-cut-line")),
  "not-found": dynamic(() => import("@/ascii/not-found")),
  "empty-inbox": dynamic(() => import("@/ascii/empty-inbox")),
  "sparkline": dynamic(() => import("@/ascii/sparkline")),
  "bar-chart": dynamic(() => import("@/ascii/bar-chart")),
  "contribution-graph": dynamic(() => import("@/ascii/contribution-graph")),
  "uptime-bars": dynamic(() => import("@/ascii/uptime-bars")),
  "terminal-demo": dynamic(() => import("@/ascii/terminal-demo")),
  "ranked-bars": dynamic(() => import("@/ascii/ranked-bars")),
  "latency-spread": dynamic(() => import("@/ascii/latency-spread")),
  "candles": dynamic(() => import("@/ascii/candles")),
  "process-monitor": dynamic(() => import("@/ascii/process-monitor")),
  "log-stream": dynamic(() => import("@/ascii/log-stream")),
  "bullet-meter": dynamic(() => import("@/ascii/bullet-meter")),
  "stat-strip": dynamic(() => import("@/ascii/stat-strip")),
  "funnel": dynamic(() => import("@/ascii/funnel")),
  "bubble-plot": dynamic(() => import("@/ascii/bubble-plot")),
  "dot-map": dynamic(() => import("@/ascii/dot-map")),
  "flow-map": dynamic(() => import("@/ascii/flow-map")),
  "rollout-gates": dynamic(() => import("@/ascii/rollout-gates")),
  "cache-path": dynamic(() => import("@/ascii/cache-path")),
  "job-queue": dynamic(() => import("@/ascii/job-queue")),
  "git-graph": dynamic(() => import("@/ascii/git-graph")),
  "display-title": dynamic(() => import("@/ascii/display-title")),
  "split-flap": dynamic(() => import("@/ascii/split-flap")),
  "status-ticker": dynamic(() => import("@/ascii/status-ticker")),
  "countdown": dynamic(() => import("@/ascii/countdown")),
  "credits-roll": dynamic(() => import("@/ascii/credits-roll")),
  "file-tree": dynamic(() => import("@/ascii/file-tree")),
  "diff-view": dynamic(() => import("@/ascii/diff-view")),
  "keycaps": dynamic(() => import("@/ascii/keycaps")),
  "stepper": dynamic(() => import("@/ascii/stepper")),
  "toast-stack": dynamic(() => import("@/ascii/toast-stack")),
  "hold-button": dynamic(() => import("@/ascii/hold-button")),
  "pricing-card": dynamic(() => import("@/ascii/pricing-card")),
  "line-chart": dynamic(() => import("@/ascii/line-chart")),
  "qr-code": dynamic(() => import("@/ascii/qr-code")),
  "command-palette": dynamic(() => import("@/ascii/command-palette")),
  "chat-thread": dynamic(() => import("@/ascii/chat-thread")),
  "accordion": dynamic(() => import("@/ascii/accordion")),
  "code-input": dynamic(() => import("@/ascii/code-input")),
  "date-picker": dynamic(() => import("@/ascii/date-picker")),
  "drop-zone": dynamic(() => import("@/ascii/drop-zone")),
  "text-field": dynamic(() => import("@/ascii/text-field")),
  "select-menu": dynamic(() => import("@/ascii/select-menu")),
  "range-slider": dynamic(() => import("@/ascii/range-slider")),
  "toggle-switch": dynamic(() => import("@/ascii/toggle-switch")),
  "tabs": dynamic(() => import("@/ascii/tabs")),
  "modal-dialog": dynamic(() => import("@/ascii/modal-dialog")),
  "audio-player": dynamic(() => import("@/ascii/audio-player")),
  "data-table": dynamic(() => import("@/ascii/data-table")),
  "donut-chart": dynamic(() => import("@/ascii/donut-chart")),
  "receipt": dynamic(() => import("@/ascii/receipt")),
  "signature-pad": dynamic(() => import("@/ascii/signature-pad")),
  "seat-map": dynamic(() => import("@/ascii/seat-map")),
  "star-rating": dynamic(() => import("@/ascii/star-rating")),
  "tag-input": dynamic(() => import("@/ascii/tag-input")),
  "kanban-board": dynamic(() => import("@/ascii/kanban-board")),
  "action-menu": dynamic(() => import("@/ascii/action-menu")),
  "code-block": dynamic(() => import("@/ascii/code-block")),
  "meeting-planner": dynamic(() => import("@/ascii/meeting-planner")),
  "gantt-chart": dynamic(() => import("@/ascii/gantt-chart")),
  "cohort-grid": dynamic(() => import("@/ascii/cohort-grid")),
  "color-picker": dynamic(() => import("@/ascii/color-picker")),
  "availability-grid": dynamic(() => import("@/ascii/availability-grid")),
  "password-field": dynamic(() => import("@/ascii/password-field")),
  "payment-card": dynamic(() => import("@/ascii/payment-card")),
  "json-viewer": dynamic(() => import("@/ascii/json-viewer")),
  "callout-tip": dynamic(() => import("@/ascii/callout-tip")),
  "weather-card": dynamic(() => import("@/ascii/weather-card")),
  "waterfall-chart": dynamic(() => import("@/ascii/waterfall-chart")),
  "sankey-chart": dynamic(() => import("@/ascii/sankey-chart")),
  "treemap": dynamic(() => import("@/ascii/treemap")),
  "schedule-builder": dynamic(() => import("@/ascii/schedule-builder")),
  "filter-builder": dynamic(() => import("@/ascii/filter-builder")),
  "poll": dynamic(() => import("@/ascii/poll")),
  "slide-button": dynamic(() => import("@/ascii/slide-button")),
  "event-calendar": dynamic(() => import("@/ascii/event-calendar")),
  "page-ruler": dynamic(() => import("@/ascii/page-ruler")),
  "compare-slider": dynamic(() => import("@/ascii/compare-slider")),
  "avatar-group": dynamic(() => import("@/ascii/avatar-group")),
  "slope-chart": dynamic(() => import("@/ascii/slope-chart")),
  "org-chart": dynamic(() => import("@/ascii/org-chart")),
};

/** Later, by itself: for a preview that is a picture until it comes near the screen (src/components/library/ArtPreview.tsx). */
export const loadComponent = (slug: string): Promise<{ default: ComponentType<BaseAsciiProps> }> => import(`../ascii/${slug}.tsx`);
const LATER: typeof WITH_PAGE = Object.fromEntries(META.map((m) => [m.slug, lazy(() => loadComponent(m.slug))]));

/** Set around a preview that comes later, so that the page's HTML does not ask for its file. */
export const Later = createContext(false);

/** A component by its slug, loaded the way the preview around it asks for. */
export function part<P = BaseAsciiProps>(slug: string) {
  return function Part(props: P & { ref?: Ref<unknown> }) {
    return createElement((useContext(Later) ? LATER : WITH_PAGE)[slug], props as BaseAsciiProps);
  };
}
