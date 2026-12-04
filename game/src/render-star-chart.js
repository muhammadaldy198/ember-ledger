// Star-chart renderer: nebula, parallax stars, 18 labelled worlds with rings
// and moons, course line with fuel estimate, scan pulse, thrust particles,
// and a ship silhouette you can recognise at a glance.
import { SECTORS } from "./worlds-and-sectors.js";
import { drawHudPanels, panel, text } from "./hud-and-discovery-log.js";

export const VIEW_W = 1280;
export const VIEW_H = 800;

export function worldToScreen(state, x, y) {
  const z = state.camera.zoom;
  return [VIEW_W / 2 + (x - state.camera.x) * z, VIEW_H / 2 + 24 + (y - state.camera.y) * z];
}
export function screenToWorld(state, sx, sy) {
  const z = state.camera.zoom;
  return [state.camera.x + (sx - VIEW_W / 2) / z, state.camera.y + (sy - VIEW_H / 2 - 24) / z];
}

export function drawStarChart(ctx, state) {
  drawDeepSpace(ctx, state);
  drawAsteroidBeltAndComet(ctx, state);
  drawSectorRoutes(ctx, state);
  drawAnomalies(ctx, state);
  for (const w of state.worlds) drawPlanet(ctx, state, w);
  drawCourseLine(ctx, state);
  drawScanPulse(ctx, state);
  drawParticles(ctx, state);
  drawShip(ctx, state);
  drawHudPanels(ctx, state);
}

export function drawDeepSpace(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, "#0a1030"); g.addColorStop(0.55, "#070b1e"); g.addColorStop(1, "#05070f");
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const nebulas = [
    [300, 210, 340, "rgba(112,64,190,0.20)"], [980, 640, 380, "rgba(16,120,140,0.18)"],
    [860, 160, 260, "rgba(220,90,60,0.13)"], [180, 680, 300, "rgba(40,90,200,0.16)"],
  ];
  for (const [nx, ny, nr, col] of nebulas) {
    const px = nx - (state.camera.x - 1900) * 0.03;
    const py = ny - (state.camera.y - 1300) * 0.03;
    const rg = ctx.createRadialGradient(px, py, 0, px, py, nr);
    rg.addColorStop(0, col); rg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = rg; ctx.fillRect(px - nr, py - nr, nr * 2, nr * 2);
  }
  const t = performance.now() / 1000;
  for (const s of state.stars) {
    const [sx, sy] = worldToScreen(state, s.x, s.y);
    if (sx < -4 || sx > VIEW_W + 4 || sy < -4 || sy > VIEW_H + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + s.tw);
    ctx.globalAlpha = 0.35 + 0.6 * tw;
    ctx.fillStyle = s.hue > 0.8 ? "#ffd9a0" : s.hue > 0.55 ? "#bcd6ff" : "#ffffff";
    ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, 6.284); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawAnomalies(ctx, state) {
  const pulse = 1 + Math.sin(performance.now() / 380) * 0.18;
  for (const anomaly of state.anomalies) {
    const [sx, sy] = worldToScreen(state, anomaly.x, anomaly.y);
    if (sx < 286 || sx > 994 || sy < 76 || sy > 742) continue;
    if (anomaly.found) {
      ctx.strokeStyle = "rgba(143,227,136,0.55)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(sx, sy, 9, 0, 6.284); ctx.stroke();
      continue;
    }
    ctx.fillStyle = "rgba(127,216,255,0.16)";
    ctx.beginPath(); ctx.arc(sx, sy, 24 * pulse, 0, 6.284); ctx.fill();
    ctx.strokeStyle = "rgba(127,216,255,0.75)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(sx, sy, 15 * pulse, 0, 6.284); ctx.stroke();
    ctx.fillStyle = "#bfefff";
    ctx.beginPath();
    ctx.moveTo(sx, sy - 11); ctx.lineTo(sx + 8, sy); ctx.lineTo(sx, sy + 11); ctx.lineTo(sx - 8, sy);
    ctx.closePath(); ctx.fill();
    text(ctx, `◆ ${anomaly.name}`, sx, sy + 30, 11, "#9fe0ff", "center", "bold");
    text(ctx, `+${anomaly.amount} ${anomaly.resource}`, sx, sy + 44, 10, "#7fb8d8", "center");
  }
}

