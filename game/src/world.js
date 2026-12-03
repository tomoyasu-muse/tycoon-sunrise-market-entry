// The market's rules and state, with no drawing and no browser in it: shops on the plot,
// customers walking in, queuing, paying and leaving, staff, the day clock, overnight
// accounts and the final profit reckoning. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react (sound, announcements) without the world
// knowing about screens or sound. Nothing here allocates after createWorld returns.
import {
  BUILDINGS, DAY_LENGTH, DAYS, EVENTS, PLOT, RENT, STAFF, START_MONEY, slotRect,
} from './config.js';

export const EVENT_SALE = 1;
export const EVENT_ANGRY = 2;
export const EVENT_BUILD = 4;
export const EVENT_DAY_END = 8;
export const EVENT_GAME_OVER = 16;
export const EVENT_HIRE = 32;

const MAX_CUSTOMERS = 26;
const CUSTOMER_SPEED = 95;
const PATIENCE = 12;
const ENTRANCE = { x: 446, y: 700 };
const EXIT = { x: 446, y: 716 };

/** Where a queued customer stands: in a row along the front of their shop. */
export function queueSpot(shopIndex, queueIndex) {
  const r = slotRect(shopIndex);
  return { x: r.x + 34 + queueIndex * 27, y: r.y + r.h - 6 };
}

function shopPrice(shop) {
  return Math.round(BUILDINGS[shop.type].price * (1 + 0.5 * (shop.level - 1)));
}
function shopServeTime(shop, clerks) {
  return (BUILDINGS[shop.type].serve * (1 - 0.15 * (shop.level - 1))) / (1 + 0.45 * clerks);
}
function shopUpkeep(shop) {
  return BUILDINGS[shop.type].upkeep * shop.level;
}
export function upgradeCost(shop) {
  return Math.round(BUILDINGS[shop.type].cost * 0.9 * shop.level);
}
export function sellValue(shop) {
  return Math.round(shop.invested * 0.5);
}

