// Surface rover view, dock refit board (24 refits), and win/lose endings.
// The surface uses the world's own palette so each landing reads as a place.
import { REFIT_TRACKS, REFIT_TIERS } from "./worlds-and-sectors.js";
import { panel, text, wrapText, drawTopResourceBar, drawBottomHint, drawBanner } from "./hud-and-discovery-log.js";
import { chartedCount, sitesDone, discoveriesDone } from "./expedition-state.js";

export function drawSurface(ctx, state) {
  const world = state.worlds[state.current];
  const sky = ctx.createLinearGradient(0, 0, 0, 800);
  sky.addColorStop(0, world.palette[2]); sky.addColorStop(0.34, world.palette[1]);
  sky.addColorStop(0.505, world.palette[1]); sky.addColorStop(1, world.palette[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 800);
  drawSurfaceTerrain(ctx, state, world);
  drawSurfaceSites(ctx, state, world);
  drawLander(ctx, 640, 590);
  drawRover(ctx, state);
  drawTopResourceBar(ctx, state);
  panel(ctx, 16, 74, 430, 96);
  text(ctx, `SURFACE · ${world.name.toUpperCase()}`, 32, 104, 19, "#ffffff", "left", "bold");
  text(ctx, `${world.kind} · hazard: ${world.hazard}`, 32, 128, 14, "#e8eefc");
  text(ctx, `Sites sampled ${world.sites.filter((s) => s.collected).length}/3 — drive onto a marker, press F`,
    32, 150, 14, "#ffd97a", "left", "bold");
  panel(ctx, 834, 74, 430, 128);
  text(ctx, "DISCOVERY LOG", 850, 100, 13, "#d7e2f8", "left", "bold");
  let y = 122;
  for (const entry of state.log.slice(0, 2)) {
    y += wrapText(ctx, entry, 850, y, 398, 17, 13, "#ffffff", 2) * 17 + 4;
  }
  drawBottomHint(ctx, state);
  if (state.bannerT > 0) drawBanner(ctx, state);
}

export function drawSurfaceTerrain(ctx, state, world) {
  // Sky: stars, a ringed sister planet and a low sun in the world's colours,
  // so the surface reads as somewhere under a real sky.
  let seed = 9000 + world.id * 777;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < 110; i++) {
    ctx.globalAlpha = 0.25 + rnd() * 0.65;
    ctx.fillStyle = rnd() > 0.8 ? "#ffd9a0" : "#ffffff";
    ctx.beginPath(); ctx.arc(rnd() * 1280, 66 + rnd() * 250, 0.7 + rnd() * 1.6, 0, 6.284); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const sister = ctx.createRadialGradient(1086, 150, 6, 1100, 166, 58);
  sister.addColorStop(0, "#ffffff"); sister.addColorStop(0.45, world.palette[0]);
  sister.addColorStop(1, world.palette[2]);
  ctx.fillStyle = sister;
  ctx.beginPath(); ctx.arc(1100, 166, 46, 0, 6.284); ctx.fill();
  ctx.save(); ctx.translate(1100, 166); ctx.rotate(-0.3);
  ctx.strokeStyle = "rgba(255,240,210,0.65)"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(0, 0, 82, 20, 0, 0, 6.284); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath(); ctx.arc(210, 196, 74, 0, 6.284); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.beginPath(); ctx.arc(210, 196, 34, 0, 6.284); ctx.fill();
  // Three ridge layers, each a seeded silhouette, nearer = darker and lower.
  const ridge = (baseY, amp, alpha, phase) => {
    const fade = ctx.createLinearGradient(0, baseY - amp, 0, baseY + 190);
    fade.addColorStop(0, `rgba(0,0,0,${alpha})`);
    fade.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = fade;
    ctx.beginPath(); ctx.moveTo(0, baseY + 190);
    for (let x = 0; x <= 1280; x += 32) {
      const y = baseY
        - Math.abs(Math.sin(x * 0.004 + phase + world.id)) * amp
        - Math.sin(x * 0.017 + phase * 2.7) * amp * 0.32
        - Math.sin(x * 0.052 + phase) * 7;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(1280, baseY + 190); ctx.closePath(); ctx.fill();
  };
  // Ground with contour bands, craters, rocks and track-speckle.
  const ground = ctx.createLinearGradient(0, 330, 0, 800);
  ground.addColorStop(0, world.palette[1]); ground.addColorStop(1, world.palette[2]);
  ctx.fillStyle = ground; ctx.fillRect(0, 336, 1280, 464);
  ridge(356, 118, 0.30, 1.3);
  ridge(402, 88, 0.42, 4.1);
  ridge(452, 52, 0.20, 7.9);
  for (let band = 0; band < 7; band++) {
    ctx.strokeStyle = "rgba(255,255,255,0.07)"; ctx.lineWidth = 10;
    ctx.beginPath();
    for (let x = 0; x <= 1280; x += 64) {
      const y = 470 + band * 48 + Math.sin(x * 0.006 + band * 1.7 + world.id) * 13;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  for (let i = 0; i < 52; i++) {
    const cx = rnd() * 1280, cy = 430 + rnd() * 340, cr = 8 + rnd() * 44;
    ctx.fillStyle = "rgba(0,0,0,0.20)";
    ctx.beginPath(); ctx.ellipse(cx, cy, cr, cr * 0.34, 0, 0, 6.284); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.15)"; ctx.lineWidth = 1.4; ctx.stroke();
  }
  for (let i = 0; i < 160; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.20)" : "rgba(0,0,0,0.26)";
    ctx.beginPath(); ctx.arc(rnd() * 1280, 420 + rnd() * 360, 1.4 + rnd() * 3.2, 0, 6.284); ctx.fill();
  }
  // Flora by world kind: canopy clusters, crystal spires, rock shards, reeds.
  for (let i = 0; i < 34; i++) {
    const tx = (i * 173 + world.id * 61) % 1280;
    const ty = 448 + ((i * 97 + world.id * 13) % 310);
    const scale = 0.7 + (ty - 448) / 310;
    const kind = (i + world.id) % 4;
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath(); ctx.ellipse(tx + 8 * scale, ty + 3, 20 * scale, 5 * scale, 0, 0, 6.284); ctx.fill();
    if (kind === 0) {
      ctx.strokeStyle = "rgba(30,20,10,0.85)"; ctx.lineWidth = 4 * scale;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx - 4 * scale, ty - 34 * scale); ctx.stroke();
      for (const [ox, oy, r] of [[-14, -46, 19], [10, -54, 23], [0, -70, 17]]) {
        ctx.fillStyle = world.palette[2] + "dd";
        ctx.beginPath(); ctx.arc(tx + ox * scale, ty + oy * scale, r * scale, 0, 6.284); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.beginPath(); ctx.arc(tx + (ox - 6) * scale, ty + (oy - 7) * scale, r * 0.42 * scale, 0, 6.284); ctx.fill();
      }
    } else if (kind === 1) {
      ctx.fillStyle = "rgba(210,240,255,0.82)";
      for (const [ox, h, w] of [[-10, 38, 9], [2, 58, 12], [14, 30, 8]]) {
        ctx.beginPath();
        ctx.moveTo(tx + (ox - w) * scale, ty); ctx.lineTo(tx + ox * scale, ty - h * scale);
        ctx.lineTo(tx + (ox + w) * scale, ty); ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath(); ctx.arc(tx + 2 * scale, ty - 58 * scale, 3 * scale, 0, 6.284); ctx.fill();
    } else if (kind === 2) {
      ctx.fillStyle = "rgba(40,34,30,0.85)";
      ctx.beginPath();
      ctx.moveTo(tx - 20 * scale, ty); ctx.lineTo(tx - 6 * scale, ty - 26 * scale);
      ctx.lineTo(tx + 8 * scale, ty - 34 * scale); ctx.lineTo(tx + 22 * scale, ty);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.beginPath();
      ctx.moveTo(tx - 6 * scale, ty - 26 * scale); ctx.lineTo(tx + 8 * scale, ty - 34 * scale);
      ctx.lineTo(tx + 10 * scale, ty); ctx.lineTo(tx - 2 * scale, ty); ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = world.palette[2] + "ee"; ctx.lineWidth = 2.6 * scale;
      for (let blade = -2; blade <= 2; blade++) {
        ctx.beginPath(); ctx.moveTo(tx + blade * 5 * scale, ty);
        ctx.quadraticCurveTo(tx + blade * 9 * scale, ty - 24 * scale,
          tx + blade * 13 * scale, ty - 38 * scale); ctx.stroke();
      }
      ctx.fillStyle = "#ffd97a";
      ctx.beginPath(); ctx.arc(tx, ty - 40 * scale, 3.4 * scale, 0, 6.284); ctx.fill();
    }
  }
  // Hazard vents breathing plumes.
  for (let v = 0; v < 3; v++) {
    const vx = 240 + v * 400 + (world.id % 5) * 22, vy = 520 + (v % 2) * 140;
    const plume = 34 + Math.sin(performance.now() / 520 + v * 2.1) * 12;
    const pg = ctx.createRadialGradient(vx, vy - plume, 2, vx, vy, plume * 1.7);
    pg.addColorStop(0, "rgba(255,255,255,0.5)"); pg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.ellipse(vx, vy - plume * 0.6, 26, plume, 0, 0, 6.284); ctx.fill();
    text(ctx, world.hazard, vx, vy + 26, 11, "rgba(255,255,255,0.9)", "center", "bold");
  }
}

export function drawSurfaceSites(ctx, state, world) {
  for (const site of world.sites) {
    const pulse = 1 + Math.sin(performance.now() / 340) * 0.14;
    if (site.collected) {
      ctx.strokeStyle = "rgba(143,227,136,0.8)"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(site.sx, site.sy, 17, 0, 6.284); ctx.stroke();
      text(ctx, "✓", site.sx, site.sy + 6, 17, "#8fe388", "center", "bold");
    } else {
      ctx.fillStyle = "rgba(255,217,122,0.22)";
      ctx.beginPath(); ctx.arc(site.sx, site.sy, 30 * pulse, 0, 6.284); ctx.fill();
      ctx.fillStyle = "#ffd97a";
      ctx.beginPath();
      ctx.moveTo(site.sx, site.sy - 17); ctx.lineTo(site.sx + 13, site.sy);
      ctx.lineTo(site.sx, site.sy + 17); ctx.lineTo(site.sx - 13, site.sy);
      ctx.closePath(); ctx.fill();
      panel(ctx, site.sx - 92, site.sy + 24, 184, 30, "rgba(8,12,28,0.88)");
      text(ctx, `${site.label} · +${site.amount} ${site.resource}`, site.sx, site.sy + 44, 13, "#ffd97a", "center", "bold");
    }
  }
}

export function drawLander(ctx, x, y) {
  ctx.save(); ctx.translate(x, y);
  ctx.strokeStyle = "#dfe8fa"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-26, 26); ctx.lineTo(-12, -6); ctx.moveTo(26, 26); ctx.lineTo(12, -6);
  ctx.moveTo(0, 28); ctx.lineTo(0, -4); ctx.stroke();
  ctx.fillStyle = "#dfe8fa";
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(24, -8); ctx.lineTo(-24, -8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e85d2a"; ctx.fillRect(-24, -16, 48, 8);
  ctx.fillStyle = "#2b6ea8";
  ctx.beginPath(); ctx.arc(0, -30, 8, 0, 6.284); ctx.fill();
  ctx.fillStyle = Math.floor(performance.now() / 450) % 2 ? "#8fe388" : "#2c5c2c";
  ctx.beginPath(); ctx.arc(0, -56, 4, 0, 6.284); ctx.fill();
  ctx.restore();
  panel(ctx, x - 86, y + 36, 172, 28, "rgba(8,12,28,0.88)");
  text(ctx, "LANDER · L to launch", x, y + 55, 13, "#bcd0f5", "center", "bold");
}

export function drawRover(ctx, state) {
  const rover = state.rover;
  ctx.save(); ctx.translate(rover.x, rover.y); ctx.rotate(rover.angle);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(2, 8, 30, 13, 0, 0, 6.284); ctx.fill();
  ctx.fillStyle = "#20263a";
  for (const [wx, wy] of [[-18, -15], [0, -17], [18, -15], [-18, 15], [0, 17], [18, 15]]) {
    ctx.beginPath(); ctx.arc(wx, wy, 8, 0, 6.284); ctx.fill();
    ctx.fillStyle = "#93a5cf"; ctx.beginPath(); ctx.arc(wx, wy, 3.2, 0, 6.284); ctx.fill();
    ctx.fillStyle = "#20263a";
  }
  ctx.fillStyle = "#e8eefc";
  ctx.beginPath(); ctx.roundRect(-24, -13, 48, 26, 6); ctx.fill();
  ctx.fillStyle = "#e85d2a"; ctx.fillRect(10, -13, 14, 26);
  ctx.fillStyle = "#2b6ea8"; ctx.fillRect(-20, -9, 20, 18);
  ctx.strokeStyle = "#dfe8fa"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(34, -12); ctx.stroke();
  ctx.fillStyle = "#ffd97a"; ctx.beginPath(); ctx.arc(36, -13, 5, 0, 6.284); ctx.fill();
  ctx.restore();
  text(ctx, "ROVER", rover.x, rover.y + 42, 11, "#ffffff", "center", "bold");
}

export function drawDock(ctx, state, drawBackdrop) {
  drawBackdrop(ctx, state);
  drawTopResourceBar(ctx, state);
  const world = state.worlds[state.current];
  panel(ctx, 190, 96, 900, 596, "rgba(7,11,26,0.97)");
  text(ctx, `⚓ ${world.name.toUpperCase()} DOCK — 24 REFITS`, 640, 140, 24, "#ffd97a", "center", "bold");
  text(ctx, "R service ship · S sell surplus samples · keys 1–6 fit a refit · Esc undock",
    640, 168, 15, "#bcd0f5", "center");
  REFIT_TRACKS.forEach((track, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 222 + col * 288, y = 196 + row * 196;
    const tier = state.refits[track.id];
    const [res, base] = track.cost;
    const cost = base + tier * Math.ceil(base * 0.7);
    panel(ctx, x, y, 268, 176, "rgba(16,24,52,0.95)");
    text(ctx, `${i + 1} · ${track.name}`, x + 18, y + 38, 19, "#f2f6ff", "left", "bold");
    text(ctx, track.blurb, x + 18, y + 64, 14, "#bcd0f5");
    for (let t = 0; t < REFIT_TIERS; t++) {
      ctx.fillStyle = t < tier ? "#8fe388" : "rgba(255,255,255,0.16)";
      ctx.beginPath(); ctx.roundRect(x + 18 + t * 40, y + 82, 32, 14, 4); ctx.fill();
    }
    text(ctx, tier >= REFIT_TIERS ? "MAX TIER IV" : `Tier ${tier + 1}: ${cost} ${res} (hold ${Math.floor(state.res[res])})`,
      x + 18, y + 132, 15, tier >= REFIT_TIERS ? "#8fe388" : "#ffd97a", "left", "bold");
    text(ctx, `fitted ${tier}/4`, x + 18, y + 156, 13, "#93a5cf");
  });
  drawBottomHint(ctx, state);
  if (state.bannerT > 0) drawBanner(ctx, state);
}

export function drawExpeditionEnd(ctx, state, drawBackdrop) {
  drawBackdrop(ctx, state);
  panel(ctx, 290, 150, 700, 500, "rgba(7,11,26,0.97)");
  const won = state.mode === "win";
  text(ctx, won ? "✦ THE LEDGER IS WHOLE ✦" : state.banner || "THE WINDOW CLOSED",
    640, 224, 30, won ? "#ffd97a" : "#ff9a9a", "center", "bold");
  text(ctx, won
    ? "12 Ledger Pages recovered. The Ember Reach is charted and the beacon lit."
    : "The expedition ends — but the chart you drew remains for the next crew.",
    640, 262, 16, "#e8eefc", "center");
  const rows = [
    ["Ledger Pages", `${state.pages} / 12`], ["Worlds charted", `${chartedCount(state)} / 18`],
    ["Landing sites sampled", `${sitesDone(state)} / 54`], ["Discoveries logged", `${discoveriesDone(state)} / 36`],
    ["Refits fitted", `${state.stats.refitsBought} / 24`], ["Days used", `${Math.min(40, Math.floor(state.day))} / 40`],
    ["Anomalies · contracts", `${state.stats.anomalies} / 12 · ${state.stats.contracts} / 8`],
    ["Scans · landings", `${state.stats.scans} · ${state.stats.landings}`],
    ["Credits remaining", `${Math.floor(state.res.credits)}`],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 420, 310 + i * 31, 17, "#bcd0f5");
    text(ctx, value, 860, 310 + i * 31, 17, "#ffd97a", "right", "bold");
  });
  panel(ctx, 470, 596, 340, 40, "rgba(24,18,6,0.95)");
  text(ctx, "Press Enter — new expedition", 640, 622, 17, "#ffd97a", "center", "bold");
}
