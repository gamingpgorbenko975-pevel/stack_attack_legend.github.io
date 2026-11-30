import {
  CANVAS_H,
  CANVAS_W,
  CELL,
  CRATE_HANG_Y,
  FIELD_BOTTOM,
  FIELD_TOP,
  GRAVITY,
  KIND_COLORS,
  ROWS,
  TOTAL_LEVELS,
  type Crate,
  type CrateKind,
  type LevelConfig,
  type LevelStats,
  type LifeLostReason,
  type Particle,
  type Phase,
  type Piece,
  type Popup,
} from './types';
import { SHAPES, makeMono, makeShape } from './pieces';
import type { AudioEngine } from './audio';

/** Жёсткая фигура, сброшенная краном. x — центр, y — верх. */
export interface FallingPiece {
  x: number;
  y: number;
  vy: number;
  piece: Piece;
}

/** Отдельный ящик, падающий сам по себе (осыпь фигуры, парашют, скольжение льда). */
export interface Loose {
  x: number;
  y: number;
  vy: number;
  kind: CrateKind;
  col: number;
  chute: boolean;
  crush: number;
  slides: number;
  slideTo: number;
}

export interface SkyWarn {
  col: number;
  t: number;
  kind: CrateKind;
}

export interface Bump {
  col: number;
  row: number;
  t: number;
}

export interface Held {
  left: boolean;
  right: boolean;
}

export interface GameEvents {
  onPhase?: (p: Phase) => void;
  onCountdown?: (n: number) => void;
  onLifeLost?: (r: LifeLostReason) => void;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const MAX_PARTICLES = 340;
const CONFETTI = ['#FFD166', '#FF8A2B', '#E8574A', '#5BBF6A', '#6EC1E4', '#F5E9C9'];
const CHUTE_SPEED = 105;
const SLIDE_SPEED = 180;

export class Game {
  readonly cfg: LevelConfig;
  readonly fieldLeft: number;
  readonly fieldRight: number;
  readonly centerX: number;
  readonly introDelay: number;

  columns: Crate[][] = [];
  crane = { x: 0, dir: 1, warn: false };
  carrying: Piece | null = null;
  next: Piece;
  falling: FallingPiece | null = null;
  loose: Loose[] = [];
  skyWarns: SkyWarn[] = [];
  particles: Particle[] = [];
  popups: Popup[] = [];
  bumps: Bump[] = [];
  clearingRows: number[] = [];
  clearT = 0;
  laserRow = -1;
  holdT = 0;

  score: number;
  lines = 0;
  lives: number;
  combo = 0;
  maxCombo = 0;
  time = 0;
  timeLeft: number;
  crates = 0;
  bombs = 0;

  phase: Phase = 'intro';
  phaseT = 0;
  countdown = 4;
  shake = 0;
  redFlash = 0;
  whiteFlash = 0;
  wind = 0;
  lastReason: LifeLostReason = 'fall';
  stats: LevelStats | null = null;
  ceilWarned = false;
  events: GameEvents = {};

  private spawnTimer = 0;
  private jitterT = 3;
  private skyT = 0;
  private landSfxT = 0;
  private history: CrateKind[] = [];
  private bufferedDrop = false;

  constructor(cfg: LevelConfig, score: number, lives: number, private audio: AudioEngine) {
    this.cfg = cfg;
    this.score = score;
    this.lives = lives;
    this.fieldLeft = (CANVAS_W - cfg.width * CELL) / 2;
    this.fieldRight = this.fieldLeft + cfg.width * CELL;
    this.centerX = (this.fieldLeft + this.fieldRight) / 2;
    this.timeLeft = cfg.timeLimit;
    this.introDelay = cfg.novelties.length > 0 ? 1.6 : 0;
    for (let c = 0; c < cfg.width; c++) this.columns.push([]);
    this.crane.x = this.centerX;
    this.crane.dir = Math.random() < 0.5 ? -1 : 1;
    this.buildGarbage();
    this.carrying = this.randomPiece();
    this.next = this.randomPiece();
    this.jitterT = rand(2, 4);
    this.holdT = cfg.autoDrop;
    this.skyT = cfg.skyEvery > 0 ? cfg.skyEvery * 0.6 : 0;
  }

