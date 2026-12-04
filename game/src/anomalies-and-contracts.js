// Anomalies and contracts: twelve named deep-space finds worth detouring
// for, and eight delivery contracts that turn surplus samples into a route.
// Both change the next move — an anomaly repays fuel spent off-course, a
// contract prices a dock you were not planning to visit.

const RAW_ANOMALIES = [
  ["Glass Comet", 1280, 300, "ice", 14, "a comet of clear ice, singing as it sheds"],
  ["Orphan Beacon", 2380, 420, "data", 9, "a beacon still counting a crew that left"],
  ["Salt Choir", 980, 1100, "relics", 4, "salt pillars humming one held note"],
  ["Mirror Reef", 2680, 980, "data", 11, "a reef of mirrors reflecting unlit stars"],
  ["Ember Wreck", 420, 1420, "ore", 16, "a survey wreck, hold still sealed"],
  ["Spore Moonlet", 1580, 1420, "spores", 12, "a moonlet furred in luminous spores"],
  ["Cold Lantern", 3080, 300, "relics", 5, "a lantern burning cold blue in vacuum"],
  ["Tide Engine", 2140, 1960, "credits", 60, "an engine that tides once a day, unmanned"],
  ["Paper Nebula", 640, 2380, "data", 8, "charts drifting in formation, unsigned"],
  ["Iron Garden", 2860, 1580, "ore", 18, "iron flowers opened toward a dead sun"],
  ["Echo Vault", 3440, 720, "relics", 6, "a vault that repeats your hail, slower"],
  ["Last Postbox", 3300, 2480, "credits", 90, "a postbox of letters never sent home"],
];

export function buildAnomalies() {
  return RAW_ANOMALIES.map((row, i) => ({
    id: i, name: row[0], x: row[1], y: row[2],
    resource: row[3], amount: row[4], note: row[5], found: false,
  }));
}

const RAW_CONTRACTS = [
  ["Ice for the forge", "ice", 10, 0, 70],
  ["Ore to the archive", "ore", 12, 15, 95],
  ["Spores for Saltara", "spores", 8, 9, 65],
  ["Data to Glacierine", "data", 8, 3, 80],
  ["Relics to Emberfall", "relics", 3, 0, 110],
  ["Ice to Ledger Crown", "ice", 12, 15, 105],
  ["Ore to Saltara", "ore", 10, 9, 75],
  ["Data to the forge", "data", 10, 0, 90],
];

export function buildContracts() {
  return RAW_CONTRACTS.map((row, i) => ({
    id: i, title: row[0], resource: row[1], amount: row[2],
    dest: row[3], payout: row[4], done: false,
  }));
}

export function anomaliesFound(state) {
  return state.anomalies.filter((a) => a.found).length;
}

export function contractsDone(state) {
  return state.contracts.filter((c) => c.done).length;
}

// Fly within reach of an anomaly to claim it; returns log lines to record.
export function collectAnomalies(state) {
  const events = [];
  for (const anomaly of state.anomalies) {
    if (anomaly.found) continue;
    const dist = Math.hypot(anomaly.x - state.ship.x, anomaly.y - state.ship.y);
    if (dist > 92) continue;
    anomaly.found = true;
    state.res[anomaly.resource] += anomaly.amount;
    state.stats.anomalies += 1;
    state.banner = `ANOMALY — ${anomaly.name.toUpperCase()}`;
    state.bannerT = 3.2;
    events.push(
      `Anomaly — ${anomaly.name}: ${anomaly.note}. +${anomaly.amount} ${anomaly.resource}.`);
  }
  return events;
}

// Docking at a contract's destination with the cargo aboard settles it.
export function settleContracts(state, worldId) {
  const events = [];
  for (const contract of state.contracts) {
    if (contract.done || contract.dest !== worldId) continue;
    if (state.res[contract.resource] < contract.amount) continue;
    contract.done = true;
    state.res[contract.resource] -= contract.amount;
    state.res.credits += contract.payout;
    state.stats.contracts += 1;
    events.push(
      `Contract settled — ${contract.title}: ${contract.amount} ${contract.resource} delivered, +${contract.payout} credits.`);
  }
  return events;
}

export function nextContract(state) {
  return state.contracts.find((c) => !c.done) || null;
}