export function drawAsteroidBeltAndComet(ctx, state) {
  // A seeded belt arc across the middle sectors and one bright comet:
  // the chart reads as a place with weather, not dots on black.
  let seed = 424242;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 150; i++) {
    const angle = 0.35 + rnd() * 2.5;
    const radius = 980 + rnd() * 260;
    const wx = 1900 + Math.cos(angle) * radius * 1.45;
    const wy = 1300 + Math.sin(angle) * radius * 0.82;
    const [sx, sy] = worldToScreen(state, wx, wy);
    if (sx < 270 || sx > 1010 || sy < 60 || sy > 750) continue;
    ctx.fillStyle = rnd() > 0.5 ? "rgba(220,200,170,0.55)" : "rgba(160,170,200,0.45)";
    ctx.beginPath(); ctx.arc(sx, sy, 1.1 + rnd() * 2.2, 0, 6.284); ctx.fill();
  }
  const t = performance.now() / 1000;
  const cx = 900 + ((t * 26) % 2100), cy = 240 + Math.sin(t * 0.11) * 90;
  const [hx, hy] = worldToScreen(state, cx, cy);
  if (hx > 280 && hx < 1000 && hy > 70 && hy < 740) {
    const tail = ctx.createLinearGradient(hx, hy, hx - 150, hy + 46);
    tail.addColorStop(0, "rgba(200,240,255,0.85)");
    tail.addColorStop(1, "rgba(120,180,255,0)");
    ctx.strokeStyle = tail; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - 150, hy + 46); ctx.stroke();
    ctx.fillStyle = "#eafcff";
    ctx.beginPath(); ctx.arc(hx, hy, 6, 0, 6.284); ctx.fill();
    text(ctx, "Glass Comet", hx + 4, hy - 14, 11, "#bfefff", "center", "bold");
  }
}

export function drawSectorRoutes(ctx, state) {
  ctx.save();
  ctx.setLineDash([3, 9]);
  ctx.lineWidth = 1.4;
  for (let s = 0; s < SECTORS.length; s++) {
    const inSector = state.worlds.filter((w) => w.sector === s);
    ctx.strokeStyle = SECTORS[s].tint + "55";
    ctx.beginPath();
    inSector.forEach((w, i) => {
      const [sx, sy] = worldToScreen(state, w.x, w.y);
      if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
    });
    ctx.stroke();
    const [lx, ly] = worldToScreen(state, inSector[0].x, inSector[0].y - inSector[0].radius - 74);
    if (lx > 290 && lx < 990 && ly > 80 && ly < 730) {
      text(ctx, SECTORS[s].name.toUpperCase(), lx, ly, 13, SECTORS[s].tint, "center", "bold");
    }
  }
  ctx.restore();
}

export function drawPlanet(ctx, state, w) {
  const [sx, sy] = worldToScreen(state, w.x, w.y);
  const r = Math.max(13, w.radius * state.camera.zoom);
  if (sx < -140 || sx > VIEW_W + 140 || sy < -140 || sy > VIEW_H + 140) return;
  // Atmosphere glow
  const glow = ctx.createRadialGradient(sx, sy, r * 0.7, sx, sy, r * 1.75);
  glow.addColorStop(0, w.palette[1] + "44"); glow.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(sx, sy, r * 1.75, 0, 6.284); ctx.fill();
  // Ring behind
  if (w.ring) drawPlanetRing(ctx, sx, sy, r, true);
  // Body with day/night terminator
  const body = ctx.createRadialGradient(sx - r * 0.45, sy - r * 0.45, r * 0.15, sx, sy, r * 1.08);
  body.addColorStop(0, w.palette[0]); body.addColorStop(0.55, w.palette[1]); body.addColorStop(1, w.palette[2]);
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.284); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.284); ctx.clip();
  ctx.globalAlpha = 0.18; ctx.fillStyle = "#ffffff";
  for (let b = -2; b <= 2; b++) ctx.fillRect(sx - r, sy + b * r * 0.34 - r * 0.07, r * 2, r * 0.13);
  ctx.globalAlpha = 0.22; ctx.fillStyle = "#000000";
  for (let c = 0; c < 5; c++) {
    const cx = sx + Math.sin(w.id * 7 + c * 2.4) * r * 0.62;
    const cy = sy + Math.cos(w.id * 5 + c * 1.9) * r * 0.58;
    ctx.beginPath(); ctx.arc(cx, cy, r * (0.1 + (c % 3) * 0.045), 0, 6.284); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const shade = ctx.createLinearGradient(sx - r, sy, sx + r, sy);
  shade.addColorStop(0.55, "rgba(0,0,0,0)"); shade.addColorStop(1, "rgba(0,0,20,0.5)");
  ctx.fillStyle = shade; ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  ctx.restore();
  if (w.ring) drawPlanetRing(ctx, sx, sy, r, false);
  // Moons
  for (let m = 0; m < w.moons; m++) {
    const a = performance.now() / 4200 + w.id + m * 2.6;
    const mx = sx + Math.cos(a) * r * 1.65, my = sy + Math.sin(a) * r * 0.62;
    ctx.fillStyle = "#cfd8ea";
    ctx.beginPath(); ctx.arc(mx, my, Math.max(2.6, r * 0.11), 0, 6.284); ctx.fill();
  }
  // Selection / dock / charted markers
  if (state.selected === w.id) {
    ctx.strokeStyle = "#ffd97a"; ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath(); ctx.arc(sx, sy, r + 13, 0, 6.284); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (sx < 300 || sx > 980) return;
  const labelY = sy + r + 20;
  text(ctx, w.name, sx, labelY, 16, "#f2f6ff", "center", "bold");
  const tags = [w.kind, w.dock ? "⚓ dock" : "", w.charted ? "✓ charted" : "unscanned"].filter(Boolean).join(" · ");
  text(ctx, tags, sx, labelY + 17, 12, w.charted ? "#9fe8b0" : "#93a5cf", "center");
  // Site pips
  for (let s = 0; s < 3; s++) {
    ctx.fillStyle = w.sites[s].collected ? "#8fe388" : "rgba(255,255,255,0.35)";
    ctx.beginPath(); ctx.arc(sx - 16 + s * 16, labelY + 30, 4, 0, 6.284); ctx.fill();
  }
}

export function drawPlanetRing(ctx, sx, sy, r, behind) {
  ctx.save();
  ctx.translate(sx, sy); ctx.rotate(-0.32);
  ctx.strokeStyle = behind ? "rgba(220,200,160,0.35)" : "rgba(240,220,180,0.75)";
  ctx.lineWidth = Math.max(2.4, r * 0.12);
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.62, r * 0.42, 0, behind ? Math.PI : 0, behind ? 2 * Math.PI : Math.PI);
  ctx.stroke();
  ctx.restore();
}

