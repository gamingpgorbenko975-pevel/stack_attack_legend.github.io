import { spriteURL } from '../game/sprites';
import type { Piece } from '../game/types';

/** Мини-превью груза (ящик или фигура) из пиксельных спрайтов. */
export function PiecePreview({ piece, cell }: { piece: Piece; cell: number }) {
  return (
    <div className="relative shrink-0" style={{ width: piece.w * cell, height: piece.h * cell }}>
      {piece.cells.map((c, i) => (
        <img
          key={i}
          src={spriteURL(c.kind)}
          alt=""
          draggable={false}
          className="pixel absolute"
          style={{ left: c.dx * cell, top: c.dy * cell, width: cell, height: cell }}
        />
      ))}
    </div>
  );
}

/** Подбирает размер клетки, чтобы фигура влезла в рамку w×h. */
export function fitCell(piece: Piece, boxW: number, boxH: number, max: number): number {
  return Math.max(4, Math.floor(Math.min(boxW / piece.w, boxH / piece.h, max)));
}
