import type { CrateKind } from './types';

type Px = (x: number, y: number, w: number, h: number, c: string) => void;

/** Пиксельные спрайты рисуются на логической сетке и масштабируются x2 без сглаживания. */
function make(gw: number, gh: number, paint: (px: Px) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = gw * 2;
  c.height = gh * 2;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  const px: Px = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x * 2, y * 2, w * 2, h * 2);
  };
  paint(px);
  return c;
}

function frame(px: Px, light: string, base: string, dark: string, border: string) {
  px(0, 0, 16, 16, border);
  px(1, 1, 14, 14, base);
  px(1, 1, 14, 1, light);
  px(1, 1, 1, 14, light);
  px(1, 14, 14, 1, dark);
  px(14, 1, 1, 14, dark);
}

function cross(px: Px, light: string, dark: string) {
  for (let i = 0; i < 12; i++) {
    px(2 + i, 2 + i, 1, 1, light);
    px(2 + i, 13 - i, 1, 1, light);
    if (i < 11) {
      px(3 + i, 2 + i, 1, 1, dark);
      px(3 + i, 13 - i, 1, 1, dark);
    }
  }
}

function nails(px: Px, c: string) {
  px(1, 7, 1, 1, c);
  px(14, 7, 1, 1, c);
  px(7, 1, 1, 1, c);
  px(7, 14, 1, 1, c);
}

function wood(px: Px, light: string, base: string, dark: string, border: string, inner: string, beam: string, beamDark: string) {
  frame(px, light, base, dark, border);
  px(2, 2, 12, 12, inner);
  cross(px, beam, beamDark);
  nails(px, '#F2F2F2');
}

const painters: Record<CrateKind, (px: Px) => void> = {
  wood: (px) => wood(px, '#E3B06A', '#C98A3D', '#7A4A1C', '#4A2A10', '#A86B2A', '#D9A35B', '#6B3F16'),
  steel: (px) => {
    frame(px, '#C7D0DA', '#8C98A6', '#55606C', '#2C3440');
    px(2, 2, 12, 12, '#7D8894');
    px(4, 4, 8, 8, '#6D7885');
    px(4, 4, 8, 1, '#A3AEBB');
    px(4, 4, 1, 8, '#A3AEBB');
    px(4, 11, 8, 1, '#4A5460');
    px(11, 4, 1, 8, '#4A5460');
    px(7, 7, 2, 2, '#2C3440');
    px(2, 2, 1, 1, '#E6ECF2');
    px(13, 2, 1, 1, '#E6ECF2');
    px(2, 13, 1, 1, '#E6ECF2');
    px(13, 13, 1, 1, '#E6ECF2');
  },
  bomb: (px) => {
    wood(px, '#E06A5A', '#8E5A2A', '#5A3414', '#3A1E0A', '#7A4A22', '#A8703A', '#4A2A10');
    px(6, 7, 6, 6, '#1C1C1C');
    px(5, 8, 8, 4, '#1C1C1C');
    px(7, 6, 4, 8, '#1C1C1C');
    px(7, 8, 2, 2, '#777777');
    px(9, 5, 2, 1, '#8A8A8A');
    px(10, 4, 1, 1, '#C9A46B');
    px(11, 3, 1, 1, '#C9A46B');
  },
  gold: (px) => {
    frame(px, '#FFF0B0', '#E0B23A', '#A87A1C', '#7A5A10');
    px(2, 2, 12, 12, '#D4A02E');
    px(7, 5, 2, 1, '#FFF3C4');
    px(6, 6, 4, 1, '#FFF3C4');
    px(5, 7, 6, 2, '#FFF3C4');
    px(6, 9, 4, 1, '#FFF3C4');
    px(7, 10, 2, 1, '#FFF3C4');
    px(7, 7, 2, 1, '#FFFFFF');
    px(3, 3, 1, 1, '#FFFFFF');
    px(12, 4, 1, 1, '#FFFFFF');
    px(4, 11, 1, 1, '#FFFFFF');
    px(11, 11, 1, 1, '#FFFFFF');
  },
  heavy: (px) => {
    frame(px, '#8A929C', '#5C636E', '#363B42', '#1C1F24');
    px(2, 2, 12, 12, '#4A5058');
    // жёлто-чёрная полоса опасности снизу
    for (let i = 0; i < 6; i++) px(2 + i * 2, 12, 1, 2, '#F2B134');
    for (let i = 0; i < 6; i++) px(3 + i * 2, 12, 1, 2, '#1C1F24');
    // гиря
    px(6, 3, 4, 1, '#2A2E33');
    px(6, 4, 1, 1, '#2A2E33');
    px(9, 4, 1, 1, '#2A2E33');
    px(4, 5, 8, 1, '#2A2E33');
    px(3, 6, 10, 5, '#2A2E33');
    px(4, 6, 8, 4, '#3A3F46');
    px(4, 6, 8, 1, '#7A828C');
    // стрелка вниз
    px(7, 7, 2, 2, '#FFD166');
    px(5, 9, 6, 1, '#FFD166');
    px(6, 10, 4, 1, '#FFD166');
    px(2, 2, 1, 1, '#B8C0C8');
    px(13, 2, 1, 1, '#B8C0C8');
  },
  ice: (px) => {
    frame(px, '#F2FCFF', '#9EE6FF', '#5AB4D6', '#2A6A88');
    px(2, 2, 12, 12, '#BDF0FF');
    px(3, 3, 4, 1, '#FFFFFF');
    px(3, 4, 1, 3, '#FFFFFF');
    px(4, 11, 1, 1, '#FFFFFF');
    px(5, 10, 1, 1, '#FFFFFF');
    px(6, 9, 1, 1, '#FFFFFF');
    px(7, 8, 1, 1, '#FFFFFF');
    px(8, 7, 1, 1, '#E8FAFF');
    px(10, 3, 1, 2, '#7CCBEA');
    px(11, 5, 1, 2, '#7CCBEA');
    px(12, 7, 1, 1, '#7CCBEA');
    px(9, 11, 3, 1, '#7CCBEA');
    px(11, 10, 1, 1, '#7CCBEA');
  },
  laser: (px) => {
    frame(px, '#D9C2FF', '#7A4FD0', '#45288A', '#22124A');
    px(2, 2, 12, 12, '#5A36A8');
    const bolt: [number, number, number][] = [
      [8, 2, 3],
      [7, 3, 3],
      [6, 4, 3],
      [5, 5, 3],
      [5, 6, 6],
      [8, 7, 3],
      [7, 8, 3],
      [6, 9, 3],
      [5, 10, 3],
      [5, 11, 2],
      [4, 12, 2],
    ];
    for (const [x, y, w] of bolt) px(x, y, w, 1, '#FFE14D');
    px(9, 2, 1, 1, '#FFFFFF');
    px(6, 6, 2, 1, '#FFFFFF');
    px(7, 9, 1, 1, '#FFFFFF');
    px(3, 3, 1, 1, '#E9DBFF');
    px(12, 12, 1, 1, '#E9DBFF');
  },
};

