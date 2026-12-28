"""Turn a video into ASCII art with NumPy.

AsciiUI · Video to ASCII · https://asciiui.site/tools/video-to-ascii/
MIT licence. Free for personal and commercial use. No credit needed.

The website runs this very file in the browser. You can use it in two more ways.

In a terminal (pip install numpy opencv-python):

    python ascii_video.py clip.mp4
    python ascii_video.py clip.mp4 --look outline --columns 160 --colour "#8fd3ff"
    python ascii_video.py clip.mp4 --save clip.html        # a web page that plays it, with nothing to install

In your own code:

    from ascii_video import AsciiVideo
    art = AsciiVideo(columns=120, look="sharp")
    index, colour = art.convert(frame)      # frame: height x width x 3, RGB, 0 to 255
    print(art.text(index))
"""

import numpy as np

__version__ = "1.0.0"

# Each cell of the drawing is read as 2 x 4 square samples, because a character is twice as tall as it is wide.
ACROSS, DOWN = 2, 4

# How much of each of those 8 samples a printable character covers, 00 to 99, from space to ~ (JetBrains Mono).
SHAPES = """
0000000000000000 0808181814140101 1616212100000000 1212414444410101 2629463537550607 2913502830670102 2017502149630301
0808111100000000 0926360132080119 2609013608321901 0101393923230000 0000303018180000 0000000009101605 0000131305050000
0000000013130101 0029092936021500 2121424241410202 1912182926450203 2121114046310203 2326153931420202 0215361933460001
2621392530420202 0611452543430202 2831113920200100 2121434343430202 2222424416310100 0000131312120101 0000131310101705
0000262620260000 0000242424240000 0000262626200000 2016103926030200 2022425045442714 1212343445450101 2721464345440201
2122361041300202 2719353646410200 2624462045220202 2725462336000100 2122383142440202 1515474735350101 2424181832320202
0015003634400201 1517483635410101 1500350042250203 2423585635350101 2214574135590102 2121363642410202 2723454537020100
2121363642420226 2722464436390101 2121382831440202 2929181818180101 1515363642420202 1616363533320101 2222555452510101
1717333238400101 1616363518180101 2327093049220202 2617350135011417 2900290902360015 1726013501351714 1111302900000000
0000000000002525 1405000000000000 0000294050520302 1500473746420202 0000353041280202 0015374742460202 0000363748370202
0826482931050100 0000374039461528 1500473735360101 0712262228440203 0020243300362419 1500383443400101 3303290725310002
0000494548480202 0000403735360101 0000353541410101 0000403746422302 0000374042460223 0000383935000100 0000412736500202
1200512531230002 0000303041410202 0000313134340101 0000434250500101 0000323337370101 0000313130312004 0000244346260202
0532312309270123 1414181818180707 3205262929072301 0000302407120000
"""

_PRINTABLE = "".join(chr(c) for c in range(32, 127))
_COVER = np.array([[int(row[i:i + 2]) for i in range(0, 16, 2)] for row in SHAPES.split()], np.float32) / 99

_BARS = np.array([0.5 if c in "|[]{}()_" else 0 for c in _PRINTABLE], np.float32)

# Quarter blocks in the order of their bits: 1 top left, 2 top right, 4 bottom left, 8 bottom right.
_QUARTERS = " \u2598\u259d\u2580\u2596\u258c\u259e\u259b\u2597\u259a\u2590\u259c\u2584\u2599\u259f\u2588"
_BRAILLE = "".join(chr(0x2800 + i) for i in range(256))
_BRAILLE_BITS = np.array([1, 8, 2, 16, 4, 32, 64, 128])
# An ordered dither: the point at which each of a cell's 8 samples turns on.
_DITHER = (np.array([0, 4, 6, 2, 1, 5, 7, 3], np.float32) + 0.5) / 8

LOOKS = {
    "sharp": _PRINTABLE,            # the character whose shape is closest to the picture
    "classic": " .:-=+*#%@",        # ten characters, from empty to full
    "blocks": _QUARTERS,            # quarter blocks: the most solid
    "braille": _BRAILLE,            # eight dots in every character: the finest
    "outline": " .:-=+*#%@|/_\\",   # strokes along the edges, light characters between them
    "digital": " .01",              # ones and zeros
}


def _hex(colour):
    c = colour.lstrip("#")
    return np.array([int(c[i:i + 2], 16) for i in (0, 2, 4)], np.float32)


