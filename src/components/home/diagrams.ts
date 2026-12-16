// Small original diagrams for "How it works". Same rules as the components:
// printable ASCII plus box-drawing and block characters only. Each row is
// padded to one width so boxes line up.

const pad = (rows: string[]) => {
  const w = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => r.padEnd(w)).join("\n");
};

export const BROWSE = pad([
  "┌──────┐ ┌──────┐ ┌──────┐",
  "│ ░▒▓█ │ │ \\ | /│ │ ▁▃▅▇ │",
  "│ ░▒▓█ │ │ - * -│ │ ▁▃▅▇ │",
  "└──────┘ └──────┘ └──────┘",
  "┌──────┐ ┏━━━━━━┓ ┌──────┐",
  "│ .:*# │ ┃[ ok ]┃ │ >_   │",
  "└──────┘ ┗━━━━━━┛ └──────┘",
]);

export const COPY = pad([
  "┌─ prompt ───────────────┐",
  "│ Add the ASCII ...      │",
  "│ <source>               │",
  "│ ░░░░░░░░░░░░░░░░       │",
  "│ </source>              │",
  "└────────────────────────┘",
  "        [ copied ]        ",
]);

export const PASTE = pad([
  "┌─ your AI tool ─────────┐",
  "│ > paste prompt         │",
  "│   reading project...   │",
  "│ + spinner.tsx          │",
  "│ ok 1 file added        │",
  "│ > _                    │",
  "└────────────────────────┘",
]);
