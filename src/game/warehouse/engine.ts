import { SHAPES } from '../pieces';
import {
  WORKER_H, WORKER_W, W_CELL, W_COLS, W_FLOOR, W_HEIGHT, W_LEFT, W_LEVELS, W_ROWS, W_TOP, W_WIDTH,
  type Cargo, type CargoKind, type CranePiece, type WarehouseCrane, type WarehouseInput, type WarehouseLevel,
  type WarehouseParticle, type WarehousePhase, type WarehouseReason, type WarehouseSnapshot, type WarehouseSound, type Worker,
} from './types';

const GRAVITY = 940;
const MAX_FALL = 560;
const STEP = 1 / 120;
const SPEED = 104;
const JUMP = 362;
const BOMB_FUSE = 1.8;
const BLAST_RADIUS = W_CELL * 1.55;

const overlaps = (a: number, aw: number, b: number, bw: number, inset = 0.2) => a + aw > b + inset && a < b + bw - inset;
const intersects = (x: number, y: number, w: number, h: number, b: Cargo) => overlaps(x, w, b.x, W_CELL) && overlaps(y, h, b.y, W_CELL);
const colOf = (x: number) => Math.round((x - W_LEFT) / W_CELL);
const rowOf = (y: number) => Math.round((W_FLOOR - (y + W_CELL)) / W_CELL);

export class WarehouseGame {
  phase: WarehousePhase = 'intro';
  phaseTime = 0;
  boxes: Cargo[] = [];
  worker: Worker;
  crane: WarehouseCrane;
  particles: WarehouseParticle[] = [];
  clearing: number[] = [];
  lives = 3;
  score: number;
  startScore: number;
  lines = 0;
  elapsed = 0;
  moves = 0;
  shake = 0;
  flash = 0;
  bonus = 0;
  reason: WarehouseReason = 'head';
  message = '';
  messageTime = 0;
  grabHeld = false;
  onPhase?: (phase: WarehousePhase) => void;
  private seed: number;
  private nextId = 1;
  private accumulator = 0;
  private pushCooldown = 0;
  private feedbackCooldown = 0;
  private jumpBuffer = 0;
  private coyote = 0;
  private landCooldown = 0;

  constructor(readonly cfg: WarehouseLevel, private sound: WarehouseSound, score = 0, snapshot?: WarehouseSnapshot | null) {
    this.score = score;
    this.startScore = score;
    this.seed = cfg.seed;
    this.worker = this.newWorker(W_LEFT + 5);
    this.crane = { x: W_WIDTH / 2, target: 7, timer: cfg.interval + 1, piece: { cells: [{ dx: 0, dy: 0, kind: 'wood' }], w: 1, h: 1 }, warned: false, delivered: 0 };
    if (snapshot && snapshot.level === cfg.index) {
      this.score = snapshot.score;
      this.startScore = snapshot.startScore;
      this.lives = snapshot.lives;
      this.lines = snapshot.lines;
      this.elapsed = snapshot.elapsed;
      this.moves = snapshot.moves;
      this.seed = snapshot.seed;
      this.nextId = snapshot.nextId;
      this.boxes = snapshot.boxes.map((b) => ({ ...b, visualX: b.x, flash: 0 }));
      this.worker = { ...snapshot.worker, grabbed: null, moving: false, invulnerable: Math.max(snapshot.worker.invulnerable, 1.2), visualX: snapshot.worker.x };
      this.crane = { ...snapshot.crane, piece: { ...snapshot.crane.piece, cells: snapshot.crane.piece.cells.map((c) => ({ ...c })) } };
      this.clearing = [...(snapshot.pendingRows ?? [])];
      this.phase = snapshot.started ? 'paused' : 'intro';
    } else {
      for (const b of cfg.initial) this.addBox(b.col, W_FLOOR - (b.row + 1) * W_CELL, b.kind, false);
      this.crane.piece = this.randomPiece();
    }
  }

