import type { CrateKind, Piece } from './types';

export interface ShapeDef {
  id: string;
  name: string;
  cells: [number, number][];
  w: number;
  h: number;
}

function def(id: string, name: string, cells: [number, number][]): ShapeDef {
  return {
    id,
    name,
    cells,
    w: Math.max(...cells.map((c) => c[0])) + 1,
    h: Math.max(...cells.map((c) => c[1])) + 1,
  };
}

/** Фигуры: [dx, dy], dy = 0 — верхний ряд. */
export const SHAPES: Record<string, ShapeDef> = {
  duoH: def('duoH', 'Двойной', [
    [0, 0],
    [1, 0],
  ]),
  duoV: def('duoV', 'Столбик', [
    [0, 0],
    [0, 1],
  ]),
  trioH: def('trioH', 'Балка', [
    [0, 0],
    [1, 0],
    [2, 0],
  ]),
  cornerL: def('cornerL', 'Уголок', [
    [0, 0],
    [0, 1],
    [1, 1],
  ]),
  cornerR: def('cornerR', 'Уголок', [
    [1, 0],
    [0, 1],
    [1, 1],
  ]),
  cube: def('cube', 'Куб', [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]),
  tee: def('tee', 'Тумба', [
    [0, 0],
    [1, 0],
    [2, 0],
    [1, 1],
  ]),
  stairs: def('stairs', 'Ступенька', [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ]),
};

export const SHAPE_DESC = 'Блок из нескольких ящиков. При посадке рассыпается и сам осыпается по колонкам.';

export function makeMono(kind: CrateKind): Piece {
  return { shape: 'mono', cells: [{ dx: 0, dy: 0, kind }], w: 1, h: 1 };
}

export function makeShape(id: string, kind: CrateKind): Piece {
  const s = SHAPES[id] ?? SHAPES.duoH;
  return {
    shape: s.id,
    cells: s.cells.map(([dx, dy]) => ({ dx, dy, kind })),
    w: s.w,
    h: s.h,
  };
}

export function pieceName(p: Piece, kindName: (k: CrateKind) => string): string {
  if (p.shape === 'mono') return kindName(p.cells[0]?.kind ?? 'wood');
  return SHAPES[p.shape]?.name ?? 'Фигура';
}
