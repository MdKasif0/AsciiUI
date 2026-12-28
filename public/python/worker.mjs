// Python in the browser, for Video to ASCII: Pyodide (CPython built for browsers) and NumPy run ascii_video.py, the same
// file a visitor can download. It works in its own thread, on frames the page hands it. Nothing is sent anywhere.
//
// In:  { type: "set", options }            the settings of AsciiVideo
//      { type: "frame", id, pixels, w, h } one frame, RGBA, already 2 × 4 samples per character
//      { type: "looks", id, pixels, w, h } the same frame in every look
//      { type: "record", fps } then { type: "keep", id, pixels, w, h } per frame, then { type: "page", id, title, tint, paper }
// Out: { type: "step", step } while it starts, { type: "ready" }, { type: "fail", message }, and an answer per id.
const runtime = new URL(`./runtime-${new URL(import.meta.url).searchParams.get("v")}/`, import.meta.url).href;

const SETUP = `
import json
import numpy as np
from ascii_video import AsciiVideo, Recording, LOOKS

art = recording = None
options = {}

def set_options(text):
    global art, options
    options = json.loads(text)
    art = AsciiVideo(**options)

def read(pixels, w, h):
    return np.frombuffer(pixels.to_py(), np.uint8).reshape(h, w, 4)[..., :3]

def frame(pixels, w, h):
    index, colour = art.convert(read(pixels, w, h))
    return index.tobytes(), colour.tobytes(), art.chars

def looks(pixels, w, h):
    seen = read(pixels, w, h)
    return [(look, chars, *(a.tobytes() for a in AsciiVideo(**{**options, "columns": w // 2, "look": look}).convert(seen))) for look, chars in LOOKS.items()]

def record(fps):
    global art, recording
    art = AsciiVideo(**options)
    recording = Recording(art, fps)

def keep(pixels, w, h):
    recording.add(*art.convert(read(pixels, w, h)))

def page(title, tint, paper):
    global recording
    done, recording = recording.page(title, tint, paper), None
    return done
`;

const starting = (async () => {
  postMessage({ type: "step", step: "Starting Python" });
  const source = fetch(new URL("./ascii_video.py", import.meta.url), { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error("ascii_video.py did not load"); return r.text(); });
  source.catch(() => {}); // told below, in turn
  const { loadPyodide } = await import(`${runtime}pyodide.mjs`);
  const py = await loadPyodide({ indexURL: runtime });
  postMessage({ type: "step", step: "Loading NumPy" });
  await py.loadPackage("numpy", { messageCallback() {} });
  py.FS.writeFile("ascii_video.py", await source);
  await py.runPythonAsync(SETUP);
  postMessage({ type: "ready" });
  return py;
})();
starting.catch((e) => postMessage({ type: "fail", message: String(e?.message ?? e) }));

/** Calls a function of SETUP and hands back plain JavaScript values. */
function call(py, name, ...args) {
  const f = py.globals.get(name), out = f(...args);
  f.destroy();
  if (!out?.toJs) return out;
  const plain = out.toJs({ create_pyproxies: false });
  out.destroy();
  return plain;
}

onmessage = async ({ data: m }) => {
  let py;
  try { py = await starting; } catch { return; } // already told
  try {
    if (m.type === "set") call(py, "set_options", JSON.stringify(m.options));
    else if (m.type === "record") call(py, "record", m.fps);
    else if (m.type === "frame") {
      const began = performance.now(), [index, ink, chars] = call(py, "frame", m.pixels, m.w, m.h);
      postMessage({ id: m.id, index, ink, chars, columns: m.w / 2, rows: m.h / 4, ms: performance.now() - began }, [index.buffer, ink.buffer]);
    } else if (m.type === "looks") {
      postMessage({ id: m.id, looks: call(py, "looks", m.pixels, m.w, m.h).map(([look, chars, index, ink]) => ({ look, chars, index, ink, columns: m.w / 2, rows: m.h / 4 })) });
    } else if (m.type === "keep") { call(py, "keep", m.pixels, m.w, m.h); postMessage({ id: m.id }); }
    else if (m.type === "page") postMessage({ id: m.id, page: call(py, "page", m.title, m.tint, m.paper) });
  } catch (e) { postMessage({ id: m.id, error: String(e?.message ?? e) }); }
};
