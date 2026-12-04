// Helio Ledger main loop: mode dispatch (chart / surface / dock / endings),
// action keys, click-to-plot, and deterministic screenshot poses (?shot=…)
// that stage real game states for the dossier screenshots.
import { newExpedition, logFind, saveExpedition } from "./expedition-state.js";
import { stepFlight, stepRover, stepParticles } from "./flight-and-rover-physics.js";
import {
  scanNearestWorld, landOnNearestWorld, sampleNearestSite, launchFromSurface,
  openDock, serviceAtDock, sellSamplesAtDock, buyRefit, revealDiscovery, hazardTickOnSurface,
} from "./scan-land-and-discover.js";
import { drawStarChart, drawDeepSpace } from "./render-star-chart.js";
import { drawSurface, drawDock, drawExpeditionEnd } from "./render-surface-and-dock.js";
import { createInput, pickWorldAtScreen } from "./input-controls.js";
import { drawHudPanels } from "./hud-and-discovery-log.js";
import { playTone } from "./audio-synth.js";
import { collectAnomalies, settleContracts } from "./anomalies-and-contracts.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
let state = newExpedition();

const actions = {
  save() { saveExpedition(state); },
  key(key, s = state) {
    s.message = "";
    if (key === "h") { s.help = !s.help; return; }
    if (key === "p") { s.paused = !s.paused; return; }
    if ((s.mode === "win" || s.mode === "lose") && key === "enter") { state = newExpedition(); return; }
    if (s.mode === "chart") {
      if (key === "e") scanNearestWorld(s);
      else if (key === "l") landOnNearestWorld(s);
      else if (key === "b") openDock(s);
      else if (key === "enter") plotCourseToSelected(s);
    } else if (s.mode === "surface") {
      if (key === "f") sampleNearestSite(s);
      else if (key === "l") launchFromSurface(s);
    } else if (s.mode === "dock") {
      if (key === "escape" || key === "b") { s.mode = "chart"; logFind(s, "Undocked. The Reach waits."); }
      else if (key === "r") serviceAtDock(s);
      else if (key === "s") sellSamplesAtDock(s);
      else if (/^[1-6]$/.test(key)) buyRefit(s, Number(key) - 1);
    }
  },
  click(sx, sy, s = state) {
    if (s.mode === "dock") { clickDockCard(s, sx, sy); return; }
    if (s.mode !== "chart") return;
    const world = pickWorldAtScreen(s, sx, sy);
    if (world) {
      s.selected = world.id;
      const dist = Math.hypot(world.x - s.ship.x, world.y - s.ship.y);
      s.message = `Course plotted: ${world.name} (${world.kind}) · ≈${Math.round(dist / 46)} fuel.`;
      playTone("blip");
    }
  },
};

export function plotCourseToSelected(s) {
  const target = s.worlds[s.selected];
  if (!target) return;
  const dx = target.x - s.ship.x, dy = target.y - s.ship.y;
  const d = Math.hypot(dx, dy) || 1;
  s.ship.vx += (dx / d) * 90;
  s.ship.vy += (dy / d) * 90;
  s.message = `Burn toward ${target.name}. Brake before arrival — drift is real.`;
  playTone("launch");
}

export function clickDockCard(s, sx, sy) {
  for (let i = 0; i < 6; i++) {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 222 + col * 288, y = 196 + row * 196;
    if (sx >= x && sx <= x + 268 && sy >= y && sy <= y + 176) { buyRefit(s, i); return; }
  }
}

const input = createInput(canvas, state, actions);

