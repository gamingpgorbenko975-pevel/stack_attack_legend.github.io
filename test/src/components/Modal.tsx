import type { ReactNode } from 'react';
import { CloseIcon } from './Icons';

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ title, onClose, children }: Props) {
  return (
    <div
      className="anim-fadein fixed inset-0 z-20 flex items-center justify-center p-4"
      style={{ background: 'rgba(11,15,20,0.82)' }}
      onClick={onClose}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="panel scrollbox relative max-h-[86vh] w-full max-w-[560px] overflow-y-auto p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[14px] text-accent-2">{title}</h2>
          <button
            type="button"
            className="pbtn secondary small"
            style={{ minWidth: 36, padding: 8 }}
            onClick={onClose}
            aria-label="Закрыть"
          >
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
