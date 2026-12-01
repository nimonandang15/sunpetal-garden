// audio.js — tiny synthesised sounds and a gentle music loop, WebAudio only.
// No audio files, no network: every note is an oscillator.

let ctx = null;
let muted = false;
let musicTimer = null;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  plant() { tone(520, 0.09, 'triangle', 0.14); tone(780, 0.12, 'triangle', 0.1, 0.06); },
  water() { tone(300, 0.18, 'sine', 0.1); tone(240, 0.22, 'sine', 0.08, 0.08); },
  harvest() { tone(660, 0.08, 'triangle', 0.14); tone(880, 0.1, 'triangle', 0.14, 0.07); tone(1320, 0.14, 'triangle', 0.1, 0.14); },
  coin() { tone(988, 0.09, 'square', 0.06); tone(1319, 0.16, 'square', 0.06, 0.08); },
  error() { tone(160, 0.16, 'sawtooth', 0.07); },
  weed() { tone(220, 0.1, 'triangle', 0.1); tone(180, 0.12, 'triangle', 0.08, 0.05); },
  day() { tone(392, 0.12, 'triangle', 0.1); tone(523, 0.12, 'triangle', 0.1, 0.1); tone(659, 0.2, 'triangle', 0.1, 0.2); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.12)); },
};

// A soft pentatonic loop, one quiet phrase every few seconds.
const PHRASE = [523.25, 587.33, 659.25, 783.99, 880, 783.99, 659.25, 587.33];
export function startMusic() {
  if (musicTimer) return;
  let step = 0;
  musicTimer = setInterval(() => {
    if (muted) return;
    const f = PHRASE[step % PHRASE.length];
    tone(f, 0.5, 'sine', 0.035);
    if (step % 4 === 2) tone(f / 2, 0.7, 'sine', 0.025);
    step += 1;
  }, 420);
}
