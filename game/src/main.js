// main.js — the game loop and the rules for every click: plant, water,
// harvest, clear weeds and aphids, buy seeds, sell the basket, end the day.

import { CROPS, CROP_LIST, GOAL_COINS, TOTAL_DAYS, seasonOf } from './crops.js';
import { newGame, plotAt, isMature, buySeed, sellBasket, endDay, basketCount, EXTRA_ROW_COST } from './state.js';
import { drawGame, W, H, GARDEN } from './render.js';
import { plotFromPoint, toolbarHit, panelHit, keyTool } from './input.js';
import { sfx, ensureAudio, startMusic, toggleMute, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = newGame();
let ui = { mouse: { x: 0, y: 0 }, mouseInGarden: false, hoverPlot: null };
let rngState = 123456789;

export function rng() {
  // Deterministic-ish mulberry32 so a screenshot seed replays the same garden.
  rngState |= 0; rngState = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function setMessage(text) {
  state.message = text;
}

function actOnPlot(col, row) {
  const plot = plotAt(state, col, row);
  if (!plot || state.over) return;
  const tool = state.tool;
  if (tool === 'water') {
    if (!plot.crop && !plot.weed) { setMessage('Nothing to water here — plant a seed first.'); sfx.error(); return; }
    plot.moisture = 100;
    setMessage('Splish! The bed is nicely watered.');
    sfx.water();
    return;
  }
  if (tool === 'shovel') {
    if (plot.weed) {
      plot.weed = false;
      setMessage('Weed pulled out. The bed can breathe again.');
      sfx.weed();
    } else if (plot.crop) {
      plot.crop = null; plot.growth = 0; plot.pest = false;
      setMessage('Crop dug up. The bed is empty again.');
      sfx.weed();
    } else { setMessage('Nothing to dig here.'); sfx.error(); }
    return;
  }
  if (tool === 'glove') {
    if (plot.pest) {
      plot.pest = false;
      setMessage('Aphids chased off — the crop is safe!');
      sfx.weed();
    } else { setMessage('No aphids here.'); sfx.error(); }
    return;
  }
  if (tool === 'basket') {
    if (plot.crop && isMature(plot)) {
      if (plot.pest) { setMessage('Aphids! Chase them off with the glove first.'); sfx.error(); return; }
      const crop = CROPS[plot.crop];
      state.basket[plot.crop] = (state.basket[plot.crop] || 0) + 1;
      state.harvested += 1;
      plot.crop = null; plot.growth = 0; plot.moisture = Math.max(0, plot.moisture - 10);
      setMessage(`${crop.name} harvested! Sell it from the basket.`);
      sfx.harvest();
    } else if (plot.crop) {
      setMessage('Not ripe yet — water it and wait for tomorrow.');
      sfx.error();
    } else { setMessage('Nothing to harvest here.'); sfx.error(); }
    return;
  }
  if (tool.startsWith('seed:')) {
    const id = tool.slice(5);
    const crop = CROPS[id];
    if (plot.crop) { setMessage('This bed is already planted.'); sfx.error(); return; }
    if (plot.weed) { setMessage('Clear the weed with the shovel first.'); sfx.error(); return; }
    if ((state.seeds[id] || 0) <= 0) { setMessage(`No ${crop.name} seeds — buy some in the seed shop.`); sfx.error(); return; }
    state.seeds[id] -= 1;
    plot.crop = id; plot.growth = 0; plot.moisture = 0;
    setMessage(`${crop.name} planted! Water it so it can grow.`);
    sfx.plant();
    return;
  }
}

function buyUpgrade(id) {
  const costs = { fertilizer: 60, sprinkler: 150, extrarow: EXTRA_ROW_COST };
  const owned = { fertilizer: state.fertilizer, sprinkler: state.sprinkler, extrarow: state.extraRow };
  if (owned[id]) { setMessage('You already own that upgrade.'); return; }
  const cost = costs[id];
  if (state.coins < cost) { setMessage(`Not enough coins — that costs ${cost}c.`); sfx.error(); return; }
  state.coins -= cost;
  if (id === 'fertilizer') state.fertilizer = true;
  if (id === 'sprinkler') state.sprinkler = true;
  if (id === 'extrarow') {
    state.extraRow = true;
    for (let i = 0; i < 4; i++) state.plots.push({ crop: null, growth: 0, moisture: 0, weed: false, pest: false, sparkle: 0 });
  }
  setMessage('Upgrade bought! The garden gets better.');
  sfx.coin();
}

function endDayNow() {
  if (state.over) return;
  endDay(state, rng);
  sfx.day();
  if (state.over) {
    setMessage(state.won ? 'Harvest Festival! You won!' : 'Season over.');
    if (state.won) sfx.win();
  } else {
    setMessage(`Day ${state.day} of ${TOTAL_DAYS} — ${seasonOf(state.day)}. Water, plant, harvest!`);
  }
}

function handleClick(x, y) {
  ensureAudio();
  startMusic();
  if (state.over) return;
  const tb = toolbarHit(state, x, y);
  if (tb) {
    if (tb.kind === 'tool') { state.tool = tb.id; setMessage(`Tool: ${tb.id}. Click a bed to use it.`); }
    else if (tb.kind === 'seed') { state.tool = `seed:${tb.id}`; setMessage(`${CROPS[tb.id].name} seed in hand — click an empty bed to plant.`); }
    return;
  }
  const ph = panelHit(state, x, y);
  if (ph) {
    if (ph.kind === 'buy') {
      if (buySeed(state, ph.id)) { setMessage(`${CROPS[ph.id].name} seed bought.`); sfx.coin(); }
      else { setMessage(`Not enough coins for ${CROPS[ph.id].name} seed.`); sfx.error(); }
    } else if (ph.kind === 'sell') {
      const got = sellBasket(state, state.day);
      if (got > 0) { setMessage(`Sold the harvest for ${got} coins!`); sfx.coin(); }
      else { setMessage('The basket is empty — harvest something first.'); sfx.error(); }
    } else if (ph.kind === 'endday') { endDayNow(); }
    else if (ph.kind === 'upgrade') { buyUpgrade(ph.id); }
    return;
  }
  const p = plotFromPoint(state, x, y);
  if (p) actOnPlot(p.col, p.row);
}

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (W / rect.width),
    y: (e.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener('mousemove', (e) => {
  const p = canvasPoint(e);
  ui.mouse = p;
  ui.mouseInGarden = p.x >= GARDEN.x && p.x <= GARDEN.x + GARDEN.w && p.y >= GARDEN.y && p.y <= GARDEN.y + GARDEN.h;
  ui.hoverPlot = plotFromPoint(state, p.x, p.y);
});

canvas.addEventListener('click', (e) => {
  const p = canvasPoint(e);
  handleClick(p.x, p.y);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'r' || e.key === 'R') {
    if (state.over) { state = newGame(); setMessage('A fresh season begins!'); }
    return;
  }
  if (state.over) return;
  const tool = keyTool(e.key);
  if (tool) {
    state.tool = tool;
    if (tool.startsWith('seed:')) setMessage(`${CROPS[tool.slice(5)].name} seed in hand — click an empty bed to plant.`);
    else setMessage(`Tool: ${tool}. Click a bed to use it.`);
    return;
  }
  const k = e.key.toLowerCase();
  if (k === 'n') { endDayNow(); return; }
  if (k === 'm') { toggleMute(); setMessage(isMuted() ? 'Sound off.' : 'Sound on.'); return; }
  if (k === ' ' || k === 'enter') {
    actOnPlot(state.cursor.col, state.cursor.row);
    return;
  }
  if (k === 'arrowleft' || k === 'a') state.cursor.col = Math.max(0, state.cursor.col - 1);
  if (k === 'arrowright' || k === 'd') state.cursor.col = Math.min(3, state.cursor.col + 1);
  if (k === 'arrowup') state.cursor.row = Math.max(0, state.cursor.row - 1);
  if (k === 'arrowdown') state.cursor.row = Math.min(2, state.cursor.row + 1);
});

// Screenshot scenes (?shot=start|play|harvest|end) set up a staged garden.
export function applyShotScene(scene) {
  if (scene === 'start') return; // fresh day-1 garden with the welcome message
  if (scene === 'play') {
    state.day = 6;
    state.coins = 86;
    state.earned = 74;
    state.seeds = { sunpetal: 4, moonberry: 2, frostcarrot: 1, emberpumpkin: 1, starmelon: 0 };
    const layout = [
      ['sunpetal', 2, 100], ['moonberry', 2, 80], ['sunpetal', 1, 60], ['frostcarrot', 1, 90],
      ['moonberry', 3, 100], ['emberpumpkin', 2, 40], ['sunpetal', 0, 0], ['moonberry', 1, 70],
      ['frostcarrot', 3, 100], ['sunpetal', 2, 55], ['emberpumpkin', 4, 65], [null, 0, 0],
    ];
    layout.forEach(([crop, growth, moisture], i) => {
      if (!crop) return;
      state.plots[i].crop = crop; state.plots[i].growth = growth; state.plots[i].moisture = moisture;
    });
    state.plots[10].weed = true;
    state.tool = 'water';
    setMessage('Day 6 — Summer. The beds are thirsty: water them, then harvest the ripe ones!');
    return;
  }
  if (scene === 'harvest') {
    state.day = 12;
    state.coins = 132;
    state.earned = 210;
    state.seeds = { sunpetal: 2, moonberry: 3, frostcarrot: 2, emberpumpkin: 1, starmelon: 1 };
    state.basket = { sunpetal: 3, moonberry: 2, frostcarrot: 1 };
    state.fertilizer = true;
    const layout = [
      ['sunpetal', 2, 100], ['moonberry', 3, 100], ['emberpumpkin', 5, 80], ['starmelon', 6, 90],
      ['frostcarrot', 3, 100], ['sunpetal', 2, 100], ['moonberry', 3, 70], ['emberpumpkin', 3, 60],
      ['starmelon', 4, 100], ['frostcarrot', 3, 100], ['sunpetal', 2, 85], ['moonberry', 2, 75],
    ];
    layout.forEach(([crop, growth, moisture], i) => {
      state.plots[i].crop = crop; state.plots[i].growth = growth; state.plots[i].moisture = moisture;
    });
    state.plots[6].pest = true;
    state.tool = 'basket';
    setMessage('Day 12 — Autumn. So much is ripe! Harvest with the basket, chase the aphids, sell it all!');
    return;
  }
  if (scene === 'end') {
    state.day = 20;
    state.coins = 486;
    state.earned = 512;
    state.harvested = 34;
    state.over = true;
    state.won = true;
    setMessage('Harvest Festival! You won!');
    return;
  }
}

function frame(t) {
  drawGame(ctx, state, ui, t / 1000);
  requestAnimationFrame(frame);
}

// Expose a tiny hook for play-testing from the console.
window.__garden = { get state() { return state; }, actOnPlot, endDayNow, buySeed };

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) applyShotScene(shot);
requestAnimationFrame(frame);
