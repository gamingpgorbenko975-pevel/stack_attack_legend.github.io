import { W_CELL, W_COLS, W_FLOOR, W_LEFT, W_LEVELS, W_WIDTH, WORKER_H, WORKER_W, type WarehouseProgress, type WarehouseSnapshot } from './types';

export const WAREHOUSE_SAVE_KEY = 'stack-attack-legend-warehouse-v1';
export const emptyWarehouseProgress = (): WarehouseProgress => ({ checkpoint: null, unlocked: 1, highScore: 0, wins: 0 });

function record(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function number(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
}

function cargoKind(v: unknown): boolean {
  return v === 'wood' || v === 'steel' || v === 'gold' || v === 'bomb';
}

export function validWarehouseSnapshot(v: unknown): v is WarehouseSnapshot {
  if (!record(v) || v.version !== 1 || !number(v.level, 1, W_LEVELS) || !Number.isInteger(v.level) ||
    !number(v.score, 0, 999999999) || !number(v.startScore, 0, v.score) || !number(v.lives, 1, 3) ||
    !number(v.lines, 0, 12) || !number(v.elapsed, 0, 1e7) || !number(v.moves, 0, 1e7) ||
    !number(v.seed, 0, 4294967295) || !number(v.nextId, 1, 1e7) || typeof v.started !== 'boolean' ||
    !Array.isArray(v.boxes) || v.boxes.length > 160 || !record(v.worker) || !record(v.crane)) return false;
  if (v.pendingRows !== undefined && (!Array.isArray(v.pendingRows) || v.pendingRows.length > 11 || !v.pendingRows.every((r) => number(r, 0, 10) && Number.isInteger(r)))) return false;
  const ids = new Set<number>();
  for (const b of v.boxes) {
    if (!record(b) || !number(b.id, 1, v.nextId - 1) || ids.has(b.id) || !cargoKind(b.kind) ||
      !number(b.x, W_LEFT, W_LEFT + (W_COLS - 1) * W_CELL) || (b.x - W_LEFT) % W_CELL !== 0 ||
      !number(b.y, 0, W_FLOOR - W_CELL) || !number(b.vy, 0, 1000) || typeof b.falling !== 'boolean' ||
      (b.group !== null && !number(b.group, 1, 1e7)) || !number(b.fuse, -1, 3)) return false;
    ids.add(b.id);
  }
  const p = v.worker;
  const c = v.crane;
  const piece = record(c.piece) ? c.piece : null;
  const pieceOk = !!piece && number(piece.w, 1, 3) && number(piece.h, 1, 3) && Array.isArray(piece.cells) &&
    piece.cells.length >= 1 && piece.cells.length <= 6 &&
    piece.cells.every((cell) => record(cell) && cargoKind(cell.kind) && number(cell.dx, 0, 2) && number(cell.dy, 0, 2) &&
      Number.isInteger(cell.dx) && Number.isInteger(cell.dy));
  return number(p.x, 12, W_WIDTH - WORKER_W - 12) && number(p.y, 0, W_FLOOR - WORKER_H) &&
    number(p.vy, -500, 1500) && (p.facing === 1 || p.facing === -1) && typeof p.grounded === 'boolean' &&
    number(c.x, W_LEFT, W_LEFT + W_COLS * W_CELL) && number(c.target, 0, W_COLS - 1) && Number.isInteger(c.target) &&
    number(c.timer, -1, 10) && pieceOk && typeof c.warned === 'boolean' && number(c.delivered, 0, 1e7);
}

export function loadWarehouseProgress(): WarehouseProgress {
  const fallback = emptyWarehouseProgress();
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(WAREHOUSE_SAVE_KEY) ?? 'null');
    if (!record(raw)) return fallback;
    const checkpoint = validWarehouseSnapshot(raw.checkpoint) ? raw.checkpoint : null;
    return {
      checkpoint,
      unlocked: Math.max(checkpoint?.level ?? 1, number(raw.unlocked, 1, W_LEVELS) ? Math.floor(raw.unlocked) : 1),
      highScore: number(raw.highScore, 0, 999999999) ? Math.floor(raw.highScore) : 0,
      wins: number(raw.wins, 0, 99999) ? Math.floor(raw.wins) : 0,
    };
  } catch {
    return fallback;
  }
}

export function saveWarehouseProgress(progress: WarehouseProgress): void {
  try {
    localStorage.setItem(WAREHOUSE_SAVE_KEY, JSON.stringify(progress));
  } catch {
    // Private browsing or full storage must not interrupt a running shift.
  }
}