  private newWorker(x: number): Worker {
    return { x, y: W_FLOOR - WORKER_H, vy: 0, facing: 1, grounded: true, moving: false, invulnerable: 0, grabbed: null, visualX: x };
  }

  private random(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }

  addBoxAt(x: number, y: number, kind: CargoKind, falling = true): Cargo {
    const b: Cargo = { id: this.nextId++, x, y, vy: 0, kind, falling, group: null, fuse: -1, visualX: x, flash: 0 };
    this.boxes.push(b);
    return b;
  }

  addBox(col: number, y: number, kind: CargoKind, falling = true): Cargo {
    return this.addBoxAt(W_LEFT + col * W_CELL, y, kind, falling);
  }

  start(): void {
    if (this.phase !== 'intro' && this.phase !== 'paused') return;
    this.sound.sfx(this.phase === 'intro' ? 'go' : 'resume');
    this.setPhase(this.clearing.length ? 'clearing' : 'playing');
  }

  pause(): void {
    if (this.phase === 'playing' || this.phase === 'clearing') {
      this.worker.grabbed = null;
      this.grabHeld = false;
      this.setPhase('paused');
      this.sound.sfx('pause');
    } else if (this.phase === 'paused') {
      this.setPhase(this.clearing.length ? 'clearing' : 'playing');
      this.sound.sfx('resume');
    }
  }

  jump(): void {
    if (this.phase === 'playing') this.jumpBuffer = 0.14;
  }

  update(dt: number, held: WarehouseInput): void {
    this.accumulator += Math.min(Math.max(dt, 0), 0.1);
    while (this.accumulator >= STEP) {
      this.tick(STEP, held);
      this.accumulator -= STEP;
    }
  }

  private tick(dt: number, held: WarehouseInput): void {
    if (this.phase === 'paused' || this.phase === 'intro') return;
    this.phaseTime += dt;
    this.shake = Math.max(0, this.shake - dt * 22);
    this.flash = Math.max(0, this.flash - dt * 1.6);
    this.messageTime = Math.max(0, this.messageTime - dt);
    this.feedbackCooldown = Math.max(0, this.feedbackCooldown - dt);
    this.landCooldown = Math.max(0, this.landCooldown - dt);
    this.worker.visualX += (this.worker.x - this.worker.visualX) * Math.min(1, dt * 30);
    for (const b of this.boxes) {
      b.visualX += (b.x - b.visualX) * Math.min(1, dt * 24);
      b.flash = Math.max(0, b.flash - dt);
    }
    for (const p of this.particles) {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 250 * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0 && p.y < W_HEIGHT);
    if (this.phase === 'hurt') {
      if (this.phaseTime > 1.25) {
        if (!this.lives) {
          this.setPhase('lost');
          this.sound.sfx('gameOver');
        } else {
          this.worker = this.newWorker(19);
          this.worker.invulnerable = 2.4;
          this.crane.timer = Math.max(this.crane.timer, 2.1);
          this.setPhase('playing');
        }
      }
      return;
    }
    if (this.phase === 'clearing') {
      if (this.phaseTime >= 0.45) this.finishRows();
      return;
    }
    if (this.phase !== 'playing') return;
    this.elapsed += dt;
    this.pushCooldown = Math.max(0, this.pushCooldown - dt);
    this.worker.invulnerable = Math.max(0, this.worker.invulnerable - dt);
    this.moveWorker(dt, held);
    this.fallBoxes(dt);
    if (this.phase !== 'playing') return;
    this.moveCrane(dt);
    this.updateFuses(dt);
    if (this.phase !== 'playing') return;
    this.checkRows();
  }

  private adjacentBox(): Cargo | undefined {
    const p = this.worker;
    const close = this.boxes.filter((b) => !b.falling && Math.abs(b.y + W_CELL - (p.y + WORKER_H)) < 3 &&
      (Math.abs(b.x - p.x - WORKER_W) < 7 || Math.abs(p.x - b.x - W_CELL) < 7));
    return close.find((b) => (b.x > p.x ? 1 : -1) === p.facing) ?? close[0];
  }

