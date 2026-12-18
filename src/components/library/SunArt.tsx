// A sun setting on a flat horizon, in text: an original drawing for the /components hero. Decoration only.

const W = 40; // columns
const R = 9; // sun radius in rows

function draw() {
  const rows: string[] = [];
  for (let y = R; y > 0; y--) {
    let line = "";
    for (let x = 0; x < W; x++) {
      const d = Math.hypot((x - W / 2 + 0.5) / 2, y - 0.5);
      // The lower half is cut by bands, like a retro sun; the fill gets heavier toward the horizon.
      const gap = y <= 4 && y % 2 === 0;
      if (d < R - 0.5) line += gap ? " " : y > 7 ? "." : y > 5 ? ":" : y > 2 ? "=" : "#";
      else if (d < R + 0.3) line += ".";
      else line += " ";
    }
    rows.push(line.trimEnd());
  }
  rows.push("- - . . " + "_".repeat(W - 16) + " . . - -");
  rows.push("  .  :: " + " ".repeat(W - 16) + " ::  .");
  return rows.join("\n");
}

export const SUN = draw();

export function SunArt({ className, text = "text-[12px] leading-[1.15]" }: { className?: string; text?: string }) {
  return (
    <div aria-hidden="true" inert className={className}>
      <span className="absolute -top-[22px] left-[6%] text-[14px] text-accent">+</span>
      <span className="absolute top-[10px] -left-[18px] text-[12px] text-accent/70">+</span>
      <span className="absolute -top-[30px] right-[8%] text-[14px] text-accent">+</span>
      <pre className={`ascii text-accent ${text}`}>{SUN}</pre>
    </div>
  );
}
