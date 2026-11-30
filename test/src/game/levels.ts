import type { CrateKind, LevelConfig, Modifier, Novelty, WorldInfo } from './types';
import { KIND_DESC, KIND_NAMES, MOD_INFO, TOTAL_LEVELS } from './types';
import { SHAPES, SHAPE_DESC } from './pieces';

export const WORLDS: WorldInfo[] = [
  {
    key: 'harbor',
    name: 'Порт',
    short: 'ПОРТ',
    skyTop: '#3C8FB5',
    skyBottom: '#F6C87C',
    far: '#6A9DBD',
    mid: '#2F6C8C',
    near: '#1E3F55',
    ground: '#2B1D14',
    accent: '#F2B134',
    music: 1,
  },
  {
    key: 'desert',
    name: 'Пустыня',
    short: 'ПУСТЫНЯ',
    skyTop: '#E9894A',
    skyBottom: '#FBE0A8',
    far: '#D9A066',
    mid: '#C27A3E',
    near: '#8E5426',
    ground: '#4A2C15',
    accent: '#FFCF5A',
    music: 2,
  },
  {
    key: 'factory',
    name: 'Завод',
    short: 'ЗАВОД',
    skyTop: '#1B2A33',
    skyBottom: '#4A6A7C',
    far: '#33505F',
    mid: '#3D5A6A',
    near: '#22333D',
    ground: '#1A1F24',
    accent: '#FF8A2B',
    music: 3,
  },
  {
    key: 'night',
    name: 'Ночной город',
    short: 'ГОРОД',
    skyTop: '#0A1128',
    skyBottom: '#2C4070',
    far: '#1C2A4A',
    mid: '#152038',
    near: '#0E1527',
    ground: '#141821',
    accent: '#FFD166',
    music: 4,
  },
];

// name, width, target, speed, margin, wind, spawn, bomb, steel, gold, garbage, density, timeLimit, mods
type Row = [string, number, number, number, number, number, number, number, number, number, number, number, number, string];

