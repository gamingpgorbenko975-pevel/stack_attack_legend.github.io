export const CELL = 32;
export const ROWS = 10;
export const CANVAS_W = 320;
export const CANVAS_H = 420;
export const RAIL_Y = 8;
export const FIELD_TOP = 76;
export const FIELD_BOTTOM = FIELD_TOP + ROWS * CELL;
export const CRATE_HANG_Y = 44;
export const GRAVITY = 1500;
export const TOTAL_LEVELS = 40;
export const MAX_LIVES = 3;

export type CrateKind = 'wood' | 'steel' | 'bomb' | 'gold' | 'heavy' | 'ice' | 'laser';

export const KINDS: CrateKind[] = ['wood', 'steel', 'bomb', 'gold', 'heavy', 'ice', 'laser'];

export const KIND_COLORS: Record<CrateKind, string> = {
  wood: '#C98A3D',
  steel: '#9AA6B3',
  bomb: '#5A3A22',
  gold: '#F0C040',
  heavy: '#5C636E',
  ice: '#9EE6FF',
  laser: '#B48CFF',
};

export const KIND_NAMES: Record<CrateKind, string> = {
  wood: 'Деревянный',
  steel: 'Стальной',
  bomb: 'Бомба',
  gold: 'Золотой',
  heavy: 'Пресс',
  ice: 'Ледяной',
  laser: 'Молния',
};

export const KIND_SHORT: Record<CrateKind, string> = {
  wood: 'Обычный ящик',
  steel: 'Бомбы его не берут',
  bomb: 'Взрыв 3×3 через 2 сек',
  gold: '+50 за посадку, +300 в линии',
  heavy: 'Пробивает ящик под собой',
  ice: 'Съезжает в ямку рядом',
  laser: 'Сжигает свой ряд',
};

export const KIND_DESC: Record<CrateKind, string> = {
  wood: 'Обычный ящик. Основа любого стака.',
  steel: 'Бомбы его не берут — убирается только линией.',
  bomb: 'Через 2 секунды после посадки взрывает соседей 3×3.',
  gold: '+50 за посадку и +300, если ушёл вместе с линией.',
  heavy: 'Тяжёлый: при посадке пробивает один ящик под собой (кроме стального).',
  ice: 'Скользкий: съезжает в соседнюю колонку, если она ниже.',
  laser: 'Сжигает весь ряд, в который упала, — засчитывается как линия!',
};

export interface Crate {
  kind: CrateKind;
  fuse: number;
}

export interface PieceCell {
  dx: number;
  dy: number;
  kind: CrateKind;
}

/** Груз на крюке: один ящик или фигура из нескольких. dy = 0 — верхний ряд. */
export interface Piece {
  shape: string;
  cells: PieceCell[];
  w: number;
  h: number;
}

export type Modifier = 'wind' | 'gust' | 'dark' | 'rush' | 'jitter' | 'sky' | 'auto';

export const MOD_INFO: Record<Modifier, { name: string; desc: string; icon: string }> = {
  wind: { name: 'Ветер', desc: 'Ящик сносит в сторону при падении', icon: '>>' },
  gust: { name: 'Порывы', desc: 'Сила ветра постоянно меняется', icon: '~~' },
  dark: { name: 'Темнота', desc: 'Видно только в свете фонаря крана', icon: '??' },
  rush: { name: 'На время', desc: 'Линии нужно успеть до конца таймера', icon: 'T' },
  jitter: { name: 'Сбой крана', desc: 'Кран сам меняет направление — следи за лампой', icon: '!' },
  sky: { name: 'Груз с неба', desc: 'Ящики сами падают на парашютах — смотри на метки ▼', icon: 'V' },
  auto: { name: 'Нетерпеливый кран', desc: 'Кран сам сбрасывает груз, когда шкала под ним кончится', icon: 'A' },
};

export interface Novelty {
  key: string;
  title: string;
  desc: string;
  kind?: CrateKind;
  shape?: string;
  mod?: Modifier;
}

export interface LevelConfig {
  index: number;
  name: string;
  world: number;
  width: number;
  target: number;
  speed: number;
  margin: number;
  wind: number;
  spawnDelay: number;
  bombChance: number;
  steelChance: number;
  goldChance: number;
  heavyChance: number;
  iceChance: number;
  laserChance: number;
  shapeChance: number;
  shapePool: string[];
  skyEvery: number;
  autoDrop: number;
  garbage: number;
  garbageDensity: number;
  timeLimit: number;
  mods: Modifier[];
  novelties: Novelty[];
}

export interface WorldInfo {
  key: string;
  name: string;
  short: string;
  skyTop: string;
  skyBottom: string;
  far: string;
  mid: string;
  near: string;
  ground: string;
  accent: string;
  music: number;
}

export type Phase = 'intro' | 'playing' | 'paused' | 'clearing' | 'lifeLost' | 'levelClear' | 'gameOver' | 'victory';

export type LifeLostReason = 'fall' | 'ceiling' | 'time';

export interface LevelStats {
  lines: number;
  crates: number;
  maxCombo: number;
  bombs: number;
  time: number;
  bonus: number;
  base: number;
  livesBonus: number;
  timeBonus: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  gravity: number;
}

export interface Popup {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

export function formatScore(n: number): string {
  return Math.max(0, Math.floor(n)).toString().padStart(6, '0');
}

export function formatTime(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}
