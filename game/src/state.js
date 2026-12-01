// Sunpatch Garden — game state and the day cycle.
// One state object owns everything: the calendar, the coins, the seed pouch,
// the harvest basket and the 24 plots across four beds. The day cycle is the
// heart of the game: water and soil carry between days, dry plots stall, and
// a plot left dry two days running wilts.

import { CROPS, CROP_ORDER, DAYS_PER_SEASON, TOTAL_DAYS, seasonForDay, seasonGrowthFactor } from './crops.js';

export const BED_COUNT = 4;
export const PLOTS_PER_BED = 6;
export const PLOT_COUNT = BED_COUNT * PLOTS_PER_BED;

export const STARTING_COINS = 40;
export const STARTING_SEEDS = { sunradish: 4, moonlettuce: 3, embertomato: 2, starberry: 0, goldpumpkin: 0, frostkale: 1 };
export const MOISTURE_PER_WATERING = 60;
export const MOISTURE_MAX = 100;
export const SEASON_GOAL_COINS = 120;

export function emptyPlot() {
  return { crop: null, growth: 0, moisture: 0, dryDays: 0, wilted: false, justWatered: 0, justPlanted: 0, justGrew: false };
}

export function newGame() {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i++) plots.push(emptyPlot());
  return {
    day: 1,
    coins: STARTING_COINS,
    seeds: { ...STARTING_SEEDS },
    harvest: {},
    plots,
    earnedToday: 0,
    earnedThisSeason: 0,
    totalEarned: 0,
    harvestedCount: 0,
    plantedCount: 0,
    wateredCount: 0,
    log: ['Welcome to Sunpatch Garden! Plant a seed, water it, watch it grow.'],
    over: false,
    lastSummary: null,
  };
}

export function seasonOf(state) {
  return seasonForDay(state.day);
}

export function plotAt(state, bed, slot) {
  return state.plots[bed * PLOTS_PER_BED + slot];
}

export function plotIsReady(plot) {
  return plot.crop !== null && !plot.wilted && plot.growth >= 1;
}

/** How many plots hold a ripe crop right now (the harvest waiting for you). */
export function readyCount(state) {
  return state.plots.filter((p) => plotIsReady(p)).length;
}

/** How many plots are planted at all. */
export function plantedCount(state) {
  return state.plots.filter((p) => p.crop !== null && !p.wilted).length;
}

export function plotStage(plot) {
  if (!plot.crop) return 0;
  if (plot.growth >= 1) return 3;
  if (plot.growth >= 0.55) return 2;
  if (plot.growth >= 0.18) return 1;
  return 0;
}

export function canPlant(state, cropId) {
  return (state.seeds[cropId] ?? 0) > 0;
}

/** Plant a seed in an empty, un-wilted plot. Returns a message or null. */
export function plantSeed(state, index, cropId) {
  const plot = state.plots[index];
  if (!plot || plot.crop || plot.wilted) return null;
  if (!canPlant(state, cropId)) return null;
  const crop = CROPS[cropId];
  if (!crop) return null;
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.dryDays = 0;
  plot.moisture = Math.max(plot.moisture, 25);
  plot.justPlanted = 1;
  state.plantedCount += 1;
  return `Planted ${crop.name}.`;
}

/** Water a plot: moisture jumps, capped at 100. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop || plot.wilted) return null;
  if (plot.moisture >= MOISTURE_MAX) return null;
  plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + MOISTURE_PER_WATERING);
  plot.justWatered = 1;
  state.wateredCount += 1;
  return 'Watered.';
}

/** Harvest a mature crop into the basket. Returns the crop or null. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plotIsReady(plot)) return null;
  const crop = CROPS[plot.crop];
  state.harvest[plot.crop] = (state.harvest[plot.crop] ?? 0) + 1;
  state.harvestedCount += 1;
  const name = crop.name;
  state.plots[index] = { ...emptyPlot(), moisture: Math.round(plot.moisture * 0.4) };
  return name;
}

/** Clear a wilted (or spent) plot with the hoe. */
export function clearPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return null;
  if (!plot.wilted && !plot.crop) return null;
  const wasWilted = plot.wilted;
  state.plots[index] = { ...emptyPlot(), moisture: Math.round(plot.moisture * 0.5) };
  return wasWilted ? 'Cleared the wilted plant.' : 'Cleared the plot.';
}

/** Buy seeds with coins. Returns true on success. */
export function buySeeds(state, cropId, count) {
  const crop = CROPS[cropId];
  if (!crop) return false;
  const price = crop.seedPrice * count;
  if (state.coins < price) return false;
  state.coins -= price;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + count;
  return true;
}