const TABLE: Row[] = [
  ['Первые ящики', 5, 4, 85, 0.0, 0, 0.55, 0.0, 0.0, 0.05, 0, 0.0, 0, ''],
  ['Разгон', 5, 5, 100, 0.0, 0, 0.5, 0.0, 0.0, 0.05, 1, 0.5, 0, ''],
  ['Опасный груз', 6, 5, 105, 0.0, 0, 0.5, 0.1, 0.0, 0.06, 1, 0.5, 0, ''],
  ['Сталь', 6, 6, 112, 0.0, 0, 0.46, 0.1, 0.12, 0.06, 0, 0.0, 0, ''],
  ['Бриз', 6, 6, 116, 0.0, 22, 0.46, 0.1, 0.12, 0.08, 2, 0.5, 0, ''],
  ['У самого края', 6, 7, 124, 0.3, 0, 0.42, 0.12, 0.12, 0.08, 2, 0.55, 0, ''],
  ['Встречный ветер', 5, 7, 130, 0.3, -32, 0.42, 0.12, 0.12, 0.08, 0, 0.0, 0, ''],
  ['Завал', 6, 8, 136, 0.3, 0, 0.4, 0.15, 0.15, 0.08, 3, 0.5, 0, ''],
  ['Попутный ветер', 6, 8, 142, 0.3, 28, 0.38, 0.15, 0.15, 0.1, 2, 0.55, 0, ''],
  ['Король порта', 6, 9, 150, 0.4, 0, 0.36, 0.18, 0.15, 0.1, 3, 0.6, 0, ''],

  ['Песчаный ветер', 6, 9, 152, 0.4, -38, 0.36, 0.15, 0.15, 0.1, 2, 0.55, 0, ''],
  ['На время!', 6, 7, 156, 0.4, 0, 0.35, 0.18, 0.18, 0.1, 3, 0.6, 120, ''],
  ['Шире', 7, 9, 150, 0.4, 0, 0.36, 0.18, 0.2, 0.1, 3, 0.55, 0, ''],
  ['Самум', 7, 10, 158, 0.45, 42, 0.34, 0.2, 0.2, 0.1, 2, 0.5, 0, ''],
  ['Барханы', 6, 10, 164, 0.45, 0, 0.33, 0.2, 0.2, 0.12, 4, 0.6, 0, ''],
  ['Поломка крана', 6, 10, 170, 0.45, 0, 0.32, 0.2, 0.2, 0.12, 2, 0.5, 0, 'jitter'],
  ['Бури', 7, 11, 166, 0.45, -46, 0.33, 0.22, 0.22, 0.12, 3, 0.55, 0, 'gust'],
  ['Ночная смена', 6, 11, 178, 0.5, 0, 0.3, 0.22, 0.22, 0.12, 4, 0.6, 0, 'dark'],
  ['Пустыня на время', 7, 8, 174, 0.55, 0, 0.3, 0.22, 0.22, 0.12, 3, 0.6, 130, ''],
  ['Сфинкс', 7, 12, 184, 0.55, 50, 0.3, 0.25, 0.25, 0.12, 4, 0.6, 0, 'jitter'],

  ['Цех', 7, 11, 186, 0.55, 0, 0.3, 0.2, 0.25, 0.12, 3, 0.6, 0, ''],
  ['Сбой оборудования', 6, 11, 196, 0.55, 0, 0.28, 0.25, 0.25, 0.12, 4, 0.6, 0, 'jitter'],
  ['Вентиляция', 7, 12, 190, 0.6, -56, 0.3, 0.25, 0.25, 0.12, 3, 0.6, 0, 'gust'],
  ['Без света', 7, 12, 200, 0.6, 0, 0.28, 0.25, 0.25, 0.15, 5, 0.6, 0, 'dark'],
  ['План на время', 6, 9, 208, 0.6, 0, 0.26, 0.25, 0.25, 0.15, 4, 0.6, 140, ''],
  ['Конвейер', 7, 12, 200, 0.65, 60, 0.28, 0.25, 0.25, 0.15, 4, 0.6, 0, 'jitter'],
  ['Доменная печь', 7, 13, 210, 0.65, 0, 0.26, 0.28, 0.28, 0.15, 5, 0.6, 0, ''],
  ['Тоннель', 7, 13, 214, 0.65, -62, 0.26, 0.28, 0.28, 0.15, 4, 0.6, 0, 'dark,gust'],
  ['Короткое замыкание', 7, 13, 220, 0.7, 0, 0.25, 0.28, 0.28, 0.15, 5, 0.6, 0, 'jitter'],
  ['Шеф цеха', 7, 10, 228, 0.7, 66, 0.25, 0.3, 0.3, 0.15, 5, 0.65, 150, ''],

  ['Неоновый дождь', 7, 13, 226, 0.7, 0, 0.25, 0.25, 0.3, 0.18, 4, 0.6, 0, 'dark'],
  ['Полуночный сбой', 7, 14, 232, 0.7, 0, 0.24, 0.3, 0.3, 0.18, 5, 0.65, 0, 'jitter'],
  ['Сквозняк', 7, 14, 236, 0.75, 72, 0.24, 0.3, 0.3, 0.18, 4, 0.6, 0, 'gust'],
  ['Отключение света', 7, 14, 240, 0.75, 0, 0.24, 0.3, 0.3, 0.18, 5, 0.65, 0, 'dark,jitter'],
  ['Дедлайн', 6, 10, 244, 0.75, -72, 0.24, 0.3, 0.3, 0.18, 5, 0.65, 150, ''],
  ['Ураган', 7, 14, 246, 0.8, 78, 0.22, 0.32, 0.32, 0.18, 6, 0.65, 0, 'gust'],
  ['Крыши', 7, 15, 250, 0.8, 0, 0.22, 0.32, 0.32, 0.18, 5, 0.65, 0, 'dark'],
  ['Последняя смена', 7, 11, 256, 0.8, 0, 0.22, 0.32, 0.32, 0.2, 6, 0.7, 160, 'jitter'],
  ['Шторм', 7, 15, 260, 0.85, -82, 0.22, 0.35, 0.35, 0.2, 6, 0.7, 0, 'gust,dark'],
  ['Легенда', 7, 12, 270, 0.9, 60, 0.2, 0.35, 0.3, 0.25, 6, 0.7, 200, 'jitter,gust'],
];

/** Уровни, где ящики сами падают с неба на парашютах. */
const SKY_LEVELS = new Set([9, 10, 13, 16, 17, 20, 22, 25, 28, 31, 34, 37, 40]);
/** Уровни с «нетерпеливым» краном, который сам сбрасывает груз. */
const AUTO_LEVELS = new Set([7, 12, 14, 18, 23, 26, 29, 33, 36, 38, 39]);

