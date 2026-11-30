"use client";

// Zero-asset procedural sound engine: minimalist dark-ambient drone + mechanical SFX (Web Audio API)
let audioCtx: AudioContext | null = null;
let enabled = false;

interface AmbientRig {
  master: GainNode;
  filter: BiquadFilterNode;
  osc1: OscillatorNode;
  osc2: OscillatorNode;
  sub: OscillatorNode;
  lfo: OscillatorNode;
}

let ambient: AmbientRig | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function startAmbientDrone() {
  const ctx = getCtx();
  if (!ctx || ambient) return;

  const now = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, now);
  master.gain.linearRampToValueAtTime(0.048, now + 1.8);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(240, now);
  filter.Q.setValueAtTime(3.2, now);

  // Dark minimalist harmonic triad in C# (C#2 = 69.3Hz, G#2 = 103.8Hz, C#1 sub = 34.65Hz)
  const osc1 = ctx.createOscillator();
  osc1.type = "sawtooth";
  osc1.frequency.setValueAtTime(69.3, now);

  const osc2 = ctx.createOscillator();
  osc2.type = "triangle";
  osc2.frequency.setValueAtTime(103.83, now);
  osc2.detune.setValueAtTime(-6, now);

  const sub = ctx.createOscillator();
  sub.type = "sine";
  sub.frequency.setValueAtTime(34.65, now);

  const osc1Gain = ctx.createGain();
  osc1Gain.gain.setValueAtTime(0.28, now);
  const osc2Gain = ctx.createGain();
  osc2Gain.gain.setValueAtTime(0.24, now);
  const subGain = ctx.createGain();
  subGain.gain.setValueAtTime(0.45, now);

  // Slow breathing LFO modulating the lowpass filter cutoff
  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(0.11, now);
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.setValueAtTime(95, now);

  lfo.connect(lfoDepth);
  lfoDepth.connect(filter.frequency);

  osc1.connect(osc1Gain);
  osc2.connect(osc2Gain);
  sub.connect(subGain);

  osc1Gain.connect(filter);
  osc2Gain.connect(filter);
  subGain.connect(filter);

  filter.connect(master);
  master.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  sub.start(now);
  lfo.start(now);

  ambient = { master, filter, osc1, osc2, sub, lfo };
}

function stopAmbientDrone() {
  if (!ambient || !audioCtx) return;
  const rig = ambient;
  ambient = null;

  const now = audioCtx.currentTime;
  rig.master.gain.cancelScheduledValues(now);
  rig.master.gain.setValueAtTime(Math.max(rig.master.gain.value, 0.0001), now);
  rig.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

  window.setTimeout(() => {
    try {
      rig.osc1.stop();
      rig.osc2.stop();
      rig.sub.stop();
      rig.lfo.stop();
      rig.master.disconnect();
    } catch {
      // Ignore already-stopped nodes
    }
  }, 720);
}

// Subtle real-time filter modulation driven by pointer position on the hero canvas
export function modulateAmbient(normalizedY: number, intensity: number) {
  if (!enabled || !ambient || !audioCtx) return;
  const targetFreq = 180 + Math.min(Math.max(normalizedY, 0), 1) * 340 * intensity;
  ambient.filter.frequency.setTargetAtTime(targetFreq, audioCtx.currentTime, 0.25);
}

export function setSoundEnabled(next: boolean) {
  enabled = next;
  if (next) {
    startAmbientDrone();
    playMetalClick();
  } else {
    stopAmbientDrone();
  }
}

export function isSoundEnabled(): boolean {
  return enabled;
}

// Crisp metallic latch / steel pin click
export function playMetalClick() {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  osc.type = "triangle";
  osc.frequency.setValueAtTime(1650, now);
  osc.frequency.exponentialRampToValueAtTime(320, now + 0.032);

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(2200, now);
  filter.Q.setValueAtTime(2.5, now);

  gain.gain.setValueAtTime(0.075, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.042);
}

// Deep sub-bass pulse for GPU morph & impulse
export function playImpulse() {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(125, now);
  osc.frequency.exponentialRampToValueAtTime(36, now + 0.28);

  gain.gain.setValueAtTime(0.13, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.34);
}

// Mechanical thermal-printer stepper burst for TD-PRESS
export function playThermalPrint() {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  for (let i = 0; i < 9; i++) {
    const t = now + i * 0.036;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(420 + (i % 3) * 90, t);

    gain.gain.setValueAtTime(0.032, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.028);
  }
}