export function createWorld(random) {
  const customers = [];
  for (let i = 0; i < MAX_CUSTOMERS; i += 1) {
    customers.push({
      active: false, x: 0, y: 0, tx: 0, ty: 0, state: 'idle', shop: -1,
      patience: PATIENCE, color: '#e2574c', hat: 0, paid: 0, mood: 0, bob: random() * 6.28,
    });
  }
  const floaters = [];
  for (let i = 0; i < 24; i += 1) floaters.push({ active: false, x: 0, y: 0, text: '', t: 0, color: '#2a7f6f' });

  const state = {
    money: START_MONEY,
    day: 1,
    timeInDay: 0,
    phase: 'day',
    shops: new Array(PLOT.cols * PLOT.rows).fill(null),
    customers,
    floaters,
    clerks: 0,
    hawkers: 0,
    satisfaction: 75,
    served: 0,
    lost: 0,
    servedToday: 0,
    lostToday: 0,
    incomeToday: 0,
    incomeTotal: 0,
    costTotal: 0,
    bestDayProfit: -Infinity,
    bestDay: 1,
    event: EVENTS[0],
    spawnT: 1.2,
    report: null,
    finalReport: null,
    selectedSlot: -1,
    elapsed: 0,
  };

  function freeCustomer() {
    for (const c of customers) if (!c.active) return c;
    return null;
  }
  function freeFloater() {
    for (const f of floaters) if (!f.active) return f;
    return null;
  }
  function floater(x, y, text, color) {
    const f = freeFloater();
    if (!f) return;
    f.active = true;
    f.x = x;
    f.y = y;
    f.text = text;
    f.t = 1.4;
    f.color = color;
  }
  function builtCount() {
    let n = 0;
    for (const s of state.shops) if (s) n += 1;
    return n;
  }
  function distinctTypes() {
    const seen = new Set();
    for (const s of state.shops) if (s) seen.add(s.type);
    return seen.size;
  }
  function pickEvent() {
    state.event = EVENTS[Math.floor(random() * EVENTS.length)];
  }
  function spawnRate() {
    const built = builtCount();
    if (built === 0) return 0;
    const satFactor = 0.7 + (state.satisfaction / 100) * 0.6;
    // Pricy markets draw fewer strollers: foot traffic falls as the average price rises.
    let priceSum = 0;
    for (const s of state.shops) if (s) priceSum += BUILDINGS[s.type].price;
    const avgPrice = priceSum / built;
    const priceFactor = Math.max(0.5, Math.min(1.3, 1.4 - 0.03 * avgPrice));
    return 0.2 * (1 + 0.05 * built + 0.12 * distinctTypes())
      * state.event.mul * (1 + 0.3 * state.hawkers) * satFactor * priceFactor;
  }
  function chooseShop() {
    // Weighted by each type's demand, split by queue length: popular cheap stalls
    // draw the crowd, but a long queue sends shoppers to the next stall.
    let total = 0;
    const weights = [];
    for (let i = 0; i < state.shops.length; i += 1) {
      const shop = state.shops[i];
      if (!shop) {
        weights.push(0);
        continue;
      }
      const q = shop.queue.length + (shop.serving ? 1 : 0);
      const w = q >= 5 ? 0 : BUILDINGS[shop.type].demand / (q + 1);
      weights.push(w);
      total += w;
    }
    if (total <= 0) return -1;
    let roll = random() * total;
    for (let i = 0; i < weights.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) return i;
    }
    return state.shops.length - 1;
  }
  function spawnCustomer() {
    const c = freeCustomer();
    if (!c) return;
    const shopIndex = chooseShop();
    if (shopIndex < 0) return;
    const shop = state.shops[shopIndex];
    shop.queue.push(c);
    c.active = true;
    c.shop = shopIndex;
    c.state = 'queue';
    c.patience = PATIENCE + random() * 6;
    c.paid = 0;
    c.mood = 0;
    c.color = ['#e2574c', '#4fa8e0', '#7fb069', '#e77fb0', '#f2b705', '#7d3c98'][Math.floor(random() * 6)];
    c.hat = Math.floor(random() * 3);
    c.x = ENTRANCE.x + (random() - 0.5) * 60;
    c.y = ENTRANCE.y + (random() - 0.5) * 10;
    const spot = queueSpot(shopIndex, shop.queue.length - 1);
    c.tx = spot.x;
    c.ty = spot.y;
  }
  function moveToward(c, dt) {
    const dx = c.tx - c.x;
    const dy = c.ty - c.y;
    const dist = Math.hypot(dx, dy);
    const stepLen = CUSTOMER_SPEED * dt;
    if (dist <= stepLen) {
      c.x = c.tx;
      c.y = c.ty;
      return true;
    }
    c.x += (dx / dist) * stepLen;
    c.y += (dy / dist) * stepLen;
    return false;
  }

  function fortune() {
    let value = state.money;
    for (const shop of state.shops) if (shop) value += shop.invested;
    return value;
  }

  function reset() {    state.money = START_MONEY;
    state.day = 1;
    state.timeInDay = 0;
    state.phase = 'day';
    for (let i = 0; i < state.shops.length; i += 1) state.shops[i] = null;
    for (const c of customers) c.active = false;
    for (const f of floaters) f.active = false;
    state.clerks = 0;
    state.hawkers = 0;
    state.satisfaction = 75;
    state.served = 0;
    state.lost = 0;
    state.servedToday = 0;
    state.lostToday = 0;
    state.incomeToday = 0;
    state.incomeTotal = 0;
    state.costTotal = 0;
    state.bestDayProfit = -Infinity;
    state.bestDay = 1;
    state.spawnT = 1.2;
    state.report = null;
    state.finalReport = null;
    state.selectedSlot = -1;
    state.elapsed = 0;
    pickEvent();
  }

  function build(slot, type) {
    if (state.phase !== 'day') return false;
    if (slot < 0 || slot >= state.shops.length) return false;
    if (state.shops[slot]) return false;
    const def = BUILDINGS[type];
    if (!def || state.money < def.cost) return false;
    state.money -= def.cost;
    state.shops[slot] = {
      type, level: 1, queue: [], serving: null, serveT: 0, serveTotal: 1, invested: def.cost,
    };
    return true;
  }
  function upgrade(slot) {
    const shop = state.shops[slot];
    if (!shop || shop.level >= 3) return false;
    const cost = upgradeCost(shop);
    if (state.money < cost) return false;
    state.money -= cost;
    shop.invested += cost;
    shop.level += 1;
    return true;
  }
  function sell(slot) {
    const shop = state.shops[slot];
    if (!shop) return false;
    state.money += sellValue(shop);
    for (const c of shop.queue) {
      c.active = false;
    }
    if (shop.serving) shop.serving.active = false;
    state.shops[slot] = null;
    if (state.selectedSlot === slot) state.selectedSlot = -1;
    return true;
  }
  function hire(kind) {
    if (state.phase !== 'day') return false;
    const def = STAFF.find((s) => s.kind === kind);
    if (!def) return false;
    const have = kind === 'clerk' ? state.clerks : state.hawkers;
    if (have >= def.max || state.money < def.cost) return false;
    state.money -= def.cost;
    if (kind === 'clerk') state.clerks += 1;
    else state.hawkers += 1;
    return true;
  }

  function endDay() {
    let upkeep = RENT;
    for (const shop of state.shops) if (shop) upkeep += shopUpkeep(shop);
    const wages = state.clerks * STAFF[0].wage + state.hawkers * STAFF[1].wage;
    const costs = upkeep + wages;
    const profit = state.incomeToday - costs;
    state.money -= costs;
    state.incomeTotal += state.incomeToday;
    state.costTotal += costs;
    if (profit > state.bestDayProfit) {
      state.bestDayProfit = profit;
      state.bestDay = state.day;
    }
    const report = {
      day: state.day,
      income: state.incomeToday,
      upkeep,
      wages,
      costs,
      profit,
      served: state.servedToday,
      lost: state.lostToday,
      money: state.money,
      event: state.event.name,
    };
    if (state.day >= DAYS) {
      const totalProfit = state.incomeTotal - state.costTotal;
      // Fortune counts the shops as well as the cash: investing is never punished.
      const assets = fortune() - state.money;
      state.finalReport = {
        income: state.incomeTotal,
        costs: state.costTotal,
        profit: totalProfit,
        money: fortune(),
        cash: state.money,
        assets,
        served: state.served,
        lost: state.lost,
        bestDay: state.bestDay,
        bestDayProfit: state.bestDayProfit,
        shopsBuilt: builtCount(),
      };
      state.phase = 'final';
      state.report = report;
      return EVENT_DAY_END | EVENT_GAME_OVER;
    }
    state.report = report;
    state.phase = 'summary';
    return EVENT_DAY_END;
  }

  function nextDay() {
    if (state.phase !== 'summary') return;
    state.day += 1;
    state.timeInDay = 0;
    state.servedToday = 0;
    state.lostToday = 0;
    state.incomeToday = 0;
    state.spawnT = 0.8;
    state.report = null;
    state.phase = 'day';
    pickEvent();
  }

  function step(dt) {
    let events = 0;
    state.elapsed += dt;
    for (const f of floaters) {
      if (!f.active) continue;
      f.t -= dt;
      f.y -= 22 * dt;
      if (f.t <= 0) f.active = false;
    }
    if (state.phase !== 'day') return events;
    state.timeInDay += dt;
    if (state.timeInDay >= DAY_LENGTH) {
      for (const c of customers) c.active = false;
      for (const shop of state.shops) {
        if (!shop) continue;
        shop.queue.length = 0;
        shop.serving = null;
      }
      return endDay();
    }
    // Spawn customers.
    state.spawnT -= dt;
    if (state.spawnT <= 0) {
      const rate = spawnRate();
      if (rate > 0) {
        spawnCustomer();
        state.spawnT = 1 / rate;
      } else {
        state.spawnT = 0.5;
      }
    }
    // Serve and move customers.
    for (let i = 0; i < state.shops.length; i += 1) {
      const shop = state.shops[i];
      if (!shop) continue;
      if (!shop.serving && shop.queue.length > 0) {
        const first = shop.queue[0];
        if (first.state === 'queue' && Math.abs(first.x - queueSpot(i, 0).x) < 4 && Math.abs(first.y - queueSpot(i, 0).y) < 4) {
          shop.serving = first;
          shop.serveTotal = shopServeTime(shop, state.clerks);
          shop.serveT = shop.serveTotal;
          first.state = 'serve';
        }
      }
      if (shop.serving) {
        shop.serveT -= dt;
        if (shop.serveT <= 0) {
          const c = shop.serving;
          const price = shopPrice(shop);
          state.money += price;
          state.incomeToday += price;
          state.served += 1;
          state.servedToday += 1;
          state.satisfaction = Math.min(100, state.satisfaction + 0.4);
          c.paid = price;
          c.state = 'leave';
          c.tx = EXIT.x;
          c.ty = EXIT.y;
          shop.queue.shift();
          shop.serving = null;
          const r = slotRect(i);
          floater(r.x + r.w / 2, r.y + 30, `+$${price}`, '#2a7f6f');
          events |= EVENT_SALE;
        }
      }
    }
    for (const c of customers) {
      if (!c.active) continue;
      c.bob += dt * 6;
      if (c.state === 'queue') {
        const shop = state.shops[c.shop];
        if (!shop) {
          c.active = false;
          continue;
        }
        const qi = shop.queue.indexOf(c);
        if (qi < 0) {
          c.active = false;
          continue;
        }
        const spot = queueSpot(c.shop, qi);
        c.tx = spot.x;
        c.ty = spot.y;
        const arrived = moveToward(c, dt);
        if (arrived && qi > 0) {
          c.patience -= dt;
          if (c.patience <= 0) {
            shop.queue.splice(qi, 1);
            c.state = 'leave';
            c.mood = -1;
            c.tx = EXIT.x;
            c.ty = EXIT.y;
            state.lost += 1;
            state.lostToday += 1;
            state.satisfaction = Math.max(5, state.satisfaction - 2);
            events |= EVENT_ANGRY;
          }
        }
      } else if (c.state === 'serve') {
        // Stands at the counter while the shop serves them.
      } else if (c.state === 'leave') {
        if (moveToward(c, dt)) c.active = false;
      }
    }
    return events;
  }

  reset();
  return {
    state,
    reset,
    step,
    build,
    upgrade,
    sell,
    hire,
    endDay,
    nextDay,
    fortune,
    shopPrice,
    shopServeTime,
    builtCount,
    distinctTypes,
    spawnRate,
  };
}
