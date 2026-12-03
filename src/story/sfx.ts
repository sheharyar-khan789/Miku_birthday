/**
 * Tiny synthesized sound effects + haptics. No audio files needed.
 * The AudioContext is created lazily on the first user gesture (autoplay rules).
 */
let ctx: AudioContext | null = null;

function ac(): AudioContext | null {
  try {
    if (!ctx) {
      const AC: typeof AudioContext =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function haptic(pattern: number | number[] = 12) {
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* not supported (iOS) */
  }
}

/** Balloon pop: short filtered noise burst + falling pitch. */
export function sfxPop() {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const len = Math.floor(c.sampleRate * 0.12);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  const n = c.createBufferSource();
  n.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 1400;
  f.Q.value = 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(0.55, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
  n.connect(f).connect(g).connect(c.destination);
  n.start(t);

  const o = c.createOscillator();
  const og = c.createGain();
  o.frequency.setValueAtTime(520, t);
  o.frequency.exponentialRampToValueAtTime(90, t + 0.09);
  og.gain.setValueAtTime(0.25, t);
  og.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
  o.connect(og).connect(c.destination);
  o.start(t);
  o.stop(t + 0.12);
}

/** Soft bell chime. `step` raises the pitch along a pentatonic scale. */
export function sfxChime(step = 0, vol = 0.18) {
  const c = ac();
  if (!c) return;
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
  const freq = 659.25 * Math.pow(2, scale[step % scale.length] / 12);
  const t = c.currentTime;
  [1, 2.01, 3.0].forEach((m, k) => {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.value = freq * m;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol / (k + 1.5), t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, t + 1.4 / (k + 1));
    o.connect(g).connect(c.destination);
    o.start(t);
    o.stop(t + 1.5);
  });
}

/** Little "ta-da" arpeggio for completions. */
export function sfxTada() {
  [0, 2, 4, 5].forEach((s, i) => window.setTimeout(() => sfxChime(s + 2, 0.16), i * 110));
}

/** Crunchy crack for the fortune cookie. */
export function sfxCrack() {
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  for (let k = 0; k < 3; k++) {
    const len = Math.floor(c.sampleRate * 0.05);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const n = c.createBufferSource();
    n.buffer = buf;
    const f = c.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 2200;
    const g = c.createGain();
    g.gain.value = 0.35;
    n.connect(f).connect(g).connect(c.destination);
    n.start(t + k * 0.045);
  }
}
