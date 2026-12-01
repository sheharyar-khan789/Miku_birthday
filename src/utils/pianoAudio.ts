import { MEDIA_ASSETS } from '../config/assets';
import { getAssetsManifest } from './assetsManifest';

export interface AudioStateSnapshot {
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
}

/**
 * Cinematic Soft Piano Background Music Controller
 *
 * - Checks assets-manifest.json for /assets/audio/background-piano.mp3.
 * - Falls back gracefully to a lush, warm Web Audio API felt-piano chord progression
 *   if the MP3 is not yet supplied (zero copyrighted files, zero 404 console errors).
 * - Supports volume control, mute toggle, and smooth volume ramping.
 */
class PianoAudioController {
  private htmlAudio: HTMLAudioElement | null = null;
  private mp3Available: boolean | null = null;
  private mp3CheckPromise: Promise<boolean> | null = null;

  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private noteIndex = 0;

  private isPlayingState = false;
  private volumeState = 0.65;
  private isMutedState = false;
  private ducked = false;
  private duckTimer: number | null = null;
  private celebrationTimers: number[] = [];
  private listeners = new Set<(snapshot: AudioStateSnapshot) => void>();

  // Gentle felt-piano arpeggio frequencies (Cmaj9 -> Fmaj9 -> Am9 -> G6)
  private readonly sequence: number[] = [
    261.63, 329.63, 392.0, 493.88, 587.33, 493.88, 392.0, 329.63,
    174.61, 261.63, 329.63, 440.0, 523.25, 440.0, 329.63, 261.63,
    220.0, 261.63, 329.63, 493.88, 523.25, 493.88, 329.63, 261.63,
    196.0, 293.66, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66,
  ];

  private getSnapshot(): AudioStateSnapshot {
    return {
      isPlaying: this.isPlayingState,
      volume: this.volumeState,
      isMuted: this.isMutedState,
    };
  }

