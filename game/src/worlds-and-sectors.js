// Helio Ledger world table: 18 named worlds in 6 sectors of the Ember Reach.
// Every count in the title is real data here: 18 worlds x 3 landing sites =
// 54 sites, 18 x 2 = 36 discoveries, 6 refit tracks x 4 tiers = 24 refits.

export const MAP_W = 3800;
export const MAP_H = 2600;
export const WINDOW_DAYS = 40;
export const PAGES_TO_WIN = 12;

export const SECTORS = [
  { name: "I · Cinder Shoals", tint: "#ff9a5c" },
  { name: "II · Glass Drift", tint: "#7fd8ff" },
  { name: "III · Verdant Verge", tint: "#8fe388" },
  { name: "IV · Salt Meridian", tint: "#ffd97a" },
  { name: "V · Umbral Deep", tint: "#b79aff" },
  { name: "VI · Ledger Crown", tint: "#ff7ab0" },
];

// name, kind, sector, x, y, radius, palette [light, mid, dark], dock?, yield resource
const RAW_WORLDS = [
  ["Emberfall", "lava world", 0, 520, 560, 54, ["#ffc46b", "#e85d2a", "#6e1f10"], true, "ore"],
  ["Ashveil", "ash desert", 0, 1080, 380, 42, ["#e8dcc8", "#a98f6d", "#4d3d28"], false, "ore"],
  ["Cindermaw", "volcanic moon", 0, 760, 980, 38, ["#ffb08a", "#c33d1e", "#571a0d"], false, "relics"],
  ["Glacierine", "ice ocean", 1, 1620, 460, 58, ["#eafcff", "#7fc9e8", "#1d5f86"], true, "ice"],
  ["Prismara", "crystal flats", 1, 2180, 720, 44, ["#ffe9fb", "#c99aff", "#5b3a96"], false, "data"],
  ["Hollowmere", "tidal swamp", 1, 1840, 1080, 47, ["#d8ffd2", "#5fae7a", "#1e5638"], false, "spores"],
  ["Verdania", "jungle canopy", 2, 760, 1560, 60, ["#eaffd8", "#63c74d", "#1d5c2a"], false, "spores"],
  ["Mosswake", "bog archipelago", 2, 1320, 1840, 45, ["#f2ffd8", "#8fbf5a", "#3c6124"], false, "spores"],
  ["Thornspire", "thorn badlands", 2, 520, 2100, 41, ["#ffe3b3", "#c98a3d", "#66400f"], false, "ore"],
  ["Saltara", "salt pans", 3, 1960, 1580, 52, ["#fff6da", "#e8cf8f", "#8a6d2f"], true, "credits"],
  ["Duneshade", "dune sea", 3, 2560, 1820, 57, ["#ffe9bd", "#e0a458", "#7a4a17"], false, "ore"],
  ["Mirage Nine", "shifting mirage", 3, 2280, 2200, 40, ["#fff0e0", "#f0b27a", "#8a5324"], false, "data"],
  ["Umbra Prime", "eclipse world", 4, 2860, 520, 62, ["#d9ccff", "#6d55c9", "#241452"], false, "relics"],
  ["Nightjar", "dark forest", 4, 3320, 900, 46, ["#cfe8ff", "#3d6e8f", "#122c40"], false, "spores"],
  ["Gravemoon", "ruined moon", 4, 2980, 1240, 39, ["#e6e2da", "#9a958c", "#45413a"], false, "relics"],
  ["Ledger Crown", "archive ringworld", 5, 3400, 1620, 66, ["#ffe3f0", "#e85d9a", "#6e1f42"], true, "data"],
  ["Aurora Deep", "aurora ocean", 5, 3160, 2100, 55, ["#dcfff4", "#3dc9a7", "#0f5c4a"], false, "ice"],
  ["Last Lantern", "beacon world", 5, 3560, 2320, 43, ["#fff3c4", "#f2c94c", "#8a6410"], false, "relics"],
];