  private moveWorker(dt: number, held: WarehouseInput): void {
    const p = this.worker;
    const dir = held.left === held.right ? 0 : held.left ? -1 : 1;
    p.moving = false;
    this.grabHeld = held.grab;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.coyote = p.grounded ? 0.09 : Math.max(0, this.coyote - dt);
    if (!held.grab) p.grabbed = null;
    else if (p.grabbed === null && p.grounded) {
      const near = this.adjacentBox();
      if (near) {
        p.grabbed = near.id;
        p.facing = near.x > p.x ? 1 : -1;
      }
    }
    if (this.jumpBuffer > 0 && this.coyote > 0) {
      p.vy = -JUMP;
      p.grounded = false;
      p.grabbed = null;
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.sound.sfx('jump');
    }

    const grabbed = this.boxes.find((b) => b.id === p.grabbed);
    if (grabbed && (grabbed.falling || !p.grounded || Math.abs(grabbed.y - p.y) > 5)) p.grabbed = null;
    const pulling = grabbed && p.grabbed !== null && dir !== 0 && dir !== p.facing;
    if (pulling) {
      if (this.pushCooldown <= 0) this.pullBox(grabbed, dir as -1 | 1);
    } else if (dir) {
      if (!grabbed) p.facing = dir;
      let nx = Math.max(12, Math.min(W_WIDTH - WORKER_W - 12, p.x + dir * SPEED * dt));
      const obstacles = this.boxes.filter((b) => intersects(nx, p.y, WORKER_W, WORKER_H - 0.5, b)).sort((a, b) => dir > 0 ? a.x - b.x : b.x - a.x);
      for (const b of obstacles) {
        const canPush = p.grounded && !b.falling && Math.abs(b.y + W_CELL - (p.y + WORKER_H)) < 3;
        if (canPush && this.pushCooldown <= 0 && this.shiftBox(b, dir)) continue;
        nx = dir > 0 ? Math.min(nx, b.x - WORKER_W) : Math.max(nx, b.x + W_CELL);
      }
      p.moving = Math.abs(nx - p.x) > 0.01;
      p.x = nx;
    }

    const oldY = p.y;
    p.vy += GRAVITY * dt;
    let ny = p.y + p.vy * dt;
    p.grounded = false;
    if (p.vy >= 0) {
      let floor = W_FLOOR;
      for (const b of this.boxes) {
        if (!b.falling && overlaps(p.x, WORKER_W, b.x, W_CELL, 1) && oldY + WORKER_H <= b.y + 1 && ny + WORKER_H >= b.y) floor = Math.min(floor, b.y);
      }
      if (ny + WORKER_H >= floor) {
        ny = floor - WORKER_H;
        p.vy = 0;
        p.grounded = true;
      }
    } else {
      for (const b of this.boxes) {
        if (!b.falling && overlaps(p.x, WORKER_W, b.x, W_CELL, 1) && oldY >= b.y + W_CELL - 1 && ny < b.y + W_CELL) {
          ny = b.y + W_CELL;
          p.vy = 0;
        }
      }
    }
    p.y = Math.max(36, ny);
  }

  private blocked(b: Cargo, text: string): false {
    b.flash = 0.22;
    if (this.feedbackCooldown <= 0) {
      this.message = text;
      this.messageTime = 1.7;
      this.feedbackCooldown = 0.7;
      this.sound.sfx('blocked');
    }
    this.pushCooldown = 0.16;
    return false;
  }

  private isLoaded(b: Cargo): boolean {
    return this.boxes.some((other) => other.id !== b.id && overlaps(b.x, W_CELL, other.x, W_CELL) && Math.abs(other.y + W_CELL - b.y) < 2);
  }

