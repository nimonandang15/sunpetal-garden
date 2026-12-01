// crops.js — every crop Sunpetal Acres grows: its cost, schedule, season and look.
// All names, colours and numbers are original to this game.

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 5;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 20 days
export const GOAL_COINS = 400; // total coins earned by the end of Day 20 to win

// A crop grows through 4 visible stages: 0 seed, 1 sprout, 2 growing, 3 mature.
// growDays is how many watered days it takes from seed to mature.
export const CROPS = {
  sunpetal: {
    id: 'sunpetal', name: 'Sunpetal', key: '1',
    seedCost: 5, growDays: 2, sellPrice: 12,
    bestSeason: null, // happy in every season
    blurb: 'Fast and sunny. Ready in 2 watered days.',
    petal: '#ffd23f', centre: '#8a5a1e', stem: '#3e8e41', leaf: '#57a84f',
  },
  moonberry: {
    id: 'moonberry', name: 'Moonberry', key: '2',
    seedCost: 10, growDays: 3, sellPrice: 26,
    bestSeason: 'Spring',
    blurb: 'Blue berries that glow at dusk. Loves Spring.',
    petal: '#7b8cff', centre: '#3d4fa3', stem: '#2f7d46', leaf: '#4c9a58',
  },
  frostcarrot: {
    id: 'frostcarrot', name: 'Frost Carrot', key: '3',
    seedCost: 8, growDays: 3, sellPrice: 22,
    bestSeason: 'Winter',
    blurb: 'Sweetest after a cold snap. Loves Winter.',
    petal: '#ff9d5c', centre: '#e86a1c', stem: '#3e8e41', leaf: '#6fbf5a',
  },
  emberpumpkin: {
    id: 'emberpumpkin', name: 'Ember Pumpkin', key: '4',
    seedCost: 18, growDays: 5, sellPrice: 55,
    bestSeason: 'Autumn',
    blurb: 'Big, slow and proud. Loves Autumn.',
    petal: '#ff7b2f', centre: '#c94f0e', stem: '#2f7d46', leaf: '#4c9a58',
  },
  starmelon: {
    id: 'starmelon', name: 'Star Melon', key: '5',
    seedCost: 25, growDays: 6, sellPrice: 80,
    bestSeason: 'Summer',
    blurb: 'The garden showpiece. Loves Summer.',
    petal: '#9be15d', centre: '#2f7d46', stem: '#2f7d46', leaf: '#57a84f',
  },
};

export const CROP_LIST = Object.values(CROPS);

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

// A crop in its best season grows one extra stage per watered day.
export function seasonBonus(crop, day) {
  return crop.bestSeason === seasonOf(day) ? 1 : 0;
}

export function sellValue(crop, day) {
  // In-season harvests fetch a small premium at market.
  return crop.sellPrice + (crop.bestSeason === seasonOf(day) ? 4 : 0);
}