const SITE_KINDS = [
  ["sample outcrop", "ore"], ["ice vent", "ice"], ["spore grove", "spores"],
  ["ruined relay", "data"], ["relic cache", "relics"], ["trade cache", "credits"],
];

const DISCOVERY_TEXT = [
  "a tide-locked choir of stone bells, still ringing at dawn",
  "fossil rain frozen mid-fall in clear crystal",
  "a river that flows uphill toward a singing cave",
  "orchards of glass fruit that chime in the wind",
  "a buried lighthouse blinking in prime numbers",
  "footprints circling a dry lake, ending mid-stride",
  "a forest of antenna trees tuned to a dead star",
  "salt statues of sailors facing the wrong sea",
  "a canyon echo that answers one word late",
  "moths that carry tiny maps on their wings",
  "a warm crater lake steaming in perfect circles",
  "ruined docks above a sea that left centuries ago",
  "a choir of vents harmonising with the ship's hull",
  "stone ledgers recording tides of a vanished ocean",
  "a mirror desert reflecting a sky that is not there",
  "beacon roots drinking light from the ring above",
  "a glacier calving in the shape of a staircase",
  "the Last Lantern's keeper log, signed yesterday",
];

export function buildWorlds() {
  return RAW_WORLDS.map((row, i) => {
    const [name, kind, sector, x, y, radius, palette, dock, yieldRes] = row;
    const sites = [0, 1, 2].map((s) => {
      const kindRow = SITE_KINDS[(i + s * 2) % SITE_KINDS.length];
      return {
        id: `${i}-${s}`, label: kindRow[0], resource: s === 0 ? yieldRes : kindRow[1],
        amount: 4 + ((i * 3 + s * 5) % 9), collected: false,
        sx: 180 + ((i * 137 + s * 311) % 880), sy: 190 + ((i * 89 + s * 197) % 430),
      };
    });
    return {
      id: i, name, kind, sector, x, y, radius, palette, dock, yieldRes,
      scanned: false, charted: false, landed: false, sites,
      discoveries: [
        { title: `${name} — first light`, text: DISCOVERY_TEXT[i], page: i % 3 !== 2, found: false },
        { title: `${name} — deep note`, text: `Surveyors logged ${DISCOVERY_TEXT[(i + 7) % 18]}.`, page: i % 3 === 0, found: false },
      ],
      hazard: ["solar flare", "ion squall", "dust wall", "gravity shear", "cold snap", "spore bloom"][i % 6],
      ring: i % 4 === 1, moons: i % 3,
    };
  });
}

export const RESOURCE_DEFS = [
  ["fuel", "Fuel", "#ffb35c"], ["hull", "Hull", "#ff7a7a"], ["oxygen", "O₂", "#7fd8ff"],
  ["credits", "Credits", "#ffd97a"], ["ice", "Ice", "#c9f2ff"], ["ore", "Ore", "#e0a458"],
  ["spores", "Spores", "#8fe388"], ["relics", "Relics", "#ff7ab0"], ["data", "Data", "#b79aff"],
];

export const REFIT_TRACKS = [
  { id: "tank", name: "Tankage", blurb: "+30 max fuel / tier", cost: ["credits", 18] },
  { id: "drive", name: "Drive", blurb: "+18% thrust / tier", cost: ["ore", 6] },
  { id: "scanner", name: "Scanner", blurb: "+90 scan range / tier", cost: ["data", 5] },
  { id: "plating", name: "Plating", blurb: "+25 max hull / tier", cost: ["ore", 8] },
  { id: "scoop", name: "Scoop", blurb: "+2 yield per site / tier", cost: ["spores", 5] },
  { id: "sails", name: "Solar Sails", blurb: "fuel regen in sunlight / tier", cost: ["ice", 6] },
];
export const REFIT_TIERS = 4; // 6 tracks x 4 tiers = 24 refits
