// Sunpatch Garden — crop and season catalogue.
// Every crop is an original invention for this game: its own name, look,
// growth schedule and seasonal taste. No crop copies a commercial game.

export const SEASONS = [
  { id: 'spring', name: 'Spring', icon: '🌸', color: '#7fb069', sky: '#dcefe0', favoured: ['sunradish', 'moonlettuce'] },
  { id: 'summer', name: 'Summer', icon: '☀️', color: '#e9a13b', sky: '#fdf0c8', favoured: ['embertomato', 'starberry', 'sunradish'] },
  { id: 'autumn', name: 'Autumn', icon: '🍂', color: '#c96f2e', sky: '#f7e3c8', favoured: ['goldpumpkin', 'frostkale', 'moonlettuce'] },
  { id: 'winter', name: 'Winter', icon: '❄️', color: '#6d8ea8', sky: '#dde8f0', favoured: ['frostkale'] },
];

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON;

// days: full days of watering needed to reach maturity.
// cost: coins per seed. sell: base coins per harvested crop.
// waterNeed: moisture a plot burns each day while this crop grows.
// A crop grows only while its soil holds moisture; a dry day stalls it.
export const CROPS = {
  sunradish: {
    id: 'sunradish', name: 'Sunradish', icon: '🌱', seedPrice: 3, sell: 8, days: 2, waterNeed: 20,
    blurb: 'Quick and cheerful. Two days from seed to crunch.',
    sprout: '#8fce6e', leaf: '#4e9b47', fruit: '#e2574c', shape: 'radish',
  },
  moonlettuce: {
    id: 'moonlettuce', name: 'Moonlettuce', icon: '🥬', seedPrice: 5, sell: 14, days: 3, waterNeed: 25,
    blurb: 'Soft silver-green leaves. Loves cool mornings.',
    sprout: '#a8dba8', leaf: '#79bd8f', fruit: '#cfe8b0', shape: 'lettuce',
  },
  embertomato: {
    id: 'embertomato', name: 'Embertomato', icon: '🍅', seedPrice: 8, sell: 24, days: 4, waterNeed: 30,
    blurb: 'Sun-ripened and heavy on the vine. Thirsty, worth it.',
    sprout: '#7cc46a', leaf: '#3e8e41', fruit: '#e0492f', shape: 'tomato',
  },
  starberry: {
    id: 'starberry', name: 'Starberry', icon: '🍓', seedPrice: 12, sell: 38, days: 5, waterNeed: 30,
    blurb: 'Star-shaped berries that glow pink at dusk.',
    sprout: '#86c06c', leaf: '#4a9e4f', fruit: '#f06292', shape: 'berry',
  },
  goldpumpkin: {
    id: 'goldpumpkin', name: 'Goldpumpkin', icon: '🎃', seedPrice: 15, sell: 55, days: 6, waterNeed: 35,
    blurb: 'Slow, grand and golden. The autumn showpiece.',
    sprout: '#7fbf5a', leaf: '#2f7d32', fruit: '#f59e0b', shape: 'pumpkin',
  },
  frostkale: {
    id: 'frostkale', name: 'Frostkale', icon: '🥦', seedPrice: 7, sell: 20, days: 4, waterNeed: 15,
    blurb: 'Hardy blue-green leaves. Tastes sweeter after frost.',
    sprout: '#9db8a6', leaf: '#5b8c7b', fruit: '#7fb069', shape: 'kale',
  },
};

export const CROP_ORDER = ['sunradish', 'moonlettuce', 'embertomato', 'starberry', 'goldpumpkin', 'frostkale'];

/** Season object for an absolute day number (1-based). */
export function seasonForDay(day) {
  const index = Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  return { ...SEASONS[index], index, dayInSeason: ((day - 1) % DAYS_PER_SEASON) + 1 };
}

/** Growth multiplier for a crop in a season: favoured crops grow faster. */
export function seasonGrowthFactor(cropId, seasonId) {
  const season = SEASONS.find((s) => s.id === seasonId);
  if (!season) return 1;
  if (season.favoured.includes(cropId)) return 1.3;
  if (seasonId === 'winter' && cropId !== 'frostkale') return 0.5;
  return 1;
}

/** Sale price of one harvested crop in a season: favoured crops pay a premium. */
export function seasonSellPrice(crop, seasonId) {
  const season = SEASONS.find((s) => s.id === seasonId);
  if (season && season.favoured.includes(crop.id)) return Math.round(crop.sell * 1.5);
  return crop.sell;
}

/** True when the season favours this crop (faster growth, premium price). */
export function isFavoured(cropId, seasonId) {
  const season = SEASONS.find((s) => s.id === seasonId);
  return !!season && season.favoured.includes(cropId);
}

/** Coins a crop earns per day of growing — the real cost of each choice. */
export function valuePerDay(crop, seasonId) {
  return seasonSellPrice(crop, seasonId) / crop.days;
}

export function cropById(id) {
  return CROPS[id] ?? null;
}
