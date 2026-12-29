import type { ComponentType } from "react";
import { COMPONENT_EXAMPLES } from "@/lib/component-examples";
import { PREVIEWS } from "@/lib/component-previews";
import { part, type BaseAsciiProps } from "@/lib/load-component";
import { META, type AsciiMeta } from "./meta";

export { CATEGORIES, META, type AsciiCategory, type AsciiMeta } from "./meta";
export type { BaseAsciiProps } from "@/lib/load-component";

/** example: demo props for the site's previews (data components show an empty state without data). */
export type AsciiEntry = AsciiMeta & { Component: ComponentType<BaseAsciiProps>; example: Record<string, unknown> };

/** Metadata joined with the live component, in library order. Live data components show through a site-only feed. */
export const registry: AsciiEntry[] = META.map((m) => ({ ...m, Component: PREVIEWS[m.slug] ?? part(m.slug), example: COMPONENT_EXAMPLES[m.slug] ?? {} }));

export const getEntry = (slug: string) => registry.find((e) => e.slug === slug);
