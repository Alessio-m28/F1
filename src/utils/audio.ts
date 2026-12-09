/**
 * Tiny procedural sound engine for the booster ceremony.
 *
 * No audio assets: the paper tear, the burst, the card flip and the rarity
 * chime are synthesised with the Web Audio API. Everything is wrapped in
 * guards so a blocked AudioContext or a browser without Web Audio simply
 * stays silent.
 */

const SOUND_KEY = 'f1l:booster-sound';
const VOLUME_KEY = 'f1l:booster-volume';

let soundOn = true;
let volume = 1;
if (typeof window !== 'undefined') {
  try {
    soundOn = window.localStorage.getItem(SOUND_KEY) !== '0';
    const saved = window.localStorage.getItem(VOLUME_KEY);
    if (saved !== null) {
      const parsed = Number(saved);
      if (Number.isFinite(parsed)) volume = Math.min(1, Math.max(0, parsed));
    }
  } catch {
    /* private mode: default on */
  }
}

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastTearAt = 0;

function audio(): AudioContext | null {
  if (!soundOn || typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      ctx = new Ctor();
    } catch {
      return null;
    }
  }
  if (!master) {
    master = ctx.createGain();
    master.gain.value = volume;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Every sound goes through one master gain so the volume slider reaches all of them. */
function out(c: AudioContext): AudioNode {
  return master ?? c.destination;
}

export function isBoosterSoundOn(): boolean {
  return soundOn;
}

export function getBoosterVolume(): number {
  return volume;
}

export function setBoosterVolume(value: number): void {
  volume = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 1));
  try {
    window.localStorage.setItem(VOLUME_KEY, String(volume));
  } catch {
    /* ignore */
  }
  if (master) master.gain.value = soundOn ? volume : 0;
}

export function setBoosterSoundOn(on: boolean): void {
  soundOn = on;
  try {
    window.localStorage.setItem(SOUND_KEY, on ? '1' : '0');
  } catch {
    /* ignore */
  }
  if (master) master.gain.value = on ? volume : 0;
  if (!on && ctx) void ctx.suspend();
  else if (on && ctx && ctx.state === 'suspended') void ctx.resume();
}

/** Call from a user gesture so the context can start on mobile browsers. */
export function ensureBoosterAudio(): void {
  audio();
}

function noise(c: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const length = Math.floor(c.sampleRate * 0.8);
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
  noiseBuffer = buffer;
  return buffer;
}

function noiseHit(
  c: AudioContext,
  duration: number,
  frequency: number,
  level: number,
  type: BiquadFilterType = 'bandpass',
  q = 0.7,
  delay = 0,
): void {
  const source = c.createBufferSource();
  source.buffer = noise(c);
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = frequency;
  filter.Q.value = q;
  const gain = c.createGain();
  const now = c.currentTime + delay;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(level, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  source.connect(filter).connect(gain).connect(out(c));
  source.start(now);
  source.stop(now + duration + 0.02);
}

/** Short fibre snap while the finger pulls the tear strip. */
export function playTearStart(): void {
  const c = audio();
  if (!c) return;
  const now = performance.now();
  if (now - lastTearAt < 230) return;
  lastTearAt = now;
  noiseHit(c, 0.16, 1900, 0.045, 'bandpass', 0.9);
}

/** One crackle of the strip, sharper as the pull gets closer to the seal. */
export function playTearTick(intensity: number): void {
  const c = audio();
  if (!c) return;
  const p = Math.min(1, Math.max(0, intensity));
  noiseHit(c, 0.05 + p * 0.05, 1500 + p * 2400, 0.018 + p * 0.03, 'bandpass', 1.1);
}

/** The seal snapping the moment the pull passes the threshold. */
export function playSealSnap(): void {
  const c = audio();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(880, now);
  osc.frequency.exponentialRampToValueAtTime(170, now + 0.085);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.06, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
  osc.connect(gain).connect(out(c));
  osc.start(now);
  osc.stop(now + 0.15);
  noiseHit(c, 0.13, 3400, 0.05, 'highpass', 0.8);
}

/** The long rip when the strip gives way. */
export function playRip(): void {
  const c = audio();
  if (!c) return;
  const source = c.createBufferSource();
  source.buffer = noise(c);
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(2600, c.currentTime);
  filter.frequency.exponentialRampToValueAtTime(480, c.currentTime + 0.42);
  const gain = c.createGain();
  const now = c.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.11, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.47);
  source.connect(filter).connect(gain).connect(out(c));
  source.start(now);
  source.stop(now + 0.5);
}

/** The wrapper popping open the moment the strip gives way. */
export function playPop(): void {
  const c = audio();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(96, now + 0.17);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.075, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
  osc.connect(gain).connect(out(c));
  osc.start(now);
  osc.stop(now + 0.24);
  noiseHit(c, 0.22, 1200, 0.05, 'lowpass', 1);
}

/**
 * One card flicked out of the pack: a short air swoosh followed by the paper
 * tick of the card landing on the table. `index` shifts the pitch slightly so
 * a fast deal does not sound like the same sample five times in a row.
 */
