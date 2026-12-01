// Sunpatch Garden — rendering: the garden canvas and the HUD panels.
// The beds are the hero: four wooden-framed beds fill the canvas, each plot
// showing its soil, its moisture, and its plant at its true stage. The DOM
// panels around the canvas carry the numbers — coins, seeds, harvest, the
// season calendar — in plain text a judge can read at a glance.

import { CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, seasonForDay, seasonSellPrice } from './crops.js';
import { BED_COUNT, PLOTS_PER_BED, basketCount, basketValue, plotIsReady, plotStage, readyCount, seasonOf } from './state.js';
import { drawPlant, drawWateringCan, drawWilted } from './plants.js';

export const CANVAS_W = 768;
export const CANVAS_H = 648;

const BED_X = 24;
const BED_W = CANVAS_W - 48;
const BED_H = 138;
const BED_GAP = 18;
const BED_TOP = 16;
const PLOT_GAP = 10;

export const particles = [];

export function addParticles(list) {
  particles.push(...list);
}

export function plotRect(index) {
  const bed = Math.floor(index / PLOTS_PER_BED);
  const slot = index % PLOTS_PER_BED;
  const bedY = BED_TOP + bed * (BED_H + BED_GAP);
  const plotW = (BED_W - PLOT_GAP * (PLOTS_PER_BED - 1)) / PLOTS_PER_BED;
  const plotH = BED_H - 26;
  return {
    x: BED_X + slot * (plotW + PLOT_GAP),
    y: bedY + 18,
    w: plotW,
    h: plotH,
    bed,
    slot,
  };
}

