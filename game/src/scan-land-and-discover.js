// The exploration loop: scan a world, land the rover, sample its 3 sites,
// log its 2 discoveries, recover Ledger Pages, dock and refit.
import { REFIT_TRACKS, REFIT_TIERS } from "./worlds-and-sectors.js";
import { logFind, checkExpeditionEnd } from "./expedition-state.js";
import { nearestWorld, scanRange } from "./flight-and-rover-physics.js";
import { playTone } from "./audio-synth.js";

export function scanNearestWorld(state) {
  const { world, distance } = nearestWorld(state);
  if (!world || distance > scanRange(state)) {
    state.message = `No world in scan range (${scanRange(state)}). Fly closer, then press E.`;
    playTone("deny");
    return;
  }
  state.scanPulse = 1; state.scanTarget = world.id; state.selected = world.id;
  state.stats.scans += 1;
  if (!world.scanned) {
    world.scanned = true; world.charted = true;
    state.res.data += 3;
    logFind(state, `Scanned ${world.name} (${world.kind}) — 3 sites marked, +3 data. Hazard: ${world.hazard}.`);
    state.banner = `CHARTED · ${world.name.toUpperCase()}`;
    state.bannerT = 2.6;
    revealDiscovery(state, world, 0);
    playTone("scan");
  } else {
    state.message = `${world.name} already charted — sites ${world.sites.filter((s) => s.collected).length}/3 sampled.`;
    playTone("blip");
  }
}

export function revealDiscovery(state, world, index) {
  const d = world.discoveries[index];
  if (!d || d.found) return;
  d.found = true;
  state.stats.discoveries += 1;
  if (d.page) {
    state.pages += 1;
    logFind(state, `LEDGER PAGE ${state.pages}/12 — ${d.title}: ${d.text}.`);
    state.banner = `LEDGER PAGE ${state.pages} / 12`;
    state.bannerT = 3.2;
    playTone("page");
  } else {
    logFind(state, `Discovery — ${d.title}: ${d.text}.`);
  }
  checkExpeditionEnd(state);
}

export function landOnNearestWorld(state) {
  const { world, distance } = nearestWorld(state);
  if (!world || distance > 190) {
    state.message = "Too far to land. Bring the ship within 190 of a world, then press L.";
    playTone("deny"); return;
  }
  if (!world.scanned) {
    state.message = `Unscanned surface. Press E to scan ${world.name} before landing.`;
    playTone("deny"); return;
  }
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (speed > 300) {
    state.message = `Approach too fast (${Math.round(speed)}). Brake with opposite thrust.`;
    playTone("deny"); return;
  }
  state.mode = "surface";
  state.current = world.id;
  world.landed = true;
  state.rover = { x: 640, y: 590, vx: 0, vy: 0, angle: -Math.PI / 2 };
  state.res.fuel = Math.max(0, state.res.fuel - 4);
  state.stats.landings += 1;
  logFind(state, `Landed on ${world.name}. Rover deployed — sample 3 sites, watch the ${world.hazard}.`);
  state.banner = `SURFACE · ${world.name.toUpperCase()}`;
  state.bannerT = 2.6;
  playTone("land");
}

export function sampleNearestSite(state) {
  const world = state.worlds[state.current];
  let best = null, bestD = Infinity;
  for (const site of world.sites) {
    if (site.collected) continue;
    const d = Math.hypot(site.sx - state.rover.x, site.sy - state.rover.y);
    if (d < bestD) { bestD = d; best = site; }
  }
  if (!best || bestD > 74) {
    state.message = "Drive the rover onto a glowing site marker, then press F to sample.";
    playTone("deny"); return;
  }
  best.collected = true;
  const gained = best.amount + state.refits.scoop * 2;
  state.res[best.resource] = (state.res[best.resource] || 0) + gained;
  if (best.resource === "ice") state.res.oxygen = Math.min(state.max.oxygen, state.res.oxygen + 22);
  state.stats.samples += 1;
  logFind(state, `Sampled ${best.label} on ${world.name}: +${gained} ${best.resource}.`);
  state.banner = `+${gained} ${best.resource.toUpperCase()} · ${world.name.toUpperCase()}`;
  state.bannerT = 2.2;
  playTone("sample");
  if (world.sites.every((s) => s.collected)) revealDiscovery(state, world, 1);
}