  /** Сталь неподвижна. Бомбу толкать можно — на свой страх и риск. */
  private shiftBox(b: Cargo, dir: -1 | 1): boolean {
    if (b.kind === 'steel') return this.blocked(b, 'СТАЛЬ: убери полным рядом');
    if (b.falling || this.isLoaded(b)) return this.blocked(b, 'СНАЧАЛА СНИМИ ВЕРХНИЙ ГРУЗ');
    const nx = b.x + dir * W_CELL;
    if (nx < W_LEFT || nx + W_CELL > W_LEFT + W_COLS * W_CELL) return this.blocked(b, 'ГРУЗ ДОЛЖЕН ОСТАТЬСЯ В ЗОНЕ');
    if (this.boxes.some((other) => other.id !== b.id && intersects(nx, b.y, W_CELL, W_CELL, other))) return this.blocked(b, 'НЕТ МЕСТА');
    b.x = nx;
    this.moves++;
    this.pushCooldown = 0.24;
    this.sound.sfx(b.kind === 'bomb' ? 'fuse' : 'push');
    this.dust(b.visualX + W_CELL / 2, b.y + W_CELL, '#B6A27E', 4);
    return true;
  }

  private pullBox(b: Cargo, dir: -1 | 1): void {
    const p = this.worker;
    const nx = p.x + dir * W_CELL;
    if (nx < 12 || nx + WORKER_W > W_WIDTH - 12 || this.boxes.some((other) => other.id !== b.id && intersects(nx, p.y, WORKER_W, WORKER_H, other))) {
      this.blocked(b, 'НЕКУДА ОТСТУПИТЬ');
      return;
    }
    if (this.shiftBox(b, dir)) {
      p.x = nx;
      p.moving = true;
    }
  }

  /** Ящик приземлился: бомба получает фитиль, золото звенит. */
  private landCrate(b: Cargo): void {
    b.falling = false;
    b.vy = 0;
    if (b.kind === 'bomb') {
      b.fuse = BOMB_FUSE;
      this.sound.sfx('fuse');
    }
    this.dust(b.x + 14, b.y + W_CELL, '#BAA07A', 5);
    if (this.landCooldown <= 0) {
      this.sound.sfx('land');
      this.landCooldown = 0.08;
    }
  }

  private fallBoxes(dt: number): void {
    const processed = new Set<number>();
    const ordered = [...this.boxes].sort((a, b) => b.y - a.y);
    for (const b of ordered) {
      if (!this.boxes.includes(b)) continue;
      if (b.group !== null) {
        if (processed.has(b.group)) continue;
        processed.add(b.group);
        this.fallGroup(b.group, dt);
        if (this.phase !== 'playing') return;
        continue;
      }
      let floor = W_FLOOR;
      for (const other of this.boxes) {
        if (other.id !== b.id && overlaps(b.x, W_CELL, other.x, W_CELL) && other.y >= b.y + W_CELL - 0.1) floor = Math.min(floor, other.y);
      }
      if (b.y + W_CELL >= floor - 0.05) {
        b.y = floor - W_CELL;
        if (b.falling) this.landCrate(b);
        continue;
      }
      b.falling = true;
      b.vy = Math.min(MAX_FALL, b.vy + GRAVITY * dt);
      const ny = Math.min(floor - W_CELL, b.y + b.vy * dt);
      if (this.helmetHit(b, ny - b.y)) return;
      b.y = ny;
      if (b.y + W_CELL >= floor - 0.05) {
        this.landCrate(b);
        if (b.y < W_TOP) {
          this.hurt('overflow');
          return;
        }
      }
    }
  }

