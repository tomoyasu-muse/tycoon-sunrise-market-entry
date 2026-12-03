// All drawing: the market, its shops and customers, the build panel, the HUD and the
// title / pause / overnight / profit screens. Nothing here changes the world.
import {
  BUILDINGS, DAY_LENGTH, DAYS, FIELD, FONT, PALETTE, PANEL, PLOT, STAFF, slotRect,
} from './config.js';
import { sellValue, upgradeCost } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_FINAL = 'final';

const CARD_H = 66;
const CARD_GAP = 8;
const CARD_Y0 = 104;
const STAFF_H = 58;
const STAFF_Y0 = 502;

export function buildCardRect(i) {
  return { x: PANEL.x + 10, y: CARD_Y0 + i * (CARD_H + CARD_GAP), w: PANEL.w - 20, h: CARD_H };
}
export function staffCardRect(i) {
  return { x: PANEL.x + 10, y: STAFF_Y0 + i * (STAFF_H + 8), w: PANEL.w - 20, h: STAFF_H };
}
export function endDayRect() {
  return { x: 1000, y: 12, w: 180, h: 40 };
}
export function continueRect() {
  return { x: FIELD.width / 2 - 160, y: 540, w: 320, h: 52 };
}
export function upgradeRect() {
  return { x: 640, y: 636, w: 110, h: 52 };
}
export function sellRect() {
  return { x: 762, y: 636, w: 100, h: 52 };
}
export function inRect(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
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

function text(ctx, str, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawPerson(ctx, x, y, color, hat, bob, scale = 1) {
  const b = Math.sin(bob) * 2 * scale;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - 14 * scale + b, 11 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c98a';
  ctx.beginPath();
  ctx.arc(x, y - 30 * scale + b, 9 * scale, 0, Math.PI * 2);
  ctx.fill();
  if (hat === 1) {
    ctx.fillStyle = '#2a7f6f';
    ctx.fillRect(x - 10 * scale, y - 40 * scale + b, 20 * scale, 5 * scale);
    ctx.beginPath();
    ctx.arc(x, y - 39 * scale + b, 7 * scale, Math.PI, 0);
    ctx.fill();
  } else if (hat === 2) {
    ctx.fillStyle = '#e2574c';
    ctx.beginPath();
    ctx.moveTo(x - 9 * scale, y - 36 * scale + b);
    ctx.lineTo(x, y - 48 * scale + b);
    ctx.lineTo(x + 9 * scale, y - 36 * scale + b);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#3a2a1a';
  ctx.beginPath();
  ctx.arc(x - 3 * scale, y - 31 * scale + b, 1.4 * scale, 0, Math.PI * 2);
  ctx.arc(x + 3 * scale, y - 31 * scale + b, 1.4 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function drawShop(ctx, state, index, shop) {
  const r = slotRect(index);
  const def = BUILDINGS[shop.type];
  // Platform and body.
  ctx.fillStyle = '#fffdf6';
  roundRect(ctx, r.x + 6, r.y + 8, r.w - 12, r.h - 34, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Striped awning.
  const ax = r.x + 10;
  const ay = r.y + 12;
  const aw = r.w - 20;
  for (let s = 0; s < 6; s += 1) {
    ctx.fillStyle = s % 2 === 0 ? def.roof : '#fffdf6';
    ctx.fillRect(ax + (s * aw) / 6, ay, aw / 6 + 1, 26);
  }
  ctx.fillStyle = def.roof;
  ctx.fillRect(ax, ay + 26, aw, 4);
  // Sign with the shop name and level stars.
  ctx.fillStyle = def.color;
  roundRect(ctx, r.x + 22, ay + 40, r.w - 44, 34, 8);
  ctx.fill();
  text(ctx, def.short.toUpperCase(), r.x + r.w / 2, ay + 63, 17, '#ffffff', '800', 'center');
  text(ctx, '★'.repeat(shop.level), r.x + r.w / 2, ay + 92, 14, PALETTE.gold, '700', 'center');
  // Goods on the counter.
  const gy = r.y + r.h - 62;
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(r.x + 14, gy, r.w - 28, 8);
  for (let g = 0; g < 5; g += 1) {
    const gx = r.x + 34 + g * 32;
    if (shop.type === 0) {
      ctx.fillStyle = '#f2d16b';
      ctx.fillRect(gx - 5, gy - 16, 10, 14);
      ctx.fillStyle = '#e2574c';
      ctx.fillRect(gx - 5, gy - 20, 10, 4);
    } else if (shop.type === 1) {
      ctx.fillStyle = '#c98d4b';
      ctx.beginPath();
      ctx.arc(gx, gy - 8, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (shop.type === 2) {
      ctx.fillStyle = ['#e77fb0', '#f2b705', '#7d3c98'][g % 3];
      ctx.beginPath();
      ctx.arc(gx, gy - 10, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4c9a4c';
      ctx.fillRect(gx - 1, gy - 4, 2, 6);
    } else if (shop.type === 3) {
      ctx.fillStyle = ['#e2574c', '#4fa8e0', '#f2b705'][g % 3];
      ctx.beginPath();
      ctx.arc(gx, gy - 9, 8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#7fb069';
      ctx.fillRect(gx - 6, gy - 14, 12, 12);
      ctx.fillStyle = '#fff8e7';
      ctx.fillRect(gx - 6, gy - 17, 12, 3);
    }
  }
  // Service progress bar while a customer is at the counter.
  if (shop.serving) {
    const pct = 1 - shop.serveT / shop.serveTotal;
    ctx.fillStyle = '#e8dcc8';
    roundRect(ctx, r.x + 30, r.y + r.h - 26, r.w - 60, 10, 5);
    ctx.fill();
    ctx.fillStyle = PALETTE.teal;
    roundRect(ctx, r.x + 30, r.y + r.h - 26, (r.w - 60) * Math.max(0, Math.min(1, pct)), 10, 5);
    ctx.fill();
  }
  // Price tag.
  text(ctx, `$${Math.round(def.price * (1 + 0.5 * (shop.level - 1)))} each`, r.x + r.w - 14, r.y + r.h - 34, 13, PALETTE.muted, '700', 'right');
}

function drawSlot(ctx, state, index, ui) {
  const r = slotRect(index);
  const shop = state.shops[index];
  const hovered = ui.hover && inRect(r, ui.hover.x, ui.hover.y);
  ctx.fillStyle = PALETTE.cobble;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  if (!shop) {
    ctx.fillStyle = PALETTE.slotEmpty;
    roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 10);
    ctx.fill();
    ctx.strokeStyle = hovered ? PALETTE.accent : '#c9a86a';
    ctx.lineWidth = hovered ? 3 : 2;
    ctx.setLineDash([8, 6]);
    roundRect(ctx, r.x + 8, r.y + 8, r.w - 16, r.h - 16, 8);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, '+', r.x + r.w / 2, r.y + 78, 44, '#c9a86a', '800', 'center');
    text(ctx, 'EMPTY PLOT', r.x + r.w / 2, r.y + 108, 15, PALETTE.muted, '700', 'center');
    text(ctx, 'click to build', r.x + r.w / 2, r.y + 130, 12, '#b59a72', '600', 'center');
  } else {
    drawShop(ctx, state, index, shop);
    if (state.selectedSlot === index) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 4;
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
      ctx.stroke();
    } else if (hovered) {
      ctx.strokeStyle = 'rgba(226,87,76,0.7)';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12);
      ctx.stroke();
    }
  }
}

function drawBackground(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyBottom);
  g.addColorStop(1, '#ffe9c4');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Sun.
  const sunX = 1140;
  const sunY = 52;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 22, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((i * 430 + state.elapsed * 6) % 1400) - 60;
    const cy = 30 + i * 18;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, Math.PI * 2);
    ctx.arc(cx + 26, cy - 6, 18, 0, Math.PI * 2);
    ctx.arc(cx + 52, cy, 20, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sea along the bottom edge, below the market.
  ctx.fillStyle = PALETTE.sea;
  ctx.fillRect(0, 700, FIELD.width, 20);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 8; i += 1) {
    ctx.fillRect(40 + i * 160, 708, 60, 3);
  }
  // Market ground.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, 64, FIELD.width, 636);
  ctx.fillStyle = 'rgba(0,0,0,0.04)';
  for (let y = 76; y < 700; y += 28) ctx.fillRect(0, y, FIELD.width, 2);
  // Entrance gate at the bottom centre of the plot.
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(386, 664, 8, 36);
  ctx.fillRect(498, 664, 8, 36);
  ctx.fillStyle = PALETTE.teal;
  roundRect(ctx, 380, 648, 132, 20, 6);
  ctx.fill();
  text(ctx, 'MARKET GATE', 446, 663, 12, '#ffffff', '800', 'center');
}

function drawPanel(ctx, state, ui) {
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'BUILD  —  pick a card, then click an empty plot', PANEL.x + 14, PANEL.y + 22, 13, PALETTE.ink, '800');
  for (let i = 0; i < BUILDINGS.length; i += 1) {
    const def = BUILDINGS[i];
    const r = buildCardRect(i);
    const afford = state.money >= def.cost;
    const selected = ui.selectedBuild === i;
    ctx.fillStyle = selected ? '#ffedd5' : '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.accent : '#e3c184';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    if (!afford) {
      ctx.fillStyle = 'rgba(255,248,231,0.55)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
    }
    ctx.fillStyle = def.color;
    roundRect(ctx, r.x + 10, r.y + 10, 46, 46, 8);
    ctx.fill();
    text(ctx, def.short.slice(0, 2).toUpperCase(), r.x + 33, r.y + 40, 18, '#ffffff', '800', 'center');
    text(ctx, `${i + 1}. ${def.name}`, r.x + 66, r.y + 22, 15, afford ? PALETTE.ink : PALETTE.muted, '800');
    text(ctx, def.blurb, r.x + 66, r.y + 40, 12, PALETTE.muted, '600');
    text(ctx, `earns $${def.price} · ${def.serve}s · upkeep $${def.upkeep}/day`, r.x + 66, r.y + 57, 12, PALETTE.teal, '700');
    text(ctx, `$${def.cost}`, r.x + r.w - 12, r.y + 30, 22, afford ? PALETTE.accent : PALETTE.muted, '800', 'right');
  }
  text(ctx, 'STAFF  —  click to hire', PANEL.x + 14, STAFF_Y0 - 12, 13, PALETTE.ink, '800');
  for (let i = 0; i < STAFF.length; i += 1) {
    const def = STAFF[i];
    const have = def.kind === 'clerk' ? state.clerks : state.hawkers;
    const afford = state.money >= def.cost && have < def.max;
    const r = staffCardRect(i);
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#e3c184';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (!afford) {
      ctx.fillStyle = 'rgba(255,248,231,0.55)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
    }
    ctx.fillStyle = def.kind === 'clerk' ? '#2a7f6f' : '#e2574c';
    ctx.beginPath();
    ctx.arc(r.x + 26, r.y + 28, 16, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, def.kind === 'clerk' ? 'C' : 'H', r.x + 26, r.y + 34, 18, '#ffffff', '800', 'center');
    text(ctx, def.name, r.x + 46, r.y + 22, 15, afford ? PALETTE.ink : PALETTE.muted, '800');
    text(ctx, def.blurb, r.x + 46, r.y + 40, 12, PALETTE.muted, '600');
    text(ctx, have >= def.max ? 'FULL' : `$${def.cost} · $${def.wage}/day`, r.x + r.w - 12, r.y + 26, 15, afford ? PALETTE.accent : PALETTE.muted, '800', 'right');
    text(ctx, `Owned: ${have}/${def.max}`, r.x + r.w - 12, r.y + 46, 12, PALETTE.muted, '700', 'right');
  }
  // Market stats.
  const sy = 636;
  ctx.fillStyle = '#f7ecd2';
  roundRect(ctx, PANEL.x + 10, sy, PANEL.w - 20, 56, 10);
  ctx.fill();
  const stars = '★'.repeat(Math.max(1, Math.round(state.satisfaction / 20)));
  text(ctx, `Popularity ${stars}`, PANEL.x + 22, sy + 22, 14, PALETTE.ink, '800');
  text(ctx, `Satisfaction ${Math.round(state.satisfaction)}%`, PANEL.x + 22, sy + 44, 13, PALETTE.muted, '700');
  text(ctx, `Today: ${state.servedToday} served · ${state.lostToday} left`, PANEL.x + PANEL.w - 22, sy + 22, 13, PALETTE.ink, '700', 'right');
  text(ctx, `All time: ${state.served} served · ${state.lost} lost`, PANEL.x + PANEL.w - 22, sy + 44, 13, PALETTE.muted, '700', 'right');
}

function drawHud(ctx, state, ui) {
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(36, 32, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(36, 32, 9, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'SUNRISE MARKET', 60, 40, 24, '#fff8e7', '800');
  text(ctx, `DAY ${state.day} / ${DAYS}`, 330, 40, 20, '#ffd98e', '800');
  text(ctx, `MONEY  $${state.money.toLocaleString('en-US')}`, 480, 40, 20, '#ffffff', '800');
  const today = state.incomeToday >= 0 ? `+$${state.incomeToday}` : `-$${-state.incomeToday}`;
  text(ctx, `TODAY ${today}`, 700, 40, 18, '#bfe8d8', '700');
  text(ctx, `SERVED ${state.served}`, 850, 40, 18, '#bfe8d8', '700');
  const btn = endDayRect();
  const hovered = ui.hover && inRect(btn, ui.hover.x, ui.hover.y);
  ctx.fillStyle = hovered ? '#f2b705' : PALETTE.accent;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  text(ctx, 'END DAY  (N)', btn.x + btn.w / 2, btn.y + 27, 16, '#ffffff', '800', 'center');
  text(ctx, ui.muted ? 'M muted' : 'M sound', 1260, 40, 13, '#d9b380', '700', 'right');
}

function drawBottomStrip(ctx, state, ui) {
  // Text and buttons drawn straight onto the ground (no panel), so customers walking
  // in through the gate stay visible instead of disappearing behind a card.
  // Day progress sun.
  const pct = Math.min(1, state.timeInDay / DAY_LENGTH);
  text(ctx, 'DAY PROGRESS', 36, 646, 11, PALETTE.muted, '800');
  ctx.fillStyle = '#e8dcc8';
  roundRect(ctx, 36, 654, 220, 10, 5);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  roundRect(ctx, 36, 654, 220 * pct, 10, 5);
  ctx.fill();
  text(ctx, `${Math.round(pct * 100)}%`, 264, 664, 13, PALETTE.ink, '800');
  // Event banner.
  text(ctx, `☀ ${state.event.name} — ${state.event.blurb}`, 300, 650, 14, PALETTE.ink, '700');
  const shop = state.selectedSlot >= 0 ? state.shops[state.selectedSlot] : null;
  if (shop) {
    const def = BUILDINGS[shop.type];
    text(ctx, `${def.name} · Lv${shop.level} · earns $${Math.round(def.price * (1 + 0.5 * (shop.level - 1)))} a sale`, 300, 676, 13, PALETTE.teal, '700');
    const up = upgradeRect();
    const sell = sellRect();
    if (shop.level < 3) {
      ctx.fillStyle = state.money >= upgradeCost(shop) ? PALETTE.teal : '#b59a72';
      roundRect(ctx, up.x, up.y, up.w, up.h, 8);
      ctx.fill();
      text(ctx, `UPGRADE`, up.x + up.w / 2, up.y + 22, 13, '#ffffff', '800', 'center');
      text(ctx, `$${upgradeCost(shop)}`, up.x + up.w / 2, up.y + 40, 13, '#ffffff', '800', 'center');
    }
    ctx.fillStyle = '#b59a72';
    roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8);
    ctx.fill();
    text(ctx, 'SELL', sell.x + sell.w / 2, sell.y + 22, 13, '#ffffff', '800', 'center');
    text(ctx, `$${sellValue(shop)}`, sell.x + sell.w / 2, sell.y + 40, 13, '#ffffff', '800', 'center');
  } else if (ui.selectedBuild >= 0) {
    const def = BUILDINGS[ui.selectedBuild];
    text(ctx, `${def.name} selected — click an empty plot to build for $${def.cost} (Esc to cancel)`, 300, 676, 13, PALETTE.accent, '700');
  } else {
    text(ctx, 'Click a build card (or press 1–5), then click an empty plot. Click a shop to upgrade it.', 300, 676, 13, PALETTE.muted, '600');
  }
}

function drawStaff(ctx, state) {
  // Clerks stand behind the counters of the first shops; hawkers wave at the gate.
  let placed = 0;
  for (let i = 0; i < state.shops.length && placed < state.clerks; i += 1) {
    if (!state.shops[i]) continue;
    const r = slotRect(i);
    drawPerson(ctx, r.x + r.w - 24, r.y + r.h - 44, '#2a7f6f', 1, state.elapsed * 2 + i, 0.9);
    text(ctx, 'CLERK', r.x + r.w - 24, r.y + r.h - 8, 10, PALETTE.teal, '800', 'center');
    placed += 1;
  }
  for (let h = 0; h < state.hawkers; h += 1) {
    const hx = 330 + h * 60;
    const hy = 690;
    const wave = Math.sin(state.elapsed * 6 + h) * 10;
    drawPerson(ctx, hx, hy, '#e2574c', 2, state.elapsed * 2, 1);
    ctx.strokeStyle = '#e2574c';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx + 8, hy - 22);
    ctx.lineTo(hx + 20, hy - 38 + wave);
    ctx.stroke();
    text(ctx, 'HAWKER', hx, hy + 14, 10, PALETTE.accent, '800', 'center');
  }
}

