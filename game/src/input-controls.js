// Keyboard + mouse controls: WASD/arrows, action keys, click-to-plot-course,
// wheel zoom. One input object the physics step reads each frame.
import { screenToWorld } from "./render-star-chart.js";
import { ensureAudio } from "./audio-synth.js";

export function createInput(canvas, state, actions) {
  const input = { left: false, right: false, up: false, down: false, boost: false };
  const held = new Set();
  const sync = () => {
    input.left = held.has("a") || held.has("arrowleft");
    input.right = held.has("d") || held.has("arrowright");
    input.up = held.has("w") || held.has("arrowup");
    input.down = held.has("s") || held.has("arrowdown");
    input.boost = held.has("shift");
  };
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    ensureAudio();
    if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) event.preventDefault();
    if (event.ctrlKey && key === "s") { event.preventDefault(); actions.save(); return; }
    held.add(key); sync();
    if (event.repeat) return;
    actions.key(key);
  });
  window.addEventListener("keyup", (event) => { held.delete(event.key.toLowerCase()); sync(); });
  window.addEventListener("blur", () => { held.clear(); sync(); });

  canvas.addEventListener("pointerdown", (event) => {
    ensureAudio();
    const rect = canvas.getBoundingClientRect();
    const sx = ((event.clientX - rect.left) / rect.width) * 1280;
    const sy = ((event.clientY - rect.top) / rect.height) * 800;
    actions.click(sx, sy);
  });
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    const live = actions.liveState || state;
    const z = live.camera.zoom * (event.deltaY < 0 ? 1.12 : 0.89);
    live.camera.zoom = Math.max(0.34, Math.min(1.25, z));
  }, { passive: false });
  return input;
}

export function pickWorldAtScreen(state, sx, sy) {
  const [wx, wy] = screenToWorld(state, sx, sy);
  let best = null, bestD = Infinity;
  for (const w of state.worlds) {
    const d = Math.hypot(w.x - wx, w.y - wy);
    if (d < Math.max(w.radius + 70, 150) && d < bestD) { bestD = d; best = w; }
  }
  return best;
}