  public subscribe(listener: (snapshot: AudioStateSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    const snap = this.getSnapshot();
    this.listeners.forEach((cb) => cb(snap));
  }

  public isPlaying(): boolean {
    return this.isPlayingState;
  }

  private getEffectiveGain(): number {
    if (this.isMutedState) return 0;
    return Math.max(0, Math.min(1, this.volumeState));
  }

  private applyGain() {
    const eff = this.getEffectiveGain();
    const duckFactor = this.ducked ? 0.25 : 1.0;
    if (this.htmlAudio) {
      this.htmlAudio.volume = eff * 0.55 * duckFactor;
      this.htmlAudio.muted = this.isMutedState;
    }
    if (this.audioCtx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(this.audioCtx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(
        this.isPlayingState ? eff * 0.52 * duckFactor : 0.0001,
        this.audioCtx.currentTime + 0.18
      );
    }
  }

  public setVolume(nextVol: number): void {
    this.volumeState = Math.max(0, Math.min(1, nextVol));
    if (this.volumeState > 0 && this.isMutedState) {
      this.isMutedState = false;
    }
    this.applyGain();
    this.notify();
  }

  public setMuted(muted: boolean): void {
    this.isMutedState = muted;
    this.applyGain();
    this.notify();
  }

  public toggleMute(): void {
    this.setMuted(!this.isMutedState);
  }

  private async checkMp3Availability(): Promise<boolean> {
    if (this.mp3Available !== null) return this.mp3Available;
    if (this.mp3CheckPromise) return this.mp3CheckPromise;

    this.mp3CheckPromise = (async () => {
      const manifest = await getAssetsManifest();
      this.mp3Available = manifest.backgroundPiano;
      return manifest.backgroundPiano;
    })();

    return this.mp3CheckPromise;
  }

  private playSynthNote(freq: number) {
    if (!this.audioCtx || !this.masterGain || !this.isPlayingState) return;
    const now = this.audioCtx.currentTime;

    const osc = this.audioCtx.createOscillator();
    const harmonic = this.audioCtx.createOscillator();
    const filter = this.audioCtx.createBiquadFilter();
    const env = this.audioCtx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    harmonic.type = 'triangle';
    harmonic.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1150, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + 2.4);

    const harmonicGain = this.audioCtx.createGain();
    harmonicGain.gain.setValueAtTime(0.08, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.12, now + 0.045);
    env.gain.exponentialRampToValueAtTime(0.0008, now + 2.8);

    osc.connect(filter);
    harmonic.connect(harmonicGain);
    harmonicGain.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);

    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 2.9);
    harmonic.stop(now + 2.9);
  }

  private startSynthLoop() {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    if (!this.audioCtx) {
      this.audioCtx = new AudioContextClass();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.audioCtx.destination);
    }

    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }

    this.applyGain();

    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
    }

    this.playSynthNote(this.sequence[this.noteIndex % this.sequence.length]);
    this.noteIndex++;

    this.loopTimer = window.setInterval(() => {
      if (!this.isPlayingState) return;
      this.playSynthNote(this.sequence[this.noteIndex % this.sequence.length]);
      this.noteIndex++;
    }, 820);
  }

  public async play(): Promise<void> {
    if (this.isPlayingState) return;
    this.isPlayingState = true;
    this.notify();

    const hasMp3 = await this.checkMp3Availability();
    if (!this.isPlayingState) return;

    if (hasMp3) {
      if (!this.htmlAudio) {
        this.htmlAudio = new Audio(MEDIA_ASSETS.backgroundPianoUrl);
        this.htmlAudio.loop = true;
      }
      this.applyGain();
      try {
        await this.htmlAudio.play();
        return;
      } catch {
        // Fallback to synth if audio element play fails
      }
    }

    this.startSynthLoop();
  }

  public pause(): void {
    if (!this.isPlayingState) return;
    this.isPlayingState = false;
    this.notify();

    if (this.htmlAudio) {
      this.htmlAudio.pause();
    }
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    if (this.audioCtx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(this.audioCtx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, this.audioCtx.currentTime + 0.25);
    }
  }

  private ensureContext(): AudioContext | null {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!this.audioCtx) {
      this.audioCtx = new AudioContextClass();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.audioCtx.destination);
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  public playCandleBlowSound(): void {
    if (this.isMutedState) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const duration = 0.48;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.6;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + duration);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    const vol = Math.max(0.08, this.getEffectiveGain() * 0.24);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  public stopCelebrationSong(): void {
    this.celebrationTimers.forEach((id) => window.clearTimeout(id));
    this.celebrationTimers = [];
    if (this.duckTimer !== null) {
      window.clearTimeout(this.duckTimer);
      this.duckTimer = null;
    }
    if (this.ducked) {
      this.ducked = false;
      this.applyGain();
    }
  }

  public playHappyBirthdaySong(): void {
    if (this.isMutedState) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopCelebrationSong();
    this.ducked = true;
    this.applyGain();

    const vol = Math.max(0.18, this.getEffectiveGain() * 0.42);

    // Classic "Happy Birthday to You" in C major (freq Hz, offset ms, duration sec, optional harmony Hz)
    const melody: Array<[number, number, number, number?]> = [
      // Happy Birth-day to you
      [392.0, 0, 0.34, 261.63],
      [392.0, 290, 0.24],
      [440.0, 540, 0.52, 293.66],
      [392.0, 1080, 0.52, 246.94],
      [523.25, 1620, 0.54, 329.63],
      [493.88, 2180, 0.96, 196.0],

      // Happy Birth-day to you
      [392.0, 3250, 0.34, 196.0],
      [392.0, 3540, 0.24],
      [440.0, 3790, 0.52, 293.66],
      [392.0, 4330, 0.52, 246.94],
      [587.33, 4870, 0.54, 349.23],
      [523.25, 5430, 0.98, 261.63],

      // Happy Birth-day dear Miku
      [392.0, 6520, 0.34, 261.63],
      [392.0, 6810, 0.24],
      [783.99, 7060, 0.56, 392.0],
      [659.25, 7640, 0.52, 329.63],
      [523.25, 8180, 0.52, 261.63],
      [493.88, 8720, 0.52, 246.94],
      [440.0, 9260, 0.88, 220.0],

      // Happy Birth-day to you!
      [698.46, 10260, 0.34, 349.23],
      [698.46, 10550, 0.24],
      [659.25, 10800, 0.54, 329.63],
      [523.25, 11360, 0.54, 261.63],
      [587.33, 11920, 0.54, 196.0],
      [523.25, 12500, 1.45, 261.63],
    ];

    const playChimeNote = (freq: number, dur: number, amp: number, isBass = false) => {
      if (this.isMutedState || !this.audioCtx) return;
      const t = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const overtone = this.audioCtx.createOscillator();
      const overGain = this.audioCtx.createGain();
      const filter = this.audioCtx.createBiquadFilter();
      const env = this.audioCtx.createGain();

      osc.type = isBass ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);

      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, t);
      overGain.gain.setValueAtTime(isBass ? 0.04 : 0.22, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(isBass ? 850 : 2600, t);
      filter.frequency.exponentialRampToValueAtTime(600, t + dur + 0.45);

      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(amp, t + 0.02);
      env.gain.exponentialRampToValueAtTime(0.0006, t + dur + 0.65);

      osc.connect(filter);
      overtone.connect(overGain);
      overGain.connect(filter);
      filter.connect(env);
      env.connect(this.audioCtx.destination);

      osc.start(t);
      overtone.start(t);
      osc.stop(t + dur + 0.7);
      overtone.stop(t + dur + 0.7);
    };

    melody.forEach(([freq, delayMs, dur, bassFreq]) => {
      const tid = window.setTimeout(() => {
        playChimeNote(freq, dur, vol * 0.45, false);
        if (bassFreq) {
          playChimeNote(bassFreq, dur + 0.4, vol * 0.28, true);
        }
      }, delayMs);
      this.celebrationTimers.push(tid);
    });

    this.duckTimer = window.setTimeout(() => {
      this.duckTimer = null;
      this.ducked = false;
      this.applyGain();
    }, 14400);
  }

  public async toggle(): Promise<void> {
    if (this.isPlayingState) {
      this.pause();
    } else {
      await this.play();
    }
  }
}

export const pianoAudio = new PianoAudioController();