function drawCustomers(ctx, state) {
  for (const c of state.customers) {
    if (!c.active) continue;
    drawPerson(ctx, c.x, c.y, c.color, c.hat, c.bob, 1);
    if (c.mood < 0) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(c.x + 12, c.y - 46, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.red;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(ctx, '!', c.x + 12, c.y - 42, 14, PALETTE.red, '800', 'center');
    } else if (c.state === 'serve') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(c.x + 12, c.y - 46, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.teal;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      text(ctx, '$', c.x + 12, c.y - 42, 13, PALETTE.teal, '800', 'center');
    }
  }
  for (const f of state.floaters) {
    if (!f.active) continue;
    ctx.globalAlpha = Math.min(1, f.t);
    text(ctx, f.text, f.x, f.y, 18, f.color, '800', 'center');
    ctx.globalAlpha = 1;
  }
}

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(58,42,26,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.panel;
  roundRect(ctx, 290, 110, 700, 500, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = accent;
  roundRect(ctx, 290, 110, 700, 74, 18);
  ctx.fill();
  ctx.fillRect(290, 160, 700, 24);
  text(ctx, title, 640, 160, 34, '#ffffff', '800', 'center');
  let y = 230;
  for (const line of lines) {
    text(ctx, line.text, 640, y, line.size || 18, line.color || PALETTE.ink, line.weight || '600', 'center');
    y += line.gap || 34;
  }
  return y;
}

function money(n) {
  return `$${Math.round(n).toLocaleString('en-US')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function draw(state, screen, ui) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    drawBackground(ctx, state);
    for (let i = 0; i < state.shops.length; i += 1) drawSlot(ctx, state, i, ui);
    drawStaff(ctx, state);
    drawCustomers(ctx, state);
    drawPanel(ctx, state, ui);
    drawHud(ctx, state, ui);
    drawBottomStrip(ctx, state, ui);

    if (screen === SCREEN_TITLE) {
      overlay(ctx, 'SUNRISE MARKET', [
        { size: 26, color: PALETTE.accent, weight: '800', text: 'T Y C O O N' },
        { text: 'Open a seaside market and grow it for 30 days.', gap: 40 },
        { text: 'Build 5 kinds of shops · hire clerks and hawkers', gap: 30 },
        { text: 'Keep queues short and customers smiling', gap: 30 },
        { text: 'End each day, pay the upkeep, and bank the profit', gap: 44 },
        { size: 20, color: PALETTE.teal, weight: '800', text: 'Press SPACE or click to open your market' },
        { size: 15, color: PALETTE.muted, text: `Best fortune so far: ${money(ui.best)}` },
      ], PALETTE.accent);
    } else if (screen === SCREEN_PAUSED) {
      overlay(ctx, 'PAUSED', [
        { text: 'The market waits for you.', gap: 44 },
        { size: 20, color: PALETTE.teal, weight: '800', text: 'Press P or click to keep trading' },
      ], PALETTE.hud);
    } else if (screen === SCREEN_SUMMARY && state.report) {
      const r = state.report;
      overlay(ctx, `DAY ${r.day} — OVERNIGHT ACCOUNTS`, [
        { size: 22, color: PALETTE.teal, weight: '800', text: `${r.event} · ${r.served} customers served · ${r.lost} walked away` },
        { text: `Income from sales:  ${money(r.income)}`, gap: 40 },
        { text: `Shop upkeep + rent:  −${money(r.upkeep)}`, gap: 34 },
        { text: `Staff wages:  −${money(r.wages)}`, gap: 34 },
        { size: 24, color: r.profit >= 0 ? PALETTE.teal : PALETTE.red, weight: '800', text: `Day profit:  ${r.profit >= 0 ? '+' : ''}${money(r.profit)}`, gap: 44 },
        { text: `Money now: ${money(r.money)}`, gap: 40 },
        { size: 19, color: PALETTE.accent, weight: '800', text: state.day < DAYS ? 'Press SPACE or click to start the next day' : 'Press SPACE for the final reckoning' },
      ], PALETTE.teal);
    } else if (screen === SCREEN_FINAL && state.finalReport) {
      const f = state.finalReport;
      const rank = f.money >= 5000 ? 'SUNRISE TYCOON!' : f.money >= 3500 ? 'Market Master' : f.money >= 2200 ? 'Rising Merchant' : f.money >= 1200 ? 'Market Regular' : 'Struggling Stallholder';
      overlay(ctx, '30 DAYS DONE — FINAL PROFIT', [
        { size: 28, color: PALETTE.accent, weight: '800', text: rank },
        { text: `Total income:  ${money(f.income)}`, gap: 38 },
        { text: `Total costs:  −${money(f.costs)}`, gap: 34 },
        { size: 26, color: f.profit >= 0 ? PALETTE.teal : PALETTE.red, weight: '800', text: `Total profit:  ${f.profit >= 0 ? '+' : ''}${money(f.profit)}`, gap: 40 },
        { text: `Final fortune: ${money(f.money)}   ·   Shops standing: ${f.shopsBuilt}`, gap: 34 },
        { text: `Cash ${money(f.cash)} + shops worth ${money(f.assets)}`, gap: 34 },
        { text: `${f.served} customers served · ${f.lost} walked away`, gap: 34 },
        { text: `Best day: Day ${f.bestDay} (${f.bestDayProfit >= 0 ? '+' : ''}${money(f.bestDayProfit)})`, gap: 40 },
        { size: 19, color: PALETTE.teal, weight: '800', text: 'Press SPACE or click to play again' },
        { size: 15, color: PALETTE.muted, text: `Best fortune so far: ${money(ui.best)}` },
      ], PALETTE.accent);
    }
  }

  return { draw };
}