  get maxHeight(): number {
    let m = 0;
    for (const c of this.columns) if (c.length > m) m = c.length;
    return m;
  }

  get overEdge(): boolean {
    const half = ((this.carrying?.w ?? 1) * CELL) / 2;
    return this.crane.x - half < this.fieldLeft - 1 || this.crane.x + half > this.fieldRight + 1;
  }

  colAt(x: number): number {
    const c = Math.floor((x - this.fieldLeft) / CELL);
    return c >= 0 && c < this.cfg.width ? c : -1;
  }

  colCenter(c: number): number {
    return this.fieldLeft + c * CELL + CELL / 2;
  }

  // ---------- управление ----------

  startNow(): void {
    if (this.phase !== 'intro') return;
    this.countdown = 0;
    this.audio.sfx('go');
    this.events.onCountdown?.(0);
    this.setPhase('playing');
  }

  togglePause(): void {
    if (this.phase === 'playing') {
      this.audio.sfx('pause');
      this.setPhase('paused');
    } else if (this.phase === 'paused') {
      this.audio.sfx('resume');
      this.setPhase('playing');
    }
  }

  drop(): void {
    if (this.phase === 'clearing') {
      this.bufferedDrop = true;
      return;
    }
    if (this.phase !== 'playing' || !this.carrying || this.falling) return;
    this.falling = { x: this.crane.x, y: CRATE_HANG_Y, vy: 0, piece: this.carrying };
    this.carrying = null;
    this.spawnTimer = this.cfg.spawnDelay;
    this.audio.sfx('drop');
  }

  // ---------- обновление ----------

  update(dt: number, held: Held): void {
    this.phaseT += dt;
    this.shake = Math.max(0, this.shake - 40 * dt);
    this.redFlash = Math.max(0, this.redFlash - dt / 1.3);
    this.whiteFlash = Math.max(0, this.whiteFlash - dt * 3);
    this.landSfxT = Math.max(0, this.landSfxT - dt);
    this.updateFx(dt);

    switch (this.phase) {
      case 'intro': {
        this.moveCrane(dt, false, false);
        const tt = this.phaseT - this.introDelay;
        const n = tt < 0 ? 3 : 3 - Math.floor(tt);
        if (n !== this.countdown) {
          this.countdown = n;
          if (n > 0) {
            this.audio.sfx('count');
            this.events.onCountdown?.(n);
          }
        }
        if (tt >= 3) this.startNow();
        break;
      }
      case 'playing':
        this.updatePlaying(dt, held);
        break;
      case 'clearing':
        this.clearT += dt;
        if (this.clearT >= (this.laserRow >= 0 ? 0.55 : 0.45)) this.finishClear();
        break;
      case 'lifeLost':
        if (this.phaseT >= 1.5) this.afterLifeLost();
        break;
      case 'victory':
        if (Math.random() < 0.6) this.confetti();
        break;
      default:
        break;
    }
  }

  private updatePlaying(dt: number, held: Held): void {
    this.time += dt;
    if (this.cfg.timeLimit > 0) {
      const prev = this.timeLeft;
      this.timeLeft -= dt;
      if (this.timeLeft <= 10 && Math.ceil(prev) !== Math.ceil(this.timeLeft)) this.audio.sfx('tick');
      if (this.timeLeft <= 0) {
        this.timeLeft = 0;
        this.loseLife('time');
        return;
      }
    }

    this.moveCrane(dt, held.left, held.right);

    let w = this.cfg.wind;
    if (this.cfg.mods.includes('gust')) w *= 0.7 + 0.5 * Math.sin(this.time * 1.1);
    this.wind = w;

    // Нетерпеливый кран: сам сбрасывает груз
    if (this.carrying && !this.falling && this.cfg.autoDrop > 0) {
      const prev = this.holdT;
      this.holdT -= dt;
      if (this.holdT < 1.5 && Math.ceil(prev * 2) !== Math.ceil(this.holdT * 2)) this.audio.sfx('tick');
      if (this.holdT <= 0) {
        this.drop();
        if (this.phase !== 'playing') return;
      }
    }

    const f = this.falling;
    if (f) {
      f.vy += GRAVITY * dt;
      f.x += w * dt;
      f.y += f.vy * dt;
      this.checkPieceLanding(f);
      if (this.phase !== 'playing') return;
    } else if (!this.carrying) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.carrying = this.next;
        this.next = this.randomPiece();
        this.holdT = this.cfg.autoDrop;
      }
    }

