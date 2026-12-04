// Flight and rover physics: thrust, drift, gravity wells, fuel as a route
// decision, hazards that punish careless lines, and the day clock.
import { MAP_W, MAP_H } from "./worlds-and-sectors.js";
import { logFind, checkExpeditionEnd } from "./expedition-state.js";

export function nearestWorld(state) {
  let best = null, bestD = Infinity;
  for (const w of state.worlds) {
    const d = Math.hypot(w.x - state.ship.x, w.y - state.ship.y) - w.radius;
    if (d < bestD) { bestD = d; best = w; }
  }
  return { world: best, distance: Math.max(0, Math.round(bestD)) };
}

export function scanRange(state) { return 340 + state.refits.scanner * 90; }

export function stepFlight(state, input, dt) {
  const ship = state.ship;
  const thrust = 210 * (1 + state.refits.drive * 0.18);
  let ax = 0, ay = 0;
  if (input.left) ax -= thrust;
  if (input.right) ax += thrust;
  if (input.up) ay -= thrust;
  if (input.down) ay += thrust;
  ship.boosting = Boolean(input.boost && (ax || ay) && state.res.fuel > 1);
  if (ship.boosting) { ax *= 1.9; ay *= 1.9; }
  ship.thrusting = Boolean(ax || ay) && state.res.fuel > 0;
  if (ship.thrusting) {
    ship.vx += ax * dt; ship.vy += ay * dt;
    ship.angle = Math.atan2(ay, ax);
    state.res.fuel = Math.max(0, state.res.fuel - dt * (ship.boosting ? 5.2 : 2.1));
    spawnThrustParticles(state, dt);
  } else if (Math.hypot(ship.vx, ship.vy) > 4) {
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  // Gentle gravity wells: close worlds bend the line, rewarding slingshots.
  for (const w of state.worlds) {
    const dx = w.x - ship.x, dy = w.y - ship.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < 520 * 520 && d2 > (w.radius + 26) ** 2) {
      const pull = 26000 / d2;
      ship.vx += dx * pull * dt; ship.vy += dy * pull * dt;
    }
    if (d2 < (w.radius + 18) ** 2) { // skim the atmosphere, don't crash through
      const d = Math.sqrt(d2) || 1;
      ship.x = w.x - (dx / d) * (w.radius + 18);
      ship.y = w.y - (dy / d) * (w.radius + 18);
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 260) {
        state.res.hull = Math.max(0, state.res.hull - 6);
        state.shake = 7;
        logFind(state, `Hard skim over ${w.name} — hull −6. Slow down to land.`);
        ship.vx *= 0.45; ship.vy *= 0.45;
      }
    }
  }
  ship.vx *= Math.pow(0.42, dt); ship.vy *= Math.pow(0.42, dt); // visible drift decay
  ship.x = clamp(ship.x + ship.vx * dt, 40, MAP_W - 40);
  ship.y = clamp(ship.y + ship.vy * dt, 40, MAP_H - 40);
  state.stats.distance += Math.hypot(ship.vx, ship.vy) * dt;
  if (state.refits.sails > 0 && !ship.thrusting) {
    state.res.fuel = Math.min(state.max.fuel, state.res.fuel + dt * 0.35 * state.refits.sails);
  }
  stepClockAndLifeSupport(state, dt);
  followCamera(state, dt);
}

export function stepClockAndLifeSupport(state, dt) {
  state.clock += dt;
  state.day = 1 + state.clock / 55; // one expedition day ≈ 55 seconds of flight
  state.res.oxygen = Math.max(0, state.res.oxygen - dt * 0.16);
  if (state.res.oxygen <= 0) {
    state.res.hull = Math.max(0, state.res.hull - dt * 1.4);
    state.message = "O₂ empty — hull systems failing. Dock or land on an ice world.";
  }
  if (state.res.fuel <= 0 && Math.hypot(state.ship.vx, state.ship.vy) < 6 && state.mode === "chart") {
    if (state.res.credits >= 25) {
      state.res.credits -= 25; state.res.fuel = 34;
      logFind(state, "Rescue tug answered the beacon: −25 credits, +34 fuel.");
      state.banner = "RESCUE TUG — 25 CREDITS"; state.bannerT = 3;
    } else {
      state.mode = "lose"; state.banner = "STRANDED WITHOUT FUEL";
    }
  }
  checkExpeditionEnd(state);
}

export function stepRover(state, input, dt) {
  const rover = state.rover;
  const speed = 235;
  let ax = 0, ay = 0;
  if (input.left) ax -= speed;
  if (input.right) ax += speed;
  if (input.up) ay -= speed;
  if (input.down) ay += speed;
  rover.vx += (ax - rover.vx) * Math.min(1, dt * 5);
  rover.vy += (ay - rover.vy) * Math.min(1, dt * 5);
  if (ax || ay) rover.angle = Math.atan2(ay, ax);
  rover.x = clamp(rover.x + rover.vx * dt, 90, 1190);
  rover.y = clamp(rover.y + rover.vy * dt, 150, 700);
  state.res.oxygen = Math.max(0, state.res.oxygen - dt * 0.1);
  state.clock += dt * 0.55;
  state.day = 1 + state.clock / 55;
  checkExpeditionEnd(state);
}

export function spawnThrustParticles(state, dt) {
  const ship = state.ship;
  const n = Math.round(dt * (ship.boosting ? 130 : 70));
  for (let i = 0; i < n; i++) {
    const spread = (Math.random() - 0.5) * 0.55;
    const back = ship.angle + Math.PI + spread;
    const sp = 130 + Math.random() * 150;
    state.particles.push({
      x: ship.x + Math.cos(ship.angle) * -16, y: ship.y + Math.sin(ship.angle) * -16,
      vx: Math.cos(back) * sp + ship.vx * 0.35, vy: Math.sin(back) * sp + ship.vy * 0.35,
      life: 0.55 + Math.random() * 0.4, max: 0.95, size: 2 + Math.random() * 3.4,
      hue: ship.boosting ? "#8fe8ff" : "#ffb35c",
    });
  }
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
}

export function stepParticles(state, dt) {
  for (const p of state.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.bannerT > 0) state.bannerT -= dt;
  if (state.scanPulse > 0) state.scanPulse = Math.max(0, state.scanPulse - dt * 0.55);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 16);
}

export function followCamera(state, dt) {
  const cam = state.camera;
  const k = Math.min(1, dt * 3.2);
  cam.x += (state.ship.x - cam.x) * k;
  cam.y += (state.ship.y - cam.y) * k;
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
