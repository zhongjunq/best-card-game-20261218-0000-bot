// audio.js — tiny synthesized sound effects with WebAudio.
// No audio files: every blip is an oscillator with a quick envelope.
// Press M (or the speaker button) to mute.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, length, type = 'sine', volume = 0.12) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(volume, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.02);
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export const sfx = {
  select() { tone(660, 0, 0.08, 'triangle', 0.08); },
  play() { tone(392, 0, 0.12, 'triangle', 0.14); tone(587, 0.06, 0.14, 'triangle', 0.12); },
  denied() { tone(160, 0, 0.16, 'square', 0.06); },
  clash() {
    tone(98, 0, 0.3, 'sawtooth', 0.1);
    tone(147, 0.05, 0.25, 'square', 0.07);
    tone(880, 0.1, 0.18, 'triangle', 0.08);
  },
  hurt() { tone(220, 0, 0.22, 'sawtooth', 0.09); tone(174, 0.1, 0.28, 'sawtooth', 0.09); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.35, 'triangle', 0.14)); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.4, 'sine', 0.13)); },
  deal() { tone(440 + Math.random() * 120, 0, 0.05, 'triangle', 0.05); },
};
