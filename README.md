# EMBER LEDGER — recover 12 Ledger Pages in 40 days

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/muhammadaldy198/ember-ledger/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/muhammadaldy198/ember-ledger/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete space exploration game that plays offline in a desktop browser
from the static files in `game/` — no network request, no library, original
art, names and synthesized sound.

![Charting Glacierine](screenshots/1-chart.jpg)

## The expedition

You captain the survey ship *SV Ember* across the Ember Reach: **18 worlds
in 6 sectors, 54 landing sites, 36 discoveries, 12 anomalies, 8 delivery
contracts and 24 refits**. Recover **12 Ledger Pages** before the 40-day
window closes. Fuel prices every hop, so the route itself is the decision:
detour for an anomaly, deliver a contract, or burn straight for the next
unscanned world.

- **Fly with thrust and drift** — WASD thrusts, Shift boosts, the course
  line prices each leg in fuel before you commit.
- **Scan** — press E in range; the pulse answers, the world is charted,
  sites are marked and a discovery enters the log.
- **Land and sample** — press L, drive the rover over 3 sites per world,
  press F to sample; hazards breathe on every surface.
- **Anomalies** — 12 named finds (Glass Comet, Echo Vault, Last Postbox…)
  repay off-course fuel with ice, data, relics and credits.
- **Contracts** — 8 deliveries turn surplus samples into a priced route
  between docks.
- **Dock and refit** — 4 docks service, buy samples and fit 24 refits
  across 6 tracks: tankage, drive, scanner, plating, scoop, solar sails.

## Controls

WASD / arrows thrust · Shift boost · click a world to plot a course ·
E scan · L land / launch · F sample site · B berth/dock (R service,
S sell, 1–6 refits, Esc undock) · wheel zoom · P pause · H help.

## Run

Open `game/index.html` in desktop Chrome, or serve the folder with any
static server. `main.ts` (Node 22) copies the game and screenshots to the
output directory and writes the dossier.