  /** Фигурный груз падает жёсткой связкой и рассыпается при посадке. */
  private fallGroup(gid: number, dt: number): void {
    const members = this.boxes.filter((b) => b.group === gid);
    if (!members.length) return;
    const leader = members.reduce((a, m) => (m.y > a.y ? m : a));
    leader.vy = Math.min(MAX_FALL, leader.vy + GRAVITY * dt);
    const dy = leader.vy * dt;

    for (const m of members) {
      if (this.helmetHit(m, dy)) {
        this.boxes = this.boxes.filter((box) => box.group !== gid);
        return;
      }
    }

    let overshoot = 0;
    for (const m of members) {
      let floor = W_FLOOR;
      for (const other of this.boxes) {
        if (other.group !== gid && overlaps(m.x, W_CELL, other.x, W_CELL) && other.y >= m.y + W_CELL - 0.1) floor = Math.min(floor, other.y);
      }
      overshoot = Math.max(overshoot, m.y + dy + W_CELL - floor);
    }

    if (overshoot > 0) {
      const settle = dy - overshoot;
      for (const m of members) {
        m.y += settle;
        m.group = null;
        this.landCrate(m);
      }
      if (members.some((m) => m.y < W_TOP)) {
        this.hurt('overflow');
        return;
      }
      // Ячейки над пустотой продолжат падать уже по отдельности на следующем шаге.
    } else {
      for (const m of members) m.y += dy;
    }
  }

  /** Проверка попадания падающего груза по каске (swept, без туннелирования). */
  private helmetHit(b: Cargo, dy: number): boolean {
    const p = this.worker;
    if (b.vy <= 12 || !overlaps(b.x, W_CELL, p.x, WORKER_W, 3)) return false;
    if (!(b.y < p.y + WORKER_H - 2 && b.y + W_CELL <= p.y + WORKER_H && b.y + dy + W_CELL >= p.y + 2)) return false;
    this.dust(b.x + 14, p.y + 6, b.kind === 'steel' ? '#A5B5BF' : '#E3AD5F', 18);
    // Груз разбивается о каску в любом случае — иначе рабочий оказался бы заперт внутри ящика.
    this.boxes = this.boxes.filter((box) => box.id !== b.id);
    if (p.invulnerable <= 0) this.hurt('head');
    return true;
  }

  // ---------- кран ----------

  private pickKind(): CargoKind {
    const cfg = this.cfg;
    const r = this.random();
    if (r < cfg.bombChance) return 'bomb';
    if (r < cfg.bombChance + cfg.steelChance) return 'steel';
    if (r > 0.92) return 'gold';
    return 'wood';
  }

  private randomPiece(): CranePiece {
    const cfg = this.cfg;
    const kind = this.pickKind();
    if (cfg.shapeChance > 0 && cfg.shapePool.length && this.random() < cfg.shapeChance) {
      const def = SHAPES[cfg.shapePool[Math.floor(this.random() * cfg.shapePool.length)]] ?? SHAPES.duoH;
      if (def.w <= W_COLS) {
        const cells = def.cells.map(([dx, dy]) => ({ dx, dy, kind: 'wood' as CargoKind }));
        const roll = this.random();
        const idx = Math.floor(this.random() * cells.length);
        if (roll < 0.12 && cfg.steelChance > 0) cells[idx].kind = 'steel';
        else if (roll < 0.24) cells[idx].kind = 'gold';
        else if (roll < 0.24 + cfg.bombChance && cfg.bombChance > 0) cells[idx].kind = 'bomb';
        return { cells, w: def.w, h: def.h };
      }
    }
    return { cells: [{ dx: 0, dy: 0, kind }], w: 1, h: 1 };
  }

  private moveCrane(dt: number): void {
    const c = this.crane;
    const tx = W_LEFT + (c.target + 0.5) * W_CELL;
    const delta = tx - c.x;
    c.x += Math.sign(delta) * Math.min(Math.abs(delta), (150 + this.cfg.index * 2.5) * dt);
    c.timer -= dt;
    if (c.timer < 1.05 && !c.warned) {
      c.warned = true;
      this.sound.sfx('tick');
    }
    if (c.timer > 0 || Math.abs(tx - c.x) > 1) return;

    const piece = c.piece;
    const leftCol = Math.max(0, Math.min(W_COLS - piece.w, c.target - Math.floor(piece.w / 2)));
    const gid = this.nextId;
    for (const cell of piece.cells) {
      const b = this.addBoxAt(W_LEFT + (leftCol + cell.dx) * W_CELL, 52 + cell.dy * W_CELL, cell.kind, true);
      b.group = gid;
    }
    this.sound.sfx('drop');
    c.delivered++;
    c.timer = this.cfg.interval;
    c.warned = false;
    c.piece = this.randomPiece();
    this.retarget();
  }