function shapePoolFor(idx: number): string[] {
  const p: string[] = [];
  if (idx >= 2) p.push('duoH');
  if (idx >= 5) p.push('duoV');
  if (idx >= 8) p.push('trioH');
  if (idx >= 11) p.push('cornerL', 'cornerR');
  if (idx >= 15) p.push('cube');
  if (idx >= 21) p.push('tee');
  if (idx >= 27) p.push('stairs');
  return p;
}

export const LEVELS: LevelConfig[] = TABLE.map((row, i): LevelConfig => {
  const idx = i + 1;
  const mods: Modifier[] = row[13] ? (row[13].split(',') as Modifier[]) : [];
  if (row[5] !== 0 && !mods.includes('wind')) mods.unshift('wind');
  if (row[12] > 0) mods.push('rush');
  const skyEvery = SKY_LEVELS.has(idx) ? Math.max(6.5, 12 - (idx - 9) * 0.18) : 0;
  const autoDrop = AUTO_LEVELS.has(idx) ? Math.max(2.3, 4 - (idx - 7) * 0.055) : 0;
  if (skyEvery > 0) mods.push('sky');
  if (autoDrop > 0) mods.push('auto');
  return {
    index: idx,
    name: row[0],
    world: Math.min(WORLDS.length - 1, Math.floor(i / 10)),
    width: row[1],
    target: row[2],
    speed: row[3],
    margin: row[4],
    wind: row[5],
    spawnDelay: row[6],
    bombChance: row[7],
    steelChance: row[8],
    goldChance: row[9],
    heavyChance: idx >= 8 ? 0.06 : 0,
    iceChance: idx >= 11 ? 0.07 : 0,
    laserChance: idx >= 6 ? 0.04 : 0,
    shapeChance: idx < 2 ? 0 : Math.min(0.5, 0.18 + (idx - 2) * 0.011),
    shapePool: shapePoolFor(idx),
    skyEvery,
    autoDrop,
    garbage: row[10],
    garbageDensity: row[11],
    timeLimit: row[12],
    mods,
    novelties: [],
  };
});

const NOVELTY_KIND_TITLE: Partial<Record<CrateKind, string>> = {
  gold: 'Золотой ящик',
  bomb: 'Ящик-бомба',
  steel: 'Стальной ящик',
  laser: 'Ящик-молния',
  heavy: 'Ящик-пресс',
  ice: 'Ледяной ящик',
};

// Что впервые появляется на каждом уровне — показывается в заставке уровня.
(() => {
  const seenKinds = new Set<CrateKind>(['wood']);
  const seenShapes = new Set<string>();
  const seenMods = new Set<Modifier>();
  for (const lv of LEVELS) {
    const nov: Novelty[] = [];
    const kinds: [CrateKind, number][] = [
      ['gold', lv.goldChance],
      ['bomb', lv.bombChance],
      ['steel', lv.steelChance],
      ['laser', lv.laserChance],
      ['heavy', lv.heavyChance],
      ['ice', lv.iceChance],
    ];
    for (const [k, c] of kinds) {
      if (c > 0 && !seenKinds.has(k)) {
        seenKinds.add(k);
        nov.push({ key: `k-${k}`, title: NOVELTY_KIND_TITLE[k] ?? KIND_NAMES[k], desc: KIND_DESC[k], kind: k });
      }
    }
    for (const id of lv.shapePool) {
      const s = SHAPES[id];
      if (s && !seenShapes.has(s.name)) {
        seenShapes.add(s.name);
        nov.push({ key: `s-${id}`, title: `Фигура «${s.name}»`, desc: SHAPE_DESC, shape: id });
      }
    }
    for (const m of lv.mods) {
      if (!seenMods.has(m)) {
        seenMods.add(m);
        nov.push({ key: `m-${m}`, title: MOD_INFO[m].name, desc: MOD_INFO[m].desc, mod: m });
      }
    }
    lv.novelties = nov;
  }
})();

export function getLevel(index: number): LevelConfig {
  const i = Math.min(TOTAL_LEVELS, Math.max(1, Math.floor(index))) - 1;
  return LEVELS[i] ?? LEVELS[0];
}
