// Sunpatch Garden — tiny synthesised sound effects.
// No audio files: every blip is an oscillator through the Web Audio API,
// so the game stays a handful of static files and plays fully offline.

let audioCtx = null;
let muted = false;

function ensureCtx() {
  if (audioCtx) return audioCtx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audioCtx = new AC();
  return audioCtx;
}

/** Unlock audio on the first user gesture (browsers block it before then). */
export function unlockAudio() {
  const ctx = ensureCtx();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function blip(freq, duration, type, volume, slideTo) {
  if (muted) return;
  const ctx = ensureCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Sound is garnish: a failure here must never break the game.
  }
}

export const sfx = {
  plant() {
    blip(320, 0.12, 'sine', 0.12, 520);
  },
  water() {
    blip(900, 0.18, 'sine', 0.07, 420);
    setTimeout(() => blip(760, 0.16, 'sine', 0.06, 380), 70);
  },
  harvest() {
    blip(520, 0.1, 'triangle', 0.14, 780);
    setTimeout(() => blip(780, 0.14, 'triangle', 0.12, 1040), 80);
  },
  coin() {
    blip(880, 0.09, 'square', 0.05, 1320);
    setTimeout(() => blip(1320, 0.16, 'square', 0.04, 1760), 90);
  },
  buy() {
    blip(440, 0.1, 'triangle', 0.1, 660);
  },
  error() {
    blip(180, 0.16, 'sawtooth', 0.06, 120);
  },
  dayEnd() {
    blip(392, 0.14, 'sine', 0.1, 392);
    setTimeout(() => blip(523, 0.14, 'sine', 0.1, 523), 130);
    setTimeout(() => blip(659, 0.22, 'sine', 0.1, 659), 260);
  },
  select() {
    blip(660, 0.06, 'sine', 0.07, 660);
  },
  season() {
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.2, 'sine', 0.09), i * 120));
  },
};