class AsciiVideo:
    """Turns frames into characters, one after another. It remembers the last frame to keep still parts from flickering."""

    def __init__(self, columns=120, look="sharp", colour="original", contrast=1.0, brightness=1.0, detail=0.6, invert=False, steady=0.6):
        if look not in LOOKS:
            raise ValueError(f"look must be one of {', '.join(LOOKS)}")
        self.columns, self.look, self.chars = int(columns), look, LOOKS[look]
        # "original", one colour ("#f6c21c"), or a blend from dark to bright ("#3a1c71,#ffaf7b")
        self.colour = colour
        # detail: how much fine texture (fur, leaves, steam) is brought out of its surroundings, 0 to 1
        self.contrast, self.brightness, self.detail, self.invert, self.steady = contrast, brightness, detail, invert, steady
        self._last = self._ink = None

    def rows(self, width, height):
        """How many rows keep the picture's proportions."""
        return max(1, round(self.columns * height / width / 2))

    def convert(self, frame):
        """One RGB frame in; the number of each cell's character in `self.chars`, and its colour, out."""
        frame = np.asarray(frame)
        rows = self.rows(frame.shape[1], frame.shape[0])
        if frame.shape[:2] != (rows * DOWN, self.columns * ACROSS):
            frame = shrink(frame, self.columns * ACROSS, rows * DOWN)
        # rows x columns x 8 samples x 3 colours
        cells = frame[..., :3].reshape(rows, DOWN, self.columns, ACROSS, 3).transpose(0, 2, 1, 3, 4).reshape(rows, self.columns, 8, 3).astype(np.float32)
        light = cells @ np.array([0.2126, 0.7152, 0.0722], np.float32) / 255
        around = blur(light.mean(2), max(2, self.columns // 40))[..., None]
        light = light + (light - around) * 2.2 * self.detail
        tone = np.clip((light - 0.5) * self.contrast + 0.5, 0, 1) ** (1 / max(self.brightness, 0.05))
        # Small changes are held back and large ones pass, so film grain does not make the characters jump.
        if self._last is not None and self._last.shape == tone.shape:
            change = tone - self._last
            tone = self._last + change * np.clip(np.abs(change) / 0.12, 1 - self.steady, 1)
        self._last = tone
        drawn = 1 - tone if self.invert else tone
        return self._pick(drawn).astype(np.uint8), self._paint(cells.mean(2), tone.mean(2))

    def text(self, index):
        """The drawing as plain text, one line a row."""
        letters = np.array(list(self.chars))
        return "\n".join("".join(row).rstrip() for row in letters[index])

    def _pick(self, tone):
        mean = tone.mean(2)
        if self.look == "sharp":
            return self._closest(tone, mean)
        if self.look == "blocks":
            half = (tone[..., [0, 1, 4, 5]] + tone[..., [2, 3, 6, 7]]) / 2
            return ((half > np.array([0.3, 0.55, 0.65, 0.2], np.float32)) * np.array([1, 2, 4, 8])).sum(2)
        if self.look == "braille":
            return ((tone > _DITHER) * _BRAILLE_BITS).sum(2)
        if self.look == "outline":
            return self._edges(tone, mean)
        if self.look == "digital":
            noise = np.random.default_rng(7).integers(0, 2, mean.shape)
            return np.where(mean < 0.1, 0, np.where(mean < 0.24, 1, 2 + noise))
        return np.rint(mean * 9).astype(int)

    def _closest(self, tone, mean):
        # A character never covers its whole cell, so the picture is scaled to what the fullest one can do; the
        # differences inside a cell are stretched, so an edge picks a character that leans its way.
        want = np.clip(mean[..., None] + (tone - mean[..., None]) * 1.8, 0, 1) * 0.56
        # The nearest in 8 dimensions: |a - b|^2 = |a|^2 - 2ab + |b|^2, where |a|^2 is the same for every character.
        far = (_COVER ** 2).sum(1) - 2 * (want.reshape(-1, 8) @ _COVER.T)
        # Bars and brackets are for edges: over an even tone they would draw stripes that are not in the picture.
        even = np.clip(1 - np.ptp(tone, axis=2).reshape(-1, 1) / 0.25, 0, 1)
        return (far + even * _BARS).argmin(1).reshape(mean.shape)

    def _edges(self, tone, mean):
        rows, columns = mean.shape
        whole = tone.reshape(rows, columns, DOWN, ACROSS).transpose(0, 2, 1, 3).reshape(rows * DOWN, columns * ACROSS)
        p = np.pad(whole, 1, mode="edge")
        gx = (p[:-2, 2:] + 2 * p[1:-1, 2:] + p[2:, 2:]) - (p[:-2, :-2] + 2 * p[1:-1, :-2] + p[2:, :-2])
        gy = (p[2:, :-2] + 2 * p[2:, 1:-1] + p[2:, 2:]) - (p[:-2, :-2] + 2 * p[:-2, 1:-1] + p[:-2, 2:])
        cell = lambda a: a.reshape(rows, DOWN, columns, ACROSS).sum((1, 3))
        # Doubling the angle lets both sides of a line agree instead of cancelling out.
        xx, yy, xy = cell(gx * gx), cell(gy * gy), cell(gx * gy)
        angle = 0.5 * np.arctan2(2 * xy, xx - yy)   # across the edge: 0 is a vertical line
        strength = np.sqrt((xx + yy) / 8)
        turn = np.rint(angle / (np.pi / 4)).astype(int) % 4
        stroke = np.array([10, 11, 12, 13])[turn]   # | / _ \\
        return np.where(strength > 0.42, stroke, np.rint(np.clip(mean - 0.15, 0, 1) * 5).astype(int))

    def _paint(self, colour, tone):
        if self.colour == "original":
            if self.invert:
                # Dark ink for a white page.
                return self._hold(colour * np.minimum(1, 150 / np.maximum(colour.max(2, keepdims=True), 1)))
            # The character's shape already carries the light, so the ink is lifted towards the brightest it can be.
            top = colour.max(2, keepdims=True)
            ink = colour * (0.7 + 0.3 * 255 / np.maximum(top, 40))
        else:
            ends = [_hex(c) for c in self.colour.split(",")]
            t = tone[..., None]
            ink = ends[0] * (1 - t) + ends[-1] * t
        return self._hold(ink)

    def _hold(self, ink):
        """Keeps a cell's ink until it has changed enough to see."""
        if self._ink is not None and self._ink.shape == ink.shape:
            still = np.abs(ink - self._ink).max(2, keepdims=True) < 14 * self.steady
            ink = np.where(still, self._ink, ink)
        self._ink = ink
        return np.clip(ink, 0, 255).astype(np.uint8)


class Recording:
    """Converted frames, kept small: each is stored as what changed since the one before, then compressed."""

    def __init__(self, art, fps):
        self.art, self.fps, self.index, self.ink = art, fps, [], []

    def add(self, index, colour):
        c = colour.astype(np.uint16)
        self.index.append(index)
        self.ink.append((c[..., 0] >> 3) << 11 | (c[..., 1] >> 2) << 5 | c[..., 2] >> 3)

    def head(self, **more):
        rows, columns = self.index[0].shape
        return {"columns": columns, "rows": rows, "frames": len(self.index), "fps": self.fps, "look": self.art.look, "chars": self.art.chars, **more}

    def pack(self):
        """Every frame's characters, then the high and the low half of its colours (5, 6 and 5 bits), gzipped."""
        import gzip

        index, ink = np.stack(self.index), np.stack(self.ink)
        planes = [index, (ink >> 8).astype(np.uint8), (ink & 255).astype(np.uint8)]
        return gzip.compress(b"".join(np.diff(p, axis=0, prepend=np.zeros_like(p[:1])).tobytes() for p in planes), 9, mtime=0)

    def page(self, title="ASCII video", tint=0.35, paper="#000000"):
        """One HTML file that plays the recording: no libraries, nothing loaded from anywhere."""
        import base64
        import html
        import json

        head = json.dumps(self.head(tint=tint, paper=paper)).replace("<", "\\u003c")
        return (PAGE.replace("{title}", html.escape(title)).replace("{paper}", paper)
                .replace("{head}", head).replace("{data}", base64.b64encode(self.pack()).decode()))


PAGE = """<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>{title}</title>
<!-- Made with AsciiUI: https://asciiui.site/tools/video-to-ascii/ -->
<style>
  html, body { height: 100%; margin: 0; background: {paper}; }
  canvas { display: block; width: 100%; height: 100%; object-fit: contain; cursor: pointer; }
</style>
<canvas role="img" tabindex="0" aria-label="{title}, a video drawn in text characters. Press to pause or play."></canvas>
<script type="module">
const v = {head};
const bytes = Uint8Array.from(atob("{data}"), (c) => c.charCodeAt(0));
const d = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
const n = v.columns * v.rows, all = n * v.frames;
for (let p = 0; p < 3; p++) for (let i = n; i < all; i++) d[p * all + i] += d[p * all + i - n];   // undo "what changed"
const w = Math.max(4, Math.floor(1920 / v.columns)), h = w * 2, W = w * v.columns, H = h * v.rows;
const make = (a, b) => { const c = document.createElement("canvas"); c.width = a; c.height = b; return c.getContext("2d"); };
const screen = document.querySelector("canvas"), x = screen.getContext("2d"), glyphs = make(w * v.chars.length, h), mask = make(W, H), inked = make(W, H), small = make(v.columns, v.rows);
screen.width = W; screen.height = H;
glyphs.fillStyle = "#fff"; glyphs.textAlign = "center"; glyphs.font = `500 ${h / 1.2}px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace`;
[...v.chars].forEach((c, i) => {
  const g = glyphs, at = i * w;
  if (v.look === "blocks") { for (let q = 0; q < 4; q++) if (i >> q & 1) g.fillRect(at + (q % 2) * w / 2, (q >> 1) * h / 2, w / 2, h / 2); }
  else if (v.look === "braille") [1, 8, 2, 16, 4, 32, 64, 128].forEach((bit, q) => { if (i & bit) { g.beginPath(); g.arc(at + (q % 2 + 0.5) * w / 2, ((q >> 1) + 0.5) * h / 4, w * 0.19, 0, 7); g.fill(); } });
  else g.fillText(c, at + w / 2, h * 0.76);
});
const shown = new Uint8Array(n), colours = small.createImageData(v.columns, v.rows);
function draw(f) {
  for (let i = 0; i < n; i++) {
    const c = d[f * n + i], hi = d[all + f * n + i], lo = d[2 * all + f * n + i], X = (i % v.columns) * w, Y = Math.floor(i / v.columns) * h;
    if (c !== shown[i]) { mask.clearRect(X, Y, w, h); mask.drawImage(glyphs.canvas, c * w, 0, w, h, X, Y, w, h); shown[i] = c; }
    colours.data.set([(hi & 248) * 255 / 248, ((hi & 7) << 5 | (lo & 224) >> 3) * 255 / 252, (lo & 31) * 255 / 31, 255], i * 4);
  }
  small.putImageData(colours, 0, 0);
  inked.globalCompositeOperation = "copy"; inked.imageSmoothingEnabled = false; inked.drawImage(small.canvas, 0, 0, W, H);
  inked.globalCompositeOperation = "destination-in"; inked.drawImage(mask.canvas, 0, 0);
  x.globalAlpha = 1; x.fillStyle = v.paper; x.fillRect(0, 0, W, H);
  x.globalAlpha = v.tint; x.drawImage(small.canvas, 0, 0, W, H);
  x.globalAlpha = 1; x.drawImage(inked.canvas, 0, 0);
}
let on = !matchMedia("(prefers-reduced-motion: reduce)").matches, time = 0, last = 0, was = -1;
const press = () => { on = !on; };
screen.onclick = press;
screen.onkeydown = (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); press(); } };
requestAnimationFrame(function tick(now) {
  if (on) time += Math.min(0.1, (now - last) / 1000);
  last = now;
  const f = Math.floor(time * v.fps) % v.frames;
  if (f !== was) draw(was = f);
  requestAnimationFrame(tick);
});
</script>
</html>
"""


def blur(a, r):
    """The average of the (2r + 1) x (2r + 1) cells around each one."""
    for axis in (0, 1):
        pad = [(0, 0), (0, 0)]
        pad[axis] = (r + 1, r)
        total = np.pad(a, pad, mode="edge").cumsum(axis)
        a = np.take(total, range(2 * r + 1, total.shape[axis]), axis) - np.take(total, range(0, total.shape[axis] - 2 * r - 1), axis)
    return a / (2 * r + 1) ** 2


def shrink(frame, width, height):
    """A smaller copy in which every sample is the average of the pixels it stands for."""
    h, w = frame.shape[:2]
    if h < height or w < width:
        return frame[(np.arange(height) * h // height)[:, None], np.arange(width) * w // width]
    ys, xs = np.arange(height) * h // height, np.arange(width) * w // width
    total = np.add.reduceat(np.add.reduceat(frame[..., :3].astype(np.float32), ys, 0), xs, 1)
    count = np.diff(np.append(ys, h))[:, None] * np.diff(np.append(xs, w))[None]
    return total / count[..., None]


def play(path, columns=None, loop=False, **options):
    """Plays a video in the terminal, in colour, at its own speed. Ctrl+C stops it."""
    import shutil
    import sys
    import time

    import cv2

    video = cv2.VideoCapture(path)
    if not video.isOpened():
        raise SystemExit(f"Could not open {path}")
    size = shutil.get_terminal_size()
    wide, tall = video.get(cv2.CAP_PROP_FRAME_WIDTH), video.get(cv2.CAP_PROP_FRAME_HEIGHT)
    art = AsciiVideo(columns=columns or max(10, min(size.columns, int((size.lines - 1) * 2 * wide / tall))), **options)
    rate = video.get(cv2.CAP_PROP_FPS) or 30
    out, began, shown = sys.stdout, time.monotonic(), 0
    out.write("\x1b[?25l\x1b[2J")
    try:
        while True:
            ok, frame = video.read()
            if not ok:
                if not loop or not shown:
                    break
                video.set(cv2.CAP_PROP_POS_FRAMES, 0)
                began, shown = time.monotonic(), 0
                continue
            shown += 1
            late = time.monotonic() - began - shown / rate
            if late > 1 / rate:
                continue  # behind: skip this one
            index, colour = art.convert(frame[..., ::-1])
            lines = []
            for row, inks in zip(index.tolist(), colour.tolist()):
                line, last = [], None
                for i, ink in zip(row, inks):
                    if ink != last and art.chars[i] != " ":
                        line.append("\x1b[38;2;%d;%d;%dm" % tuple(ink))
                        last = ink
                    line.append(art.chars[i])
                lines.append("".join(line))
            out.write("\x1b[H" + "\n".join(lines) + "\x1b[0m")
            out.flush()
            time.sleep(max(0, began + shown / rate - time.monotonic()))
    except KeyboardInterrupt:
        pass
    finally:
        video.release()
        out.write("\x1b[0m\x1b[?25h\n")


def save(path, target, columns=None, fps=12, tint=0.35, **options):
    """Writes a video as one web page (.html) that plays it in characters."""
    import os

    import cv2

    video = cv2.VideoCapture(path)
    if not video.isOpened():
        raise SystemExit(f"Could not open {path}")
    rate = video.get(cv2.CAP_PROP_FPS) or 30
    fps = min(fps, rate)
    art = AsciiVideo(columns=columns or 120, **options)
    recording, n = Recording(art, fps), 0
    while True:
        ok, frame = video.read()
        if not ok:
            break
        if n * fps / rate >= len(recording.index):
            recording.add(*art.convert(frame[..., ::-1]))
        n += 1
    video.release()
    if not n:
        raise SystemExit(f"{path} has no frames to read")
    with open(target, "w", encoding="utf-8") as f:
        f.write(recording.page(os.path.splitext(os.path.basename(path))[0], tint, "#ffffff" if art.invert else "#000000"))
    print(f"{target}: {len(recording.index)} frames, {os.path.getsize(target) / 1e6:.1f} MB")


def main():
    import argparse

    p = argparse.ArgumentParser(description="Play a video as ASCII art in this terminal, or save it as a web page.")
    p.add_argument("video")
    p.add_argument("--columns", type=int, help="characters across (default: what fits)")
    p.add_argument("--look", choices=list(LOOKS), default="sharp")
    p.add_argument("--colour", "--color", default="original", help='original, "#f6c21c", or a blend from dark to bright: "#3a1c71,#ffaf7b"')
    p.add_argument("--contrast", type=float, default=1.0)
    p.add_argument("--brightness", type=float, default=1.0)
    p.add_argument("--detail", type=float, default=0.6, help="how much fine texture is brought out, 0 to 1")
    p.add_argument("--invert", action="store_true", help="dark ink, for a light background")
    p.add_argument("--loop", action="store_true")
    p.add_argument("--save", metavar="PAGE.html", help="write a web page instead of playing it here")
    p.add_argument("--fps", type=float, default=12, help="frames a second in the page (default 12)")
    p.add_argument("--tint", type=float, default=0.35, help="how much colour lies behind the characters in the page, 0 to 1")
    a = p.parse_args()
    options = dict(columns=a.columns, look=a.look, colour=a.colour, contrast=a.contrast, brightness=a.brightness, detail=a.detail, invert=a.invert)
    if a.save:
        save(a.video, a.save, fps=a.fps, tint=a.tint, **options)
    else:
        play(a.video, loop=a.loop, **options)


if __name__ == "__main__":
    main()
