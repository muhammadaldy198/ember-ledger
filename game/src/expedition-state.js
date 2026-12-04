// Expedition state: one object every system reads, plus the log of finds.
import { buildWorlds, WINDOW_DAYS, PAGES_TO_WIN } from "./worlds-and-sectors.js";
import { buildAnomalies, buildContracts } from "./anomalies-and-contracts.js";

export function newExpedition() {
  const worlds = buildWorlds();
  return {
    mode: "chart", // chart | surface | dock | win | lose
    paused: false, help: false, day: 1, clock: 0, pages: 0,
    ship: { x: 520, y: 760, vx: 26, vy: -14, angle: -0.5, thrusting: false, boosting: false },
    rover: { x: 640, y: 560, vx: 0, vy: 0, angle: 0 },
    camera: { x: 520, y: 760, zoom: 0.62 },
    res: { fuel: 86, hull: 100, oxygen: 100, credits: 42, ice: 6, ore: 8, spores: 4, relics: 0, data: 6 },
    max: { fuel: 100, hull: 100, oxygen: 100 },
    refits: { tank: 0, drive: 0, scanner: 0, plating: 0, scoop: 0, sails: 0 },
    worlds, selected: 3, current: 0, course: null,
    anomalies: buildAnomalies(), contracts: buildContracts(),
    scanPulse: 0, scanTarget: -1, banner: "", bannerT: 0, shake: 0,
    particles: [], stars: makeStarfield(), message: "",
    log: [
      "Day 1 — Departed Emberfall dock. The 40-day window is open.",
      "Objective: recover 12 Ledger Pages from 18 worlds.",
      "Course plotted toward Glacierine ice ocean.",
    ],
    stats: { scans: 0, landings: 0, samples: 0, discoveries: 0, refitsBought: 0, distance: 0, anomalies: 0, contracts: 0 },
  };
}

export function makeStarfield() {
  const stars = [];
  let seed = 1234567;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 900; i++) {
    stars.push({ x: rnd() * 3800, y: rnd() * 2600, r: 0.6 + rnd() * 1.9, tw: rnd() * 6.28, hue: rnd() });
  }
  return stars;
}

export function logFind(state, text) {
  state.log.unshift(`Day ${Math.floor(state.day)} — ${text}`);
  if (state.log.length > 40) state.log.length = 40;
}

export function chartedCount(state) { return state.worlds.filter((w) => w.charted).length; }
export function sitesDone(state) {
  return state.worlds.reduce((n, w) => n + w.sites.filter((s) => s.collected).length, 0);
}
export function discoveriesDone(state) {
  return state.worlds.reduce((n, w) => n + w.discoveries.filter((d) => d.found).length, 0);
}

export function checkExpeditionEnd(state) {
  if (state.pages >= PAGES_TO_WIN) {
    state.mode = "win";
    state.banner = "THE LEDGER IS WHOLE";
  } else if (state.day > WINDOW_DAYS) {
    state.mode = "lose";
    state.banner = "THE WINDOW CLOSED";
  } else if (state.res.hull <= 0) {
    state.mode = "lose";
    state.banner = "HULL LOST TO THE REACH";
  }
}

export function saveExpedition(state) {
  try {
    const slim = { ...state, particles: [], stars: undefined };
    localStorage.setItem("helio-ledger-save", JSON.stringify(slim));
    state.message = "Expedition saved.";
  } catch (err) { state.message = "Save unavailable in this browser."; }
}
