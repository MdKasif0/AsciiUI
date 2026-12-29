/** Where a component's finished prompt is, as a text file: scripts/llms.ts writes them with buildPrompt, from the component's own source. "home" is the home page's. */
export const promptSrc = (slug: string) => `/prompts/${slug}.txt`;
