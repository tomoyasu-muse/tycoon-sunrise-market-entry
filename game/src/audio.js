// Synthesised sound effects only: a tiny WebAudio helper, no audio files, no network.
// The context is created on the first user gesture; in screenshot mode nothing plays.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime + when;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    unlock() { ensure(); },
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    click() { tone(660, 0.07, 'triangle', 0.12); },
    coin() { tone(988, 0.09, 'sine', 0.16); tone(1319, 0.14, 'sine', 0.14, 0.07); },
    build() { tone(392, 0.1, 'triangle', 0.18); tone(523, 0.1, 'triangle', 0.18, 0.09); tone(659, 0.16, 'triangle', 0.18, 0.18); },
    error() { tone(180, 0.16, 'square', 0.08); },
    angry() { tone(220, 0.18, 'sawtooth', 0.06); tone(165, 0.22, 'sawtooth', 0.06, 0.1); },
    dayEnd() { tone(523, 0.12, 'triangle', 0.16); tone(659, 0.12, 'triangle', 0.16, 0.11); tone(784, 0.22, 'triangle', 0.16, 0.22); },
    fanfare() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.13));
    },
  };
}