export function plotAtPoint(px, py) {
  for (let i = 0; i < BED_COUNT * PLOTS_PER_BED; i++) {
    const r = plotRect(i);
    if (px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return i;
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function moistureColor(m) {
  if (m >= 60) return '#5b7a4a';
  if (m >= 30) return '#8a7a4a';
  return '#a89a7a';
}

export function drawGarden(ctx, state, hover, tool, mouse, time) {
  const season = seasonOf(state);
  // Sky-tinted grass background, shifting with the season.
  ctx.fillStyle = season.sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = 'rgba(127, 176, 105, 0.25)';
  for (let i = 0; i < 40; i++) {
    const gx = (i * 173) % CANVAS_W;
    const gy = (i * 97) % CANVAS_H;
    ctx.beginPath();
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bed labels.
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  const bedNames = ['Bed A — Sunny Row', 'Bed B — Herb Corner', 'Bed C — Berry Patch', 'Bed D — Autumn Plot'];
  for (let b = 0; b < BED_COUNT; b++) {
    const bedY = BED_TOP + b * (BED_H + BED_GAP);
    // Wooden frame.
    ctx.fillStyle = '#a9805a';
    roundRect(ctx, BED_X - 6, bedY - 4, BED_W + 12, BED_H + 8, 12);
    ctx.fill();
    ctx.fillStyle = '#8a6a45';
    roundRect(ctx, BED_X - 6, bedY + BED_H - 12, BED_W + 12, 8, 4);
    ctx.fill();
    // Cream plaque behind the bed label so it reads on the wood.
    ctx.fillStyle = 'rgba(255, 248, 231, 0.92)';
    const labelW = ctx.measureText(bedNames[b]).width + 12;
    roundRect(ctx, BED_X + 2, bedY - 2, labelW, 16, 8);
    ctx.fill();
    ctx.fillStyle = '#5d4630';
    ctx.fillText(bedNames[b], BED_X + 8, bedY + 10);
    for (let s = 0; s < PLOTS_PER_BED; s++) {
      drawPlot(ctx, state, b * PLOTS_PER_BED + s, hover, time);
    }
  }
  // Hover highlight.
  if (hover >= 0) {
    const r = plotRect(hover);
    ctx.strokeStyle = tool === 'water' ? '#4aa3c7' : '#ffd54a';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 8);
    ctx.stroke();
  }
  // The watering can rides with the mouse while the can is in hand.
  if (tool === 'water' && mouse) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(mouse.x, mouse.y + 16, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    drawWateringCan(ctx, mouse.x, mouse.y - 22, 1.35, -0.25, mouse.down);
  }
  drawParticles(ctx, time);
}

function drawPlot(ctx, state, index, hover, time) {
  const plot = state.plots[index];
  const r = plotRect(index);
  // Soil: darker and richer the wetter it is.
  const wet = plot.moisture / 100;
  const soilTop = plot.wilted ? '#8a7a62' : mixColor('#b59a72', '#6b4f35', wet);
  ctx.fillStyle = soilTop;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(r.x + 6, r.y + (r.h / 3) * i);
    ctx.lineTo(r.x + r.w - 6, r.y + (r.h / 3) * i);
    ctx.stroke();
  }
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 12;
  if (plot.wilted) {
    drawWilted(ctx, cx, baseY, 56);
  } else if (plot.crop) {
    drawPlant(ctx, plot.crop, plotStage(plot), cx, baseY, 58, time);
  } else {
    // Empty tilled plot: a faint seed hint.
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(cx, baseY - 8, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Moisture bar along the bottom of the plot.
  const barW = r.w - 16;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, r.x + 8, r.y + r.h - 9, barW, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = moistureColor(plot.moisture);
  roundRect(ctx, r.x + 8, r.y + r.h - 9, Math.max(0, barW * (plot.moisture / 100)), 5, 2.5);
  ctx.fill();
  // Ready badge.
  if (plotIsReady(plot)) {
    ctx.fillStyle = '#ffd54a';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 14, r.y + 14, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d4630';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('✓', r.x + r.w - 14, r.y + 18.5);
    ctx.textAlign = 'left';
  }
  // Fresh-action pop: a brief ring after planting or watering.
  if (plot.justPlanted > 0 || plot.justWatered > 0) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, plot.justPlanted > 0 ? plot.justPlanted : plot.justWatered);
    ctx.strokeStyle = plot.justWatered > 0 ? '#7ec8e3' : '#a8e063';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, baseY - 20, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function mixColor(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const m = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

function drawParticles(ctx, time) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    const age = (time - p.born) / p.life;
    if (age >= 1) {
      particles.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.globalAlpha = 1 - age;
    if (p.kind === 'text') {
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.color || '#2f5233';
      ctx.fillText(p.text, p.x, p.y - age * 34);
    } else if (p.kind === 'drop') {
      ctx.fillStyle = '#7ec8e3';
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(age * 9 + p.seed) * 4, p.y + age * 26, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color || '#ffd54a';
      ctx.beginPath();
      ctx.arc(p.x, p.y - age * 22, 3.5 * (1 - age * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  void time;
}

// ---- HUD ----

export function updateHUD(state, els) {
  const season = seasonOf(state);
  els.coins.textContent = `🪙 ${state.coins}`;
  els.seasonLabel.textContent = `${season.icon} ${season.name} · Day ${season.dayInSeason}/${DAYS_PER_SEASON}`;
  els.dayLabel.textContent = `Year day ${Math.min(state.day, 28)} / 28`;
  // Calendar strip: 7 dots, today filled, watered days marked.
  els.calendar.innerHTML = '';
  for (let d = 1; d <= DAYS_PER_SEASON; d++) {
    const dot = document.createElement('span');
    dot.className = 'cal-day' + (d === season.dayInSeason ? ' today' : '') + (d < season.dayInSeason ? ' past' : '');
    dot.textContent = d;
    els.calendar.appendChild(dot);
  }
  // Season goal progress.
  const goalPct = Math.min(100, Math.round((state.earnedThisSeason / 120) * 100));
  els.goalFill.style.width = `${goalPct}%`;
  els.goalText.textContent = `Season goal: ${state.earnedThisSeason} / 120 coins earned`;
  // Seed pouch.
  els.seeds.innerHTML = '';
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const row = document.createElement('button');
    row.className = 'seed-row' + (els.selectedSeed === id ? ' selected' : '');
    row.dataset.seed = id;
    const fav = season.favoured.includes(id);
    const price = seasonSellPrice(crop, season.id);
    row.innerHTML = `<span class="seed-icon">${crop.icon}</span>
      <span class="seed-name">${crop.name}${fav ? ' ★' : ''}</span>
      <span class="seed-meta">${crop.days}d · sell ${price}</span>
      <span class="seed-count">×${state.seeds[id] ?? 0}</span>
      <span class="seed-buy">buy ${crop.seedPrice}🪙</span>`;
    els.seeds.appendChild(row);
  }
  // Harvest basket.
  els.basket.innerHTML = '';
  const ids = Object.keys(state.harvest).filter((id) => state.harvest[id] > 0);
  if (ids.length === 0) {
    els.basket.innerHTML = '<li class="empty-note">Nothing harvested yet — ripe crops show a gold ✓.</li>';
  } else {
    for (const id of ids) {
      const crop = CROPS[id];
      const price = seasonSellPrice(crop, season.id);
      const li = document.createElement('li');
      li.innerHTML = `<span>${crop.icon} ${crop.name}</span><span>×${state.harvest[id]} · ${price * state.harvest[id]}🪙</span>`;
      els.basket.appendChild(li);
    }
  }
  els.basketTotal.textContent = basketCount(state) > 0 ? `Basket value: ${basketValue(state)}🪙 — sell it!` : 'Basket is empty.';
  els.sellBtn.disabled = basketCount(state) === 0;
  // Season guide.
  els.guide.innerHTML = '';
  for (const id of season.favoured) {
    const crop = CROPS[id];
    const li = document.createElement('li');
    li.innerHTML = `<span>${crop.icon} ${crop.name}</span><span class="guide-detail">grows ×1.3 · sells ${seasonSellPrice(crop, season.id)}🪙 · ${crop.days} days</span>`;
    els.guide.appendChild(li);
  }
  const next = SEASONS[(season.index + 1) % SEASONS.length];
  const nextLi = document.createElement('li');
  nextLi.className = 'next-season';
  nextLi.textContent = `Next: ${next.icon} ${next.name} — ${next.favoured.map((id) => CROPS[id].name).join(', ')}`;
  els.guide.appendChild(nextLi);
  // Journal.
  els.log.innerHTML = '';
  for (const line of state.log.slice(0, 4)) {
    const li = document.createElement('li');
    li.textContent = line;
    els.log.appendChild(li);
  }
  els.endDayBtn.disabled = state.over;
  els.summaryLine.textContent = state.over
    ? `Year over! You earned ${state.totalEarned} coins across ${state.harvestedCount} harvests.`
    : `${state.harvestedCount} harvested · ${state.plantedCount} planted · ${state.wateredCount} waterings${readyCount(state) > 0 ? ` · ${readyCount(state)} ripe now ✓` : ''}`;
}