export function stageScreenshotPose(pose) {
  const s = newExpedition();
  // A mid-expedition state: 7 worlds charted, pages found, log full of finds.
  s.day = 14; s.clock = 13 * 55; s.pages = 5;
  s.res = { fuel: 64, hull: 88, oxygen: 76, credits: 137, ice: 14, ore: 19, spores: 11, relics: 3, data: 16 };
  s.max = { fuel: 130, hull: 125, oxygen: 100 };
  s.refits = { tank: 1, drive: 1, scanner: 2, plating: 1, scoop: 1, sails: 0 };
  s.stats = { scans: 9, landings: 6, samples: 13, discoveries: 11, refitsBought: 6, distance: 18400, anomalies: 4, contracts: 2 };
  for (const id of [0, 4, 5, 7]) s.anomalies[id].found = true;
  s.contracts[0].done = true; s.contracts[2].done = true;
  for (const id of [0, 1, 3, 4, 5, 6, 9]) {
    const w = s.worlds[id];
    w.scanned = true; w.charted = true;
    w.sites[0].collected = true;
    if (id !== 4) w.sites[1].collected = true;
    w.discoveries[0].found = true;
    if ([0, 3, 6, 9].includes(id)) w.discoveries[1].found = true;
  }
  s.log = [
    "Day 14 — LEDGER PAGE 5/12 — Glacierine — first light: fossil rain frozen mid-fall in clear crystal.",
    "Day 13 — Anomaly — Glass Comet: clear ice, singing as it sheds. +14 ice.",
    "Day 13 — Contract settled — Ice for the forge: +70 credits at Emberfall.",
    "Day 13 — Sampled ice vent on Glacierine: +11 ice, O₂ restored.",
    "Day 12 — Scanned Prismara (crystal flats) — 3 sites marked, +3 data.",
    "Day 11 — Refit fitted: Scanner tier 2/4 (+90 scan range / tier).",
    "Day 10 — Discovery — Verdania — first light: orchards of glass fruit that chime in the wind.",
    "Day 9 — Landed on Verdania. Rover deployed — sample 3 sites.",
    "Day 7 — Sold surplus samples for 84 credits at Saltara dock.",
  ];
  if (pose === "chart") {
    s.mode = "chart";
    s.ship = { x: 1420, y: 560, vx: 120, vy: -46, angle: -0.36, thrusting: true, boosting: false };
    s.camera = { x: 1500, y: 700, zoom: 0.55 };
    s.selected = 3; s.scanPulse = 0.55; s.scanTarget = 3;
    s.banner = "LEDGER PAGE 5 / 12"; s.bannerT = 9;
    for (let i = 0; i < 90; i++) {
      s.particles.push({
        x: s.ship.x - 24 - i * 1.7, y: s.ship.y + 9 + Math.sin(i * 1.7) * 5,
        vx: -60, vy: 18, life: 0.9 - i * 0.008, max: 0.95, size: 2.6 - i * 0.016,
        hue: i % 3 ? "#ffb35c" : "#fff3c4",
      });
    }
  } else if (pose === "surface") {
    s.mode = "surface"; s.current = 6; // Verdania jungle canopy
    s.rover = { x: 520, y: 520, vx: 0, vy: 0, angle: -0.7 };
    s.banner = "SURFACE · VERDANIA"; s.bannerT = 9;
  } else if (pose === "dock") {
    s.mode = "dock"; s.current = 15; s.selected = 15; // Ledger Crown
    s.ship.x = 3320; s.ship.y = 1520; s.camera.x = 3320; s.camera.y = 1520;
    s.banner = ""; s.bannerT = 0;
  } else if (pose === "win") {
    s.mode = "win"; s.pages = 12; s.day = 31; s.clock = 30 * 55;
    for (const w of s.worlds) {
      w.scanned = true; w.charted = true;
      w.sites.forEach((site, i) => { site.collected = i < 2 || w.id % 2 === 0; });
      w.discoveries.forEach((d) => { d.found = true; });
    }
    s.stats = { scans: 21, landings: 15, samples: 41, discoveries: 36, refitsBought: 14, distance: 41200, anomalies: 11, contracts: 7 };
    s.anomalies.forEach((a, i) => { a.found = i < 11; });
    s.contracts.forEach((c, i) => { c.done = i < 7; });
    s.ship = { x: 3400, y: 1420, vx: 0, vy: 0, angle: -0.4, thrusting: false, boosting: false };
    s.camera = { x: 3400, y: 1500, zoom: 0.62 };
    s.banner = ""; s.bannerT = 0;
    s.refits = { tank: 3, drive: 2, scanner: 3, plating: 2, scoop: 2, sails: 2 };
    s.log = ["Day 31 — LEDGER PAGE 12/12 — Last Lantern — first light: the keeper log, signed yesterday.", "Day 30 — Scanned Ledger Crown (archive ringworld) — 3 sites marked.", "Day 28 — Sampled relic cache on Gravemoon: +9 relics.", "Day 26 — Refit fitted: Solar Sails tier 2/4."];
  }
  return s;
}

const pose = new URLSearchParams(location.search).get("shot");
if (pose) state = stageScreenshotPose(pose);
// Keep the input closure pointed at the live state object.
Object.defineProperty(actions, "liveState", { get: () => state });

let last = performance.now();
export function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused && !pose) {
    if (state.mode === "chart") {
      stepFlight(state, input, dt);
      for (const event of collectAnomalies(state)) { logFind(state, event); playTone("discovery"); }
    } else if (state.mode === "dock") {
      for (const event of settleContracts(state, state.current)) { logFind(state, event); playTone("coin"); }
    }
    else if (state.mode === "surface") { stepRover(state, input, dt); hazardTickOnSurface(state, dt); }
    stepParticles(state, dt);
  } else if (pose) {
    // Screenshot poses stay staged; only ambient animation runs.
    state.ship.thrusting = pose === "chart";
  }
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  if (state.mode === "surface") drawSurface(ctx, state);
  else if (state.mode === "dock") drawDock(ctx, state, drawDeepSpace);
  else if (state.mode === "win" || state.mode === "lose") drawExpeditionEnd(ctx, state, (c, s) => { drawDeepSpace(c, s); drawHudPanels(c, s); });
  else drawStarChart(ctx, state);
  ctx.restore();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for play-testing in the console; not used by the game itself.
window.helioLedger = { get state() { return state; }, revealDiscovery };
