type Wave = OscillatorType;

export type SfxName =
  | 'studio'
  | 'move'
  | 'select'
  | 'back'
  | 'drop'
  | 'land'
  | 'line'
  | 'tick'
  | 'fuse'
  | 'explosion'
  | 'gold'
  | 'lifeLost'
  | 'warning'
  | 'count'
  | 'go'
  | 'levelClear'
  | 'gameOver'
  | 'victory'
  | 'pause'
  | 'resume'
  | 'crush'
  | 'slide'
  | 'laser'
  | 'sky'
  | 'jump'
  | 'push'
  | 'blocked';

type LeadVoice = 'bell' | 'flute' | 'warmPulse' | 'grit';

interface MelHit {
  midi: number;
  dur: number;
}

interface Track {
  bpm: number;
  leadVoice: LeadVoice;
  leadGain: number;
  bassGain: number;
  padGain: number;
  chords: number[][];
  mel: (MelHit | null)[];
  bass: (MelHit | null)[];
  drums: string;
}

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const NOTE_SEMI: Record<string, number> = {
  C: 0,
  Cs: 1,
  Db: 1,
  D: 2,
  Ds: 3,
  Eb: 3,
  E: 4,
  F: 5,
  Fs: 6,
  Gb: 6,
  G: 7,
  Gs: 8,
  Ab: 8,
  A: 9,
  As: 10,
  Bb: 10,
  B: 11,
};

function toMidi(name: string): number {
  const m = /^([A-G](?:s|b)?)(-?\d)$/.exec(name);
  if (!m) return -1;
  const semi = NOTE_SEMI[m[1]];
  if (semi === undefined) return -1;
  return (Number(m[2]) + 1) * 12 + semi;
}

function parseBars(bars: string[]): (MelHit | null)[] {
  const out: (MelHit | null)[] = new Array(bars.length * 16).fill(null);
  let pos = 0;
  for (const bar of bars) {
    for (const tok of bar.trim().split(/\s+/)) {
      if (!tok) continue;
      const [note, dStr] = tok.split('.');
      const dur = Math.max(1, Number(dStr || '1'));
      if (note !== '-' && pos < out.length) {
        const midi = toMidi(note);
        if (midi >= 0) out[pos] = { midi, dur };
      }
      pos += dur;
    }
  }
  return out;
}

function grooveBass(roots: [string, string][], mode: 'chill' | 'bounce' | 'pulse'): (MelHit | null)[] {
  const bars: string[] = [];
  for (const [r, f] of roots) {
    if (mode === 'chill') {
      bars.push(`${r}.6 ${f}.2 ${r}.4 -.4`);
    } else if (mode === 'bounce') {
      bars.push(`${r}.3 -.1 ${r}.2 ${f}.2 ${r}.2 -.2 ${f}.2 -.2`);
    } else {
      const oct = r.slice(0, -1) + String(Number(r.slice(-1)) + 1);
      bars.push(`${r}.2 ${oct}.2 ${r}.2 ${oct}.2 ${r}.2 ${oct}.2 ${f}.2 ${oct}.2`);
    }
  }
  return parseBars(bars);
}

