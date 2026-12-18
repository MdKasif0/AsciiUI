"use client";

import { useSyncExternalStore } from "react";
import { TEMPLATE_COMPONENTS } from "@/animations/templates";

const still = () => new URLSearchParams(window.location.search).has("still");
const noop = () => () => {};

/** A template on its preview page. Cards load it with ?still=1: the scene holds one frame, so a grid of them stays light. */
export function PreviewHost({ slug }: { slug: string }) {
  const Template = TEMPLATE_COMPONENTS[slug];
  const paused = useSyncExternalStore(noop, still, () => false);
  return <Template scene={paused ? { paused: true } : undefined} />;
}