  private retarget(): void {
    const c = this.crane;
    const heights = Array.from({ length: W_COLS }, (_, col) => this.boxes.filter((b) => colOf(b.x) === col).length);
    let options = heights.map((height, col) => ({ height, col })).filter(({ height }) => height < W_ROWS - 1);
    if (!options.length) options = heights.map((height, col) => ({ height, col }));
    if (c.delivered % 4 === 0) options = options.filter(({ height }) => height === Math.min(...options.map((o) => o.height)));
    let target = options[Math.floor(this.random() * options.length)].col;
    // На высоких сменах кран охотится за рабочим — метка всё равно предупреждает.
    if (this.cfg.aimWorker > 0 && this.random() < this.cfg.aimWorker) {
      const wcol = Math.max(0, Math.min(W_COLS - 1, Math.floor((this.worker.x + WORKER_W / 2 - W_LEFT) / W_CELL)));
      if (heights[wcol] < W_ROWS - 1) target = wcol;
    }
    c.target = target;
  }

  // ---------- бомбы ----------

  private updateFuses(dt: number): void {
    const ready: Cargo[] = [];
    for (const b of this.boxes) {
      if (b.fuse > 0) {
        b.fuse -= dt;
        if (b.fuse <= 0) ready.push(b);
      }
    }
    for (const b of ready) {
      if (this.boxes.includes(b)) this.explode(b);
      if (this.phase !== 'playing') return;
    }
  }

  private explode(b: Cargo): void {
    const chain: Cargo[] = [];
    let hurtDone = false;

    const boomAt = (bc: number, br: number): void => {
      for (let dc = -1; dc <= 1; dc++) {
        for (let dr = -1; dr <= 1; dr++) {
          const c2 = bc + dc;
          const r2 = br + dr;
          if (c2 < 0 || c2 >= W_COLS || r2 < 0 || r2 >= W_ROWS) continue;
          const v = this.boxes.find((o) => !o.falling && colOf(o.x) === c2 && rowOf(o.y) === r2);
          if (!v || v.kind === 'steel') continue;
          if (v.kind === 'bomb') {
            chain.push(v);
            continue;
          }
          this.boxes.splice(this.boxes.indexOf(v), 1);
          this.dust(v.x + 14, v.y + 14, v.kind === 'gold' ? '#FFE08B' : '#C5A173', 6);
        }
      }
      const bx = W_LEFT + (bc + 0.5) * W_CELL;
      const by = W_FLOOR - (br + 0.5) * W_CELL;
      this.dust(bx, by, '#FFB14D', 16);
      this.dust(bx, by, '#7A7A7A', 6);
      const p = this.worker;
      if (!hurtDone && Math.hypot(p.x + WORKER_W / 2 - bx, p.y + WORKER_H / 2 - by) <= BLAST_RADIUS) hurtDone = true;
    };

    const col = colOf(b.x);
    const row = rowOf(b.y);
    this.boxes.splice(this.boxes.indexOf(b), 1);
    boomAt(col, row);
    this.flash = 0.45;
    this.shake = 8;
    this.sound.sfx('explosion');
    this.message = 'ВЗРЫВ!';
    this.messageTime = 1.4;

    let guard = 0;
    while (chain.length && guard++ < 40 && this.phase === 'playing') {
      const nb = chain.shift();
      if (!nb) break;
      const idx = this.boxes.indexOf(nb);
      if (idx < 0) continue;
      this.boxes.splice(idx, 1);
      boomAt(colOf(nb.x), rowOf(nb.y));
    }
    if (hurtDone) this.hurt('bomb');
  }

