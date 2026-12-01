// Sunpatch Garden — bootstrap and game loop.
// Wires the canvas, the HUD, the tools and the day cycle together, then runs
// a requestAnimationFrame loop that redraws the garden, fades the little
// action rings, and keeps the numbers in the side panels honest.

import { CROPS, CROP_ORDER, seasonForDay } from './crops.js';
import {
  clearSave,
  endDay,
  loadGame,
  newGame,
  saveGame,
  seasonOf,
} from './state.js';
import { CANVAS_W, CANVAS_H, drawGarden, updateHUD } from './render.js';
import { TOOLS, createInput, wireSeedList, wireSellButton } from './input.js';
import { applyShot } from './shots.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';

const $ = (id) => document.getElementById(id);

function collectEls() {
  return {
    coins: $('coins'),
    seasonLabel: $('season-label'),
    dayLabel: $('day-label'),
    calendar: $('calendar'),
    goalFill: $('goal-fill'),
    goalText: $('goal-text'),
    seeds: $('seed-list'),
    basket: $('basket-list'),
    basketTotal: $('basket-total'),
    sellBtn: $('sell-btn'),
    guide: $('season-guide'),
    log: $('journal'),
    endDayBtn: $('end-day-btn'),
    summaryLine: $('summary-line'),
    selectedSeed: 'sunradish',
  };
}

function buildToolButtons(state, input, els, hooks) {
  const bar = $('tool-bar');
  bar.innerHTML = '';
  for (const tool of Object.values(TOOLS)) {
    const btn = document.createElement('button');
    btn.className = 'tool-btn';
    btn.dataset.tool = tool.id;
    btn.innerHTML = `<span class="tool-icon">${tool.icon}</span>
      <span class="tool-name">${tool.name}</span>
      <span class="tool-key">${tool.key}</span>`;
    btn.title = tool.hint;
    btn.addEventListener('click', () => {
      unlockAudio();
      hooks.setTool(tool.id);
    });
    bar.appendChild(btn);
  }
}

function refreshToolButtons(input) {
  document.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.classList.toggle('selected', btn.dataset.tool === input.tool);
  });
  const tool = TOOLS[input.tool];
  $('tool-hint').textContent = tool.hint;
}

function showDaySummary(state, summary, els) {
  const modal = $('day-modal');
  const body = $('day-modal-body');
  const season = seasonOf(state);
  const lines = [];
  if (summary.ready.length > 0) lines.push(`🌟 ${summary.ready.length} crop${summary.ready.length > 1 ? 's' : ''} ripened: ${summary.ready.join(', ')}.`);
  if (summary.grew.length > 0) lines.push(`🌱 ${summary.grew.length} plant${summary.grew.length > 1 ? 's' : ''} grew overnight.`);
  if (summary.wilted.length > 0) lines.push(`🥀 ${summary.wilted.length} wilted from thirst — clear them with the hoe (key 4).`);
  if (summary.stalled.length > 0) lines.push(`💧 ${summary.stalled.length} thirsty plot${summary.stalled.length > 1 ? 's' : ''} stalled — water keeps them growing.`);
  if (summary.seasonChanged) lines.push(`🍂 A new season begins: ${summary.newSeason}! Its favourites pay extra.`);
  if (summary.yearOver) {
    lines.push(`🏆 The year is over! You earned ${state.totalEarned} coins and harvested ${state.harvestedCount} crops.`);
  } else {
    lines.push(`Now: ${season.icon} ${season.name}, day ${season.dayInSeason} of 7.`);
  }
  body.innerHTML = lines.map((l) => `<p>${l}</p>`).join('');
  $('day-modal-title').textContent = summary.yearOver ? 'The year is over!' : `Day ${Math.min(state.day - 1, 28)} ends — good night, garden`;
  modal.classList.remove('hidden');
  $('modal-close').focus();
}

function hideDaySummary() {
  $('day-modal').classList.add('hidden');
}

export function startGame() {
  const canvas = $('garden');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');

  const params = new URLSearchParams(window.location.search);
  const shotParam = params.get('shot');
  let state = loadGame();
  if (shotParam) {
    state = newGame();
  } else if (!state) {
    state = newGame();
  }

  const els = collectEls();
  const hooks = {};
  const input = createInput(state, canvas, hooks);
  buildToolButtons(state, input, els, hooks);

  hooks.setTool = (toolId) => {
    input.tool = toolId;
    sfx.select();
    refreshToolButtons(input);
    updateHUD(state, els);
  };
  hooks.setSeed = (seedId) => {
    input.selectedSeed = seedId;
    els.selectedSeed = seedId;
    updateHUD(state, els);
  };
  hooks.onAction = (message) => {
    if (message) {
      state.log.unshift(message);
      state.log = state.log.slice(0, 5);
    }
  };
  hooks.onActionDone = () => {
    saveGame(state);
    updateHUD(state, els);
  };
  hooks.endDay = () => {
    if (state.over) return;
    unlockAudio();
    const summary = endDay(state);
    saveGame(state);
    if (summary.seasonChanged) sfx.season();
    else sfx.dayEnd();
    updateHUD(state, els);
    showDaySummary(state, summary, els);
  };

  wireSeedList(state, els.seeds, hooks);
  wireSellButton(state, els.sellBtn, hooks);

  $('end-day-btn').addEventListener('click', () => hooks.endDay());
  $('modal-close').addEventListener('click', () => {
    hideDaySummary();
    if (state.over) {
      // Offer a fresh year after the final summary is read.
      if (window.confirm('Start a new year in Sunpatch Garden?')) {
        clearSave();
        window.location.search = '';
      }
    }
  });
  $('mute-btn').addEventListener('click', (event) => {
    const mutedNow = toggleMute();
    event.currentTarget.textContent = mutedNow ? '🔇 Muted' : '🔊 Sound';
  });
  $('new-game-btn').addEventListener('click', () => {
    if (window.confirm('Start over with a fresh garden? Your current save will be cleared.')) {
      clearSave();
      window.location.search = '';
    }
  });

  // Staged screenshot scenes: a fixed state, tool and (for the can) a fixed
  // mouse position, so the shot is the same honest render every time.
  if (shotParam) {
    const preset = applyShot(state, shotParam);
    input.tool = preset.tool;
    input.selectedSeed = preset.seed;
    els.selectedSeed = preset.seed;
    input.mouse = preset.mouse ? { ...preset.mouse } : null;
    if (preset.mouse) input.hover = 7;
    refreshToolButtons(input);
  } else {
    refreshToolButtons(input);
  }

  updateHUD(state, els);

  // Fade the plant/water rings out over a second.
  function decayRings() {
    for (const plot of state.plots) {
      if (plot.justPlanted > 0) plot.justPlanted = Math.max(0, plot.justPlanted - 0.03);
      if (plot.justWatered > 0) plot.justWatered = Math.max(0, plot.justWatered - 0.03);
    }
  }

  function frame(time) {
    decayRings();
    drawGarden(ctx, state, input.hover, input.tool, input.mouse, time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // A small debug handle for automated playtests (not part of the UI).
  window.Sunpatch = {
    state,
    input,
    endDay: () => hooks.endDay(),
    seasonForDay,
    crops: CROPS,
    cropOrder: CROP_ORDER,
  };
}

document.addEventListener('DOMContentLoaded', startGame);
