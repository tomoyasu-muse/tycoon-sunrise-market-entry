// Keyboard and pointer input. Clicks are queued with their logical (1280x720) coordinates
// and taken once by the loop, so a click between two frames is never lost or counted twice.
// Keys: Space/Enter confirm, P pause, N end day, M mute, 1-5 pick a building, Esc deselect.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;
export const ACTION_DESELECT = 16;

const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP']);
const END_DAY = new Set(['KeyN']);
const MUTE = new Set(['KeyM']);

export function createInput(canvas) {
  let actions = 0;
  let clicks = [];
  let hover = { x: -1, y: -1 };
  let digit = -1;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
    else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
    else if (END_DAY.has(event.code)) actions |= ACTION_END_DAY;
    else if (MUTE.has(event.code)) actions |= ACTION_MUTE;
    else if (event.code === 'Escape') actions |= ACTION_DESELECT;
    else if (event.code.startsWith('Digit')) {
      const n = Number(event.code.slice(5));
      if (n >= 1 && n <= 5) digit = n - 1;
      else return;
    } else return;
    event.preventDefault();
  });
  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toLogical(event));
  });
  canvas.addEventListener('pointermove', (event) => {
    hover = toLogical(event);
  });
  canvas.addEventListener('pointerleave', () => {
    hover = { x: -1, y: -1 };
  });

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeDigit() {
      const d = digit;
      digit = -1;
      return d;
    },
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
    hover() {
      return hover;
    },
  };
}
