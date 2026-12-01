// Sunpatch Garden — staged scenes for screenshots.
// ?shot=N loads a fixed garden on purpose: the same seeds, the same day,
// the same season every time, so each screenshot is a real render of the
// game showing a different honest moment of play. No shot edits the game
// itself; each one just starts it from a saved-looking state.

import { CROPS } from './crops.js';
import { emptyPlot } from './state.js';

function setPlot(state, index, cropId, growth, moisture, wilted = false) {
  state.plots[index] = { ...emptyPlot(), crop: cropId, growth, moisture, dryDays: wilted ? 2 : 0, wilted };
}

function fillBasket(state, entries) {
  state.harvest = {};
  for (const [id, n] of entries) state.harvest[id] = n;
}

/**
 * Apply a shot preset to a fresh state. Returns the tool and seed the scene
 * wants selected, plus a fake mouse position for the watering can.
 */
export function applyShot(state, n) {
  const shot = Number(n) || 1;
  if (shot === 1) return shotCover(state);
  if (shot === 2) return shotPlanting(state);
  if (shot === 3) return shotHarvest(state);
  return shotGolden(state);
}

function shotCover(state) {
  // The cover: high summer, every bed busy, crops at four different stages,
  // the watering can in hand over a thirsty tomato row.
  state.day = 11; // Summer, day 4
  state.coins = 86;
  state.seeds = { sunradish: 3, moonlettuce: 2, embertomato: 4, starberry: 2, goldpumpkin: 1, frostkale: 1 };
  fillBasket(state, [['sunradish', 2], ['moonlettuce', 1]]);
  state.earnedThisSeason = 64;
  state.harvestedCount = 5;
  state.plantedCount = 14;
  state.wateredCount = 22;
  // Bed A: radish ready, lettuce growing, tomato sprout.
  setPlot(state, 0, 'sunradish', 1, 55);
  setPlot(state, 1, 'sunradish', 1, 40);
  setPlot(state, 2, 'moonlettuce', 0.62, 70);
  setPlot(state, 3, 'moonlettuce', 0.35, 45);
  setPlot(state, 4, 'embertomato', 0.12, 30);
  setPlot(state, 5, 'embertomato', 0.05, 25);
  // Bed B: tomato mid-growth, starberry climbing.
  setPlot(state, 6, 'embertomato', 0.78, 65);
  setPlot(state, 7, 'embertomato', 0.55, 50);
  setPlot(state, 8, 'starberry', 0.42, 80);
  setPlot(state, 9, 'starberry', 0.3, 60);
  setPlot(state, 10, 'sunradish', 0.5, 35);
  setPlot(state, 11, 'sunradish', 1, 45);
  // Bed C: mixed stages, one empty tilled plot waiting for a seed.
  setPlot(state, 12, 'moonlettuce', 1, 50);
  setPlot(state, 13, 'moonlettuce', 0.8, 60);
  setPlot(state, 14, 'starberry', 0.64, 75);
  setPlot(state, 15, 'embertomato', 1, 55);
  setPlot(state, 16, 'embertomato', 0.28, 20);
  // Bed D: pumpkin patch coming along, kale sprouting.
  setPlot(state, 18, 'goldpumpkin', 0.45, 70);
  setPlot(state, 19, 'goldpumpkin', 0.33, 65);
  setPlot(state, 20, 'frostkale', 0.2, 40);
  setPlot(state, 21, 'frostkale', 0.55, 55);
  setPlot(state, 22, 'sunradish', 0.9, 30);
  setPlot(state, 23, 'sunradish', 1, 50);
  state.log = [
    'Day 10 ends — 2 crops ripened — Sunradish, Moonlettuce.',
    'Summer favours tomatoes and berries: they sell for extra.',
    'Watered the tomato row. The soil holds it till tomorrow.',
  ];
  return { tool: 'water', seed: 'embertomato', mouse: { x: 430, y: 300, down: true } };
}

function shotPlanting(state) {
  // Spring morning: the garden is young, the trowel is out, and the first
  // seeds are going into fresh soil.
  state.day = 2; // Spring, day 2
  state.coins = 34;
  state.seeds = { sunradish: 4, moonlettuce: 3, embertomato: 2, starberry: 0, goldpumpkin: 0, frostkale: 1 };
  fillBasket(state, []);
  state.earnedThisSeason = 0;
  state.plantedCount = 4;
  state.wateredCount = 3;
  setPlot(state, 0, 'sunradish', 0.5, 80);
  setPlot(state, 1, 'sunradish', 0.5, 75);
  setPlot(state, 2, 'moonlettuce', 0.3, 70);
  setPlot(state, 6, 'moonlettuce', 0.15, 60);
  setPlot(state, 7, 'sunradish', 0.05, 55);
  setPlot(state, 12, 'embertomato', 0.1, 65);
  state.log = [
    'Welcome to Sunpatch Garden! Plant a seed, water it, watch it grow.',
    'Spring favours radish and lettuce: they grow faster and sell for more.',
  ];
  return { tool: 'plant', seed: 'moonlettuce', mouse: null };
}

