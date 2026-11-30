import { TOTAL_LEVELS } from './types';

export interface SaveData {
  level: number;
  score: number;
  lives: number;
  unlocked: number;
  highScore: number;
  muted: boolean;
  music: boolean;
  wins: number;
}

const KEY = 'stack-attack-legend-save-v1';

const DEFAULT: SaveData = {
  level: 1,
  score: 0,
  lives: 3,
  unlocked: 1,
  highScore: 0,
  muted: false,
  music: true,
  wins: 0,
};

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT };
    const data = JSON.parse(raw) as Partial<SaveData> | null;
    if (!data || typeof data !== 'object') return { ...DEFAULT };
    const num = (v: unknown, fallback: number, min: number, max: number): number => {
      const n = typeof v === 'number' && Number.isFinite(v) ? Math.floor(v) : fallback;
      return Math.min(max, Math.max(min, n));
    };
    return {
      level: num(data.level, 1, 1, TOTAL_LEVELS),
      score: num(data.score, 0, 0, 99999999),
      lives: num(data.lives, 3, 1, 3),
      unlocked: num(data.unlocked, 1, 1, TOTAL_LEVELS),
      highScore: num(data.highScore, 0, 0, 99999999),
      muted: !!data.muted,
      music: data.music !== false,
      wins: num(data.wins, 0, 0, 9999),
    };
  } catch {
    return { ...DEFAULT };
  }
}

export function persistSave(data: SaveData): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* хранилище недоступно — играем без сохранения */
  }
}

export function hasProgress(data: SaveData): boolean {
  return data.level > 1 || data.score > 0;
}