  // ---------- ряды ----------

  private checkRows(): void {
    const rows: number[] = [];
    for (let r = 0; r < W_ROWS; r++) {
      const y = W_FLOOR - (r + 1) * W_CELL;
      if (Array.from({ length: W_COLS }, (_, col) => col).every((col) => this.boxes.some((b) => !b.falling && Math.abs(b.x - W_LEFT - col * W_CELL) < 0.2 && Math.abs(b.y - y) < 0.2))) rows.push(r);
    }
    if (rows.length) {
      this.clearing = rows;
      this.worker.grabbed = null;
      this.sound.sfx('line', rows.length);
      this.setPhase('clearing');
    }
  }

  private finishRows(): void {
    const removed = this.boxes.filter((b) => !b.falling && this.clearing.some((r) => Math.abs(b.y - (W_FLOOR - (r + 1) * W_CELL)) < 0.2));
    const ids = new Set(removed.map((b) => b.id));
    this.boxes = this.boxes.filter((b) => !ids.has(b.id));
    for (const b of removed) this.dust(b.x + 14, b.y + 14, b.kind === 'gold' ? '#FFE08B' : '#C5A173', 5);
    const n = this.clearing.length;
    const earned = 250 * n * n + this.cfg.index * 20 * n + removed.filter((b) => b.kind === 'gold').length * 300;
    this.score += earned;
    this.lines += n;
    this.message = `РЯД СОБРАН! +${earned}`;
    this.messageTime = 1.6;
    this.shake = 3;
    this.clearing = [];
    this.worker.invulnerable = Math.max(this.worker.invulnerable, 0.65);
    if (this.lines >= this.cfg.target) {
      this.bonus = 1000 + this.lives * 500;
      this.score += this.bonus;
      const last = this.cfg.index === W_LEVELS;
      this.setPhase(last ? 'victory' : 'won');
      this.sound.sfx(last ? 'victory' : 'levelClear');
    } else this.setPhase('playing');
  }

  private hurt(reason: WarehouseReason): void {
    if (this.phase !== 'playing') return;
    this.lives = Math.max(0, this.lives - 1);
    this.reason = reason;
    this.worker.grabbed = null;
    this.worker.moving = false;
    this.shake = 7;
    if (reason === 'overflow') this.boxes = this.boxes.filter((b) => b.y >= W_FLOOR - W_CELL * 6);
    this.sound.sfx('lifeLost');
    this.setPhase('hurt');
  }

  private setPhase(phase: WarehousePhase): void {
    this.phase = phase;
    this.phaseTime = 0;
    this.onPhase?.(phase);
  }

  private dust(x: number, y: number, color: string, n: number): void {
    for (let i = 0; i < n; i++) {
      this.particles.push({ x, y, vx: (Math.random() - 0.5) * 100, vy: -30 - Math.random() * 65, life: 0.3 + Math.random() * 0.4, color });
    }
    if (this.particles.length > 240) this.particles.splice(0, this.particles.length - 240);
  }

  snapshot(): WarehouseSnapshot | null {
    if (['won', 'lost', 'victory'].includes(this.phase) || !this.lives) return null;
    const hurt = this.phase === 'hurt';
    return {
      version: 1, level: this.cfg.index, score: this.score, startScore: this.startScore, lives: this.lives,
      lines: this.lines, elapsed: this.elapsed, moves: this.moves, seed: this.seed, nextId: this.nextId,
      started: this.phase !== 'intro', pendingRows: [...this.clearing], boxes: this.boxes.map((b) => ({ ...b })),
      worker: hurt ? { ...this.newWorker(19), invulnerable: 2.4 } : { ...this.worker, grabbed: null },
      crane: { ...this.crane, piece: { ...this.crane.piece, cells: this.crane.piece.cells.map((c) => ({ ...c })) }, timer: hurt ? Math.max(this.crane.timer, 2.1) : this.crane.timer },
    };
  }
}
