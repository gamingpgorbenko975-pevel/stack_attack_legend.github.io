import type { PointerEvent } from 'react';
import { input, type Action } from '../game/input';
import { ArrowIcon } from './Icons';

function bind(a: Action) {
  return {
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      input.setTouch(a, true);
    },
    onPointerUp: () => input.setTouch(a, false),
    onPointerCancel: () => input.setTouch(a, false),
    onPointerLeave: () => input.setTouch(a, false),
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  };
}

export function TouchControls({ onDrop }: { onDrop: () => void }) {
  return (
    <div className="mt-3 flex gap-3" style={{ touchAction: 'none' }}>
      <button type="button" className="touch-btn flex items-center justify-center" aria-label="Влево" {...bind('left')}>
        <ArrowIcon dir="left" />
      </button>
      <button
        type="button"
        className="touch-btn drop"
        onPointerDown={(e) => {
          e.preventDefault();
          onDrop();
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        СБРОС
      </button>
      <button type="button" className="touch-btn flex items-center justify-center" aria-label="Вправо" {...bind('right')}>
        <ArrowIcon dir="right" />
      </button>
    </div>
  );
}
