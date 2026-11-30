import { useEffect, useRef, useState, type RefObject, type ReactNode } from 'react';
import { audio } from '../game/audio';
import { cn } from '../utils/cn';
import { PixelButton } from './PixelButton';

export interface NavState {
  move: (d: number) => void;
  activate: () => void;
  back: () => void;
}

export interface NavItem {
  id: string;
  label: ReactNode;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  small?: boolean;
}

interface Props {
  items: NavItem[];
  onActivate: (id: string) => void;
  onBack?: () => void;
  navRef: RefObject<NavState | null>;
  initial?: number;
  className?: string;
}

/** Список кнопок с навигацией стрелками/геймпадом через общий InputManager. */
export function NavMenu({ items, onActivate, onBack, navRef, initial = 0, className }: Props) {
  const [sel, setSel] = useState(initial);
  const selRef = useRef(sel);
  const stateRef = useRef({ items, onActivate, onBack });
  stateRef.current = { items, onActivate, onBack };

  useEffect(() => {
    navRef.current = {
      move: (d) => {
        const { items } = stateRef.current;
        const cur = selRef.current;
        let n = cur;
        for (let i = 0; i < items.length; i++) {
          n = (n + d + items.length) % items.length;
          if (!items[n].disabled) break;
        }
        if (n !== cur) {
          selRef.current = n;
          audio.sfx('move');
          setSel(n);
        }
      },
      activate: () => {
        const { items, onActivate } = stateRef.current;
        const it = items[selRef.current];
        if (it && !it.disabled) {
          audio.sfx('select');
          onActivate(it.id);
        }
      },
      back: () => {
        const { onBack } = stateRef.current;
        if (onBack) {
          audio.sfx('back');
          onBack();
        }
      },
    };
    return () => {
      navRef.current = null;
    };
  }, [navRef]);

  const safeSel = sel >= items.length ? 0 : sel;
  selRef.current = safeSel;

  return (
    <div className={cn('flex w-full flex-col gap-3', className)}>
      {items.map((it, i) => (
        <PixelButton
          key={it.id}
          variant={it.variant ?? 'primary'}
          small={it.small}
          disabled={it.disabled}
          selected={i === safeSel}
          onPointerMove={() => {
            if (!it.disabled && i !== safeSel) {
              selRef.current = i;
              setSel(i);
            }
          }}
          onFocus={() => {
            if (!it.disabled) {
              selRef.current = i;
              setSel(i);
            }
          }}
          onClick={() => {
            if (!it.disabled) {
              audio.sfx('select');
              onActivate(it.id);
            }
          }}
        >
          {i === safeSel && !it.disabled ? <span className="text-[10px]">▶</span> : null}
          <span>{it.label}</span>
        </PixelButton>
      ))}
    </div>
  );
}
