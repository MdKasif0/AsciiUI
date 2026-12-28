// The page's side of Python: starts the worker (public/python/worker.mjs) and asks it for frames. `pnpm python` puts
// the runtime this names into public/python/, from the pyodide package and vendor/.

/** The version of Pyodide, also in the runtime's address, so a new one is never mixed with a cached old one. */
export const PYODIDE = "314.0.8";
/** What starting it downloads the first time, uncompressed. scripts/python.ts checks it. */
export const DOWNLOAD_MB = 16;

export const LOOKS = { sharp: "Sharp", classic: "Classic", blocks: "Blocks", braille: "Braille", outline: "Outline", digital: "Digital" } as const;
export type Look = keyof typeof LOOKS;
/** The arguments of AsciiVideo in ascii_video.py. */
export type Options = { columns: number; look: Look; colour: string; contrast: number; brightness: number; detail: number; invert: boolean };

/** One converted frame: which of `chars` each cell holds, and its red, green and blue. */
export type Converted = { columns: number; rows: number; chars: string; index: Uint8Array; ink: Uint8Array };
type Answer = Converted & { ms: number; looks: (Converted & { look: Look })[]; page: string };
type Pixels = { pixels: Uint8ClampedArray; w: number; h: number };

export class Python {
  private worker = new Worker(`/python/worker.mjs?v=${PYODIDE}`, { type: "module" });
  private waiting = new Map<number, { done: (a: Answer) => void; fail: (e: Error) => void }>();
  private next = 1;

  constructor(on: { step: (step: string) => void; ready: () => void; fail: (message: string) => void }) {
    const fail = (message: string) => { for (const w of this.waiting.values()) w.fail(new Error(message)); this.waiting.clear(); on.fail(message); };
    this.worker.onmessage = ({ data }) => {
      if (data.type === "step") on.step(data.step);
      else if (data.type === "ready") on.ready();
      else if (data.type === "fail") fail(data.message);
      else { const w = this.waiting.get(data.id); this.waiting.delete(data.id); if (data.error) w?.fail(new Error(data.error)); else w?.done(data); }
    };
    this.worker.onerror = (e) => fail(e.message || "The worker did not start");
  }

  private ask(message: object, move: Transferable[] = []) {
    const id = this.next++;
    return new Promise<Answer>((done, fail) => { this.waiting.set(id, { done, fail }); this.worker.postMessage({ ...message, id }, move); });
  }
  set(options: Options) { this.worker.postMessage({ type: "set", options }); }
  frame(p: Pixels) { return this.ask({ type: "frame", ...p }, [p.pixels.buffer]); }
  looks(p: Pixels) { return this.ask({ type: "looks", ...p }, [p.pixels.buffer]).then((a) => a.looks); }
  /** Starts a recording; `keep` each of its frames in order, then ask for the `page`. */
  record(fps: number) { this.worker.postMessage({ type: "record", fps }); }
  keep(p: Pixels) { return this.ask({ type: "keep", ...p }, [p.pixels.buffer]); }
  page(title: string, tint: number, paper: string) { return this.ask({ type: "page", title, tint, paper }).then((a) => a.page); }
  stop() { this.worker.terminate(); for (const w of this.waiting.values()) w.fail(new Error("Stopped")); this.waiting.clear(); }
}

/** The size in samples of a picture `columns` characters wide: two across and four down in each. Rows as in AsciiVideo.rows. */
export function samples(columns: number, width: number, height: number) {
  return { w: columns * 2, h: Math.max(1, Math.round((columns * height) / width / 2)) * 4 };
}
