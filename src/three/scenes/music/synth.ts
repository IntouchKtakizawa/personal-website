// Tiny WebAudio synth for the studio scene. The AudioContext is created
// lazily, only inside a click handler (a user gesture), and only when the
// visitor has turned sound on. Nothing here ever plays on its own.

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let out: GainNode | null = null;

function audio() {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    out = ctx.createGain();
    out.gain.value = 0.5;
    out.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function noiseBuffer(c: AudioContext) {
  if (!noise) {
    noise = c.createBuffer(1, Math.floor(c.sampleRate * 0.5), c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function env(c: AudioContext, peak: number, attack: number, decay: number) {
  const g = c.createGain();
  const t = c.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  g.connect(out!);
  return g;
}

function tone(c: AudioContext, type: OscillatorType, from: number, to: number, peak: number, decay: number, dest?: AudioNode) {
  const o = c.createOscillator();
  o.type = type;
  const t = c.currentTime;
  o.frequency.setValueAtTime(from, t);
  if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + decay * 0.8);
  o.connect(dest ?? env(c, peak, 0.004, decay));
  o.start(t);
  o.stop(t + decay + 0.05);
}

function burst(c: AudioContext, filter: BiquadFilterType, freq: number, peak: number, decay: number) {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  const f = c.createBiquadFilter();
  f.type = filter;
  f.frequency.value = freq;
  src.connect(f);
  f.connect(env(c, peak, 0.002, decay));
  const t = c.currentTime;
  src.start(t);
  src.stop(t + decay + 0.05);
}

export type DrumPart = "kick" | "snare" | "hat" | "tom";

export function playDrum(part: DrumPart) {
  const c = audio();
  if (!c) return;
  switch (part) {
    case "kick":
      tone(c, "sine", 150, 42, 0.9, 0.42);
      break;
    case "snare":
      burst(c, "bandpass", 1800, 0.5, 0.18);
      tone(c, "triangle", 220, 170, 0.25, 0.1);
      break;
    case "hat":
      burst(c, "highpass", 7000, 0.28, 0.07);
      break;
    case "tom":
      tone(c, "sine", 190, 105, 0.6, 0.32);
      break;
  }
}

// Minor pentatonic across two octaves, from A2.
const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29, 31, 34, 36];

export function playPad(index: number) {
  const c = audio();
  if (!c) return;
  const f = 110 * Math.pow(2, SCALE[index % SCALE.length] / 12);
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 2200;
  lp.Q.value = 2;
  lp.connect(env(c, 0.32, 0.008, 0.5));
  tone(c, "sawtooth", f, f, 0, 0.5, lp);
  tone(c, "triangle", f * 2, f * 2, 0.12, 0.35);
}

/** Pause the context when sound is turned off; release it when the scene unmounts. */
export function suspendAudio() {
  if (ctx && ctx.state === "running") void ctx.suspend();
}

export function closeAudio() {
  if (ctx) void ctx.close();
  ctx = null;
  out = null;
  noise = null;
}
