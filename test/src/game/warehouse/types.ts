import type { SfxName } from '../audio';

export const W_WIDTH = 384;
export const W_HEIGHT = 432;
export const W_CELL = 28;
export const W_COLS = 10;
export const W_ROWS = 11;
export const W_LEFT = 52;
export const W_FLOOR = 400;
export const W_TOP = W_FLOOR - W_ROWS * W_CELL;
export const WORKER_W = 18;
export const WORKER_H = 25;
export const W_LEVELS = 40;

export type CargoKind = 'wood' | 'steel' | 'gold' | 'bomb';
export type WarehousePhase = 'intro' | 'playing' | 'paused' | 'clearing' | 'hurt' | 'won' | 'lost' | 'victory';
export type WarehouseReason = 'head' | 'overflow' | 'bomb';

export interface Cargo {
  id: number;
  kind: CargoKind;
  x: number;
  y: number;
  vy: number;
  falling: boolean;
  /** Id группы фигурного груза: ячейки падают вместе, пока не приземлятся. */
  group: number | null;
  /** Фитиль бомбы в секундах, -1 если бомбы нет. */
  fuse: number;
  visualX: number;
  flash: number;
}

export interface CraneCell {
  dx: number;
  dy: number;
  kind: CargoKind;
}

export interface CranePiece {
  cells: CraneCell[];
  w: number;
  h: number;
}

export interface Worker {
  x: number;
  y: number;
  vy: number;
  facing: -1 | 1;
  grounded: boolean;
  moving: boolean;
  invulnerable: number;
  grabbed: number | null;
  visualX: number;
}

export interface WarehouseCrane {
  x: number;
  target: number;
  timer: number;
  piece: CranePiece;
  warned: boolean;
  delivered: number;
}

export interface WarehouseLevel {
  index: number;
  name: string;
  area: number;
  target: number;
  interval: number;
  steelChance: number;
  bombChance: number;
  shapeChance: number;
  shapePool: string[];
  aimWorker: number;
  seed: number;
  tip: string;
  initial: { col: number; row: number; kind: CargoKind }[];
}

export interface WarehouseSnapshot {
  version: 1;
  level: number;
  score: number;
  startScore: number;
  lives: number;
  lines: number;
  elapsed: number;
  moves: number;
  seed: number;
  nextId: number;
  started: boolean;
  pendingRows?: number[];
  boxes: Cargo[];
  worker: Worker;
  crane: WarehouseCrane;
}

export interface WarehouseProgress {
  checkpoint: WarehouseSnapshot | null;
  unlocked: number;
  highScore: number;
  wins: number;
}

export interface WarehouseInput {
  left: boolean;
  right: boolean;
  grab: boolean;
}

export interface WarehouseSound {
  sfx: (name: SfxName, n?: number) => void;
}

export interface WarehouseParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export const W_AREAS = ['Приёмный склад', 'Стальной сектор', 'Сборочный цех', 'Ночная смена'];
