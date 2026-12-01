// render.js — draws everything on one canvas: beds, crops at every growth
// stage, the watering can in hand, inventories and the season calendar.

import { CROPS, CROP_LIST, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, GOAL_COINS, seasonOf, dayInSeason, sellValue } from './crops.js';
import { PLOT_COLS, plotRows, growthStage, isMature, basketCount, basketValue, EXTRA_ROW_COST } from './state.js';

export const W = 960;
export const H = 640;

// Layout rectangles, shared with input.js through these exports.
export const GARDEN = { x: 148, y: 92, w: 554, h: 456 };
export const TOOLBAR = { x: 8, y: 92, w: 132, h: 456 };
export const PANEL = { x: 712, y: 92, w: 240, h: 456 };
export const END_DAY_BTN = { x: 712, y: 560, w: 240, h: 56 };
export const SELL_BTN = { x: 712, y: 508, w: 240, h: 36 };

const SEASON_COLOURS = { Spring: '#8fd694', Summer: '#ffd23f', Autumn: '#ff9d5c', Winter: '#a8d8ea' };

export function plotRect(state, col, row) {
  const rows = plotRows(state);
  const pw = GARDEN.w / PLOT_COLS;
  const ph = GARDEN.h / rows;
  return { x: GARDEN.x + col * pw + 6, y: GARDEN.y + row * ph + 6, w: pw - 12, h: ph - 12 };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLeaf(ctx, x, y, s, colour, flip) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.ellipse(x + (flip ? -s : s), y, s, s * 0.45, flip ? -0.6 : 0.6, 0, Math.PI * 2);
  ctx.fill();
}

