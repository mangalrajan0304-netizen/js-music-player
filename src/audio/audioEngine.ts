import type { SynthPreset, Track } from '../types/music';

/**
 * Dual-mode audio engine:
 *  - Plays real user-imported local audio files via HTMLAudioElement routed into Web Audio AnalyserNode
 *  - Synthesizes 6 distinct, musically composed multi-layered instrumental pieces via Web Audio API
 */
export interface EngineCallbacks {
  onTimeUpdate: (time: number, duration: number) => void;
  onEnded: () => void;
}

interface PresetComposition {
  bpm: number;
  chords: number[][]; // MIDI note arrays per bar
  bass: number[]; // root MIDI notes per bar
  melody: Array<{ step: number; note: number; dur: number; vel: number }[]>; // per bar, 16 steps/bar
  style: SynthPreset;
}

// Convert MIDI note number to frequency in Hz
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const COMPOSITIONS: Record<SynthPreset, PresetComposition> = {
  amber_lofi: {
    bpm: 78,
    style: 'amber_lofi',
    chords: [
      [53, 57, 60, 64, 67], // Fmaj9
      [50, 53, 57, 60, 64], // Dm9
      [55, 59, 62, 65, 69], // Gm9 / G9 feel
      [52, 55, 59, 62, 67], // Em7 -> warm resolve
    ],
    bass: [41, 38, 43, 40],
    melody: [
      [
        { step: 2, note: 72, dur: 2.5, vel: 0.22 },
        { step: 8, note: 74, dur: 2.0, vel: 0.2 },
        { step: 12, note: 76, dur: 3.0, vel: 0.24 },
      ],
      [
        { step: 0, note: 72, dur: 3.0, vel: 0.2 },
        { step: 6, note: 69, dur: 2.5, vel: 0.22 },
        { step: 10, note: 67, dur: 2.0, vel: 0.18 },
        { step: 14, note: 69, dur: 1.5, vel: 0.19 },
      ],
      [
        { step: 2, note: 71, dur: 3.5, vel: 0.21 },
        { step: 8, note: 74, dur: 2.0, vel: 0.22 },
        { step: 12, note: 72, dur: 2.5, vel: 0.2 },
      ],
      [
        { step: 0, note: 71, dur: 4.0, vel: 0.2 },
        { step: 8, note: 67, dur: 3.0, vel: 0.18 },
        { step: 12, note: 69, dur: 2.5, vel: 0.19 },
      ],
    ],
  },
  glass_piano: {
    bpm: 66,
    style: 'glass_piano',
    chords: [
      [57, 60, 64, 67], // Am7
      [53, 57, 60, 64], // Fmaj7
      [48, 55, 60, 64], // Cadd9
      [52, 55, 59, 62], // Em7
    ],
    bass: [45, 41, 36, 40],
    melody: [
      [
        { step: 0, note: 64, dur: 2, vel: 0.24 },
        { step: 2, note: 69, dur: 2, vel: 0.2 },
        { step: 4, note: 72, dur: 3, vel: 0.26 },
        { step: 8, note: 71, dur: 2, vel: 0.2 },
        { step: 10, note: 69, dur: 2, vel: 0.18 },
        { step: 12, note: 72, dur: 3, vel: 0.24 },
      ],
      [
        { step: 0, note: 65, dur: 2, vel: 0.23 },
        { step: 2, note: 69, dur: 2, vel: 0.2 },
        { step: 4, note: 72, dur: 3, vel: 0.25 },
        { step: 8, note: 76, dur: 4, vel: 0.22 },
        { step: 14, note: 74, dur: 2, vel: 0.18 },
      ],
      [
        { step: 0, note: 72, dur: 2, vel: 0.23 },
        { step: 2, note: 67, dur: 2, vel: 0.19 },
        { step: 4, note: 72, dur: 2, vel: 0.22 },
        { step: 6, note: 74, dur: 2, vel: 0.2 },
        { step: 8, note: 76, dur: 4, vel: 0.24 },
        { step: 12, note: 72, dur: 3, vel: 0.2 },
      ],
      [
        { step: 0, note: 71, dur: 3, vel: 0.23 },
        { step: 4, note: 67, dur: 2, vel: 0.19 },
        { step: 8, note: 69, dur: 2, vel: 0.21 },
        { step: 10, note: 71, dur: 2, vel: 0.22 },
        { step: 12, note: 64, dur: 4, vel: 0.18 },
      ],
    ],
  },
  velvet_jazz: {
    bpm: 88,
    style: 'velvet_jazz',
    chords: [
      [50, 53, 57, 60, 64], // Dm9
      [55, 59, 62, 65, 69], // G13-ish
      [48, 52, 55, 59, 62], // Cmaj9
      [57, 60, 64, 67, 71], // Am9
    ],
    bass: [38, 43, 36, 45],
    melody: [
      [
        { step: 0, note: 69, dur: 2, vel: 0.24 },
        { step: 3, note: 72, dur: 2, vel: 0.22 },
        { step: 6, note: 74, dur: 2.5, vel: 0.25 },
        { step: 11, note: 72, dur: 2, vel: 0.2 },
        { step: 14, note: 69, dur: 2, vel: 0.19 },
      ],
      [
        { step: 2, note: 71, dur: 2, vel: 0.22 },
        { step: 6, note: 69, dur: 2, vel: 0.21 },
        { step: 8, note: 67, dur: 3, vel: 0.24 },
        { step: 13, note: 65, dur: 2, vel: 0.2 },
      ],
      [
        { step: 0, note: 64, dur: 3, vel: 0.24 },
        { step: 4, note: 67, dur: 2, vel: 0.2 },
        { step: 8, note: 71, dur: 3, vel: 0.24 },
        { step: 12, note: 67, dur: 2.5, vel: 0.2 },
      ],
      [
        { step: 0, note: 69, dur: 2.5, vel: 0.22 },
        { step: 4, note: 72, dur: 2, vel: 0.22 },
        { step: 8, note: 76, dur: 3, vel: 0.25 },
        { step: 13, note: 74, dur: 2, vel: 0.19 },
      ],
    ],
  },
  sunlit_bossa: {
    bpm: 96,
    style: 'sunlit_bossa',
    chords: [
      [55, 59, 62, 66], // Gmaj7
      [52, 55, 59, 62], // Em7
      [57, 60, 64, 67], // Am7
      [50, 54, 57, 60, 64], // D9
    ],
    bass: [43, 40, 45, 38],
    melody: [
      [
        { step: 0, note: 71, dur: 1.5, vel: 0.22 },
        { step: 3, note: 74, dur: 1.5, vel: 0.24 },
        { step: 6, note: 78, dur: 2, vel: 0.21 },
        { step: 10, note: 74, dur: 1.5, vel: 0.2 },
        { step: 12, note: 71, dur: 2, vel: 0.22 },
      ],
      [
        { step: 0, note: 71, dur: 1.5, vel: 0.2 },
        { step: 3, note: 67, dur: 1.5, vel: 0.22 },
        { step: 6, note: 71, dur: 2, vel: 0.23 },
        { step: 10, note: 74, dur: 2, vel: 0.24 },
        { step: 14, note: 72, dur: 1.5, vel: 0.19 },
      ],
      [
        { step: 0, note: 72, dur: 1.5, vel: 0.23 },
        { step: 3, note: 69, dur: 1.5, vel: 0.2 },
        { step: 6, note: 72, dur: 2, vel: 0.22 },
        { step: 9, note: 76, dur: 2, vel: 0.24 },
        { step: 12, note: 72, dur: 2, vel: 0.2 },
      ],
      [
        { step: 0, note: 74, dur: 2, vel: 0.23 },
        { step: 3, note: 72, dur: 1.5, vel: 0.2 },
        { step: 6, note: 69, dur: 2, vel: 0.22 },
        { step: 10, note: 66, dur: 2, vel: 0.2 },
        { step: 13, note: 69, dur: 2, vel: 0.19 },
      ],
    ],
  },
  northbound_ambient: {
    bpm: 58,
    style: 'northbound_ambient',
    chords: [
      [48, 55, 60, 63, 67], // Cm7
      [44, 51, 56, 60, 63], // Abmaj7
      [46, 53, 58, 62, 65], // Bb6/9
      [43, 50, 55, 58, 62], // Gm7
    ],
    bass: [36, 32, 34, 31],
    melody: [
      [
        { step: 0, note: 79, dur: 5, vel: 0.16 },
        { step: 8, note: 75, dur: 5, vel: 0.15 },
      ],
      [
        { step: 2, note: 72, dur: 5, vel: 0.16 },
        { step: 10, note: 75, dur: 4, vel: 0.14 },
      ],
      [
        { step: 0, note: 74, dur: 5, vel: 0.16 },
        { step: 8, note: 77, dur: 5, vel: 0.15 },
      ],
      [
        { step: 2, note: 74, dur: 5, vel: 0.15 },
        { step: 10, note: 70, dur: 5, vel: 0.14 },
      ],
    ],
  },
  night_kalimba: {
    bpm: 102,
    style: 'night_kalimba',
    chords: [
      [52, 55, 59, 62], // Em7
      [48, 52, 55, 59], // Cmaj7
      [50, 54, 57, 62], // D
      [59, 55, 52, 47], // Em/B feel
    ],
    bass: [40, 36, 38, 43],
    melody: [
      [
        { step: 0, note: 76, dur: 1.5, vel: 0.25 },
        { step: 2, note: 71, dur: 1.2, vel: 0.2 },
        { step: 4, note: 74, dur: 1.5, vel: 0.24 },
        { step: 6, note: 76, dur: 1.5, vel: 0.22 },
        { step: 9, note: 79, dur: 2, vel: 0.26 },
        { step: 12, note: 76, dur: 1.5, vel: 0.2 },
        { step: 14, note: 74, dur: 1.5, vel: 0.19 },
      ],
      [
        { step: 0, note: 72, dur: 1.5, vel: 0.24 },
        { step: 2, note: 67, dur: 1.2, vel: 0.2 },
        { step: 4, note: 71, dur: 1.5, vel: 0.22 },
        { step: 6, note: 72, dur: 1.5, vel: 0.23 },
        { step: 9, note: 76, dur: 2, vel: 0.25 },
        { step: 12, note: 74, dur: 1.5, vel: 0.21 },
        { step: 14, note: 71, dur: 1.5, vel: 0.19 },
      ],
      [
        { step: 0, note: 74, dur: 1.5, vel: 0.25 },
        { step: 2, note: 69, dur: 1.2, vel: 0.2 },
        { step: 4, note: 74, dur: 1.5, vel: 0.23 },
        { step: 6, note: 78, dur: 1.5, vel: 0.24 },
        { step: 9, note: 79, dur: 1.8, vel: 0.26 },
        { step: 12, note: 78, dur: 1.5, vel: 0.22 },
        { step: 14, note: 74, dur: 1.5, vel: 0.2 },
      ],
      [
        { step: 0, note: 79, dur: 1.5, vel: 0.24 },
        { step: 3, note: 76, dur: 1.5, vel: 0.22 },
        { step: 6, note: 74, dur: 1.5, vel: 0.21 },
        { step: 8, note: 71, dur: 2, vel: 0.23 },
        { step: 12, note: 74, dur: 1.5, vel: 0.21 },
        { step: 14, note: 76, dur: 1.5, vel: 0.22 },
      ],
    ],
  },
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private synthBus: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;
  private delayWet: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private audioEl: HTMLAudioElement;
  private mediaSource: MediaElementAudioSourceNode | null = null;

  private currentTrack: Track | null = null;
  private isPlaying = false;
  private volume = 0.72;
  private muted = false;
  private playbackRate = 1;

  // Synth transport tracking
  private synthElapsed = 0; // seconds at current track position
  private lastTickTs = 0;
  private synthStepIndex = 0;
  private stepAccum = 0;
  private rafId: number | null = null;
  private lastEmitTs = 0;

  private callbacks: EngineCallbacks;

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
    this.audioEl = new Audio();
    this.audioEl.crossOrigin = 'anonymous';
    this.audioEl.preload = 'metadata';

    this.audioEl.addEventListener('timeupdate', () => {
      if (this.currentTrack?.source === 'local') {
        const dur = Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0
          ? this.audioEl.duration
          : this.currentTrack.duration;
        this.callbacks.onTimeUpdate(this.audioEl.currentTime, dur);
      }
    });

    this.audioEl.addEventListener('loadedmetadata', () => {
      if (this.currentTrack?.source === 'local' && Number.isFinite(this.audioEl.duration)) {
        this.callbacks.onTimeUpdate(this.audioEl.currentTime, this.audioEl.duration);
      }
    });

    this.audioEl.addEventListener('ended', () => {
      if (this.currentTrack?.source === 'local') {
        this.isPlaying = false;
        this.callbacks.onEnded();
      }
    });
  }

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.82;

      this.synthBus = this.ctx.createGain();
      this.synthBus.gain.value = 0.72;

      // Subtle stereo echo/reverb space
      this.delayNode = this.ctx.createDelay(1.0);
      this.delayNode.delayTime.value = 0.34;
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.value = 0.32;
      this.delayWet = this.ctx.createGain();
      this.delayWet.gain.value = 0.24;

      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 2100;

      this.synthBus.connect(this.masterGain);
      this.synthBus.connect(this.delayNode);
      this.delayNode.connect(delayFilter);
      delayFilter.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      delayFilter.connect(this.delayWet);
      this.delayWet.connect(this.masterGain);

      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);

      // Build reusable soft white noise buffer for brushes / hats
      const len = this.ctx.sampleRate * 0.5;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;

      // Connect HTMLAudioElement into analyser pipeline
      try {
        this.mediaSource = this.ctx.createMediaElementSource(this.audioEl);
        this.mediaSource.connect(this.masterGain);
      } catch {
        // Already attached or unsupported
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public loadTrack(track: Track, autoPlay: boolean, startTime = 0): void {
    this.stopSynthLoop();
    this.audioEl.pause();
    this.currentTrack = track;

    if (track.source === 'local' && track.objectUrl) {
      if (this.audioEl.src !== track.objectUrl) {
        this.audioEl.src = track.objectUrl;
      }
      this.audioEl.currentTime = Math.max(0, startTime);
      this.audioEl.playbackRate = this.playbackRate;
      this.audioEl.volume = 1; // volume controlled via masterGain
      this.callbacks.onTimeUpdate(startTime, track.duration);
      if (autoPlay) {
        this.ensureContext();
        this.isPlaying = true;
        this.audioEl.play().catch(() => {
          this.isPlaying = false;
        });
      } else {
        this.isPlaying = false;
      }
    } else {
      this.synthElapsed = Math.max(0, Math.min(startTime, track.duration));
      this.syncStepToTime(this.synthElapsed);
      this.callbacks.onTimeUpdate(this.synthElapsed, track.duration);
      if (autoPlay) {
        this.play();
      } else {
        this.isPlaying = false;
      }
    }
  }

  public play(): void {
    if (!this.currentTrack) return;
    this.ensureContext();

    if (this.currentTrack.source === 'local') {
      this.audioEl.playbackRate = this.playbackRate;
      this.isPlaying = true;
      this.audioEl.play().catch(() => {
        this.isPlaying = false;
      });
    } else {
      if (this.synthElapsed >= this.currentTrack.duration) {
        this.synthElapsed = 0;
        this.synthStepIndex = 0;
        this.stepAccum = 0;
      }
      this.isPlaying = true;
      this.startSynthLoop();
    }
  }

  public pause(): void {
    this.isPlaying = false;
    if (this.currentTrack?.source === 'local') {
      this.audioEl.pause();
    } else {
      this.stopSynthLoop();
    }
  }

  public seek(time: number): void {
    if (!this.currentTrack) return;
    const clamped = Math.max(0, Math.min(time, this.currentTrack.duration));
    if (this.currentTrack.source === 'local') {
      this.audioEl.currentTime = clamped;
      const dur = Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 0
        ? this.audioEl.duration
        : this.currentTrack.duration;
      this.callbacks.onTimeUpdate(clamped, dur);
    } else {
      this.synthElapsed = clamped;
      this.syncStepToTime(clamped);
      this.callbacks.onTimeUpdate(this.synthElapsed, this.currentTrack.duration);
    }
  }

  public setVolume(vol: number, muted: boolean): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const target = muted ? 0 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.025);
    }
    if (!this.ctx) {
      this.audioEl.volume = muted ? 0 : this.volume;
    }
  }

  public setPlaybackRate(rate: number): void {
    this.playbackRate = rate;
    this.audioEl.playbackRate = rate;
  }

  public destroy(): void {
    this.stopSynthLoop();
    this.audioEl.pause();
    this.audioEl.src = '';
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close().catch(() => {});
    }
  }

  private syncStepToTime(time: number): void {
    const preset = this.currentTrack?.synthPreset ?? 'amber_lofi';
    const comp = COMPOSITIONS[preset];
    const stepDur = 60 / comp.bpm / 4; // 16th note duration in seconds
    this.synthStepIndex = Math.floor(time / stepDur);
    this.stepAccum = 0;
  }

  private startSynthLoop(): void {
    this.stopSynthLoop();
    this.lastTickTs = performance.now();
    this.lastEmitTs = 0;

    // Play an immediate note frame so the user hears instant musical feedback on click
    if (this.currentTrack?.synthPreset) {
      const comp = COMPOSITIONS[this.currentTrack.synthPreset];
      this.triggerStep(comp, this.synthStepIndex);
    }

    const tick = (now: number) => {
      if (!this.isPlaying || !this.currentTrack || this.currentTrack.source !== 'synth') {
        return;
      }

      const rawDt = Math.min(0.1, (now - this.lastTickTs) / 1000);
      this.lastTickTs = now;
      const dt = rawDt * this.playbackRate;

      this.synthElapsed += dt;
      const duration = this.currentTrack.duration;

      if (this.synthElapsed >= duration) {
        this.synthElapsed = duration;
        this.callbacks.onTimeUpdate(duration, duration);
        this.isPlaying = false;
        this.stopSynthLoop();
        this.callbacks.onEnded();
        return;
      }

      const comp = COMPOSITIONS[this.currentTrack.synthPreset ?? 'amber_lofi'];
      const stepDur = 60 / comp.bpm / 4;
      this.stepAccum += dt;
      while (this.stepAccum >= stepDur) {
        this.stepAccum -= stepDur;
        this.synthStepIndex += 1;
        this.triggerStep(comp, this.synthStepIndex);
      }

      if (now - this.lastEmitTs > 60) {
        this.lastEmitTs = now;
        this.callbacks.onTimeUpdate(this.synthElapsed, duration);
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private stopSynthLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private triggerStep(comp: PresetComposition, absoluteStep: number): void {
    if (!this.ctx || !this.synthBus) return;
    const now = this.ctx.currentTime;
    const barIdx = Math.floor(absoluteStep / 16) % comp.chords.length;
    const stepInBar = absoluteStep % 16;
    const stepDur = (60 / comp.bpm / 4) / this.playbackRate;
    const barDur = stepDur * 16;

    const chord = comp.chords[barIdx];
    const bassRoot = comp.bass[barIdx];
    const melodyBar = comp.melody[barIdx];

    // Chords at beat 1 (step 0) — and gentle restrike at beat 3 (step 8) for rhythmic styles
    if (stepInBar === 0) {
      this.playPadChord(chord, now, barDur * 0.98, comp.style);
    } else if (stepInBar === 8 && (comp.style === 'velvet_jazz' || comp.style === 'sunlit_bossa')) {
      this.playPadChord(chord, now, barDur * 0.45, comp.style, 0.55);
    }

    // Bass groove
    if (comp.style === 'sunlit_bossa') {
      if (stepInBar === 0 || stepInBar === 6 || stepInBar === 8 || stepInBar === 14) {
        const note = stepInBar === 6 || stepInBar === 14 ? bassRoot + 7 : bassRoot;
        this.playBass(note, now, stepDur * 3.2, 0.24);
      }
    } else if (comp.style === 'velvet_jazz' || comp.style === 'night_kalimba') {
      if (stepInBar === 0 || stepInBar === 10) {
        this.playBass(stepInBar === 10 ? bassRoot + 7 : bassRoot, now, stepDur * 4.5, 0.26);
      }
    } else if (stepInBar === 0) {
      this.playBass(bassRoot, now, barDur * 0.92, 0.22);
    }

    // Melodic voice
    for (const ev of melodyBar) {
      if (ev.step === stepInBar) {
        this.playLead(ev.note, now, ev.dur * stepDur * 1.4, ev.vel, comp.style);
      }
    }

    // Soft organic percussion
    if (comp.style !== 'northbound_ambient') {
      if (comp.style === 'amber_lofi' || comp.style === 'velvet_jazz') {
        if (stepInBar === 0 || stepInBar === 10) this.playKick(now, 0.22);
        if (stepInBar === 4 || stepInBar === 12) this.playBrushSnare(now, 0.08);
        if (stepInBar % 2 === 0) this.playHat(now, stepInBar % 4 === 0 ? 0.035 : 0.02);
      } else if (comp.style === 'sunlit_bossa' || comp.style === 'night_kalimba') {
        if (stepInBar === 0 || stepInBar === 6 || stepInBar === 12) this.playKick(now, 0.16);
        if (stepInBar === 3 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14) {
          this.playRim(now, 0.075);
        }
        if (stepInBar % 2 === 1) this.playHat(now, 0.028);
      }
    }
  }

  private playPadChord(notes: number[], time: number, dur: number, style: SynthPreset, scale = 1): void {
    if (!this.ctx || !this.synthBus) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = style === 'northbound_ambient' ? 780 : style === 'glass_piano' ? 1400 : 1200;

    const gain = this.ctx.createGain();
    const peak = (style === 'northbound_ambient' ? 0.065 : 0.052) * scale;
    const attack = style === 'northbound_ambient' ? Math.min(1.4, dur * 0.35) : 0.04;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peak, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    filter.connect(gain);
    gain.connect(this.synthBus);

    for (const midi of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = style === 'amber_lofi' || style === 'velvet_jazz' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.detune.setValueAtTime((Math.random() - 0.5) * 6, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.05);
    }
  }

  private playBass(midi: number, time: number, dur: number, vol: number): void {
    if (!this.ctx || !this.synthBus) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.synthBus);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  private playLead(midi: number, time: number, dur: number, vel: number, style: SynthPreset): void {
    if (!this.ctx || !this.synthBus) return;
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();

    const freq = midiToFreq(midi);
    if (style === 'night_kalimba' || style === 'sunlit_bossa') {
      osc.type = 'sine';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, time);
    } else if (style === 'glass_piano') {
      osc.type = 'triangle';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 2, time);
    } else if (style === 'northbound_ambient') {
      osc.type = 'sine';
      overtone.type = 'sine';
      overtone.frequency.setValueAtTime(freq * 1.5, time);
    } else {
      osc.type = 'sine';
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 1.003, time);
    }
    osc.frequency.setValueAtTime(freq, time);

    const overGain = this.ctx.createGain();
    overGain.gain.value = 0.22;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(style === 'night_kalimba' ? 2800 : 1900, time);
    filter.frequency.exponentialRampToValueAtTime(650, time + dur);

    const gain = this.ctx.createGain();
    const attack = style === 'northbound_ambient' ? 0.35 : 0.015;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vel, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    overtone.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.synthBus);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + dur + 0.05);
    overtone.stop(time + dur + 0.05);
  }

  private playKick(time: number, vol: number): void {
    if (!this.ctx || !this.synthBus) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

    osc.connect(gain);
    gain.connect(this.synthBus);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  private playBrushSnare(time: number, vol: number): void {
    if (!this.ctx || !this.synthBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 1.2;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.13);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.synthBus);
    src.start(time);
    src.stop(time + 0.14);
  }

  private playHat(time: number, vol: number): void {
    if (!this.ctx || !this.synthBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6200;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.synthBus);
    src.start(time);
    src.stop(time + 0.06);
  }

  private playRim(time: number, vol: number): void {
    if (!this.ctx || !this.synthBus) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, time);
    osc.frequency.exponentialRampToValueAtTime(410, time + 0.035);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);

    osc.connect(gain);
    gain.connect(this.synthBus);
    osc.start(time);
    osc.stop(time + 0.05);
  }
}
