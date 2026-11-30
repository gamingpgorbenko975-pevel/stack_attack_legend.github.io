import { LEVELS, WORLDS } from '../game/levels';
import { cn } from '../utils/cn';
import { Modal } from './Modal';

interface Props {
  unlocked: number;
  onPick: (level: number) => void;
  onClose: () => void;
}

export function LevelSelect({ unlocked, onPick, onClose }: Props) {
  return (
    <Modal title="ВЫБОР УРОВНЯ" onClose={onClose}>
      <p className="mb-4 text-[10px] text-muted">Игра начнётся с выбранного уровня, счёт с нуля. Открыто: {unlocked} из 40.</p>
      <div className="flex flex-col gap-5">
        {WORLDS.map((w, wi) => (
          <div key={w.key}>
            <div className="mb-2 text-[10px]" style={{ color: w.accent }}>
              МИР {wi + 1} · {w.name.toUpperCase()}
            </div>
            <div className="grid grid-cols-5 gap-2">
              {LEVELS.slice(wi * 10, wi * 10 + 10).map((lv) => {
                const open = lv.index <= unlocked;
                return (
                  <button
                    key={lv.index}
                    type="button"
                    className={cn('lvl', !open && 'locked')}
                    disabled={!open}
                    title={open ? `${lv.index}. ${lv.name}` : 'Уровень закрыт'}
                    onClick={() => onPick(lv.index)}
                  >
                    {lv.index}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}
