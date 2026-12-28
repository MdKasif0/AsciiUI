import type { Converted } from "./python";

// Reads what Recording.pack in ascii_video.py writes: clips converted ahead of time for the Tools page
// (public/video/*.bin, made by scripts/video-samples.ts), so it can show them without starting Python.

export type Recorded = { fps: number; frames: number; columns: number; rows: number; chars: string; frame: (n: number) => Converted };

/** A length (4 bytes), that much JSON, then the gzipped planes. */
export async function readRecording(url: string): Promise<Recorded> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  const file = await r.arrayBuffer(), size = new DataView(file).getUint32(0);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, size))) as Omit<Recorded, "frame">;
  const d = new Uint8Array(await new Response(new Blob([new Uint8Array(file, 4 + size)]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
  const { columns, rows, frames, chars } = head, n = columns * rows, all = n * frames;
  for (let p = 0; p < 3; p++) for (let i = n; i < all; i++) d[p * all + i] += d[p * all + i - n]; // undo "what changed"
  const ink = new Uint8Array(n * 3);
  return {
    ...head,
    frame(f) {
      const at = f * n;
      for (let i = 0; i < n; i++) {
        const hi = d[all + at + i], lo = d[2 * all + at + i];
        ink[i * 3] = ((hi & 248) * 255) / 248; ink[i * 3 + 1] = ((((hi & 7) << 5) | ((lo & 224) >> 3)) * 255) / 252; ink[i * 3 + 2] = ((lo & 31) * 255) / 31;
      }
      return { columns, rows, chars, index: d.subarray(at, at + n), ink };
    },
  };
}
