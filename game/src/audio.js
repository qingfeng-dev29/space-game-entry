// Kestrel Drift — every sound is an oscillator told what to do: no audio
// files, nothing fetched. The context wakes on the first key or click, as
// browsers require, and stays quiet until then.

let ctx = null;
let thrustNodes = null;

function ensureContext() {
  if (ctx === null) {
    const AudioCtor = window.AudioContext ?? window.webkitAudioContext;
    if (AudioCtor === undefined) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** One soft tone with an envelope; the building block of every sound here. */
function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
  const audio = ensureContext();
  if (audio === null) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

export const sound = {
  wake: () => { ensureContext(); },
  scan: () => { tone(880, 320, 0.5, 'sine', 0.16); tone(1320, 480, 0.5, 'sine', 0.07, 0.05); },
  surveyed: () => { tone(520, 780, 0.16, 'triangle', 0.18); tone(780, 1040, 0.22, 'triangle', 0.16, 0.12); },
  relic: () => {
    tone(392, 392, 0.14, 'triangle', 0.2);
    tone(523, 523, 0.14, 'triangle', 0.2, 0.13);
    tone(659, 659, 0.14, 'triangle', 0.2, 0.26);
    tone(784, 1180, 0.4, 'triangle', 0.22, 0.39);
  },
  scoop: () => { tone(180, 340, 0.18, 'sawtooth', 0.05); },
  warn: () => { tone(220, 196, 0.16, 'square', 0.08); tone(220, 196, 0.16, 'square', 0.08, 0.2); },
  thud: () => { tone(120, 55, 0.18, 'sine', 0.25); },
  stranded: () => { tone(440, 110, 1.1, 'sine', 0.18); },
  /** The main drive's voice: a low saw under a lowpass, gain following the burn. */
  setThrust: (on) => {
    const audio = ensureContext();
    if (audio === null) return;
    if (on && thrustNodes === null) {
      const osc = audio.createOscillator();
      const filter = audio.createBiquadFilter();
      const gain = audio.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 62;
      filter.type = 'lowpass';
      filter.frequency.value = 320;
      gain.gain.value = 0.0;
      gain.gain.linearRampToValueAtTime(0.055, audio.currentTime + 0.08);
      osc.connect(filter).connect(gain).connect(audio.destination);
      osc.start();
      thrustNodes = { osc, gain };
    } else if (!on && thrustNodes !== null) {
      const { osc, gain } = thrustNodes;
      gain.gain.linearRampToValueAtTime(0, audio.currentTime + 0.09);
      osc.stop(audio.currentTime + 0.12);
      thrustNodes = null;
    }
  },
};