    this.updateLoose(dt);
    if (this.phase !== 'playing') return;
    this.updateSky(dt);
    if (this.phase !== 'playing') return;
    this.updateFuses(dt);
  }

  private moveCrane(dt: number, left: boolean, right: boolean): void {
    const { speed, margin } = this.cfg;
    const half = ((this.carrying?.w ?? 1) * CELL) / 2;
    const minX = this.fieldLeft - margin * CELL + half;
    const maxX = this.fieldRight + margin * CELL - half;
    let v = this.crane.dir * speed;
    if (left !== right) {
      v = (left ? -1 : 1) * speed * 1.5;
      this.crane.dir = left ? -1 : 1;
    }
    this.crane.x += v * dt;
    if (this.crane.x >= maxX) {
      this.crane.x = maxX;
      this.crane.dir = -1;
    } else if (this.crane.x <= minX) {
      this.crane.x = minX;
      this.crane.dir = 1;
    }
    if (this.cfg.mods.includes('jitter')) {
      this.jitterT -= dt;
      this.crane.warn = this.jitterT < 0.45;
      if (this.jitterT <= 0) {
        this.crane.dir *= -1;
        this.jitterT = rand(2.2, 4.5);
        this.audio.sfx('tick');
      }
    }
  }

  // ---------- генерация груза ----------

  private randomKind(): CrateKind {
    const c = this.cfg;
    const table: [CrateKind, number][] = [
      ['bomb', c.bombChance],
      ['steel', c.steelChance],
      ['gold', c.goldChance],
      ['heavy', c.heavyChance],
      ['ice', c.iceChance],
      ['laser', c.laserChance],
    ];
    const sum = table.reduce((s, [, p]) => s + p, 0);
    const k = sum > 0.85 ? 0.85 / sum : 1;
    let r = Math.random();
    let kind: CrateKind = 'wood';
    for (const [name, p] of table) {
      if (r < p * k) {
        kind = name;
        break;
      }
      r -= p * k;
    }
    if (kind === 'bomb' && this.history[0] === 'bomb' && this.history[1] === 'bomb') kind = 'wood';
    if (kind === 'laser' && this.history[0] === 'laser') kind = 'wood';
    this.history.unshift(kind);
    this.history.length = 2;
    return kind;
  }

  private randomPiece(): Piece {
    const pool = this.cfg.shapePool.filter((id) => (SHAPES[id]?.w ?? 9) <= this.cfg.width);
    if (pool.length > 0 && Math.random() < this.cfg.shapeChance) {
      const id = pool[Math.floor(Math.random() * pool.length)];
      const steel = Math.random() < this.cfg.steelChance * 0.5;
      const p = makeShape(id, steel ? 'steel' : 'wood');
      if (!steel && Math.random() < this.cfg.goldChance * 1.5) {
        p.cells[Math.floor(Math.random() * p.cells.length)].kind = 'gold';
      }
      return p;
    }
    return makeMono(this.randomKind());
  }

  private buildGarbage(): void {
    const { garbage, garbageDensity, width } = this.cfg;
    for (let r = 0; r < garbage; r++) {
      for (let c = 0; c < width; c++) {
        if (Math.random() < garbageDensity) {
          this.columns[c].push({ kind: Math.random() < 0.3 ? 'steel' : 'wood', fuse: -1 });
        }
      }
    }
    for (let r = 0; r < garbage; r++) {
      let guard = 0;
      while (this.columns.every((col) => col.length > r) && guard++ < 30) {
        const c = Math.floor(Math.random() * width);
        this.columns[c].splice(r, 1);
      }
    }
  }

  // ---------- падение фигур и ящиков ----------

  private checkPieceLanding(f: FallingPiece): void {
    const p = f.piece;
    const left = f.x - (p.w * CELL) / 2;
    let overshoot = -Infinity;
    let anyIn = false;
    for (const c of p.cells) {
      const col = this.colAt(left + c.dx * CELL + CELL / 2);
      if (col < 0) continue;
      anyIn = true;
      const top = FIELD_BOTTOM - this.columns[col].length * CELL;
      const bottom = f.y + (c.dy + 1) * CELL;
      overshoot = Math.max(overshoot, bottom - top);
    }
    if (anyIn && overshoot >= 0) {
      f.y -= overshoot;
      this.breakPiece(f);
    } else if (!anyIn && f.y + p.h * CELL >= FIELD_BOTTOM + 14) {
      for (const c of p.cells) this.shatter(left + c.dx * CELL + CELL / 2, FIELD_BOTTOM + 6, c.kind);
      this.falling = null;
      this.loseLife('fall');
    }
  }

  /** Фигура коснулась стака — рассыпается на отдельные ящики, которые сами осыпаются. */
  private breakPiece(f: FallingPiece): void {
    const p = f.piece;
    const left = f.x - (p.w * CELL) / 2;
    for (const c of p.cells) {
      const cx = left + c.dx * CELL + CELL / 2;
      const col = this.colAt(cx);
      this.loose.push({
        x: col >= 0 ? this.colCenter(col) : cx,
        y: f.y + c.dy * CELL,
        vy: col >= 0 ? 0 : f.vy,
        kind: c.kind,
        col,
        chute: false,
        crush: c.kind === 'heavy' ? 1 : 0,
        slides: 0,
        slideTo: -1,
      });
    }
    if (p.cells.length > 1) this.shake = Math.max(this.shake, 3);
    this.falling = null;
  }

  private updateLoose(dt: number): void {
    if (this.loose.length === 0) return;
    this.loose.sort((a, b) => b.y - a.y);
    for (let i = 0; i < this.loose.length; i++) {
      const l = this.loose[i];
      if (l.slideTo >= 0) {
        const tx = this.colCenter(l.slideTo);
        const dir = tx > l.x ? 1 : -1;
        l.x += dir * SLIDE_SPEED * dt;
        if ((dir > 0 && l.x >= tx) || (dir < 0 && l.x <= tx)) {
          l.x = tx;
          l.col = l.slideTo;
          l.slideTo = -1;
          l.vy = 0;
        }
        if (Math.random() < 0.5) this.sparkle(l.x - dir * 14, l.y + CELL - 2, '#BDF0FF', 1);
        continue;
      }
      l.vy += GRAVITY * dt;
      if (l.chute) l.vy = Math.min(l.vy, CHUTE_SPEED);
      l.y += l.vy * dt;
      if (l.col >= 0) {
        const top = FIELD_BOTTOM - this.columns[l.col].length * CELL;
        if (l.y + CELL >= top) {
          l.y = top - CELL;
          const keep = this.landLoose(l);
          if (!keep) {
            const idx = this.loose.indexOf(l);
            if (idx >= 0) {
              this.loose.splice(idx, 1);
              i = idx - 1;
            }
          }
          if (this.phase !== 'playing') return;
        }
      } else if (l.y + CELL >= FIELD_BOTTOM + 14) {
        this.shatter(l.x, FIELD_BOTTOM + 6, l.kind);
        this.loose.splice(i, 1);
        this.loseLife('fall');
        return;
      }
    }
  }

  /** Возвращает true, если ящик продолжает двигаться (пресс пробил, лёд скользит). */
  private landLoose(l: Loose): boolean {
    const col = this.columns[l.col];
    const row = col.length;
    const x = this.fieldLeft + l.col * CELL;

    if (l.kind === 'heavy' && l.crush > 0 && row > 0) {
      const below = col[row - 1];
      if (below.kind !== 'steel') {
        col.pop();
        l.crush--;
        l.vy = 140;
        l.chute = false;
        const by = FIELD_BOTTOM - row * CELL;
        this.debris(x + 16, by + 16, KIND_COLORS[below.kind], 9);
        this.dust(x + 16, by + CELL, 6);
        this.shake = Math.max(this.shake, 6);
        this.audio.sfx('crush');
        this.addScore(15, { x: x + 16, y: by - 4, text: 'ПРЕСС!', color: '#C7D0DA' });
        return true;
      }
    }

    if (l.kind === 'ice' && l.slides < 4) {
      const cands = [l.col - 1, l.col + 1].filter((c) => c >= 0 && c < this.cfg.width && this.columns[c].length < row);
      if (cands.length > 0) {
        cands.sort((a, b) => this.columns[a].length - this.columns[b].length);
        let target = cands[0];
        if (cands.length === 2 && this.columns[cands[0]].length === this.columns[cands[1]].length) {
          target = cands[Math.random() < 0.5 ? 0 : 1];
        }
        l.slideTo = target;
        l.slides++;
        l.vy = 0;
        l.chute = false;
        this.audio.sfx('slide');
        return true;
      }
    }

    const crate: Crate = { kind: l.kind, fuse: l.kind === 'bomb' ? 2.2 : -1 };
    col.push(crate);
    this.crates++;
    const y = FIELD_BOTTOM - (row + 1) * CELL;
    this.bumps.push({ col: l.col, row, t: 0 });
    this.dust(x + 16, y + CELL, l.chute ? 4 : 7);
    if (this.landSfxT <= 0) {
      this.audio.sfx('land');
      this.landSfxT = 0.06;
    }
    this.shake = Math.max(this.shake, 2);
    this.addScore(10);
    if (l.kind === 'gold') {
      this.addScore(50, { x: x + 16, y: y - 6, text: '+50', color: '#FFD166' });
      this.sparkle(x + 16, y + 16, '#FFD166', 12);
      this.audio.sfx('gold');
    }
    if (l.kind === 'bomb') this.audio.sfx('fuse');

    if (col.length >= ROWS) {
      this.loseLife('ceiling');
      return false;
    }
    const maxH = this.maxHeight;
    if (maxH >= ROWS - 2) {
      if (!this.ceilWarned) {
        this.ceilWarned = true;
        this.audio.sfx('warning');
        this.popups.push({ x: this.centerX, y: FIELD_TOP + 24, text: 'ВЫСОКО!', life: 1.2, color: '#FF6B5B' });
      }
    } else {
      this.ceilWarned = false;
    }
    if (l.kind === 'laser') {
      this.fireLaser(row);
      return false;
    }
    this.checkLines();
    return false;
  }

  // ---------- груз с неба ----------

  private updateSky(dt: number): void {
    if (this.cfg.skyEvery <= 0) return;
    this.skyT -= dt;
    if (this.skyT <= 0) {
      this.skyT = this.cfg.skyEvery * rand(0.8, 1.2);
      const cands: number[] = [];
      const weights: number[] = [];
      for (let c = 0; c < this.cfg.width; c++) {
        const len = this.columns[c].length;
        if (len <= ROWS - 3 && !this.skyWarns.some((w) => w.col === c) && !this.loose.some((l) => l.col === c && l.chute)) {
          cands.push(c);
          weights.push(ROWS - len);
        }
      }
      if (cands.length > 0) {
        const total = weights.reduce((a, b) => a + b, 0);
        let r = Math.random() * total;
        let col = cands[0];
        for (let i = 0; i < cands.length; i++) {
          if (r < weights[i]) {
            col = cands[i];
            break;
          }
          r -= weights[i];
        }
        const roll = Math.random();
        let kind: CrateKind = 'wood';
        if (roll < 0.12) kind = 'gold';
        else if (roll < 0.27) kind = 'steel';
        else if (roll < 0.33 && this.cfg.bombChance > 0) kind = 'bomb';
        this.skyWarns.push({ col, t: 1.4, kind });
        this.audio.sfx('sky');
      }
    }
    for (let i = this.skyWarns.length - 1; i >= 0; i--) {
      const w = this.skyWarns[i];
      w.t -= dt;
      if (w.t <= 0) {
        this.skyWarns.splice(i, 1);
        this.loose.push({
          x: this.colCenter(w.col),
          y: FIELD_TOP - CELL - 6,
          vy: 30,
          kind: w.kind,
          col: w.col,
          chute: true,
          crush: 0,
          slides: 0,
          slideTo: -1,
        });
      }
    }
  }

  // ---------- линии ----------

  private checkLines(): void {
    const rows: number[] = [];
    for (let r = 0; r < ROWS; r++) {
      if (this.columns.every((c) => c.length > r)) rows.push(r);
    }
    if (rows.length === 0) return;
    this.clearingRows = rows;
    this.clearT = 0;
    this.audio.sfx('line', rows.length);
    this.setPhase('clearing');
  }

  private fireLaser(row: number): void {
    const rows = new Set<number>([row]);
    for (let r = 0; r < ROWS; r++) {
      if (this.columns.every((c) => c.length > r)) rows.add(r);
    }
    this.clearingRows = [...rows].sort((a, b) => a - b);
    this.laserRow = row;
    this.clearT = 0;
    this.whiteFlash = 0.3;
    this.shake = Math.max(this.shake, 4);
    this.audio.sfx('laser');
    this.setPhase('clearing');
  }

  private finishClear(): void {
    const rows = this.clearingRows;
    const n = rows.length;
    const wasLaser = this.laserRow >= 0;
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    const base = [0, 100, 300, 600, 1000][Math.min(n, 4)];
    const mult = 1 + (this.cfg.index - 1) * 0.1;
    const comboMult = 1 + 0.25 * (this.combo - 1);
    let gained = Math.round(base * mult * comboMult);
    for (let i = rows.length - 1; i >= 0; i--) {
      const r = rows[i];
      for (let c = 0; c < this.cfg.width; c++) {
        const col = this.columns[c];
        if (col.length > r) {
          const cr = col[r];
          if (cr.kind === 'gold') gained += 300;
          this.debris(this.fieldLeft + c * CELL + 16, FIELD_BOTTOM - (r + 1) * CELL + 16, KIND_COLORS[cr.kind], 5);
          col.splice(r, 1);
        }
      }
    }
    this.lines += n;
    this.clearingRows = [];
    this.laserRow = -1;
    this.shake = Math.max(this.shake, 3 + n);
    this.addScore(gained, {
      x: this.centerX,
      y: FIELD_TOP + 70,
      text: `+${gained}`,
      color: n >= 2 ? '#FFD166' : '#FFFFFF',
    });
    if (wasLaser) {
      this.popups.push({ x: this.centerX, y: FIELD_TOP + 48, text: 'МОЛНИЯ!', life: 1.3, color: '#D9C2FF' });
    }
    if (this.combo >= 2) {
      this.popups.push({ x: this.centerX, y: FIELD_TOP + 92, text: `КОМБО x${this.combo}`, life: 1.3, color: '#FF9F43' });
    }
    this.setPhase('playing');
    if (this.lines >= this.cfg.target) {
      this.completeLevel();
      return;
    }
    if (this.bufferedDrop) {
      this.bufferedDrop = false;
      this.drop();
    }
  }

  // ---------- бомбы ----------

  private updateFuses(dt: number): void {
    const ready: Crate[] = [];
    for (let c = 0; c < this.cfg.width; c++) {
      const col = this.columns[c];
      for (let r = 0; r < col.length; r++) {
        const cr = col[r];
        if (cr.fuse > 0) {
          const prev = cr.fuse;
          cr.fuse -= dt;
          if (cr.fuse > 0 && Math.ceil(prev * 2.5) !== Math.ceil(cr.fuse * 2.5)) this.audio.sfx('tick');
          if (cr.fuse <= 0) ready.push(cr);
        }
      }
    }
    for (const cr of ready) {
      const pos = this.findCrate(cr);
      if (pos) this.explode(pos.c, pos.r);
    }
  }

  private findCrate(cr: Crate): { c: number; r: number } | null {
    for (let c = 0; c < this.cfg.width; c++) {
      const r = this.columns[c].indexOf(cr);
      if (r >= 0) return { c, r };
    }
    return null;
  }

  private explode(c: number, r: number): void {
    const chain: Crate[] = [];
    let destroyed = 0;
    const boom = (cc: number, rr: number): void => {
      const targets: { c: number; crate: Crate }[] = [];
      for (let dc = -1; dc <= 1; dc++) {
        const col = this.columns[cc + dc];
        if (!col) continue;
        for (let dr = -1; dr <= 1; dr++) {
          const cr = col[rr + dr];
          if (!cr || cr.kind === 'steel') continue;
          if (cr.kind === 'bomb' && !(dc === 0 && dr === 0)) {
            chain.push(cr);
            continue;
          }
          targets.push({ c: cc + dc, crate: cr });
        }
      }
      const withIdx = targets
        .map((t) => ({ ...t, idx: this.columns[t.c].indexOf(t.crate) }))
        .filter((t) => t.idx >= 0)
        .sort((a, b) => b.idx - a.idx);
      for (const t of withIdx) {
        this.columns[t.c].splice(t.idx, 1);
        destroyed++;
        this.debris(this.fieldLeft + t.c * CELL + 16, FIELD_BOTTOM - (t.idx + 1) * CELL + 16, KIND_COLORS[t.crate.kind], 4);
      }
      this.explosionFx(this.fieldLeft + cc * CELL + 16, FIELD_BOTTOM - (rr + 1) * CELL + 16);
      this.bombs++;
    };
    boom(c, r);
    let guard = 0;
    while (chain.length && guard++ < 60) {
      const cr = chain.shift();
      if (!cr) break;
      const pos = this.findCrate(cr);
      if (pos) boom(pos.c, pos.r);
    }
    if (destroyed > 0) {
      this.addScore(destroyed * 25);
      if (destroyed >= 4) {
        this.popups.push({ x: this.centerX, y: FIELD_TOP + 46, text: `БУМ! +${destroyed * 25}`, life: 1.2, color: '#FF9F43' });
      }
    }
    this.shake = Math.max(this.shake, 7);
    this.whiteFlash = 0.35;
    this.audio.sfx('explosion');
  }

  // ---------- жизни и уровни ----------

  private loseLife(reason: LifeLostReason): void {
    this.lives = Math.max(0, this.lives - 1);
    this.lastReason = reason;
    this.combo = 0;
    if (this.falling) {
      const f = this.falling;
      const left = f.x - (f.piece.w * CELL) / 2;
      for (const c of f.piece.cells) this.debris(left + c.dx * CELL + 16, f.y + c.dy * CELL + 16, KIND_COLORS[c.kind], 4);
    }
    for (const l of this.loose) this.debris(l.x, l.y + 16, KIND_COLORS[l.kind], 4);
    this.falling = null;
    this.loose = [];
    this.skyWarns = [];
    this.laserRow = -1;
    this.bufferedDrop = false;
    this.redFlash = 1;
    this.shake = Math.max(this.shake, 10);
    this.audio.sfx('lifeLost');
    this.events.onLifeLost?.(reason);
    if (reason === 'ceiling') {
      for (let c = 0; c < this.cfg.width; c++) {
        const col = this.columns[c];
        while (col.length > ROWS / 2) {
          const cr = col.pop();
          if (cr) this.debris(this.fieldLeft + c * CELL + 16, FIELD_BOTTOM - col.length * CELL + 16, KIND_COLORS[cr.kind], 4);
        }
      }
    }
    this.setPhase('lifeLost');
  }

  private afterLifeLost(): void {
    if (this.lives <= 0) {
      this.setPhase('gameOver');
      this.audio.sfx('gameOver');
    } else {
      if (this.cfg.timeLimit > 0) this.timeLeft = this.cfg.timeLimit;
      this.holdT = this.cfg.autoDrop;
      this.skyT = this.cfg.skyEvery;
      this.setPhase('playing');
    }
  }

  private completeLevel(): void {
    const base = 1000;
    const livesBonus = this.lives * 500;
    const timeBonus = this.cfg.timeLimit > 0 ? Math.round(this.timeLeft) * 10 : 0;
    const bonus = base + livesBonus + timeBonus;
    this.score += bonus;
    this.loose = [];
    this.skyWarns = [];
    this.stats = {
      lines: this.lines,
      crates: this.crates,
      maxCombo: this.maxCombo,
      bombs: this.bombs,
      time: this.time,
      bonus,
      base,
      livesBonus,
      timeBonus,
    };
    if (this.cfg.index >= TOTAL_LEVELS) {
      this.setPhase('victory');
      this.audio.sfx('victory');
    } else {
      this.setPhase('levelClear');
      this.audio.sfx('levelClear');
    }
  }

  private setPhase(p: Phase): void {
    this.phase = p;
    this.phaseT = 0;
    this.events.onPhase?.(p);
  }

  private addScore(n: number, pop?: { x: number; y: number; text: string; color: string }): void {
    this.score += n;
    if (pop) this.popups.push({ ...pop, life: 1.2 });
  }

  // ---------- эффекты ----------

  private addParticle(p: Particle): void {
    if (this.particles.length >= MAX_PARTICLES) this.particles.shift();
    this.particles.push(p);
  }

  private dust(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (Math.PI * (i + 0.5)) / n;
      const sp = rand(30, 90);
      this.addParticle({
        x,
        y,
        vx: Math.cos(a) * sp * 1.6,
        vy: Math.sin(a) * sp,
        life: 0.4,
        maxLife: 0.4,
        color: i % 2 ? '#D9C9A8' : '#B9A88A',
        size: 3,
        gravity: 60,
      });
    }
  }

  private debris(x: number, y: number, color: string, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(60, 190);
      this.addParticle({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        life: 0.7,
        maxLife: 0.7,
        color: i % 3 === 0 ? '#FFFFFF' : color,
        size: rand(3, 5),
        gravity: 520,
      });
    }
  }

  private sparkle(x: number, y: number, color: string, n: number): void {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(20, 70);
      this.addParticle({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 30,
        life: 0.8,
        maxLife: 0.8,
        color: i % 2 ? color : '#FFFFFF',
        size: 2,
        gravity: -25,
      });
    }
  }

  private explosionFx(x: number, y: number): void {
    const colors = ['#FFD166', '#FF8A2B', '#E8574A', '#3A3A3A', '#FFFFFF'];
    for (let i = 0; i < 22; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(70, 260);
      this.addParticle({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.6,
        maxLife: 0.6,
        color: colors[i % colors.length],
        size: rand(3, 7),
        gravity: 300,
      });
    }
    for (let i = 0; i < 6; i++) {
      const a = rand(0, Math.PI * 2);
      this.addParticle({
        x: x + Math.cos(a) * 8,
        y: y + Math.sin(a) * 8,
        vx: 0,
        vy: -20,
        life: 0.9,
        maxLife: 0.9,
        color: '#5A5A5A',
        size: rand(6, 9),
        gravity: -40,
      });
    }
  }

  private shatter(x: number, y: number, kind: CrateKind): void {
    this.debris(x, y - 10, KIND_COLORS[kind], 12);
    this.dust(x, y, 8);
  }

  private confetti(): void {
    this.addParticle({
      x: rand(0, CANVAS_W),
      y: -6,
      vx: rand(-40, 40),
      vy: rand(60, 140),
      life: 4,
      maxLife: 4,
      color: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
      size: rand(3, 5),
      gravity: 120,
    });
  }

  private updateFx(dt: number): void {
    const ps = this.particles;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0 || p.y > CANVAS_H + 20) {
        ps[i] = ps[ps.length - 1];
        ps.pop();
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    const pops = this.popups;
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i];
      p.life -= dt;
      p.y -= 22 * dt;
      if (p.life <= 0) pops.splice(i, 1);
    }
    const bs = this.bumps;
    for (let i = bs.length - 1; i >= 0; i--) {
      bs[i].t += dt;
      if (bs[i].t >= 0.18) bs.splice(i, 1);
    }
  }
}
