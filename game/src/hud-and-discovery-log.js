// HUD: resource figures across the top, objective + minimap on the left,
// selected-world card + discovery log on the right, controls along the base.
// Fixed 16px grid — panels never overlap the play field's centre.
import { RESOURCE_DEFS, REFIT_TRACKS, SECTORS, PAGES_TO_WIN, WINDOW_DAYS } from "./worlds-and-sectors.js";
import { chartedCount, sitesDone, discoveriesDone } from "./expedition-state.js";
import { nearestWorld, scanRange } from "./flight-and-rover-physics.js";
import { anomaliesFound, contractsDone, nextContract } from "./anomalies-and-contracts.js";

export function panel(ctx, x, y, w, h, fill = "rgba(10,15,34,0.88)") {
  ctx.fillStyle = fill;
  ctx.strokeStyle = "rgba(110,140,210,0.55)";
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill(); ctx.stroke();
}

export function text(ctx, str, x, y, size = 14, color = "#e8eefc", align = "left", weight = "") {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`.trim();
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(str, x, y);
}

export function wrapText(ctx, str, x, y, maxW, lineH, size, color, maxLines = 3) {
  ctx.font = `${size}px "Segoe UI", system-ui, sans-serif`;
  const words = str.split(" ");
  let line = "", lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxW && line) {
      text(ctx, line, x, y + lines * lineH, size, color);
      lines += 1; line = word;
      if (lines >= maxLines) return lines;
    } else line = trial;
  }
  if (line && lines < maxLines) { text(ctx, line, x, y + lines * lineH, size, color); lines += 1; }
  return lines;
}

export function drawHudPanels(ctx, state) {
  drawTopResourceBar(ctx, state);
  drawObjectivePanel(ctx, state);
  drawLogPanel(ctx, state);
  drawBottomHint(ctx, state);
  if (state.bannerT > 0 && state.banner) drawBanner(ctx, state);
  if (state.help) drawHelpOverlay(ctx);
  if (state.paused) drawBannerText(ctx, "PAUSED — press P to resume");
}

export function drawTopResourceBar(ctx, state) {
  panel(ctx, 16, 12, 1248, 50);
  text(ctx, "EMBER LEDGER", 30, 44, 21, "#ffd97a", "left", "bold");
  text(ctx, `Day ${Math.min(WINDOW_DAYS, Math.floor(state.day))}/${WINDOW_DAYS}`, 196, 44, 15, "#bcd0f5", "left", "bold");
  let x = 292;
  for (const [key, label, color] of RESOURCE_DEFS) {
    const value = Math.floor(state.res[key]);
    const max = state.max[key];
    text(ctx, label.toUpperCase(), x, 30, 10, "#93a5cf", "left", "bold");
    const danger = (key === "fuel" && value < 22) || (key === "hull" && value < 30) || (key === "oxygen" && value < 25);
    text(ctx, max ? `${value}/${max}` : `${value}`, x, 52, 16, danger ? "#ff8a8a" : color, "left", "bold");
    x += key === "credits" ? 104 : 96;
  }
}

export function drawObjectivePanel(ctx, state) {
  panel(ctx, 16, 74, 250, 662);
  text(ctx, "EXPEDITION", 32, 102, 13, "#93a5cf", "left", "bold");
  text(ctx, `Ledger Pages  ${state.pages} / ${PAGES_TO_WIN}`, 32, 128, 19, "#ffd97a", "left", "bold");
  progressBar(ctx, 32, 138, 218, state.pages / PAGES_TO_WIN, "#ffd97a");
  text(ctx, `Worlds charted  ${chartedCount(state)} / 18`, 32, 172, 15, "#e8eefc");
  progressBar(ctx, 32, 180, 218, chartedCount(state) / 18, "#7fd8ff");
  text(ctx, `Landing sites  ${sitesDone(state)} / 54`, 32, 214, 15, "#e8eefc");
  progressBar(ctx, 32, 222, 218, sitesDone(state) / 54, "#8fe388");
  text(ctx, `Discoveries  ${discoveriesDone(state)} / 36`, 32, 256, 15, "#e8eefc");
  progressBar(ctx, 32, 264, 218, discoveriesDone(state) / 36, "#ff7ab0");
  text(ctx, `Anomalies ${anomaliesFound(state)}/12 · Contracts ${contractsDone(state)}/8`,
    32, 292, 13, "#7fd8ff", "left", "bold");
  const { world, distance } = nearestWorld(state);
  text(ctx, "NEAREST WORLD", 32, 306, 13, "#93a5cf", "left", "bold");
  if (world) {
    text(ctx, world.name, 32, 330, 18, "#f2f6ff", "left", "bold");
    text(ctx, `${world.kind} · ${distance} away`, 32, 350, 13, "#bcd0f5");
    text(ctx, distance <= scanRange(state) ? "In scan range — press E" : `Scan range ${scanRange(state)} — fly closer`,
      32, 370, 13, distance <= scanRange(state) ? "#9fe8b0" : "#93a5cf");
    text(ctx, world.dock ? "⚓ Dock here — press B" : `Yield: ${world.yieldRes} · ${world.hazard}`, 32, 390, 13, "#bcd0f5");
  }
  text(ctx, "SECTORS", 32, 428, 13, "#93a5cf", "left", "bold");
  SECTORS.forEach((sector, i) => {
    const done = state.worlds.filter((w) => w.sector === i && w.charted).length;
    text(ctx, sector.name, 32, 450 + i * 21, 13, sector.tint);
    text(ctx, `${done}/3`, 250, 450 + i * 21, 13, "#e8eefc", "right", "bold");
  });
  drawMinimap(ctx, state, 32, 592, 218, 128);
}

export function progressBar(ctx, x, y, w, frac, color) {
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath(); ctx.roundRect(x, y, w, 8, 4); ctx.fill();
  ctx.fillStyle = color;
  if (frac > 0) { ctx.beginPath(); ctx.roundRect(x, y, Math.max(8, w * Math.min(1, frac)), 8, 4); ctx.fill(); }
}

export function drawMinimap(ctx, state, x, y, w, h) {
  ctx.fillStyle = "rgba(6,10,24,0.92)";
  ctx.strokeStyle = "rgba(110,140,210,0.5)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 7); ctx.fill(); ctx.stroke();
  for (const world of state.worlds) {
    const mx = x + (world.x / 3800) * w, my = y + (world.y / 2600) * h;
    ctx.fillStyle = world.charted ? "#8fe388" : world.palette[1];
    ctx.beginPath(); ctx.arc(mx, my, world.dock ? 3.6 : 2.8, 0, 6.284); ctx.fill();
    if (world.dock) { ctx.strokeStyle = "#ffd97a"; ctx.stroke(); }
  }
  const sx = x + (state.ship.x / 3800) * w, sy = y + (state.ship.y / 2600) * h;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(sx, sy, 3.4, 0, 6.284); ctx.fill();
  ctx.strokeStyle = "#ffd97a"; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, "EMBER REACH · 6 SECTORS", x + w / 2, y - 6, 11, "#93a5cf", "center", "bold");
}

export function drawLogPanel(ctx, state) {
  panel(ctx, 998, 74, 266, 662);
  const target = state.worlds[state.selected];
  text(ctx, "COURSE TARGET", 1014, 102, 13, "#93a5cf", "left", "bold");
  if (target) {
    text(ctx, target.name, 1014, 128, 20, "#f2f6ff", "left", "bold");
    text(ctx, `${target.kind} · ${SECTORS[target.sector].name}`, 1014, 148, 13, "#bcd0f5");
    text(ctx, `Sites ${target.sites.filter((s) => s.collected).length}/3 · yield ${target.yieldRes}${target.dock ? " · ⚓ dock" : ""}`,
      1014, 168, 13, "#e8eefc");
    text(ctx, `Hazard: ${target.hazard}`, 1014, 188, 13, "#ffb35c");
  }
  ctx.strokeStyle = "rgba(110,140,210,0.4)";
  ctx.beginPath(); ctx.moveTo(1014, 204); ctx.lineTo(1248, 204); ctx.stroke();
  text(ctx, "DISCOVERY LOG", 1014, 228, 13, "#93a5cf", "left", "bold");
  let y = 252;
  for (const entry of state.log.slice(0, 7)) {
    const used = wrapText(ctx, entry, 1014, y, 234, 17, 13, entry.includes("LEDGER PAGE") ? "#ffd97a" : "#d7e2f8", 3);
    y += used * 17 + 9;
    if (y > 690) break;
  }
  const contract = nextContract(state);
  if (contract) {
    text(ctx, `CONTRACT · ${contract.title}`, 1014, 690, 12, "#ffd97a", "left", "bold");
    text(ctx, `deliver ${contract.amount} ${contract.resource} → ${state.worlds[contract.dest].name} · +${contract.payout} cr`,
      1014, 707, 12, "#bcd0f5");
  }
  text(ctx, `Refits ${Object.values(state.refits).reduce((a, b) => a + b, 0)}/24 · scans ${state.stats.scans} · landings ${state.stats.landings}`,
    1014, 728, 12, "#93a5cf");
}

export function drawBottomHint(ctx, state) {
  panel(ctx, 282, 748, 700, 38, "rgba(8,12,28,0.9)");
  const hint = state.mode === "surface"
    ? "WASD drive rover · F sample site · return to lander + L launch · H help"
    : state.mode === "dock"
      ? "1–6 buy refit · R service ship · S sell samples · Esc undock · H help"
      : "WASD thrust · Shift boost · click world = course · E scan · L land · B berth/dock · wheel zoom · H help";
  text(ctx, state.message || hint, 632, 772, 14, state.message ? "#ffd97a" : "#bcd0f5", "center", "bold");
}

export function drawBanner(ctx, state) { drawBannerText(ctx, state.banner); }

export function drawBannerText(ctx, label) {
  panel(ctx, 450, 84, 380, 46, "rgba(24,18,6,0.92)");
  text(ctx, label, 640, 114, 20, "#ffd97a", "center", "bold");
}

export function drawHelpOverlay(ctx) {
  panel(ctx, 340, 150, 600, 470, "rgba(7,11,26,0.97)");
  text(ctx, "HELIO LEDGER — HOW TO EXPLORE", 640, 196, 22, "#ffd97a", "center", "bold");
  const lines = [
    "Recover 12 Ledger Pages before Day 40 closes the window.",
    "18 worlds · 6 sectors · 54 landing sites · 36 discoveries.",
    "",
    "WASD / arrows — thrust (drift is real; brake early)",
    "Shift — boost (burns fuel fast)    Mouse click — plot course",
    "E — scan a world in range (charts it, may reveal a Page)",
    "L — land the rover / launch again    F — sample a surface site",
    "B — berth/dock at ⚓ worlds: R service · S sell · 1–6 buy 24 refits",
    "Wheel — zoom chart    P pause    H help    Ctrl+S save",
    "",
    "Fuel is the route decision: the course line prices every hop.",
    "Ice restores O₂. Relics and data sell dear. Further sectors",
    "hold richer sites — and worse hazards. Chart them all.",
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 238 + i * 27, 16, "#e8eefc", "center"));
}
