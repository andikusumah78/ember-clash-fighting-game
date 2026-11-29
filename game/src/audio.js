// Ember Clash — all sound is synthesized with WebAudio, no audio files.
// Short oscillator and filtered-noise bursts keep every effect tiny and offline.

let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function unlockAudio() {
  audio();
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopMusic();
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ac.currentTime + dur);
  gain.gain.setValueAtTime(vol, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noise(dur, vol, cutoff) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start();
}

export const sfx = {
  jab() { noise(0.09, 0.5, 2400); tone(190, 0.08, 'sine', 0.5, 70); },
  kick() { noise(0.14, 0.6, 1400); tone(130, 0.14, 'sine', 0.6, 45); },
  block() { tone(620, 0.07, 'square', 0.22, 480); noise(0.05, 0.2, 5000); },
  whiff() { noise(0.07, 0.18, 1800); },
  fire() { tone(520, 0.3, 'sawtooth', 0.22, 110); noise(0.22, 0.2, 3200); },
  jump() { tone(280, 0.12, 'sine', 0.18, 520); },
  land() { noise(0.06, 0.25, 700); },
  bell() { tone(880, 0.5, 'triangle', 0.4); tone(1320, 0.4, 'triangle', 0.2); },
  ko() { tone(392, 0.7, 'sawtooth', 0.3, 98); tone(196, 0.9, 'sine', 0.4, 49); },
  select() { tone(660, 0.08, 'square', 0.2); tone(990, 0.1, 'square', 0.2); },
};

// A quiet eight-step bass pulse under the fight. It starts on the first
// user gesture (the browser's autoplay rule) and stops when muted.
const BASS = [55, 0, 65.4, 0, 49, 0, 58.3, 73.4];
export function startMusic() {
  if (muted || musicTimer || !audio()) return;
  musicTimer = setInterval(() => {
    const note = BASS[musicStep % BASS.length];
    musicStep++;
    if (note) tone(note, 0.22, 'triangle', 0.12);
  }, 240);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