function shotHarvest(state) {
  // Autumn bounty: pumpkins and kale ripe at once, the basket full, the
  // hand tool out to gather it all in.
  state.day = 19; // Autumn, day 5
  state.coins = 142;
  state.seeds = { sunradish: 2, moonlettuce: 1, embertomato: 1, starberry: 1, goldpumpkin: 3, frostkale: 4 };
  fillBasket(state, [['goldpumpkin', 2], ['frostkale', 3], ['moonlettuce', 2], ['sunradish', 4]]);
  state.earnedThisSeason = 118;
  state.harvestedCount = 23;
  state.plantedCount = 31;
  state.wateredCount = 48;
  setPlot(state, 0, 'goldpumpkin', 1, 60);
  setPlot(state, 1, 'goldpumpkin', 1, 55);
  setPlot(state, 2, 'goldpumpkin', 0.9, 70);
  setPlot(state, 3, 'frostkale', 1, 65);
  setPlot(state, 4, 'frostkale', 1, 60);
  setPlot(state, 5, 'frostkale', 0.85, 50);
  setPlot(state, 6, 'moonlettuce', 1, 45);
  setPlot(state, 7, 'moonlettuce', 1, 40);
  setPlot(state, 8, 'sunradish', 1, 35);
  setPlot(state, 9, 'sunradish', 0.95, 55);
  setPlot(state, 12, 'goldpumpkin', 1, 62);
  setPlot(state, 13, 'frostkale', 1, 58);
  setPlot(state, 14, 'frostkale', 0.7, 66);
  setPlot(state, 15, 'embertomato', 1, 48);
  setPlot(state, 18, 'goldpumpkin', 0.75, 72);
  setPlot(state, 19, 'goldpumpkin', 0.6, 68);
  setPlot(state, 20, 'frostkale', 1, 52);
  setPlot(state, 21, 'moonlettuce', 0.55, 44);
  setPlot(state, 22, 'sunradish', 1, 38);
  // One thirsty tomato wilted in the corner: the hoe earns its keep.
  setPlot(state, 23, 'embertomato', 0.6, 0, true);
  state.log = [
    'Day 18 ends — 4 crops ripened — Goldpumpkin, Frostkale, Moonlettuce.',
    'Autumn goal reached: 118 / 120 coins earned this season!',
    'One tomato wilted from thirst — clear it with the hoe (key 4).',
  ];
  return { tool: 'hand', seed: 'goldpumpkin', mouse: null };
}

function shotGolden(state) {
  // Late summer evening: starberries glowing, the season goal nearly met,
  // and the calendar showing the last days of summer.
  state.day = 14; // Summer, day 7
  state.coins = 118;
  state.seeds = { sunradish: 2, moonlettuce: 2, embertomato: 3, starberry: 2, goldpumpkin: 1, frostkale: 2 };
  fillBasket(state, [['starberry', 3], ['embertomato', 2]]);
  state.earnedThisSeason = 104;
  state.harvestedCount = 18;
  state.plantedCount = 26;
  state.wateredCount = 41;
  setPlot(state, 0, 'starberry', 1, 70);
  setPlot(state, 1, 'starberry', 1, 65);
  setPlot(state, 2, 'starberry', 0.85, 75);
  setPlot(state, 3, 'embertomato', 1, 60);
  setPlot(state, 4, 'embertomato', 1, 55);
  setPlot(state, 5, 'embertomato', 0.9, 50);
  setPlot(state, 6, 'sunradish', 1, 40);
  setPlot(state, 7, 'sunradish', 0.6, 45);
  setPlot(state, 8, 'moonlettuce', 1, 52);
  setPlot(state, 9, 'moonlettuce', 0.75, 58);
  setPlot(state, 12, 'starberry', 0.95, 72);
  setPlot(state, 13, 'starberry', 0.7, 66);
  setPlot(state, 14, 'embertomato', 0.65, 48);
  setPlot(state, 15, 'goldpumpkin', 0.5, 70);
  setPlot(state, 18, 'goldpumpkin', 0.4, 68);
  setPlot(state, 19, 'frostkale', 0.45, 55);
  setPlot(state, 20, 'frostkale', 0.3, 50);
  setPlot(state, 21, 'sunradish', 1, 42);
  setPlot(state, 22, 'moonlettuce', 1, 47);
  setPlot(state, 23, 'starberry', 1, 62);
  state.log = [
    'Day 13 ends — 3 crops ripened — Starberry, Embertomato.',
    'Last day of summer! Autumn favours pumpkins and kale.',
    'Starberries glow pink at dusk — and sell for a summer premium.',
  ];
  return { tool: 'water', seed: 'starberry', mouse: { x: 300, y: 470, down: true } };
}

export { CROPS };
