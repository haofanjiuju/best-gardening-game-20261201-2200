// Sunpatch Garden — input: mouse and keyboard.
// Four tools, one job each: the hand harvests, the trowel plants the chosen
// seed, the can waters, the hoe clears. Every click answers at once — a
// particle, a sound, a number — so the garden always feels alive.

import { CROPS, CROP_ORDER } from './crops.js';
import { buySeeds, clearPlot, harvestPlot, plantSeed, sellHarvest, waterPlot } from './state.js';
import { addParticles, plotAtPoint } from './render.js';
import { sfx, unlockAudio } from './audio.js';

export const TOOLS = {
  hand: { id: 'hand', name: 'Hand', icon: '✋', key: '1', hint: 'Click a ripe crop to harvest it' },
  plant: { id: 'plant', name: 'Trowel', icon: '🌱', key: '2', hint: 'Click an empty plot to plant the chosen seed' },
  water: { id: 'water', name: 'Watering Can', icon: '💧', key: '3', hint: 'Click a planted plot to water it' },
  hoe: { id: 'hoe', name: 'Hoe', icon: '🧹', key: '4', hint: 'Click a wilted plot to clear it' },
};

export function createInput(state, canvas, hooks) {
  const input = {
    tool: 'water',
    selectedSeed: 'sunradish',
    hover: -1,
    mouse: null,
    mouseDown: false,
  };

  function canvasPos(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return { x: (event.clientX - rect.left) * scaleX, y: (event.clientY - rect.top) * scaleY };
  }

  function burst(x, y, kind, text, color) {
    const now = performance.now();
    const list = [];
    if (kind === 'drop') {
      for (let i = 0; i < 6; i++) list.push({ kind: 'drop', x: x + (i - 2.5) * 9, y: y - 6, born: now, life: 650, seed: i * 1.7 });
    } else if (kind === 'spark') {
      for (let i = 0; i < 7; i++) list.push({ kind: 'spark', x: x + (i - 3) * 10, y: y - 8, born: now, life: 700, color, seed: i });
    }
    if (text) list.push({ kind: 'text', x, y: y - 26, text, color: color || '#2f5233', born: now, life: 900 });
    addParticles(list);
  }

  function actOnPlot(index) {
    if (index < 0) return;
    const plot = state.plots[index];
    const rect = plotRectOf(index);
    const cx = rect.x + rect.w / 2;
    const cy = rect.y + rect.h / 2;
    if (input.tool === 'hand') {
      const name = harvestPlot(state, index);
      if (name) {
        sfx.harvest();
        burst(cx, cy, 'spark', `+1 ${name}`, '#e9a13b');
        hooks.onAction(`Harvested a ${name}.`);
      } else if (plot.crop && !plot.wilted) {
        sfx.error();
        burst(cx, cy, 'text', 'Not ripe yet', '#8a6a45');
      }
    } else if (input.tool === 'plant') {
      if (!plot.crop && !plot.wilted) {
        const msg = plantSeed(state, index, input.selectedSeed);
        if (msg) {
          sfx.plant();
          burst(cx, cy, 'spark', CROPS[input.selectedSeed].name, '#4e9b47');
          hooks.onAction(msg);
        } else {
          sfx.error();
          burst(cx, cy, 'text', 'No seeds left — buy more', '#a33');
          hooks.onAction('Out of those seeds. Buy more in the pouch.');
        }
      }
    } else if (input.tool === 'water') {
      if (plot.crop && !plot.wilted) {
        const msg = waterPlot(state, index);
        if (msg) {
          sfx.water();
          burst(cx, cy - 10, 'drop');
          burst(cx, cy, 'text', '+💧', '#4aa3c7');
        } else {
          burst(cx, cy, 'text', 'Soil is soaked', '#4aa3c7');
        }
      }
    } else if (input.tool === 'hoe') {
      const msg = clearPlot(state, index);
      if (msg) {
        sfx.plant();
        burst(cx, cy, 'spark', 'Cleared', '#8a6a45');
        hooks.onAction(msg);
      }
    }
    hooks.onActionDone();
  }

  function plotRectOf(index) {
    // Local copy of the plot geometry, mirroring render.js so input never
    // depends on a canvas redraw having happened first.
    const BED_TOP = 16, BED_H = 138, BED_GAP = 18, BED_X = 24, BED_W = 768 - 48, PLOT_GAP = 10;
    const bed = Math.floor(index / 6);
    const slot = index % 6;
    const bedY = BED_TOP + bed * (BED_H + BED_GAP);
    const plotW = (BED_W - PLOT_GAP * 5) / 6;
    return { x: BED_X + slot * (plotW + PLOT_GAP), y: bedY + 18, w: plotW, h: BED_H - 26 };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPos(event);
    input.mouse = { x: p.x, y: p.y, down: input.mouseDown };
    input.hover = plotAtPoint(p.x, p.y);
    canvas.style.cursor = input.tool === 'water' ? 'none' : 'pointer';
  });

  canvas.addEventListener('pointerleave', () => {
    input.hover = -1;
    input.mouse = null;
  });

  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    input.mouseDown = true;
    const p = canvasPos(event);
    input.mouse = { x: p.x, y: p.y, down: true };
    actOnPlot(plotAtPoint(p.x, p.y));
  });

  // Right-click cycles the tools, so mouse-only players never need the keys.
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    unlockAudio();
    const order = ['hand', 'plant', 'water', 'hoe'];
    const next = order[(order.indexOf(input.tool) + 1) % order.length];
    hooks.setTool(next);
  });

  window.addEventListener('pointerup', () => {
    input.mouseDown = false;
    if (input.mouse) input.mouse.down = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.target && (event.target.tagName === 'INPUT' || event.target.tagName === 'TEXTAREA')) return;
    const key = event.key.toLowerCase();
    if (key === '1') hooks.setTool('hand');
    else if (key === '2') hooks.setTool('plant');
    else if (key === '3') hooks.setTool('water');
    else if (key === '4') hooks.setTool('hoe');
    else if (key === ' ') {
      event.preventDefault();
      hooks.endDay();
    } else if (key >= '5' && key <= '9') {
      const idx = Number(key) - 5;
      if (idx < CROP_ORDER.length) hooks.setSeed(CROP_ORDER[idx]);
    } else if (key === '0') {
      const idx = 5;
      if (idx < CROP_ORDER.length) hooks.setSeed(CROP_ORDER[idx]);
    }
  });

  return input;
}

/** Wire the seed pouch and shop buttons (event delegation on the list). */
export function wireSeedList(state, listEl, hooks) {
  listEl.addEventListener('click', (event) => {
    const buyBtn = event.target.closest('.seed-buy');
    const row = event.target.closest('.seed-row');
    if (!row) return;
    const id = row.dataset.seed;
    if (buyBtn) {
      event.stopPropagation();
      unlockAudio();
      if (buySeeds(state, id, 1)) {
        sfx.buy();
        hooks.onAction(`Bought 1 ${CROPS[id].name} seed.`);
      } else {
        sfx.error();
        hooks.onAction('Not enough coins for that seed.');
      }
      hooks.onActionDone();
      return;
    }
    unlockAudio();
    hooks.setSeed(id);
  });
}

/** Wire the sell button: converts the basket into coins at today's prices. */
export function wireSellButton(state, btn, hooks) {
  btn.addEventListener('click', () => {
    unlockAudio();
    const earned = sellHarvest(state);
    if (earned > 0) {
      sfx.coin();
      hooks.onAction(`Sold the harvest for ${earned} coins!`);
    }
    hooks.onActionDone();
  });
}