export function playDeal(index = 0): void {
  const c = audio();
  if (!c) return;
  const now = c.currentTime;
  const source = c.createBufferSource();
  source.buffer = noise(c);
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.9;
  const top = 1500 + (index % 5) * 190;
  filter.frequency.setValueAtTime(top, now);
  filter.frequency.exponentialRampToValueAtTime(top * 0.42, now + 0.16);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.055, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
  source.connect(filter).connect(gain).connect(out(c));
  source.start(now);
  source.stop(now + 0.2);
  noiseHit(c, 0.07, 2700, 0.02, 'highpass', 0.7, 0.3);
}

/** Card leaving the pack and turning over. */
export function playFlip(): void {
  const c = audio();
  if (!c) return;
  noiseHit(c, 0.14, 2800, 0.03, 'highpass', 0.6);
  const now = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(440, now);
  osc.frequency.exponentialRampToValueAtTime(190, now + 0.085);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.045, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
  osc.connect(gain).connect(out(c));
  osc.start(now);
  osc.stop(now + 0.13);
}

/**
 * Rising tension while a face-down card charges before it turns over.
 * It climbs a little longer and brighter for the rarer pulls, so a big card
 * makes the player wait for it.
 */
export function playCharge(order: number): void {
  const c = audio();
  if (!c) return;
  const climb = 0.22 + Math.max(0, order) * 0.045;
  const now = c.currentTime;
  const source = c.createBufferSource();
  source.buffer = noise(c);
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.4;
  filter.frequency.setValueAtTime(320, now);
  filter.frequency.exponentialRampToValueAtTime(2600 + order * 320, now + climb);
  const gain = c.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.05, now + climb * 0.75);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + climb + 0.04);
  source.connect(filter).connect(gain).connect(out(c));
  source.start(now);
  source.stop(now + climb + 0.06);

  const osc = c.createOscillator();
  const oscGain = c.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, now);
  osc.frequency.exponentialRampToValueAtTime(360 + order * 70, now + climb);
  oscGain.gain.setValueAtTime(0.0001, now);
  oscGain.gain.exponentialRampToValueAtTime(0.02, now + climb * 0.8);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now + climb + 0.03);
  osc.connect(oscGain).connect(out(c));
  osc.start(now);
  osc.stop(now + climb + 0.05);
}

/** Bright coin tick when the estimated value lands on a revealed card. */
export function playCoin(order: number): void {
  const c = audio();
  if (!c) return;
  const base = 1046.5 * (1 + Math.max(0, order) * 0.06);
  [1, 1.5].forEach((ratio, i) => {
    const at = c.currentTime + i * 0.07;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'triangle';
    osc.frequency.value = base * ratio;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.028, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    osc.connect(gain).connect(out(c));
    osc.start(at);
    osc.stop(at + 0.32);
  });
}

/** Signature layer for legendary and above: warmth for gold, tension for mythic. */
export function playRaritySignature(order: number): void {
  const c = audio();
  if (!c || order < 4) return;
  const now = c.currentTime;
  const mythic = order >= 5;
  const root = mythic ? 55 : 65.41;

  // Low body that gives the pull weight without rattling phone speakers.
  const body = c.createOscillator();
  const bodyGain = c.createGain();
  body.type = mythic ? 'sawtooth' : 'sine';
  body.frequency.setValueAtTime(mythic ? 110 : 130.81, now);
  body.frequency.exponentialRampToValueAtTime(root, now + 0.9);
  bodyGain.gain.setValueAtTime(0.0001, now);
  bodyGain.gain.exponentialRampToValueAtTime(mythic ? 0.10 : 0.065, now + 0.05);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.6);
  body.connect(bodyGain).connect(out(c));
  body.start(now);
  body.stop(now + 1.65);

  // A rising fifth, then an octave for the rarest tier.
  const notes = mythic ? [220, 277.18, 329.63, 440, 659.25] : [261.63, 329.63, 392, 523.25];
  notes.forEach((frequency, i) => {
    const at = now + 0.08 + i * 0.085;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = i === notes.length - 1 ? 'triangle' : 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.04, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.15);
    osc.connect(gain).connect(out(c));
    osc.start(at);
    osc.stop(at + 1.2);
  });

  if (mythic) {
    // Controlled sub impact; no harsh transient, so it stays pleasant on repeat.
    const sub = c.createOscillator();
    const subGain = c.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(72, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.6);
    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.75);
    sub.connect(subGain).connect(out(c));
    sub.start(now);
    sub.stop(now + 0.8);
    noiseHit(c, 0.65, 5200, 0.018, 'highpass', 0.5);
  } else {
    noiseHit(c, 0.5, 6800, 0.012, 'highpass', 0.6);
  }
}

/** Soft arpeggio, longer for the rarest pulls (rarity order 0..6). */
export function playReveal(order: number): void {
  const c = audio();
  if (!c) return;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568];
  const count = Math.min(notes.length, 2 + Math.floor(Math.max(0, order) / 2));
  const start = c.currentTime;
  for (let i = 0; i < count; i += 1) {
    const at = start + i * 0.075;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.value = notes[i];
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.05, at + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.52);
    osc.connect(gain).connect(out(c));
    osc.start(at);
    osc.stop(at + 0.56);
  }
}
