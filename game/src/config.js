// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** One market day lasts this long in real seconds; N (End Day) skips to the overnight report. */
export const DAY_LENGTH = 55;

/** How many days a full game runs before the profit screen. */
export const DAYS = 30;

/** Money the player starts with, and the daily ground rent taken every overnight. */
export const START_MONEY = 650;
export const RENT = 15;

/** The buildable plot: 12 slots in 4 columns x 3 rows. */
export const PLOT = { x: 20, y: 76, cols: 4, rows: 3, w: 200, h: 172, gap: 12 };

/** The right-hand panel holding the build cards, staff cards and market stats. */
export const PANEL = { x: 892, y: 76, w: 368, h: 624 };

/** The five shop types. price is what one served customer pays; serve is the seconds one
 *  customer takes at the counter; upkeep is charged every overnight; demand is how strongly
 *  customers prefer this kind of shop (cheap stalls draw the biggest crowds). */
export const BUILDINGS = [
  { name: 'Lemonade Stand', short: 'Lemonade', cost: 80, price: 4, serve: 4.0, upkeep: 2, demand: 4, color: '#f2b705', roof: '#e2574c', blurb: 'Cheap, quick, thirsty crowds' },
  { name: 'Bakery', short: 'Bakery', cost: 140, price: 7, serve: 6.0, upkeep: 4, demand: 4, color: '#d98e4a', roof: '#8b5a2b', blurb: 'Warm bread, steady queues' },
  { name: 'Flower Stall', short: 'Flowers', cost: 220, price: 11, serve: 8.0, upkeep: 6, demand: 3, color: '#e77fb0', roof: '#7d3c98', blurb: 'Pretty bouquets, big margins' },
  { name: 'Toy Shop', short: 'Toys', cost: 360, price: 16, serve: 10.0, upkeep: 9, demand: 2.5, color: '#4fa8e0', roof: '#1f4e79', blurb: 'Every child drags a parent in' },
  { name: 'Tea House', short: 'Tea House', cost: 520, price: 22, serve: 12.0, upkeep: 12, demand: 1.5, color: '#7fb069', roof: '#386641', blurb: 'Slow service, richest till' },
];

/** Staff for hire. Clerks speed every counter; hawkers pull more customers through the gate. */
export const STAFF = [
  { kind: 'clerk', name: 'Clerk', cost: 140, wage: 12, max: 3, blurb: 'Serves 45% faster at every shop' },
  { kind: 'hawker', name: 'Hawker', cost: 110, wage: 9, max: 2, blurb: 'Calls in 30% more customers' },
];

/** Daily weather / event cards, picked by the seeded random at dawn. */
export const EVENTS = [
  { name: 'Sunny Morning', mul: 1.25, blurb: 'Clear skies — the market buzzes!' },
  { name: 'Festival Day', mul: 1.6, blurb: 'A festival! Crowds pour through the gate.' },
  { name: 'Rainy Day', mul: 0.7, blurb: 'Rain keeps shoppers at home.' },
  { name: 'Quiet Tuesday', mul: 0.85, blurb: 'A slow day for the market.' },
  { name: 'Market Holiday', mul: 1.1, blurb: 'A day off — families stroll in.' },
];

export const PALETTE = {
  skyTop: '#ffd98e',
  skyBottom: '#ffab6b',
  sea: '#7ec8c0',
  ground: '#f3d9a4',
  cobble: '#e3c184',
  panel: '#fff8e7',
  panelEdge: '#d9b380',
  ink: '#3a2a1a',
  muted: '#8a6d4b',
  accent: '#e2574c',
  gold: '#f2b705',
  teal: '#2a7f6f',
  green: '#4c9a4c',
  red: '#c0392b',
  slotEmpty: '#ffffff',
  hud: '#5b3a1e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best final fortune is kept between visits (this browser only). */
export const BEST_KEY = 'sunrise-market.best';

/** Slot rectangle for slot index 0..11. */
export function slotRect(index) {
  const col = index % PLOT.cols;
  const row = Math.floor(index / PLOT.cols);
  return {
    x: PLOT.x + col * (PLOT.w + PLOT.gap),
    y: PLOT.y + row * (PLOT.h + PLOT.gap),
    w: PLOT.w,
    h: PLOT.h,
  };
}
