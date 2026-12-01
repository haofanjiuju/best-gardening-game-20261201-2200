// Sunpatch Garden — procedural plant art.
// Every plant is drawn from code, stage by stage, so a sprout, a growing
// plant, a mature plant and a ready-to-pick plant each read differently at a
// glance. Shapes are original: round radish shoulders, lettuce rosettes,
// tomato vines, star berries, pumpkin mounds and kale fans.

import { CROPS } from './crops.js';

/** Draw one plant centred at (x, y) on the soil, stage 0..3, size in px. */
export function drawPlant(ctx, cropId, stage, x, y, size, t) {
  const crop = CROPS[cropId];
  if (!crop) return;
  const s = size / 64;
  ctx.save();
  ctx.translate(x, y);
  if (stage === 0) {
    drawSprout(ctx, crop, s, t);
  } else if (stage === 1) {
    drawGrowing(ctx, crop, s, t);
  } else if (stage === 2) {
    drawMature(ctx, crop, s, t);
  } else {
    drawReady(ctx, crop, s, t);
  }
  ctx.restore();
}

function sway(t, amount) {
  return Math.sin(t / 900 + 1.3) * amount;
}

function drawSprout(ctx, crop, s, t) {
  // Two fresh leaves poking out of the soil.
  ctx.strokeStyle = crop.sprout;
  ctx.lineWidth = 2.4 * s;
  ctx.lineCap = 'round';
  const w = sway(t, 1.5 * s);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-7 * s + w, -12 * s, -11 * s + w, -16 * s);
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(7 * s - w, -12 * s, 11 * s - w, -16 * s);
  ctx.stroke();
  ctx.fillStyle = crop.sprout;
  leaf(ctx, -11 * s + w, -16 * s, 5.5 * s, -0.7);
  leaf(ctx, 11 * s - w, -16 * s, 5.5 * s, 0.7);
}

