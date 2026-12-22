import type { SoundPack } from './themes';

export type SoundName =
  | 'tick'
  | 'blip'
  | 'correct'
  | 'wrong'
  | 'drumroll'
  | 'fanfare'
  | 'heartbeat'
  | 'countdown'
  | 'go'
  | 'whoosh'
  | 'lock'
  | 'timesUp'
  | 'pause'
  | 'resume'
  | 'extend'
  | 'doublePoints'
  | 'streak'
  | 'joker'
  | 'pop'
  | 'slide'
  | 'podiumStep'
  | 'award';

const MUTE_KEY = 'quizz:muted';

class SoundManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private muted = false;
  // Session-only silence for devices that aren't the room's speaker. Unlike
  // `muted` it isn't persisted, so it can't leak into the next normal game.
  private suppressed = false;
  private pack: SoundPack = 'classic';
  private loops = new Map<SoundName, AudioBufferSourceNode>();
  private lobbyTimer: ReturnType<typeof setInterval> | null = null;
  private lobbyStep = 0;
  private resumeBound = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    }
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.42;
      this.master.connect(this.ctx.destination);
      // Autoplay policy: keep trying to resume on user gestures whenever suspended
      // (mobile Safari/Chrome can re-suspend AudioContext after tab switches).
      if (!this.resumeBound) {
        this.resumeBound = true;
        const resume = () => {
          if (this.ctx && this.ctx.state !== 'running') {
            void this.ctx.resume();
          }
        };
        window.addEventListener('pointerdown', resume, { passive: true });
        window.addEventListener('keydown', resume, { passive: true });
      }
    }
    return this.ctx;
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (typeof window !== 'undefined') {
      if (m) localStorage.setItem(MUTE_KEY, '1');
      else localStorage.removeItem(MUTE_KEY);
    }
    if (m) {
      this.stop();
      this.stopLobbyMusic();
    }
  }

  setSuppressed(s: boolean): void {
    this.suppressed = s;
    if (s) {
      this.stop();
      this.stopLobbyMusic();
    }
  }

  setSoundPack(pack: SoundPack): void {
    this.pack = pack;
  }

  isMuted(): boolean {
    return this.muted;
  }

  play(name: SoundName): void {
    if (this.muted || this.suppressed) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.master) return;
    // Cheap no-op when already running; won't unlock a suspended context, but
    // by the time gameplay sounds fire the user has already interacted.
    void ctx.resume();
    if (ctx.state === 'suspended') return; // drop, don't queue

    switch (name) {
      case 'tick':
        if (this.pack === 'retro') this.blip(880, 0.035, 'square', 0.45);
        else if (this.pack === 'festive') this.blip(1568, 0.05, 'sine', 0.4);
        else if (this.pack === 'spooky') this.blip(330, 0.06, 'triangle', 0.5);
        else this.blip(1100, 0.04, 'square', 0.6);
        break;
      case 'blip':
        if (this.pack === 'retro') this.sweep(523, 1046, 0.08, 'square');
        else if (this.pack === 'festive') this.sweep(988, 1318, 0.11, 'sine');
        else if (this.pack === 'spooky') this.sweep(440, 294, 0.14, 'triangle');
        else this.sweep(660, 880, 0.09, 'sine');
        break;
      case 'correct':
        if (this.pack === 'festive') {
          this.sweep(1047, 1319, 0.12, 'sine');
          setTimeout(() => this.sweep(1568, 2093, 0.18, 'sine'), 90);
        } else if (this.pack === 'retro') {
          this.blip(523, 0.07, 'square', 0.5);
          setTimeout(() => this.blip(659, 0.07, 'square', 0.5), 70);
          setTimeout(() => this.blip(1047, 0.16, 'square', 0.5), 140);
        } else {
          this.correctChime();
        }
        break;
      case 'wrong':
        if (this.pack === 'retro') {
          this.sweep(220, 110, 0.22, 'sawtooth');
        } else {
          this.wrongBuzzer();
        }
        break;
      case 'heartbeat':
        this.heartbeat();
        break;
      case 'drumroll':
        this.drumroll();
        break;
      case 'fanfare':
        this.fanfare();
        break;
      case 'countdown':
        this.countdownBeep();
        break;
      case 'go':
        this.goHit();
        break;
      case 'whoosh':
        this.whoosh();
        break;
      case 'lock':
        this.lockIn();
        break;
      case 'timesUp':
        this.timesUpHorn();
        break;
      case 'pause':
        this.pauseCue();
        break;
      case 'resume':
        this.resumeCue();
        break;
      case 'extend':
        this.extendChime();
        break;
      case 'doublePoints':
        this.doublePointsSting();
        break;
      case 'streak':
        this.streakChime();
        break;
      case 'joker':
        this.jokerChime();
        break;
      case 'pop':
        this.reactionPop();
        break;
      case 'slide':
        this.slideChime();
        break;
      case 'podiumStep':
        this.podiumStep();
        break;
      case 'award':
        this.awardDing();
        break;
    }
  }

  stop(name?: SoundName): void {
    if (name) {
      const node = this.loops.get(name);
      if (node) {
        try {
          node.stop();
        } catch {
          /* already stopped */
        }
        this.loops.delete(name);
      }
      return;
    }
    for (const node of this.loops.values()) {
      try {
        node.stop();
      } catch {
        /* already stopped */
      }
    }
    this.loops.clear();
  }

  // --- synth primitives (all guard on an initialized context) ---

  private tone(freq: number, dur: number, osc: OscillatorType, startAt: number, gain = 1): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = osc;
    o.frequency.value = freq;
    const t = startAt;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private blip(freq: number, dur: number, osc: OscillatorType, gain = 1): void {
    if (!this.ctx) return;
    this.tone(freq, dur, osc, this.ctx.currentTime, gain);
  }

  private sweep(from: number, to: number, dur: number, osc: OscillatorType): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = osc;
    const t = ctx.currentTime;
    o.frequency.setValueAtTime(from, t);
    o.frequency.linearRampToValueAtTime(to, t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.8, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  /** Bright rising 3-note chime with a shimmer layer — "you got it". */
  private correctChime(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    const notes = [523.25, 659.25, 987.77]; // C5 · E5 · B5
    notes.forEach((f, i) => {
      const at = base + i * 0.1;
      this.tone(f, 0.3, 'triangle', at, 0.6); // body
      this.tone(f * 2, 0.22, 'sine', at, 0.18); // shimmer octave
    });
    // A held major-third pad underneath so it rings instead of blipping.
    this.pad(523.25, 0.55, base, 0.22);
    this.pad(659.25, 0.55, base, 0.18);
  }

  /**
   * Game-show "wrong" buzzer: two detuned low sawtooths beating against each
   * other in two short blasts, through a lowpass so it's a fat honk, not a click.
   */
  private wrongBuzzer(): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    lp.connect(master);

    const blast = (startAt: number, dur: number) => {
      for (const detune of [0, 18, -18]) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.value = 150;
        o.detune.value = detune;
        g.gain.setValueAtTime(0, startAt);
        g.gain.linearRampToValueAtTime(0.5, startAt + 0.02);
        g.gain.setValueAtTime(0.5, startAt + dur - 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
        o.connect(g).connect(lp);
        o.start(startAt);
        o.stop(startAt + dur + 0.02);
      }
    };
    const t = ctx.currentTime;
    blast(t, 0.22);
    blast(t + 0.28, 0.34); // second, longer blast — the classic "ehh-ehhh"
  }

  /** A soft sustained sine used to give chimes some ring/tail. */
  private pad(freq: number, dur: number, startAt: number, gain: number): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, startAt);
    g.gain.linearRampToValueAtTime(gain, startAt + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
    o.connect(g).connect(master);
    o.start(startAt);
    o.stop(startAt + dur + 0.02);
  }

  private heartbeat(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    this.tone(55, 0.09, 'sine', base, 1);
    this.tone(55, 0.09, 'sine', base + 0.18, 0.8);
  }

  private fanfare(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      this.tone(f, 0.16, 'triangle', base + i * 0.12, 0.8);
    });
    // cymbal-ish noise burst on the final note
    this.noiseBurst(base + notes.length * 0.12, 0.4, 4000);
  }

  private noiseBurst(startAt: number, dur: number, hp: number): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1; // deterministic pseudo-noise
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = hp;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.5, startAt);
    g.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
    src.connect(filter).connect(g).connect(master);
    src.start(startAt);
    src.stop(startAt + dur + 0.02);
  }

  /** Gentle synthesized lo-fi chord/arpeggio loop for the lobby (respects mute). */
  startLobbyMusic(): void {
    if (this.muted || this.suppressed || this.lobbyTimer) return;
    const ctx = this.ensureCtx();
    if (!ctx || !this.master) return;
    void ctx.resume();
    // Warm major-9th pentatonic progression (Hz)
    const chords = [
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66, 392.0],
    ];
    this.lobbyStep = 0;
    const playStep = () => {
      if (this.muted || this.suppressed) {
        this.stopLobbyMusic();
        return;
      }
      const c = this.ctx;
      const m = this.master;
      if (!c || !m || c.state === 'suspended') return;
      const chord = chords[Math.floor(this.lobbyStep / 4) % chords.length];
      const note = chord[this.lobbyStep % 4];
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = note;
      const now = c.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      osc.connect(gain).connect(m);
      osc.start(now);
      osc.stop(now + 0.9);
      this.lobbyStep += 1;
    };
    playStep();
    this.lobbyTimer = setInterval(playStep, 550);
  }

  stopLobbyMusic(): void {
    if (this.lobbyTimer) {
      clearInterval(this.lobbyTimer);
      this.lobbyTimer = null;
    }
  }

  private drumroll(): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    this.stop('drumroll');
    // 1s looping buffer of soft filtered-noise hits.
    const dur = 1;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    const hitEvery = Math.floor(ctx.sampleRate / 18); // ~18 hits/sec
    for (let i = 0; i < data.length; i++) {
      const pos = i % hitEvery;
      const env = Math.max(0, 1 - pos / (hitEvery * 0.45));
      const noise = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 2 - 1;
      data[i] = noise * env * 0.25;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 1.2;
    src.connect(filter).connect(master);
    src.start();
    this.loops.set('drumroll', src);
    // Safety net: never let a looping drumroll run forever if a caller forgets to stop it.
    setTimeout(() => {
      if (this.loops.get('drumroll') === src) this.stop('drumroll');
    }, 6000);
  }

  /** Crisp 3-2-1 game-show countdown pip. */
  private countdownBeep(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    const osc: OscillatorType =
      this.pack === 'retro' ? 'square' : this.pack === 'spooky' ? 'triangle' : 'sine';
    const freq = this.pack === 'spooky' ? 392 : this.pack === 'festive' ? 784 : 659.25;
    this.tone(freq, 0.14, osc, base, 0.65);
    this.tone(freq * 1.5, 0.08, 'triangle', base, 0.18);
  }

  /** Punchy ascending chord hit for "GO!". */
  private goHit(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    const osc: OscillatorType = this.pack === 'retro' ? 'square' : 'triangle';
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, i) => {
      this.tone(f, 0.36, osc, base + i * 0.015, 0.42);
    });
    this.noiseBurst(base, 0.18, 3000);
  }

  /** Soft filtered-noise whoosh for entering a new question. */
  private whoosh(): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const dur = 0.24;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    const t = ctx.currentTime;
    filter.frequency.setValueAtTime(350, t);
    filter.frequency.exponentialRampToValueAtTime(2600, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.45, t + dur * 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  /** Satisfying click-thud when a player locks in an answer. */
  private lockIn(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    this.tone(this.pack === 'retro' ? 440 : 520, 0.06, 'triangle', base, 0.42);
    this.tone(this.pack === 'retro' ? 660 : 780, 0.09, 'sine', base + 0.04, 0.35);
  }

  /** Classic game-show "Time's Up!" horn sting. */
  private timesUpHorn(): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    lp.connect(master);
    const t = ctx.currentTime;
    for (const [freq, detune] of [
      [220, -8],
      [220, 8],
      [164.81, 0],
    ]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = this.pack === 'retro' ? 'square' : 'sawtooth';
      o.frequency.setValueAtTime(freq, t);
      o.detune.value = detune;
      o.frequency.linearRampToValueAtTime(freq * 0.96, t + 0.52);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.28, t + 0.03);
      g.gain.setValueAtTime(0.28, t + 0.34);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      o.connect(g).connect(lp);
      o.start(t);
      o.stop(t + 0.58);
    }
  }

  /** Soft descending two-note cue for pausing the timer. */
  private pauseCue(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    this.tone(523.25, 0.09, 'triangle', base, 0.45);
    this.tone(392.0, 0.14, 'triangle', base + 0.09, 0.42);
  }

  /** Soft ascending two-note cue for resuming the timer. */
  private resumeCue(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    this.tone(392.0, 0.09, 'triangle', base, 0.42);
    this.tone(523.25, 0.14, 'triangle', base + 0.09, 0.48);
  }

  /** Upbeat sparkle chime for +10s bonus time. */
  private extendChime(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    [587.33, 739.99, 880.0, 1174.66].forEach((f, i) => {
      this.tone(f, 0.16, 'sine', base + i * 0.055, 0.4);
    });
  }

  /** Dramatic hype sting for Final Question · 2× Points! */
  private doublePointsSting(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    const notes = [293.66, 369.99, 440.0, 587.33]; // D major power rise
    notes.forEach((f, i) => {
      const at = base + i * 0.07;
      this.tone(f, 0.48, 'triangle', at, 0.48);
      this.tone(f * 2, 0.35, 'sine', at, 0.2);
    });
    this.noiseBurst(base + 0.28, 0.28, 3500);
    this.pad(293.66, 0.7, base, 0.22);
  }

  /** Sparkling rising arpeggio for a hot streak. */
  private streakChime(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    const notes = [659.25, 783.99, 987.77, 1318.51];
    notes.forEach((f, i) => {
      this.tone(f, 0.22, 'sine', base + i * 0.065, 0.4);
      this.tone(f * 1.5, 0.12, 'triangle', base + i * 0.065, 0.12);
    });
  }

  /** Shimmering whoosh-chime when a Pass or 50/50 joker is used. */
  private jokerChime(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    this.sweep(440, 1320, 0.22, 'sine');
    this.tone(987.77, 0.22, 'triangle', base + 0.12, 0.35);
    this.tone(1318.51, 0.28, 'sine', base + 0.2, 0.3);
  }

  /** Subtle playful bubble pop for incoming emoji reactions. */
  private reactionPop(): void {
    if (!this.ctx) return;
    this.sweep(320 + Math.random() * 140, 740 + Math.random() * 180, 0.08, 'sine');
  }

  /** Warm chime swell for Round Title and Standings slides. */
  private slideChime(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    this.pad(392.0, 0.65, base, 0.28);
    this.pad(493.88, 0.65, base + 0.05, 0.24);
    this.tone(587.33, 0.5, 'triangle', base + 0.1, 0.32);
  }

  /** Punchy reveal hit for 3rd and 2nd place on the podium. */
  private podiumStep(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    this.tone(392.0, 0.2, 'triangle', base, 0.5);
    this.tone(523.25, 0.3, 'triangle', base + 0.08, 0.55);
    this.noiseBurst(base + 0.08, 0.15, 4200);
  }

  /** Short sparkly trophy ding for superlative awards. */
  private awardDing(): void {
    if (!this.ctx) return;
    const base = this.ctx.currentTime;
    this.tone(1046.5, 0.24, 'sine', base, 0.35);
    this.tone(1318.51, 0.32, 'sine', base + 0.08, 0.3);
  }
}

export const sound = new SoundManager();