// 0 — меню, 1..4 — миры (каждый трек = 8 тактов по 16 шестнадцатых = 128 шагов)
const TRACKS: Track[] = [
  // 0: Меню — «Золотой закат» (нежный перебор + флейта/колокольчик)
  {
    bpm: 92,
    leadVoice: 'bell',
    leadGain: 0.085,
    bassGain: 0.08,
    padGain: 0.022,
    chords: [
      [53, 57, 60, 64],
      [55, 59, 62, 64],
      [52, 55, 59, 62],
      [57, 60, 64, 67],
      [50, 53, 57, 60],
      [55, 59, 62, 65],
      [48, 52, 55, 59],
      [48, 52, 55, 57],
    ],
    mel: parseBars([
      'A4.2 C5.2 E5.4 D5.2 C5.2 A4.4',
      'B4.2 D5.2 G5.4 E5.2 D5.2 B4.4',
      'G4.2 B4.2 D5.3 E5.1 D5.2 B4.2 G4.4',
      'A4.3 C5.1 E5.4 -.2 G5.2 E5.2 C5.2',
      'F5.3 E5.1 D5.2 C5.2 A4.4 -.4',
      'D5.3 E5.1 D5.2 B4.2 G4.4 -.4',
      'E5.3 D5.1 C5.2 G4.2 E4.4 G4.4',
      'C5.6 -.2 D5.2 E5.2 G5.2 -.2',
    ]),
    bass: grooveBass(
      [
        ['F2', 'C3'],
        ['G2', 'D3'],
        ['E2', 'B2'],
        ['A2', 'E3'],
        ['D3', 'A2'],
        ['G2', 'D3'],
        ['C3', 'G2'],
        ['C3', 'G2'],
      ],
      'chill',
    ),
    drums: '................',
  },

  // 1: Мир 1 «Порт» — «Морской бриз»
  {
    bpm: 114,
    leadVoice: 'warmPulse',
    leadGain: 0.055,
    bassGain: 0.09,
    padGain: 0.018,
    chords: [
      [48, 52, 55, 60],
      [55, 59, 62, 67],
      [57, 60, 64, 69],
      [53, 57, 60, 65],
      [50, 53, 57, 62],
      [55, 59, 62, 67],
      [48, 52, 55, 60],
      [55, 59, 62, 67],
    ],
    mel: parseBars([
      'E5.2 G5.2 C6.3 G5.1 E5.2 C5.2 D5.2 E5.2',
      'D5.4 G4.2 B4.2 D5.3 F5.1 E5.2 D5.2',
      'C5.2 E5.2 A5.3 E5.1 C5.2 A4.2 B4.2 C5.2',
      'A4.4 F4.2 A4.2 C5.4 -.4',
      'D5.2 F5.2 A5.3 F5.1 D5.2 F5.2 E5.2 D5.2',
      'B4.2 D5.2 G5.4 F5.2 E5.2 D5.4',
      'E5.3 F5.1 G5.2 C6.2 B5.2 A5.2 G5.2 E5.2',
      'D5.3 E5.1 F5.2 D5.2 G5.4 -.4',
    ]),
    bass: grooveBass(
      [
        ['C3', 'G2'],
        ['G2', 'D3'],
        ['A2', 'E3'],
        ['F2', 'C3'],
        ['D3', 'A2'],
        ['G2', 'D3'],
        ['C3', 'G2'],
        ['G2', 'D3'],
      ],
      'bounce',
    ),
    drums: 'K...S..HK..HS...',
  },

  // 2: Мир 2 «Пустыня» — «Караван на закате»
  {
    bpm: 104,
    leadVoice: 'flute',
    leadGain: 0.08,
    bassGain: 0.085,
    padGain: 0.02,
    chords: [
      [50, 53, 57, 60],
      [48, 52, 55, 57],
      [58, 62, 65, 69],
      [57, 62, 64, 69],
      [50, 53, 57, 60],
      [55, 59, 62, 64],
      [58, 62, 65, 69],
      [57, 61, 64, 67],
    ],
    mel: parseBars([
      'A4.3 D5.1 F5.2 E5.2 D5.4 -.4',
      'G4.3 C5.1 E5.2 D5.2 C5.4 -.4',
      'F4.2 A4.2 D5.3 C5.1 Bb4.2 A4.2 G4.2 F4.2',
      'E4.4 A4.4 E5.4 -.4',
      'D5.2 F5.2 A5.3 G5.1 F5.2 E5.2 D5.2 C5.2',
      'B4.2 D5.2 G5.4 F5.2 E5.2 D5.4',
      'F5.3 E5.1 D5.2 Bb4.2 C5.4 -.4',
      'E5.2 D5.2 Cs5.2 A4.2 E5.4 -.4',
    ]),
    bass: grooveBass(
      [
        ['D3', 'A2'],
        ['C3', 'G2'],
        ['Bb2', 'F2'],
        ['A2', 'E2'],
        ['D3', 'A2'],
        ['G2', 'D3'],
        ['Bb2', 'F2'],
        ['A2', 'E2'],
      ],
      'chill',
    ),
    drums: 'K..H..K.S...H..H',
  },

  // 3: Мир 3 «Завод» — «Пульс цеха»
  {
    bpm: 118,
    leadVoice: 'warmPulse',
    leadGain: 0.052,
    bassGain: 0.085,
    padGain: 0.016,
    chords: [
      [52, 55, 59, 64],
      [48, 52, 55, 60],
      [55, 59, 62, 67],
      [50, 54, 57, 62],
      [52, 55, 59, 64],
      [48, 52, 55, 60],
      [57, 60, 64, 69],
      [59, 63, 66, 69],
    ],
    mel: parseBars([
      'E5.2 B4.2 G5.2 E5.2 Fs5.2 G5.2 B4.4',
      'C5.2 G4.2 E5.2 C5.2 D5.2 E5.2 G4.4',
      'D5.2 B4.2 G5.3 Fs5.1 D5.2 B4.2 G4.4',
      'A4.2 D5.2 Fs5.4 E5.2 D5.2 -.4',
      'E5.3 G5.1 B5.2 G5.2 E5.2 Fs5.2 G5.2 E5.2',
      'C5.3 E5.1 G5.2 E5.2 C5.2 D5.2 E5.2 C5.2',
      'A4.2 C5.2 E5.2 A5.2 G5.2 Fs5.2 E5.2 C5.2',
      'B4.2 Ds5.2 Fs5.4 -.2 B4.2 Ds5.2 Fs5.2',
    ]),
    bass: grooveBass(
      [
        ['E2', 'B2'],
        ['C3', 'G2'],
        ['G2', 'D3'],
        ['D3', 'A2'],
        ['E2', 'B2'],
        ['C3', 'G2'],
        ['A2', 'E3'],
        ['B2', 'Fs3'],
      ],
      'pulse',
    ),
    drums: 'K...S...K.K.S..H',
  },

  // 4: Мир 4 «Ночной город» — «Неоновые огни»
  {
    bpm: 100,
    leadVoice: 'bell',
    leadGain: 0.085,
    bassGain: 0.085,
    padGain: 0.022,
    chords: [
      [53, 57, 60, 64],
      [55, 59, 62, 64],
      [52, 55, 59, 62],
      [57, 60, 64, 67],
      [50, 53, 57, 60],
      [52, 56, 59, 62],
      [53, 57, 60, 64],
      [55, 59, 62, 64],
    ],
    mel: parseBars([
      'E5.3 G5.1 A5.4 E5.2 C5.2 A4.4',
      'D5.3 E5.1 G5.4 D5.2 B4.2 G4.4',
      'B4.2 D5.2 G5.3 Fs5.1 E5.2 D5.2 B4.4',
      'C5.3 D5.1 E5.4 -.2 A5.2 G5.2 E5.2',
      'F5.3 E5.1 D5.2 C5.2 A4.4 -.4',
      'E5.2 D5.2 B4.2 Gs4.2 B4.4 -.4',
      'A4.2 C5.2 E5.3 G5.1 A5.4 G5.2 E5.2',
      'D5.4 G5.4 -.2 E5.2 D5.2 B4.2',
    ]),
    bass: grooveBass(
      [
        ['F2', 'C3'],
        ['G2', 'D3'],
        ['E2', 'B2'],
        ['A2', 'E3'],
        ['D3', 'A2'],
        ['E2', 'B2'],
        ['F2', 'C3'],
        ['G2', 'D3'],
      ],
      'chill',
    ),
    drums: 'K.....K.S...H...',
  },

  // 5: Склад — «Стальная смена»: тяжёлый драйв, низкий рифф, жёсткие ударные
  {
    bpm: 134,
    leadVoice: 'grit',
    leadGain: 0.055,
    bassGain: 0.11,
    padGain: 0.013,
    chords: [
      [52, 55, 59, 64],
      [52, 55, 59, 64],
      [48, 52, 55, 60],
      [48, 52, 55, 60],
      [55, 59, 62, 67],
      [55, 59, 62, 67],
      [50, 54, 57, 62],
      [50, 54, 57, 62],
    ],
    mel: parseBars([
      'E5.2 -.2 B4.2 E5.2 -.2 G5.2 A5.2 B5.2',
      'B5.2 A5.2 G5.2 E5.2 D5.4 B4.4',
      'C5.2 -.2 G4.2 C5.2 -.2 E5.2 G5.2 A5.2',
      'G5.2 E5.2 C5.2 A4.2 G4.4 -.4',
      'D5.2 -.2 B4.2 D5.2 G5.2 B5.2 A5.2 G5.2',
      'B5.3 A5.1 G5.2 D5.2 B4.4 -.4',
      'A4.2 D5.2 Fs5.2 A5.2 G5.2 Fs5.2 E5.2 D5.2',
      'E5.2 D5.2 B4.2 G4.2 E4.4 -.4',
    ]),
    bass: parseBars([
      'E2.2 E2.2 E2.2 E2.2 E2.2 E2.2 G2.2 E2.2',
      'E2.2 E2.2 E2.2 E2.2 D2.2 E2.2 E2.2 E2.2',
      'C2.2 C2.2 C2.2 C2.2 C2.2 C2.2 D2.2 E2.2',
      'C2.2 C2.2 C2.2 C2.2 C2.2 C2.2 C2.2 C2.2',
      'G2.2 G2.2 G2.2 G2.2 G2.2 G2.2 A2.2 B2.2',
      'G2.2 G2.2 G2.2 G2.2 G2.2 G2.2 G2.2 G2.2',
      'D2.2 D2.2 D2.2 D2.2 D2.2 D2.2 E2.2 Fs2.2',
      'D2.2 D2.2 D2.2 D2.2 E2.2 E2.2 E2.2 E2.2',
    ]),
    drums: 'K..HS..HK.K.S..H',
  },
];