export function hazardTickOnSurface(state, dt) {
  // Standing in a hazard plume drains O2 faster and shakes the rover;
  // the warning teaches players to sample quickly and keep moving.
  const world = state.worlds[state.current];
  const vents = [240, 640, 1040].map((vx, v) => [vx + (world.id % 5) * 22, 470 + (v % 2) * 150]);
  const nearVent = vents.some(([vx, vy]) => Math.hypot(vx - state.rover.x, vy - state.rover.y) < 64);
  if (nearVent) {
    state.res.oxygen = Math.max(0, state.res.oxygen - dt * 2.4);
    state.message = `${world.hazard} plume — O₂ draining. Sample fast, keep moving.`;
  }
  return nearVent;
}

export function launchFromSurface(state) {
  const world = state.worlds[state.current];
  if (Math.hypot(state.rover.x - 640, state.rover.y - 590) > 120) {
    state.message = "Return the rover to the lander (centre marker) to launch.";
    playTone("deny"); return;
  }
  state.mode = "chart";
  state.ship.x = world.x + world.radius + 90;
  state.ship.y = world.y - 40;
  state.ship.vx = 60; state.ship.vy = -30;
  state.camera.x = state.ship.x; state.camera.y = state.ship.y;
  logFind(state, `Launched from ${world.name}. Sites sampled ${world.sites.filter((s) => s.collected).length}/3.`);
  playTone("launch");
}

export function openDock(state) {
  const { world, distance } = nearestWorld(state);
  if (!world || !world.dock || distance > 240) {
    state.message = "Docks: Emberfall, Glacierine, Saltara, Ledger Crown. Fly close, press B.";
    playTone("deny"); return;
  }
  state.mode = "dock"; state.current = world.id; state.selected = world.id;
  state.ship.vx = 0; state.ship.vy = 0;
  logFind(state, `Docked at ${world.name}. Fuel, hull and O₂ serviced for credits.`);
  playTone("dock");
}

export function serviceAtDock(state) {
  const need = Math.ceil((state.max.fuel - state.res.fuel) * 0.22
    + (state.max.hull - state.res.hull) * 0.3 + (state.max.oxygen - state.res.oxygen) * 0.12);
  if (need <= 0) { state.message = "Already fully serviced."; return; }
  if (state.res.credits < need) {
    state.message = `Service costs ${need} credits — you hold ${Math.floor(state.res.credits)}. Sell samples first (key S in dock).`;
    playTone("deny"); return;
  }
  state.res.credits -= need;
  state.res.fuel = state.max.fuel; state.res.hull = state.max.hull; state.res.oxygen = state.max.oxygen;
  logFind(state, `Serviced at dock for ${need} credits — fuel, hull, O₂ full.`);
  playTone("dock");
}

export function sellSamplesAtDock(state) {
  const prices = { ice: 2, ore: 3, spores: 4, relics: 11, data: 5 };
  let total = 0;
  for (const [res, price] of Object.entries(prices)) {
    const keep = res === "data" ? 4 : 2;
    const sell = Math.max(0, Math.floor(state.res[res]) - keep);
    total += sell * price;
    state.res[res] -= sell;
  }
  if (total <= 0) { state.message = "Nothing spare to sell yet — sample more sites."; return; }
  state.res.credits += total;
  logFind(state, `Sold surplus samples for ${total} credits.`);
  playTone("sample");
}

export function buyRefit(state, trackIndex) {
  const track = REFIT_TRACKS[trackIndex];
  if (!track) return;
  const tier = state.refits[track.id];
  if (tier >= REFIT_TIERS) { state.message = `${track.name} is at max tier IV.`; return; }
  const [res, base] = track.cost;
  const cost = base + tier * Math.ceil(base * 0.7);
  if (state.res[res] < cost) {
    state.message = `${track.name} tier ${tier + 1} needs ${cost} ${res} — you hold ${Math.floor(state.res[res])}.`;
    playTone("deny"); return;
  }
  state.res[res] -= cost;
  state.refits[track.id] += 1;
  state.stats.refitsBought += 1;
  if (track.id === "tank") { state.max.fuel += 30; state.res.fuel += 30; }
  if (track.id === "plating") { state.max.hull += 25; state.res.hull += 25; }
  logFind(state, `Refit fitted: ${track.name} tier ${state.refits[track.id]}/4 (${track.blurb}).`);
  state.banner = `REFIT · ${track.name.toUpperCase()} ${state.refits[track.id]}/4`;
  state.bannerT = 2.4;
  playTone("page");
}