function leaf(ctx, x, y, r, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.beginPath();
  ctx.ellipse(0, 0, r, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function stem(ctx, h, color, s, wobble) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(wobble, -h * 0.55, wobble * 1.6, -h);
  ctx.stroke();
}

function drawGrowing(ctx, crop, s, t) {
  const w = sway(t, 2 * s);
  stem(ctx, 26 * s, crop.leaf, s, w);
  ctx.fillStyle = crop.leaf;
  leaf(ctx, -10 * s + w, -14 * s, 8 * s, -0.9);
  leaf(ctx, 10 * s - w, -18 * s, 8 * s, 0.9);
  leaf(ctx, w * 0.5, -26 * s, 7 * s, 0.1);
  ctx.fillStyle = crop.sprout;
  leaf(ctx, -6 * s, -9 * s, 5 * s, -0.5);
  leaf(ctx, 7 * s, -11 * s, 5 * s, 0.5);
}

function drawMature(ctx, crop, s, t) {
  const w = sway(t, 2.5 * s);
  if (crop.shape === 'lettuce') {
    ctx.fillStyle = crop.leaf;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      leaf(ctx, Math.cos(a) * 13 * s, -8 * s + Math.sin(a) * 6 * s, 9 * s, a);
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(0, -10 * s, 10 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (crop.shape === 'kale') {
    ctx.fillStyle = crop.leaf;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      leaf(ctx, Math.cos(a) * 12 * s, -12 * s + Math.sin(a) * 8 * s, 9 * s, a * 0.7);
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(0, -14 * s, 7 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  stem(ctx, 30 * s, crop.leaf, s, w);
  ctx.fillStyle = crop.leaf;
  leaf(ctx, -12 * s + w, -16 * s, 9 * s, -0.9);
  leaf(ctx, 12 * s - w, -20 * s, 9 * s, 0.9);
  leaf(ctx, w * 0.5, -30 * s, 8 * s, 0.1);
  // Small unripe fruit: pale, half the final size.
  ctx.fillStyle = crop.fruit;
  ctx.globalAlpha = 0.55;
  fruit(ctx, crop, s, w, 0.6);
  ctx.globalAlpha = 1;
}

function fruit(ctx, crop, s, w, scale) {
  const f = scale ?? 1;
  if (crop.shape === 'radish') {
    ctx.beginPath();
    ctx.arc(w * 0.4, -6 * s, 9 * s * f, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6d8d2';
    ctx.beginPath();
    ctx.arc(w * 0.4 - 3 * s, -9 * s, 3 * s * f, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
  } else if (crop.shape === 'tomato') {
    ctx.beginPath();
    ctx.arc(-6 * s + w, -18 * s, 7 * s * f, 0, Math.PI * 2);
    ctx.arc(7 * s + w, -22 * s, 7 * s * f, 0, Math.PI * 2);
    ctx.fill();
  } else if (crop.shape === 'berry') {
    for (const [dx, dy] of [[-8, -16], [8, -20], [0, -26]]) {
      ctx.beginPath();
      ctx.arc(dx * s + w, dy * s, 5.5 * s * f, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-8 * s + w - 1.5 * s, -18 * s, 1.6 * s * f, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
  } else if (crop.shape === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(0, -7 * s, 14 * s * f, 10 * s * f, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.ellipse(0, -7 * s, 7 * s * f, 10 * s * f, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawReady(ctx, crop, s, t) {
  const w = sway(t, 2 * s);
  // A soft glow ring says "ready to pick" without any text.
  ctx.save();
  ctx.globalAlpha = 0.5 + 0.2 * Math.sin(t / 500);
  ctx.strokeStyle = '#ffd54a';
  ctx.lineWidth = 2.5 * s;
  ctx.beginPath();
  ctx.ellipse(0, -14 * s, 24 * s, 18 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  if (crop.shape === 'lettuce') {
    ctx.fillStyle = crop.leaf;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      leaf(ctx, Math.cos(a) * 15 * s, -8 * s + Math.sin(a) * 7 * s, 10 * s, a);
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(0, -10 * s, 12 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(-4 * s, -13 * s, 3 * s, 2 * s, -0.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  if (crop.shape === 'kale') {
    ctx.fillStyle = crop.leaf;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      leaf(ctx, Math.cos(a) * 14 * s, -14 * s + Math.sin(a) * 9 * s, 10 * s, a * 0.7);
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.ellipse(0, -16 * s, 9 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  stem(ctx, 32 * s, crop.leaf, s, w);
  ctx.fillStyle = crop.leaf;
  leaf(ctx, -13 * s + w, -17 * s, 10 * s, -0.9);
  leaf(ctx, 13 * s - w, -21 * s, 10 * s, 0.9);
  leaf(ctx, w * 0.5, -32 * s, 9 * s, 0.1);
  ctx.fillStyle = crop.fruit;
  fruit(ctx, crop, s, w, 1);
}

/** Draw the watering can that follows the player's hand over the beds. */
export function drawWateringCan(ctx, x, y, s, tilt, pouring) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  // A pale rim keeps the green can readable against dark soil.
  ctx.strokeStyle = 'rgba(255, 248, 231, 0.85)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-18, -14, 34, 28, 7);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 248, 231, 0.85)';
  ctx.beginPath();
  ctx.moveTo(-16, -4);
  ctx.lineTo(-32, -16);
  ctx.stroke();
  // Body
  ctx.fillStyle = '#5b8c5a';
  ctx.beginPath();
  ctx.roundRect(-16, -12, 30, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#4a7a49';
  ctx.beginPath();
  ctx.roundRect(-16, 4, 30, 8, 4);
  ctx.fill();
  // Handle
  ctx.strokeStyle = '#3f6b3e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(16, 0, 10, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // Spout
  ctx.strokeStyle = '#5b8c5a';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, -4);
  ctx.lineTo(-30, -14);
  ctx.stroke();
  // Rose head
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.arc(-31, -15, 5, 0, Math.PI * 2);
  ctx.fill();
  if (pouring) {
    ctx.fillStyle = '#7ec8e3';
    for (let i = 0; i < 5; i++) {
      const dy = ((Date.now() / 12 + i * 23) % 46);
      ctx.globalAlpha = 0.9 - dy / 60;
      ctx.beginPath();
      ctx.arc(-33 + (i % 3) * 4, -8 + dy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/** A wilted plant: grey, drooping, unmistakable. */
export function drawWilted(ctx, x, y, size) {
  const s = size / 64;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#9a8f7a';
  ctx.lineWidth = 2.5 * s;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-8 * s, -10 * s, -14 * s, -8 * s);
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(8 * s, -8 * s, 12 * s, -4 * s);
  ctx.stroke();
  ctx.fillStyle = '#b0a48c';
  leaf(ctx, -14 * s, -8 * s, 5 * s, -1.2);
  leaf(ctx, 12 * s, -4 * s, 5 * s, 1.1);
  ctx.restore();
}