export interface Sprites {
  crates: Record<CrateKind, HTMLCanvasElement>;
  trolley: HTMLCanvasElement;
  hook: HTMLCanvasElement;
}

/** Координаты искры на спрайте бомбы (32×32). */
export const BOMB_SPARK = { x: 22, y: 5 };

let cached: Sprites | null = null;
const urlCache: Partial<Record<CrateKind, string>> = {};

export function getSprites(): Sprites {
  if (cached) return cached;
  const crates = {} as Record<CrateKind, HTMLCanvasElement>;
  (Object.keys(painters) as CrateKind[]).forEach((k) => {
    crates[k] = make(16, 16, painters[k]);
  });
  const trolley = make(20, 8, (px) => {
    px(3, 0, 3, 3, '#3A3A3A');
    px(4, 1, 1, 1, '#9A9A9A');
    px(14, 0, 3, 3, '#3A3A3A');
    px(15, 1, 1, 1, '#9A9A9A');
    px(0, 3, 20, 5, '#2A2A2A');
    px(1, 4, 18, 3, '#F2B134');
    px(3, 4, 2, 3, '#2A2A2A');
    px(7, 4, 2, 3, '#2A2A2A');
    px(13, 4, 2, 3, '#2A2A2A');
    px(17, 4, 2, 3, '#2A2A2A');
    px(1, 7, 18, 1, '#8A5A10');
    px(8, 4, 4, 3, '#4A4A4A');
    px(9, 5, 2, 1, '#FFE14D');
  });
  const hook = make(8, 6, (px) => {
    px(3, 0, 2, 1, '#7F8891');
    px(3, 1, 1, 3, '#B8C0C8');
    px(2, 4, 2, 1, '#B8C0C8');
    px(1, 2, 1, 3, '#B8C0C8');
    px(1, 2, 1, 1, '#E0E6EC');
  });
  cached = { crates, trolley, hook };
  return cached;
}

export function spriteURL(kind: CrateKind): string {
  const hit = urlCache[kind];
  if (hit) return hit;
  const url = getSprites().crates[kind].toDataURL();
  urlCache[kind] = url;
  return url;
}