export function drawCourseLine(ctx, state) {
  const target = state.worlds[state.selected];
  if (!target) return;
  const [x1, y1] = worldToScreen(state, state.ship.x, state.ship.y);
  const [x2, y2] = worldToScreen(state, target.x, target.y);
  const dist = Math.hypot(target.x - state.ship.x, target.y - state.ship.y);
  const fuelEst = Math.round(dist / 46);
  ctx.save();
  ctx.strokeStyle = fuelEst <= state.res.fuel ? "rgba(255,217,122,0.8)" : "rgba(255,110,110,0.9)";
  ctx.lineWidth = 2; ctx.setLineDash([9, 8]);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  ctx.setLineDash([]);
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  if (mx > 300 && mx < 980 && my > 90 && my < 720) {
    panel(ctx, mx - 86, my - 52, 172, 30, "rgba(8,12,28,0.88)");
    text(ctx, `→ ${target.name} · ≈${fuelEst} fuel`, mx, my - 32, 13,
      fuelEst <= state.res.fuel ? "#ffd97a" : "#ff9a9a", "center", "bold");
  }
  ctx.restore();
}

export function drawScanPulse(ctx, state) {
  if (state.scanPulse <= 0 || state.scanTarget < 0) return;
  const w = state.worlds[state.scanTarget];
  const [sx, sy] = worldToScreen(state, w.x, w.y);
  const r = (1 - state.scanPulse) * 190 + w.radius * state.camera.zoom;
  ctx.strokeStyle = `rgba(127,216,255,${state.scanPulse * 0.9})`;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(sx, sy, r, 0, 6.284); ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(sx, sy, r * 0.72, 0, 6.284); ctx.stroke();
}

export function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const [sx, sy] = worldToScreen(state, p.x, p.y);
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.hue;
    ctx.beginPath(); ctx.arc(sx, sy, p.size, 0, 6.284); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawShip(ctx, state) {
  const [sx, sy] = worldToScreen(state, state.ship.x, state.ship.y);
  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(1.35, 1.35);
  ctx.rotate(state.ship.angle);
  if (state.ship.thrusting) {
    const flame = 26 + Math.random() * 16 + (state.ship.boosting ? 22 : 0);
    const fg = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    fg.addColorStop(0, "#fff3c4"); fg.addColorStop(0.4, state.ship.boosting ? "#8fe8ff" : "#ffb35c");
    fg.addColorStop(1, "rgba(255,90,40,0)");
    ctx.fillStyle = fg;
    ctx.beginPath(); ctx.moveTo(-13, -6); ctx.lineTo(-14 - flame, 0); ctx.lineTo(-13, 6); ctx.closePath(); ctx.fill();
  }
  // Hull: long survey ship with swept wings, canopy, antenna, stripe.
  ctx.fillStyle = "#dfe8fa";
  ctx.beginPath();
  ctx.moveTo(26, 0); ctx.lineTo(8, -7); ctx.lineTo(-6, -20); ctx.lineTo(-14, -20);
  ctx.lineTo(-10, -6); ctx.lineTo(-16, 0); ctx.lineTo(-10, 6); ctx.lineTo(-14, 20);
  ctx.lineTo(-6, 20); ctx.lineTo(8, 7); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e85d2a";
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(12, -5); ctx.lineTo(12, 5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#2b6ea8";
  ctx.beginPath(); ctx.ellipse(7, 0, 8, 4.6, 0, 0, 6.284); ctx.fill();
  ctx.fillStyle = "#ffd97a";
  ctx.fillRect(-12, -2, 12, 4);
  ctx.strokeStyle = "#93a5cf"; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-8, -14); ctx.lineTo(-18, -26); ctx.stroke();
  ctx.fillStyle = Math.floor(performance.now() / 450) % 2 ? "#ff5c5c" : "#7a2020";
  ctx.beginPath(); ctx.arc(-18, -26, 2.6, 0, 6.284); ctx.fill();
  ctx.restore();
  text(ctx, "SV EMBER", sx, sy + 44, 11, "#bcd0f5", "center", "bold");
}