/** Sell the whole harvest basket at the day's prices. Returns coins earned. */
export function sellHarvest(state) {
  const season = seasonOf(state);
  let earned = 0;
  let sold = 0;
  for (const id of Object.keys(state.harvest)) {
    const n = state.harvest[id];
    if (n <= 0) continue;
    const crop = CROPS[id];
    const price = season.favoured.includes(id) ? Math.round(crop.sell * 1.5) : crop.sell;
    earned += price * n;
    sold += n;
  }
  if (sold === 0) return 0;
  state.harvest = {};
  state.coins += earned;
  state.earnedToday += earned;
  state.earnedThisSeason += earned;
  state.totalEarned += earned;
  return earned;
}

export function basketCount(state) {
  return Object.values(state.harvest).reduce((a, b) => a + b, 0);
}

export function basketValue(state) {
  const season = seasonOf(state);
  let value = 0;
  for (const id of Object.keys(state.harvest)) {
    const n = state.harvest[id];
    const crop = CROPS[id];
    if (!crop || n <= 0) continue;
    value += (season.favoured.includes(id) ? Math.round(crop.sell * 1.5) : crop.sell) * n;
  }
  return value;
}

/**
 * End the day: every planted plot drinks its moisture, grows if it is wet,
 * stalls if it is dry, and wilts after two dry days in a row. Then the
 * calendar moves on, seasons turn, and the year can end.
 */
export function endDay(state) {
  if (state.over) return state.lastSummary;
  const season = seasonOf(state);
  const summary = { grew: [], stalled: [], wilted: [], ready: [], seasonChanged: false, newSeason: null, yearOver: false };
  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    plot.justWatered = 0;
    plot.justPlanted = 0;
    plot.justGrew = false;
    if (!plot.crop || plot.wilted) continue;
    const crop = CROPS[plot.crop];
    const wasReady = plot.growth >= 1;
    if (wasReady) {
      // A ripe crop waits patiently: it stops drinking, so its soil holds
      // its moisture for whatever you plant next.
      continue;
    }
    if (plot.moisture > 0) {
      plot.moisture = Math.max(0, plot.moisture - crop.waterNeed);
      plot.dryDays = 0;
      if (!wasReady) {
        const before = plot.growth;
        plot.growth = Math.min(1, plot.growth + (1 / crop.days) * seasonGrowthFactor(plot.crop, season.id));
        if (plot.growth > before) {
          plot.justGrew = true;
          summary.grew.push(crop.name);
          if (plot.growth >= 1) summary.ready.push(crop.name);
        }
      }
    } else {
      plot.dryDays += 1;
      summary.stalled.push(crop.name);
      if (plot.dryDays >= 2) {
        plot.wilted = true;
        summary.wilted.push(crop.name);
      }
    }
  }
  state.day += 1;
  state.earnedToday = 0;
  const nextSeason = seasonForDay(state.day);
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    summary.yearOver = true;
  } else if (nextSeason.index !== season.index) {
    summary.seasonChanged = true;
    summary.newSeason = nextSeason.name;
    state.earnedThisSeason = 0;
  }
  const lines = [];
  if (summary.ready.length > 0) lines.push(`${summary.ready.length} crop${summary.ready.length > 1 ? 's' : ''} ripened — ${summary.ready.join(', ')}.`);
  if (summary.wilted.length > 0) lines.push(`${summary.wilted.length} wilted from thirst — clear them with the hoe.`);
  if (summary.stalled.length > 0 && summary.wilted.length === 0) lines.push(`${summary.stalled.length} thirsty plot${summary.stalled.length > 1 ? 's' : ''} stalled — water keeps them growing.`);
  if (summary.seasonChanged) lines.push(`A new season begins: ${summary.newSeason}! Its favourites pay extra.`);
  if (summary.yearOver) lines.push('The year is over. What a garden!');
  if (lines.length === 0) lines.push('A quiet night. The garden drank and grew.');
  state.log.unshift(`Day ${state.day > TOTAL_DAYS ? TOTAL_DAYS : state.day - 1} ends — ${lines.join(' ')}`);
  state.log = state.log.slice(0, 5);
  state.lastSummary = summary;
  return summary;
}

const SAVE_KEY = 'sunpatch-garden-save-v1';

export function saveGame(state) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.plots) || parsed.plots.length !== PLOT_COUNT) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Storage may be unavailable (hosted page, private mode): the game plays on regardless.
  }
}

export { CROP_ORDER };
