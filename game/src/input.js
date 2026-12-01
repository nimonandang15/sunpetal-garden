// input.js — mouse and keyboard: pick a tool or a seed, click a bed, end the day.

import { CROP_LIST, CROPS } from './crops.js';
import { GARDEN, TOOLBAR, PANEL, END_DAY_BTN, SELL_BTN, plotRect, panelLayout } from './render.js';
import { PLOT_COLS, plotRows, plotAt } from './state.js';

export function plotFromPoint(state, x, y) {
  if (x < GARDEN.x || x > GARDEN.x + GARDEN.w || y < GARDEN.y || y > GARDEN.y + GARDEN.h) return null;
  const rows = plotRows(state);
  const col = Math.floor((x - GARDEN.x) / (GARDEN.w / PLOT_COLS));
  const row = Math.floor((y - GARDEN.y) / (GARDEN.h / rows));
  if (col < 0 || col >= PLOT_COLS || row < 0 || row >= rows) return null;
  return { col, row };
}

function pointIn(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// Toolbar hit zones, in the same order render.js draws them.
export function toolbarHit(state, x, y) {
  if (!pointIn(TOOLBAR, x, y)) return null;
  const bw = TOOLBAR.w - 16;
  let ty = TOOLBAR.y + 26;
  const tools = ['water', 'shovel', 'glove', 'basket'];
  for (const id of tools) {
    if (pointIn({ x: TOOLBAR.x + 8, y: ty, w: bw, h: 46 }, x, y)) return { kind: 'tool', id };
    ty += 52;
  }
  ty += 30; // the "SEEDS — click, then plant" heading
  for (const crop of CROP_LIST) {
    if (pointIn({ x: TOOLBAR.x + 8, y: ty, w: bw, h: 34 }, x, y)) return { kind: 'seed', id: crop.id };
    ty += 38;
  }
  return null;
}

// Right panel hit zones, from render.js's panelLayout so clicks match the drawing.
export function panelHit(state, x, y) {
  if (!pointIn(PANEL, x, y) && !pointIn(SELL_BTN, x, y) && !pointIn(END_DAY_BTN, x, y)) return null;
  if (pointIn(SELL_BTN, x, y)) return { kind: 'sell' };
  if (pointIn(END_DAY_BTN, x, y)) return { kind: 'endday' };
  const layout = panelLayout(state);
  for (const row of layout.shopRows) {
    if (pointIn({ x: PANEL.x + 8, y: row.y, w: PANEL.w - 16, h: 32 }, x, y)) return { kind: 'buy', id: row.id };
  }
  for (const row of layout.upgradeRows) {
    if (pointIn({ x: PANEL.x + 8, y: row.y, w: PANEL.w - 16, h: 26 }, x, y)) return { kind: 'upgrade', id: row.id };
  }
  return null;
}

export function keyTool(key) {
  const k = key.toLowerCase();
  if (k === 'w') return 'water';
  if (k === 'x') return 'shovel';
  if (k === 'g') return 'glove';
  if (k === 'b') return 'basket';
  if (k >= '1' && k <= '5') {
    const crop = CROP_LIST[Number(k) - 1];
    return crop ? `seed:${crop.id}` : null;
  }
  return null;
}
