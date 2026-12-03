// The screenshot scenes behind ?shot=start|play|staff|profit. Each one plays the real
// rules forward from a fresh world, steered by a simple autopilot (build the next shop
// type when it can afford it, hire staff when flush, end the day when the sun sets), so
// every frame is what a real game looks like and the same seed always gives the same frame.
import { BUILDINGS, DAY_LENGTH, STEP } from './config.js';
import { SCREEN_FINAL, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

function autopilot(world) {
  const s = world.state;
  // Build in rotation across the plot while affordable.
  for (let slot = 0; slot < s.shops.length; slot += 1) {
    if (s.shops[slot]) continue;
    const built = world.builtCount();
    const type = built % BUILDINGS.length;
    if (world.build(slot, type)) return;
  }
  // Hire staff when the till is flush.
  if (s.money > 500 && s.clerks < 2) world.hire('clerk');
  if (s.money > 700 && s.hawkers < 1) world.hire('hawker');
  // Upgrade the first shop when rich.
  if (s.money > 900) {
    for (let slot = 0; slot < s.shops.length; slot += 1) {
      if (s.shops[slot] && s.shops[slot].level < 3 && world.upgrade(slot)) return;
    }
  }
}

function playFor(world, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.phase === 'summary') world.nextDay();
    if (world.state.phase === 'final') break;
    autopilot(world);
    world.step(STEP);
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it, the best score
 * to show, and the UI (selected build card / selected slot) the shot should highlight.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    playFor(world, 20);
    world.state.day = 6;
    return { screen: SCREEN_PLAY, best: 1240, ui: { selectedBuild: 1, selectedSlot: -1 } };
  }
  if (name === 'staff') {
    playFor(world, 480);
    world.state.day = 14;
    // Pick the busiest built shop so the info strip shows its upgrade/sell buttons.
    for (let i = 0; i < world.state.shops.length; i += 1) {
      if (world.state.shops[i] && world.state.shops[i].queue.length > 0) {
        world.state.selectedSlot = i;
        break;
      }
    }
    return { screen: SCREEN_PLAY, best: 2310, ui: { selectedBuild: -1, selectedSlot: world.state.selectedSlot } };
  }
  if (name === 'profit') {
    // Play a whole 30-day game with the autopilot, as a real player would.
    for (let guard = 0; guard < 200000 && world.state.phase !== 'final'; guard += 1) {
      if (world.state.phase === 'summary') world.nextDay();
      autopilot(world);
      world.step(STEP);
    }
    return { screen: SCREEN_FINAL, best: Math.max(0, world.fortune()), ui: { selectedBuild: -1, selectedSlot: -1 } };
  }
  // Default: the title screen over a lively demo market.
  playFor(world, 12);
  world.state.day = 1;
  world.state.money = 650;
  return { screen: SCREEN_TITLE, best: 0, ui: { selectedBuild: -1, selectedSlot: -1 } };
}