const MUSIC_VOL = 0.58;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private timer: number | null = null;
  private step = 0;
  private nextTime = 0;
  private current = -1;
  private pending = -1;

  muted = false;
  musicEnabled = true;

  unlock(): void {
    try {
      if (!this.ctx) {
        const Ctor: typeof AudioContext | undefined =
          window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        const ctx = new Ctor();
        this.ctx = ctx;

        this.master = ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 1;

        this.sfxGain = ctx.createGain();
        this.sfxGain.gain.value = 0.8;

        this.musicGain = ctx.createGain();
        this.musicGain.gain.value = this.musicEnabled ? MUSIC_VOL : 0;

        // Тёплый мастер-фильтр и мягкое ретро-эхо для фоновой музыки
        this.musicBus = ctx.createGain();
        this.musicBus.gain.value = 1;

        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 2800;
        lp.Q.value = 0.65;

        const delay = ctx.createDelay(1);
        delay.delayTime.value = 0.22;
        const echoLp = ctx.createBiquadFilter();
        echoLp.type = 'lowpass';
        echoLp.frequency.value = 1250;
        const echoFb = ctx.createGain();
        echoFb.gain.value = 0.22;
        const echoWet = ctx.createGain();
        echoWet.gain.value = 0.2;

        this.musicBus.connect(lp);
        lp.connect(this.musicGain);

        this.musicBus.connect(delay);
        delay.connect(echoLp);
        echoLp.connect(echoFb);
        echoFb.connect(delay);
        echoLp.connect(echoWet);
        echoWet.connect(this.musicGain);

        this.sfxGain.connect(this.master);
        this.musicGain.connect(this.master);
        this.master.connect(ctx.destination);

        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        this.noiseBuf = buf;
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      if (this.pending >= 0) {
        const p = this.pending;
        this.pending = -1;
        this.playMusic(p);
      }
    } catch {
      this.ctx = null;
    }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.02);
  }

  setMusicEnabled(on: boolean): void {
    this.musicEnabled = on;
    if (this.musicGain && this.ctx) this.musicGain.gain.setTargetAtTime(on ? MUSIC_VOL : 0, this.ctx.currentTime, 0.05);
  }

  private playLead(freq: number, t: number, dur: number, voice: LeadVoice, gain: number): void {
    const ctx = this.ctx;
    const dest = this.musicBus;
    if (!ctx || !dest) return;

    if (voice === 'bell') {
      this.envOsc(freq, t, dur * 1.15, 'sine', gain, 0.01, dest);
      this.envOsc(freq * 2, t, dur * 0.65, 'triangle', gain * 0.22, 0.008, dest);
    } else if (voice === 'flute') {
      this.envOsc(freq, t, dur * 1.05, 'triangle', gain, 0.024, dest);
      this.envOsc(freq, t, dur * 0.95, 'sine', gain * 0.35, 0.03, dest);
    } else if (voice === 'grit') {
      // Грубый фильтрованный квадрат с расстроенным вторым осциллятором и суб-слоем
      const o = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = 'square';
      o2.type = 'square';
      o2.detune.value = 9;
      o.frequency.setValueAtTime(freq, t);
      o2.frequency.setValueAtTime(freq, t);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(2100, t);
      f.frequency.exponentialRampToValueAtTime(750, t + Math.max(0.05, dur * 0.85));
      f.Q.value = 0.8;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.008);
      g.gain.exponentialRampToValueAtTime(gain * 0.6, t + Math.max(0.03, dur * 0.5));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f);
      o2.connect(f);
      f.connect(g);
      g.connect(dest);
      o.start(t);
      o2.start(t);
      o.stop(t + dur + 0.04);
      o2.stop(t + dur + 0.04);
      this.envOsc(freq / 2, t, dur * 0.9, 'triangle', gain * 0.5, 0.01, dest);
    } else {
      // Фильтрованный мягкий ретро-импульс без резких верхов
      const o = ctx.createOscillator();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(freq, t);
      f.type = 'lowpass';
      f.frequency.setValueAtTime(2400, t);
      f.frequency.exponentialRampToValueAtTime(1050, t + Math.max(0.05, dur * 0.8));
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(gain, t + 0.012);
      g.gain.exponentialRampToValueAtTime(gain * 0.55, t + Math.max(0.03, dur * 0.5));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(f);
      f.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + dur + 0.04);

      this.envOsc(freq, t, dur, 'triangle', gain * 0.45, 0.012, dest);
    }
  }

  private playBass(freq: number, t: number, dur: number, gain: number): void {
    const dest = this.musicBus;
    if (!dest) return;
    this.envOsc(freq, t, dur, 'triangle', gain, 0.01, dest);
    this.envOsc(freq, t, dur * 0.85, 'sine', gain * 0.45, 0.01, dest);
  }

  private envOsc(freq: number, t: number, dur: number, type: Wave, gain: number, atk: number, dest: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(atk, dur * 0.4));
    g.gain.exponentialRampToValueAtTime(gain * 0.55, t + Math.max(atk + 0.01, dur * 0.55));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.04);
  }

  private playDrum(ch: string, t: number): void {
    const ctx = this.ctx;
    const dest = this.musicBus;
    if (!ctx || !dest) return;

    if (ch === 'K') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(122, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.09);
      g.gain.setValueAtTime(0.16, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.12);
    } else if (ch === 'S') {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(185, t);
      o.frequency.exponentialRampToValueAtTime(92, t + 0.055);
      og.gain.setValueAtTime(0.048, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      o.connect(og);
      og.connect(dest);
      o.start(t);
      o.stop(t + 0.08);

      if (this.noiseBuf) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuf;
        src.loop = true;
        const f = ctx.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.value = 1700;
        f.Q.value = 1.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.032, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
        src.connect(f);
        f.connect(g);
        g.connect(dest);
        src.start(t);
        src.stop(t + 0.08);
      }
    } else if (ch === 'H' && this.noiseBuf) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 4600;
      f.Q.value = 2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.012, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
      src.connect(f);
      f.connect(g);
      g.connect(dest);
      src.start(t);
      src.stop(t + 0.04);
    }
  }

  private tone(freq: number, dur: number, type: Wave = 'square', gain = 0.1, delay = 0, slideTo?: number): void {
    const ctx = this.ctx;
    const dest = this.sfxGain;
    if (!ctx || !dest) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.setValueAtTime(gain, t + Math.max(0.006, dur * 0.5));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  private noise(dur: number, freq: number, gain: number, delay = 0, sweepTo?: number, highpass = false): void {
    const ctx = this.ctx;
    const dest = this.sfxGain;
    if (!ctx || !dest || !this.noiseBuf) return;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = highpass ? 'highpass' : 'lowpass';
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(Math.max(20, sweepTo), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  sfx(name: SfxName, n = 1): void {
    if (!this.ctx) return;
    switch (name) {
      case 'studio': {
        // Тёплая ретро-заставка Retro Nastya studio
        const notes = [72, 76, 79, 84];
        notes.forEach((m, i) => {
          const d = i * 0.085;
          this.tone(hz(m), i === 3 ? 0.55 : 0.16, 'sine', 0.11, d);
          this.tone(hz(m + 12), i === 3 ? 0.45 : 0.12, 'triangle', 0.035, d);
        });
        this.tone(hz(79), 0.5, 'triangle', 0.05, 0.255);
        break;
      }
      case 'move':
        this.tone(560, 0.045, 'square', 0.045);
        break;
      case 'select':
        this.tone(660, 0.06, 'square', 0.065);
        this.tone(990, 0.09, 'square', 0.065, 0.06);
        break;
      case 'back':
        this.tone(440, 0.06, 'square', 0.055);
        this.tone(330, 0.09, 'square', 0.055, 0.06);
        break;
      case 'drop':
        this.tone(620, 0.14, 'square', 0.05, 0, 240);
        this.noise(0.14, 2200, 0.05, 0, 500);
        break;
      case 'land':
        this.tone(150, 0.14, 'triangle', 0.26, 0, 48);
        this.noise(0.07, 700, 0.13);
        break;
      case 'line': {
        const seq = [72, 76, 79, 84, 88, 91, 96];
        const count = Math.min(seq.length, 4 + Math.max(0, n - 1) * 2);
        for (let i = 0; i < count; i++) this.tone(hz(seq[i]), 0.11, 'square', 0.08, i * 0.055);
        this.noise(0.25, 5000, 0.05, 0, 800, true);
        break;
      }
      case 'tick':
        this.tone(1250, 0.03, 'square', 0.04);
        break;
      case 'fuse':
        this.noise(0.3, 3500, 0.035, 0, 1500, true);
        break;
      case 'explosion':
        this.noise(0.55, 1400, 0.38, 0, 70);
        this.tone(95, 0.45, 'sine', 0.34, 0, 26);
        this.tone(210, 0.12, 'square', 0.08, 0, 60);
        break;
      case 'gold':
        [84, 88, 91, 96].forEach((m, i) => this.tone(hz(m), 0.09, 'triangle', 0.11, i * 0.045));
        break;
      case 'lifeLost':
        this.tone(420, 0.62, 'sawtooth', 0.1, 0, 70);
        this.tone(210, 0.5, 'square', 0.06, 0.05, 50);
        this.noise(0.3, 500, 0.12);
        break;
      case 'warning':
        this.tone(880, 0.09, 'square', 0.075);
        this.tone(880, 0.09, 'square', 0.075, 0.16);
        break;
      case 'count':
        this.tone(440, 0.1, 'square', 0.1);
        break;
      case 'go':
        this.tone(880, 0.22, 'square', 0.11);
        this.tone(1320, 0.22, 'triangle', 0.08, 0.02);
        break;
      case 'levelClear': {
        const mel = [72, 76, 79, 84, 79, 84];
        const dur = [0.12, 0.12, 0.12, 0.28, 0.12, 0.5];
        let at = 0;
        mel.forEach((m, i) => {
          this.tone(hz(m), dur[i], 'square', 0.09, at);
          this.tone(hz(m - 12), dur[i], 'triangle', 0.1, at);
          at += dur[i];
        });
        break;
      }
      case 'victory': {
        const mel = [72, 72, 72, 76, 79, 76, 79, 84];
        const dur = [0.11, 0.11, 0.11, 0.11, 0.22, 0.11, 0.11, 0.7];
        let at = 0;
        mel.forEach((m, i) => {
          this.tone(hz(m), dur[i], 'square', 0.09, at);
          this.tone(hz(m - 12), dur[i], 'triangle', 0.11, at);
          if (i >= 4) this.tone(hz(m + 4), dur[i], 'triangle', 0.05, at);
          at += dur[i];
        });
        break;
      }
      case 'gameOver':
        [64, 63, 62, 61, 60].forEach((m, i) => this.tone(hz(m), 0.3, 'triangle', 0.13, i * 0.26));
        this.tone(hz(36), 1.2, 'triangle', 0.12, 1.25);
        break;
      case 'pause':
        this.tone(600, 0.06, 'square', 0.06);
        this.tone(450, 0.08, 'square', 0.06, 0.06);
        break;
      case 'resume':
        this.tone(450, 0.06, 'square', 0.06);
        this.tone(680, 0.08, 'square', 0.06, 0.06);
        break;
      case 'crush':
        this.tone(110, 0.22, 'square', 0.12, 0, 38);
        this.tone(70, 0.3, 'sine', 0.25, 0, 30);
        this.noise(0.22, 1100, 0.26, 0, 120);
        break;
      case 'slide':
        this.tone(1500, 0.2, 'sine', 0.045, 0, 650);
        this.noise(0.18, 6500, 0.025, 0, 2500, true);
        break;
      case 'laser':
        this.tone(1900, 0.38, 'sawtooth', 0.05, 0, 260);
        this.tone(950, 0.34, 'square', 0.04, 0.02, 2200);
        this.noise(0.35, 4500, 0.06, 0, 900, true);
        break;
      case 'sky':
        this.tone(1250, 0.6, 'sine', 0.045, 0, 520);
        this.tone(1260, 0.6, 'triangle', 0.02, 0.02, 530);
        break;
      case 'jump':
        this.tone(250, 0.14, 'triangle', 0.07, 0, 630);
        break;
      case 'push':
        this.noise(0.13, 850, 0.07, 0, 280);
        this.tone(130, 0.09, 'triangle', 0.075, 0, 85);
        break;
      case 'blocked':
        this.tone(140, 0.09, 'triangle', 0.065);
        this.tone(105, 0.08, 'triangle', 0.045, 0.06);
        break;
    }
  }

  playMusic(track: number): void {
    if (track < 0 || track >= TRACKS.length) return;
    if (this.current === track && (this.timer !== null || this.pending === track)) return;
    this.stopMusic();
    this.current = track;
    if (!this.ctx) {
      this.pending = track;
      return;
    }
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.timer = window.setInterval(() => this.schedule(), 40);
  }

  stopMusic(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.current = -1;
    this.pending = -1;
  }

  private schedule(): void {
    const ctx = this.ctx;
    const tr = TRACKS[this.current];
    if (!ctx || !tr) return;
    if (this.nextTime < ctx.currentTime - 0.3) this.nextTime = ctx.currentTime + 0.05;
    const stepDur = 60 / tr.bpm / 4;
    while (this.nextTime < ctx.currentTime + 0.18) {
      this.playStep(tr, this.step, this.nextTime, stepDur);
      this.step = (this.step + 1) % 128;
      this.nextTime += stepDur;
    }
  }

  private playStep(tr: Track, step: number, t: number, stepDur: number): void {
    const dest = this.musicBus;
    if (!dest) return;

    const bar = Math.floor(step / 16) % tr.chords.length;
    const inBar = step % 16;
    const chord = tr.chords[bar];

    const mel = tr.mel[step];
    if (mel) this.playLead(hz(mel.midi), t, stepDur * mel.dur * 0.92, tr.leadVoice, tr.leadGain);

    const bass = tr.bass[step];
    if (bass) this.playBass(hz(bass.midi), t, stepDur * bass.dur * 0.88, tr.bassGain);

    if (inBar === 0) {
      // Мягкая гармоническая подложка аккордом в начале такта
      this.envOsc(hz(chord[1]), t, stepDur * 14, 'triangle', tr.padGain, 0.05, dest);
      this.envOsc(hz(chord[2]), t, stepDur * 14, 'triangle', tr.padGain * 0.9, 0.05, dest);
      if (chord[3]) this.envOsc(hz(chord[3]), t, stepDur * 12, 'sine', tr.padGain * 0.7, 0.06, dest);
    } else if (inBar === 8 && tr.leadVoice !== 'bell') {
      // Тихое лёгкое эхо аккорда на слабую долю
      this.envOsc(hz(chord[2]), t, stepDur * 6, 'triangle', tr.padGain * 0.75, 0.03, dest);
    }

    const d = tr.drums[inBar];
    if (d && d !== '.') this.playDrum(d, t);
  }
}

export const audio = new AudioEngine();
