// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between five screens: title, play, paused, overnight summary and
// the final profit screen.
//
// ?seed=N fixes the market's random events. ?shot=start|play|staff|profit (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, BUILDINGS, PLOT, STAFF, STEP, slotRect } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_ANGRY, EVENT_BUILD, EVENT_DAY_END, EVENT_GAME_OVER, EVENT_HIRE, EVENT_SALE } from './world.js';
import {
  ACTION_CONFIRM, ACTION_DESELECT, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, createInput,
} from './input.js';
import { createAudio } from './audio.js';
import {
  SCREEN_FINAL, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE,
  buildCardRect, continueRect, createRenderer, endDayRect, inRect, sellRect, staffCardRect, upgradeRect,
} from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}
function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best fortune then lasts this visit only.
  }
}

function runShot(name) {
  const staged = stageShot(name, world);
  const ui = { selectedBuild: staged.ui.selectedBuild, selectedSlot: staged.ui.selectedSlot, hover: { x: -1, y: -1 }, muted: false, best: staged.best };
  let painted = 0;
  function paint() {
    renderer.draw(world.state, staged.screen, ui);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let selectedBuild = -1;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    selectedBuild = -1;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Day 1 of 30. $${world.state.money} to spend. Build your first shop.`);
  }

  function endGame() {
    screen = SCREEN_FINAL;
    const fortune = world.fortune();
    if (fortune > best) {
      best = fortune;
      saveBest(best);
    }
    audio.fanfare();
    announce(`30 days done. Final fortune $${fortune}.`);
  }

  function handleEvents(events) {
    if (events & EVENT_SALE) audio.coin();
    if (events & EVENT_ANGRY) audio.angry();
    if (events & EVENT_BUILD) audio.build();
    if (events & EVENT_HIRE) audio.build();
    if (events & EVENT_DAY_END) {
      audio.dayEnd();
      screen = world.state.phase === 'final' ? SCREEN_FINAL : SCREEN_SUMMARY;
      if (events & EVENT_GAME_OVER) endGame();
      else announce(`Day ${world.state.report.day} over. Profit $${world.state.report.profit}.`);
    }
  }

  function clickAt(x, y) {
    audio.unlock();
    if (screen === SCREEN_TITLE) {
      startGame();
      return;
    }
    if (screen === SCREEN_FINAL) {
      startGame();
      return;
    }
    if (screen === SCREEN_SUMMARY) {
      if (inRect(continueRect(), x, y)) {
        world.nextDay();
        screen = SCREEN_PLAY;
        announce(`Day ${world.state.day}. ${world.state.event.name}.`);
      }
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    // Playing: the End Day button.
    if (inRect(endDayRect(), x, y)) {
      handleEvents(world.endDay());
      return;
    }
    // Build cards.
    for (let i = 0; i < BUILDINGS.length; i += 1) {
      if (inRect(buildCardRect(i), x, y)) {
        selectedBuild = selectedBuild === i ? -1 : i;
        world.state.selectedSlot = -1;
        audio.click();
        return;
      }
    }
    // Staff cards.
    for (let i = 0; i < STAFF.length; i += 1) {
      if (inRect(staffCardRect(i), x, y)) {
        if (world.hire(STAFF[i].kind)) {
          audio.build();
          announce(`${STAFF[i].name} hired.`);
        } else audio.error();
        return;
      }
    }
    // Upgrade / sell buttons for the selected shop.
    const sel = world.state.selectedSlot;
    if (sel >= 0 && world.state.shops[sel]) {
      if (world.state.shops[sel].level < 3 && inRect(upgradeRect(), x, y)) {
        if (world.upgrade(sel)) audio.build();
        else audio.error();
        return;
      }
      if (inRect(sellRect(), x, y)) {
        world.sell(sel);
        audio.click();
        return;
      }
    }
    // Plot slots.
    for (let i = 0; i < PLOT.cols * PLOT.rows; i += 1) {
      if (!inRect(slotRect(i), x, y)) continue;
      if (world.state.shops[i]) {
        world.state.selectedSlot = i;
        selectedBuild = -1;
        audio.click();
      } else if (selectedBuild >= 0) {
        if (world.build(i, selectedBuild)) {
          handleEvents(EVENT_BUILD);
          announce(`${BUILDINGS[selectedBuild].name} built.`);
        } else audio.error();
      } else {
        world.state.selectedSlot = -1;
        selectedBuild = 0;
        audio.click();
      }
      return;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const digit = input.takeDigit();
    if (digit >= 0 && screen === SCREEN_PLAY) {
      selectedBuild = digit;
      world.state.selectedSlot = -1;
    }
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_DESELECT) {
      selectedBuild = -1;
      world.state.selectedSlot = -1;
    }
    if (actions & ACTION_CONFIRM) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_FINAL) startGame();
      else if (screen === SCREEN_SUMMARY) {
        world.nextDay();
        screen = SCREEN_PLAY;
      } else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) {
      handleEvents(world.endDay());
    }
    for (const click of input.takeClicks()) clickAt(click.x, click.y);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        handleEvents(world.step(STEP));
        accumulator -= STEP;
        if (screen !== SCREEN_PLAY) break;
      }
    } else {
      accumulator = 0;
    }
    const ui = {
      selectedBuild,
      selectedSlot: world.state.selectedSlot,
      hover: input.hover(),
      muted: audio.muted,
      best,
    };
    renderer.draw(world.state, screen, ui);
  }

  // Leaving the tab pauses a running game rather than letting the day run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunrise Market Tycoon. Press Space or click to open your market.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