function drawCrop(ctx, crop, stage, cx, baseY, s, t) {
  // s = scale, t = animation time (seconds) for the shimmer.
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = Math.max(2, s * 0.09);
  ctx.lineCap = 'round';
  if (stage === 0) {
    // A seed: two dots in the soil.
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath(); ctx.arc(cx - s * 0.12, baseY - s * 0.08, s * 0.09, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.14, baseY - s * 0.05, s * 0.08, 0, Math.PI * 2); ctx.fill();
    return;
  }
  const h = stage === 1 ? s * 0.5 : stage === 2 ? s * 0.95 : s * 1.35;
  const sway = Math.sin(t * 1.6 + cx) * s * 0.04;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + sway, baseY - h * 0.6, cx + sway * 1.6, baseY - h);
  ctx.stroke();
  drawLeaf(ctx, cx, baseY - h * 0.35, s * 0.28, crop.leaf, false);
  drawLeaf(ctx, cx, baseY - h * 0.55, s * 0.24, crop.leaf, true);
  if (stage === 1) return;
  const topX = cx + sway * 1.6;
  const topY = baseY - h;
  if (stage === 2) {
    // Budding: a closed bud.
    ctx.fillStyle = crop.petal;
    ctx.beginPath(); ctx.arc(topX, topY, s * 0.16, 0, Math.PI * 2); ctx.fill();
    return;
  }
  // Mature: each crop has its own recognisable head.
  if (crop.id === 'sunpetal') {
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.ellipse(topX + Math.cos(a) * s * 0.26, topY + Math.sin(a) * s * 0.26, s * 0.16, s * 0.09, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.centre;
    ctx.beginPath(); ctx.arc(topX, topY, s * 0.22, 0, Math.PI * 2); ctx.fill();
  } else if (crop.id === 'moonberry') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - 0.5;
      ctx.fillStyle = crop.petal;
      ctx.beginPath();
      ctx.arc(topX + Math.cos(a) * s * 0.24, topY + Math.sin(a) * s * 0.2, s * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath(); ctx.arc(topX + Math.cos(a) * s * 0.24 - s * 0.04, topY + Math.sin(a) * s * 0.2 - s * 0.04, s * 0.04, 0, Math.PI * 2); ctx.fill();
    }
  } else if (crop.id === 'frostcarrot') {
    ctx.fillStyle = crop.petal;
    ctx.beginPath();
    ctx.moveTo(topX - s * 0.2, topY - s * 0.28);
    ctx.lineTo(topX + s * 0.2, topY - s * 0.28);
    ctx.lineTo(topX, topY + s * 0.34);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(topX - s * 0.16, topY - s * 0.08, s * 0.32, s * 0.05);
    ctx.fillRect(topX - s * 0.1, topY + s * 0.08, s * 0.2, s * 0.05);
  } else if (crop.id === 'emberpumpkin') {
    ctx.fillStyle = crop.petal;
    ctx.beginPath(); ctx.ellipse(topX, topY + s * 0.06, s * 0.34, s * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = crop.centre; ctx.lineWidth = 2;
    for (const off of [-0.16, 0, 0.16]) {
      ctx.beginPath(); ctx.moveTo(topX + off * s, topY - s * 0.2); ctx.quadraticCurveTo(topX + off * s * 1.4, topY + s * 0.06, topX + off * s, topY + s * 0.32); ctx.stroke();
    }
    ctx.strokeStyle = crop.stem;
    ctx.beginPath(); ctx.moveTo(topX, topY - s * 0.22); ctx.quadraticCurveTo(topX + s * 0.12, topY - s * 0.4, topX + s * 0.2, topY - s * 0.34); ctx.stroke();
  } else if (crop.id === 'starmelon') {
    ctx.fillStyle = crop.petal;
    ctx.beginPath(); ctx.arc(topX, topY + s * 0.04, s * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = crop.centre;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(topX + Math.cos(a) * s * 0.3, topY + s * 0.04 + Math.sin(a) * s * 0.3);
      ctx.lineTo(topX + Math.cos(a + 0.5) * s * 0.12, topY + s * 0.04 + Math.sin(a + 0.5) * s * 0.12);
      ctx.lineTo(topX + Math.cos(a - 0.5) * s * 0.12, topY + s * 0.04 + Math.sin(a - 0.5) * s * 0.12);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawWateringCan(ctx, x, y, s, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#4a90d9';
  roundRect(ctx, -s * 0.5, -s * 0.35, s, s * 0.7, s * 0.12); ctx.fill();
  ctx.fillStyle = '#3570ad';
  ctx.fillRect(-s * 0.5, -s * 0.35, s, s * 0.14);
  // Spout with drips.
  ctx.strokeStyle = '#3570ad'; ctx.lineWidth = s * 0.12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(s * 0.45, -s * 0.1); ctx.lineTo(s * 0.85, s * 0.18); ctx.stroke();
  ctx.fillStyle = '#7ec8f7';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(s * (0.9 + i * 0.12), s * (0.3 + (i % 2) * 0.12), s * 0.05, 0, Math.PI * 2); ctx.fill();
  }
  // Handle.
  ctx.strokeStyle = '#3570ad'; ctx.lineWidth = s * 0.09;
  ctx.beginPath(); ctx.arc(-s * 0.55, 0, s * 0.28, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
}

function drawShovel(ctx, x, y, s) {
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = s * 0.1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - s * 0.3, y - s * 0.4); ctx.lineTo(x + s * 0.2, y + s * 0.2); ctx.stroke();
  ctx.fillStyle = '#b9c4cc';
  ctx.beginPath(); ctx.moveTo(x + s * 0.2, y + s * 0.2); ctx.lineTo(x + s * 0.55, y + s * 0.35); ctx.lineTo(x + s * 0.35, y + s * 0.55); ctx.closePath(); ctx.fill();
}

function drawGlove(ctx, x, y, s) {
  ctx.fillStyle = '#e8a13c';
  roundRect(ctx, x - s * 0.3, y - s * 0.25, s * 0.6, s * 0.55, s * 0.12); ctx.fill();
  for (let i = 0; i < 4; i++) {
    roundRect(ctx, x - s * 0.3 + i * s * 0.15, y - s * 0.5, s * 0.13, s * 0.3, s * 0.06); ctx.fill();
  }
}

function drawBasket(ctx, x, y, s) {
  ctx.fillStyle = '#b07a3e';
  ctx.beginPath(); ctx.moveTo(x - s * 0.4, y); ctx.lineTo(x + s * 0.4, y); ctx.lineTo(x + s * 0.3, y + s * 0.35); ctx.lineTo(x - s * 0.3, y + s * 0.35); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = s * 0.06;
  ctx.beginPath(); ctx.arc(x, y - s * 0.05, s * 0.42, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#ff7b2f'; ctx.beginPath(); ctx.arc(x - s * 0.15, y - s * 0.1, s * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x + s * 0.15, y - s * 0.12, s * 0.12, 0, Math.PI * 2); ctx.fill();
}

export function drawGame(ctx, state, ui, t) {
  const season = seasonOf(state.day);
  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#bfe8ff'); sky.addColorStop(0.5, '#dff3d8'); sky.addColorStop(1, '#cdebb0');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // Decorative clouds and sun.
  ctx.fillStyle = '#fff8d6';
  ctx.beginPath(); ctx.arc(880, 30, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[120, 26, 1], [420, 18, 0.7], [700, 34, 0.8]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, 34 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
  }

  drawTopBar(ctx, state, season);
  drawSeasonCalendar(ctx, state, season);
  drawToolbar(ctx, state, ui);
  drawGarden(ctx, state, t);
  drawPanel(ctx, state, ui);
  drawBottomBar(ctx, state, ui);

  // Watering can in hand follows the mouse over the garden.
  if (state.tool === 'water' && ui.mouseInGarden && !state.over) {
    drawWateringCan(ctx, ui.mouse.x, ui.mouse.y - 14, 34, -0.15);
  }
  if (ui.hoverPlot) {
    const r = plotRect(state, ui.hoverPlot.col, ui.hoverPlot.row);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 3;
    roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 10); ctx.stroke();
  }
}

function drawTopBar(ctx, state, season) {
  ctx.fillStyle = 'rgba(46,74,42,0.92)';
  roundRect(ctx, 8, 6, W - 16, 46, 12); ctx.fill();
  ctx.fillStyle = '#fff8e1';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('🌻 Sunpetal Acres', 20, 30);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`Day ${state.day} / ${TOTAL_DAYS}  •  ${season}`, 300, 30);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${state.coins}`, 640, 30);
  // Goal progress.
  ctx.textAlign = 'left';
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = '#fff8e1';
  const pct = Math.min(1, state.earned / GOAL_COINS);
  ctx.fillText(`Goal ${state.earned}/${GOAL_COINS}`, 660, 22);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 660, 30, 280, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffd23f';
  roundRect(ctx, 660, 30, 280 * pct, 10, 5); ctx.fill();
}

function drawSeasonCalendar(ctx, state, season) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  roundRect(ctx, 8, 56, W - 16, 34, 9); ctx.fill();
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2e4a2a';
  ctx.fillText('Season calendar:', 18, 79);
  const cellW = 32, cellH = 16, startX = 140;
  // Season names centred above each group of five day cells.
  ctx.font = 'bold 10px Georgia, serif';
  ctx.textAlign = 'center';
  for (let s = 0; s < SEASONS.length; s++) {
    const gx = startX + s * DAYS_PER_SEASON * (cellW + 2);
    ctx.fillStyle = '#2e4a2a';
    ctx.fillText(SEASONS[s], gx + (DAYS_PER_SEASON * (cellW + 2) - 2) / 2, 64);
  }
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const s = seasonOf(d);
    const x = startX + (d - 1) * (cellW + 2);
    ctx.fillStyle = SEASON_COLOURS[s];
    roundRect(ctx, x, 70, cellW, cellH, 4); ctx.fill();
    if (d === state.day) {
      ctx.strokeStyle = '#2e4a2a'; ctx.lineWidth = 2.5;
      roundRect(ctx, x - 1, 69, cellW + 2, cellH + 2, 5); ctx.stroke();
    }
    ctx.fillStyle = d <= state.day ? '#2e4a2a' : 'rgba(46,74,42,0.55)';
    ctx.font = '11px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cellW / 2, 78);
  }
  ctx.textAlign = 'left';
}

function toolButton(ctx, x, y, w, h, label, sub, active, key) {
  ctx.fillStyle = active ? '#ffe9a8' : 'rgba(255,255,255,0.85)';
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  if (active) { ctx.strokeStyle = '#e8a13c'; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 9); ctx.stroke(); }
  ctx.fillStyle = '#2e4a2a';
  ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + h / 2 - 7);
  ctx.font = '10px Georgia, serif'; ctx.fillStyle = '#5a6b52';
  ctx.fillText(sub, x + w / 2, y + h / 2 + 9);
  ctx.fillStyle = '#8a8a7a'; ctx.font = '10px monospace'; ctx.textAlign = 'right';
  ctx.fillText(key, x + w - 5, y + 10);
}

function drawToolbar(ctx, state, ui) {
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  roundRect(ctx, TOOLBAR.x, TOOLBAR.y, TOOLBAR.w, TOOLBAR.h, 12); ctx.fill();
  ctx.fillStyle = '#2e4a2a'; ctx.font = 'bold 13px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('TOOLS', TOOLBAR.x + TOOLBAR.w / 2, TOOLBAR.y + 14);
  const bw = TOOLBAR.w - 16, bh = 46;
  let y = TOOLBAR.y + 26;
  const tools = [
    { id: 'water', label: 'Watering Can', sub: 'water a bed', key: 'W', draw: (x, yy) => drawWateringCan(ctx, x, yy, 28, -0.1) },
    { id: 'shovel', label: 'Shovel', sub: 'clear weeds', key: 'X', draw: (x, yy) => drawShovel(ctx, x, yy, 24) },
    { id: 'glove', label: 'Glove', sub: 'chase aphids', key: 'G', draw: (x, yy) => drawGlove(ctx, x, yy, 24) },
    { id: 'basket', label: 'Basket', sub: 'harvest crops', key: 'B', draw: (x, yy) => drawBasket(ctx, x, yy, 24) },
  ];
  for (const tool of tools) {
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#ffe9a8' : 'rgba(255,255,255,0.9)';
    roundRect(ctx, TOOLBAR.x + 8, y, bw, bh, 9); ctx.fill();
    if (active) { ctx.strokeStyle = '#e8a13c'; ctx.lineWidth = 3; roundRect(ctx, TOOLBAR.x + 8, y, bw, bh, 9); ctx.stroke(); }
    tool.draw(TOOLBAR.x + 24, y + bh / 2);
    ctx.fillStyle = '#2e4a2a'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(tool.label, TOOLBAR.x + 42, y + 17);
    ctx.font = '9px Georgia, serif'; ctx.fillStyle = '#5a6b52';
    ctx.fillText(tool.sub, TOOLBAR.x + 42, y + 32);
    ctx.fillStyle = '#8a8a7a'; ctx.font = '10px monospace'; ctx.textAlign = 'right';
    ctx.fillText(tool.key, TOOLBAR.x + 8 + bw - 5, y + 11);
    y += bh + 6;
  }
  // Seed picker: choose a seed, then click a bed to plant.
  ctx.fillStyle = '#2e4a2a'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('SEEDS — click,', TOOLBAR.x + TOOLBAR.w / 2, y + 7);
  ctx.fillText('then plant', TOOLBAR.x + TOOLBAR.w / 2, y + 21);
  y += 30;
  for (const crop of CROP_LIST) {
    const owned = state.seeds[crop.id] || 0;
    const active = state.tool === `seed:${crop.id}`;
    ctx.fillStyle = active ? '#ffe9a8' : owned > 0 ? 'rgba(255,255,255,0.9)' : 'rgba(220,220,210,0.7)';
    roundRect(ctx, TOOLBAR.x + 8, y, bw, 34, 8); ctx.fill();
    if (active) { ctx.strokeStyle = '#e8a13c'; ctx.lineWidth = 3; roundRect(ctx, TOOLBAR.x + 8, y, bw, 34, 8); ctx.stroke(); }
    ctx.fillStyle = crop.petal;
    ctx.beginPath(); ctx.arc(TOOLBAR.x + 20, y + 12, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e4a2a'; ctx.font = 'bold 10px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(crop.name, TOOLBAR.x + 30, y + 13);
    ctx.font = '9px Georgia, serif'; ctx.fillStyle = '#5a6b52';
    ctx.fillText(`×${owned} owned • key ${crop.key}`, TOOLBAR.x + 30, y + 26);
    y += 38;
  }
}

function drawGarden(ctx, state, t) {
  ctx.fillStyle = 'rgba(46,74,42,0.25)';
  roundRect(ctx, GARDEN.x - 6, GARDEN.y - 6, GARDEN.w + 12, GARDEN.h + 12, 14); ctx.fill();
  const rows = plotRows(state);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < PLOT_COLS; col++) {
      const plot = state.plots[row * PLOT_COLS + col];
      const r = plotRect(state, col, row);
      // Soil bed.
      ctx.fillStyle = '#7a5230';
      roundRect(ctx, r.x, r.y, r.w, r.h, 10); ctx.fill();
      ctx.fillStyle = '#8a6240';
      roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8); ctx.fill();
      // Furrows.
      ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 2;
      for (let i = 1; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(r.x + 6, r.y + (r.h / 4) * i); ctx.lineTo(r.x + r.w - 6, r.y + (r.h / 4) * i); ctx.stroke();
      }
      // Moisture tint: wet soil is darker and glossier.
      if (plot.moisture > 0) {
        ctx.fillStyle = `rgba(40,90,160,${0.10 + 0.18 * (plot.moisture / 100)})`;
        roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 8); ctx.fill();
      }
      const cx = r.x + r.w / 2;
      const baseY = r.y + r.h - 16;
      if (plot.crop) {
        const crop = CROPS[plot.crop];
        const stage = growthStage(plot);
        drawCrop(ctx, crop, stage, cx, baseY, 30, t);
        // Growth progress bar under the plant.
        const frac = Math.min(1, plot.growth / crop.growDays);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        roundRect(ctx, r.x + 14, r.y + r.h - 10, r.w - 28, 6, 3); ctx.fill();
        ctx.fillStyle = stage === 3 ? '#ffd23f' : '#8fd694';
        roundRect(ctx, r.x + 14, r.y + r.h - 10, (r.w - 28) * frac, 6, 3); ctx.fill();
        if (stage === 3) {
          ctx.fillStyle = '#2e4a2a'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
          ctx.fillText('READY!', cx, r.y + 32);
          // Sparkle.
          const sp = (Math.sin(t * 4 + col * 2 + row) + 1) / 2;
          ctx.fillStyle = `rgba(255,210,63,${0.5 + sp * 0.5})`;
          ctx.font = '16px Georgia, serif';
          ctx.fillText('✦', r.x + r.w - 16, r.y + 18);
        }
        // Crop name tag.
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        roundRect(ctx, cx - 44, r.y + 2, 88, 13, 6); ctx.fill();
        ctx.fillStyle = '#2e4a2a'; ctx.font = '10px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText(crop.name, cx, r.y + 12);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.font = 'italic 12px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText('empty bed', cx, r.y + r.h / 2);
      }
      // Weed: spiky tuft.
      if (plot.weed) {
        ctx.strokeStyle = '#4c7a3a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath(); ctx.moveTo(cx + i * 8, baseY); ctx.quadraticCurveTo(cx + i * 10, baseY - 26, cx + i * 14, baseY - 34); ctx.stroke();
        }
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText('WEED!', cx, r.y + 30);
      }
      // Aphids: little dots crawling on a mature crop.
      if (plot.pest) {
        ctx.fillStyle = '#222';
        for (let i = 0; i < 5; i++) {
          const px = cx - 20 + i * 10 + Math.sin(t * 3 + i) * 2;
          ctx.beginPath(); ctx.arc(px, baseY - 34 - (i % 2) * 8, 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText('APHIDS!', cx, r.y + 44);
      }
      // Dry warning.
      if (plot.crop && !isMature(plot) && plot.moisture <= 0) {
        ctx.fillStyle = '#e86a1c'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'right';
        ctx.fillText('💧 dry', r.x + r.w - 6, r.y + 32);
      }
    }
  }
}

// Panel layout, shared by drawPanel and input.js so clicks land on the same rows
// the panel draws: seed-shop rows, the harvest basket, upgrade rows, Sell button.
export function panelLayout(state) {
  let y = PANEL.y + 34; // first seed-shop row
  const shopRows = CROP_LIST.map((crop, i) => ({ id: crop.id, y: y + i * 36 }));
  y += 5 * 36;
  y += 22; // basket header
  const basketStart = y;
  const basketEntries = Object.entries(state.basket);
  y += basketEntries.length === 0 ? 16 : basketEntries.length * 14;
  y += 24; // upgrades header
  const upgradeRows = [
    { id: 'fertilizer', y },
    { id: 'sprinkler', y: y + 28 },
    { id: 'extrarow', y: y + 56 },
  ];
  return { shopRows, basketStart, basketEntries, upgradeRows };
}

function drawPanel(ctx, state, ui) {
  const layout = panelLayout(state);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12); ctx.fill();
  let y = PANEL.y + 10;
  ctx.fillStyle = '#2e4a2a'; ctx.font = 'bold 14px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('🌱 Seed Shop', PANEL.x + 12, y + 6);
  y += 24;
  for (const row of layout.shopRows) {
    const crop = CROPS[row.id];
    const owned = state.seeds[crop.id] || 0;
    const inSeason = crop.bestSeason === seasonOf(state.day);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    roundRect(ctx, PANEL.x + 8, row.y, PANEL.w - 16, 32, 8); ctx.fill();
    ctx.fillStyle = crop.petal;
    ctx.beginPath(); ctx.arc(PANEL.x + 22, row.y + 16, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2e4a2a'; ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(`${crop.name}${inSeason ? ' ★' : ''}`, PANEL.x + 36, row.y + 12);
    ctx.font = '10px Georgia, serif'; ctx.fillStyle = '#5a6b52';
    ctx.fillText(`${crop.growDays}d • sells ${sellValue(crop, state.day)}c${crop.bestSeason ? ` • loves ${crop.bestSeason}` : ''}`, PANEL.x + 36, row.y + 26);
    ctx.textAlign = 'right'; ctx.font = 'bold 12px Georgia, serif';
    ctx.fillStyle = state.coins >= crop.seedCost ? '#2e7d32' : '#b0b0a0';
    ctx.fillText(`${crop.seedCost}c`, PANEL.x + PANEL.w - 12, row.y + 12);
    ctx.font = '10px Georgia, serif'; ctx.fillStyle = '#5a6b52';
    ctx.fillText(`have ×${owned}`, PANEL.x + PANEL.w - 12, row.y + 26);
    ctx.textAlign = 'left';
  }
  // Harvest basket.
  y = layout.basketStart - 14;
  ctx.fillStyle = '#2e4a2a'; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`🧺 Harvest Basket — ${basketCount(state)} crops`, PANEL.x + 12, y + 10);
  y += 22;
  if (layout.basketEntries.length === 0) {
    ctx.font = 'italic 12px Georgia, serif'; ctx.fillStyle = '#5a6b52';
    ctx.fillText('Nothing harvested yet.', PANEL.x + 12, y + 8);
  } else {
    for (const [id, n] of layout.basketEntries) {
      ctx.font = '12px Georgia, serif'; ctx.fillStyle = '#2e4a2a';
      ctx.fillText(`${CROPS[id].name} ×${n}`, PANEL.x + 12, y + 8);
      y += 14;
    }
  }
  // Upgrades.
  y = layout.upgradeRows[0].y - 16;
  ctx.fillStyle = '#2e4a2a'; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('⚙️ Upgrades', PANEL.x + 12, y + 10);
  const ups = [
    { id: 'fertilizer', name: 'Fertilizer', cost: 60, owned: state.fertilizer, desc: '+1 growth / day' },
    { id: 'sprinkler', name: 'Sprinkler', cost: 150, owned: state.sprinkler, desc: 'auto-waters daily' },
    { id: 'extrarow', name: 'Extra Bed Row', cost: EXTRA_ROW_COST, owned: state.extraRow, desc: '+4 garden beds' },
  ];
  for (let i = 0; i < ups.length; i++) {
    const up = ups[i];
    const uy = layout.upgradeRows[i].y;
    ctx.fillStyle = up.owned ? 'rgba(143,214,148,0.5)' : 'rgba(255,255,255,0.9)';
    roundRect(ctx, PANEL.x + 8, uy, PANEL.w - 16, 26, 8); ctx.fill();
    ctx.fillStyle = '#2e4a2a'; ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(up.owned ? `✓ ${up.name}` : `${up.name} — ${up.cost}c`, PANEL.x + 16, uy + 10);
    ctx.font = '10px Georgia, serif'; ctx.fillStyle = '#5a6b52';
    ctx.fillText(up.desc, PANEL.x + 16, uy + 21);
  }
  // Sell button.
  const sb = SELL_BTN;
  ctx.fillStyle = basketCount(state) > 0 ? '#2e7d32' : '#9a9a8a';
  roundRect(ctx, sb.x, sb.y, sb.w, sb.h, 10); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(basketCount(state) > 0 ? `Sell Harvest (+${basketValue(state)}c)` : 'Sell Harvest', sb.x + sb.w / 2, sb.y + sb.h / 2 + 1);
  ctx.textAlign = 'left';
}

function drawBottomBar(ctx, state, ui) {
  ctx.fillStyle = 'rgba(46,74,42,0.92)';
  roundRect(ctx, 8, 556, 696, 76, 12); ctx.fill();
  ctx.fillStyle = '#fff8e1'; ctx.font = '14px Georgia, serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const msg = state.over
    ? (state.won ? `🎉 Harvest complete! You earned ${state.earned} coins — the garden thrives!` : `Season over. You earned ${state.earned} of ${GOAL_COINS} coins — try again!`)
    : state.message;
  ctx.fillText(msg.length > 88 ? msg.slice(0, 88) + '…' : msg, 20, 578);
  ctx.fillStyle = '#ffe9a8'; ctx.font = '12px Georgia, serif';
  ctx.fillText('Click a bed to plant / water / harvest.  W water · X shovel · G glove · B basket · N end day · M sound', 20, 602);
  if (state.log.length > 0) {
    ctx.fillStyle = '#cdebb0'; ctx.font = 'italic 12px Georgia, serif';
    ctx.fillText('Night: ' + state.log[0], 20, 622);
  }
  // End Day button.
  const b = END_DAY_BTN;
  ctx.fillStyle = state.over ? '#9a9a8a' : '#e8a13c';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = 'bold 20px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(state.over ? 'Season Over' : '☀️ End Day  (N)', b.x + b.w / 2, b.y + b.h / 2 + 1);
  ctx.textAlign = 'left';

  if (state.over) {
    // End screen overlay.
    ctx.fillStyle = 'rgba(20,40,20,0.72)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff8e1';
    roundRect(ctx, W / 2 - 260, H / 2 - 130, 520, 260, 18); ctx.fill();
    ctx.fillStyle = '#2e4a2a'; ctx.textAlign = 'center';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.fillText(state.won ? '🌻 Harvest Festival!' : '🌧️ Season Over', W / 2, H / 2 - 82);
    ctx.font = '18px Georgia, serif';
    ctx.fillText(state.won
      ? `You earned ${state.earned} coins — goal ${GOAL_COINS} beaten!`
      : `You earned ${state.earned} coins of the ${GOAL_COINS} goal.`, W / 2, H / 2 - 38);
    ctx.font = '16px Georgia, serif';
    ctx.fillText(`Crops harvested: ${state.harvested}   •   Days: ${TOTAL_DAYS}`, W / 2, H / 2 - 6);
    ctx.fillText(state.won ? 'The garden throws a party in your honour.' : 'The soil rests. Plant smarter next season!', W / 2, H / 2 + 26);
    ctx.font = 'bold 16px Georgia, serif'; ctx.fillStyle = '#e8a13c';
    ctx.fillText('Press R to play again', W / 2, H / 2 + 66);
    ctx.textAlign = 'left';
  }
}
