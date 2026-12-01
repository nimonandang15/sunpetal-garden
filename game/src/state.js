// state.js — the garden's state: plots, coins, inventory, day and season.
// One clear job: hold the numbers and the rules that change them overnight.

import { CROPS, CROP_LIST, TOTAL_DAYS, GOAL_COINS, seasonOf, seasonBonus } from './crops.js';

export const PLOT_COLS = 4;
export const PLOT_ROWS = 3;
export const EXTRA_ROW_COST = 90;

export function newPlot() {
  return {
    crop: null,      // crop id or null
    growth: 0,       // watered days accumulated
    moisture: 0,     // 0..100, watering sets 100
    weed: false,     // a weed blocks growth until cleared
    pest: false,     // aphids block harvest until cleared
    sparkle: 0,      // harvest-ready shimmer timer
  };
}

export function newGame() {
  const plots = [];
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i++) plots.push(newPlot());
  return {
    day: 1,
    coins: 40,
    earned: 0,          // total coins ever earned (the win score)
    harvested: 0,       // crops harvested in total
    seeds: { sunpetal: 3, moonberry: 1, frostcarrot: 0, emberpumpkin: 0, starmelon: 0 },
    basket: {},         // harvested crops waiting to be sold
    plots,
    extraRow: false,
    fertilizer: false,
    sprinkler: false,
    tool: 'water',      // water | shovel | glove | seed:<id> | basket
    cursor: { col: 0, row: 0 },
    over: false,
    won: false,
    message: 'Welcome to Sunpetal Acres! Plant a seed, water it, harvest it, sell it.',
    log: [],
  };
}

export function plotAt(state, col, row) {
  const cols = PLOT_COLS;
  const rows = PLOT_ROWS + (state.extraRow ? 1 : 0);
  if (col < 0 || col >= cols || row < 0 || row >= rows) return null;
  return state.plots[row * cols + col];
}

export function plotRows(state) {
  return PLOT_ROWS + (state.extraRow ? 1 : 0);
}

export function growthStage(plot) {
  if (!plot.crop) return -1;
  const crop = CROPS[plot.crop];
  const frac = Math.min(1, plot.growth / crop.growDays);
  if (frac >= 1) return 3;
  if (frac >= 0.66) return 2;
  if (frac >= 0.33) return 1;
  return 0;
}

export function isMature(plot) {
  return plot.crop !== null && growthStage(plot) === 3;
}

export function basketCount(state) {
  return Object.values(state.basket).reduce((a, b) => a + b, 0);
}

export function basketValue(state) {
  let total = 0;
  for (const [id, n] of Object.entries(state.basket)) total += CROPS[id].sellPrice * n;
  return total;
}

export function buySeed(state, id) {
  const crop = CROPS[id];
  if (!crop || state.coins < crop.seedCost) return false;
  state.coins -= crop.seedCost;
  state.seeds[id] = (state.seeds[id] || 0) + 1;
  return true;
}

export function sellBasket(state, day) {
  let total = 0;
  for (const [id, n] of Object.entries(state.basket)) {
    total += (CROPS[id].sellPrice + (CROPS[id].bestSeason === seasonOf(day) ? 4 : 0)) * n;
  }
  if (total <= 0) return 0;
  state.basket = {};
  state.coins += total;
  state.earned += total;
  return total;
}

// One night passes: watered crops grow, soil dries, weeds and aphids may arrive.
export function endDay(state, rng) {
  const events = [];
  for (const plot of state.plots) {
    if (plot.crop) {
      if (plot.weed) {
        events.push('A weed choked a crop — clear it with the shovel.');
      } else if (plot.moisture > 0) {
        let gain = 1 + seasonBonus(CROPS[plot.crop], state.day);
        if (state.fertilizer) gain += 1;
        plot.growth += gain;
        if (growthStage(plot) === 3 && plot.growth - gain < CROPS[plot.crop].growDays) {
          events.push(`${CROPS[plot.crop].name} is ready to harvest!`);
          plot.sparkle = 1;
        }
      } else {
        events.push('A thirsty crop did not grow — water it next morning.');
      }
      plot.moisture = Math.max(0, plot.moisture - 35);
      // Aphids love mature crops.
      if (growthStage(plot) === 3 && !plot.pest && rng() < 0.18) {
        plot.pest = true;
        events.push(`Aphids on a ${CROPS[plot.crop].name}! Chase them off with the glove.`);
      }
    } else if (!plot.weed && rng() < 0.12) {
      plot.weed = true;
      events.push('A weed sprouted in an empty bed.');
    }
  }
  if (state.sprinkler) {
    for (const plot of state.plots) plot.moisture = 100;
    events.push('The sprinkler watered every bed.');
  }
  state.day += 1;
  if (state.day > TOTAL_DAYS) {
    state.over = true;
    state.won = state.earned >= GOAL_COINS;
  }
  // Keep the log short and fresh.
  state.log = [...new Set(events)].slice(0, 3);
  return events;
}
