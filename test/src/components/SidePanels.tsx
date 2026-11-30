import { spriteURL } from '../game/sprites';
import { KINDS, KIND_NAMES, KIND_SHORT, MOD_INFO, formatTime, type LevelConfig, type WorldInfo } from '../game/types';
import { cn } from '../utils/cn';
import { SHAPES, makeShape } from '../game/pieces';
import { PiecePreview } from './PiecePreview';

interface LevelPanelProps {
  cfg: LevelConfig;
  world: WorldInfo;
  className?: string;
}

export function LevelPanel({ cfg, world, className }: LevelPanelProps) {
  return (
    <aside className={cn('panel w-[264px] p-4', className)}>
      <div className="text-[10px] text-muted">МИР {cfg.world + 1} ИЗ 4</div>
      <div className="mt-1 text-[15px]" style={{ color: world.accent }}>
        {world.name}
      </div>
      <div className="mt-4 text-[10px] text-muted">УРОВЕНЬ {cfg.index} / 40</div>
      <div className="mt-1 text-[12px]">«{cfg.name}»</div>
      <div className="mt-4 text-[11px]">
        Цель: <span className="text-accent-2">{cfg.target}</span> линий
      </div>
      {cfg.timeLimit > 0 && (
        <div className="mt-1 text-[11px]">
          Таймер: <span className="text-accent-2">{formatTime(cfg.timeLimit)}</span>
        </div>
      )}
      {cfg.shapePool.length > 0 && (
        <div className="mt-4">
          <div className="text-[10px] text-muted">ФИГУРЫ</div>
          <div className="mt-2 flex flex-wrap items-end gap-3">
            {cfg.shapePool
              .filter((id) => (SHAPES[id]?.w ?? 9) <= cfg.width)
              .map((id) => (
                <PiecePreview key={id} piece={makeShape(id, 'wood')} cell={11} />
              ))}
          </div>
        </div>
      )}
      {cfg.mods.length > 0 && (
        <div className="mt-4">
          <div className="text-[10px] text-muted">ОСОБЕННОСТИ</div>
          <ul className="mt-2 flex flex-col gap-2">
            {cfg.mods.map((m) => (
              <li key={m} className="text-[10px] leading-[1.6]">
                <span className="chip mr-2">{MOD_INFO[m].name}</span>
                <span className="text-muted">{MOD_INFO[m].desc}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

export function LegendPanel({ className }: { className?: string }) {
  const keys: [string, string][] = [
    ['СТРЕЛКИ', 'двигать кран'],
    ['ПРОБЕЛ', 'сброс ящика'],
    ['ESC', 'пауза'],
    ['M', 'звук'],
  ];
  return (
    <aside className={cn('panel w-[264px] p-4', className)}>
      <div className="text-[10px] text-muted">ЯЩИКИ</div>
      <ul className="mt-2 flex flex-col gap-1.5">
        {KINDS.map((k) => (
          <li key={k} className="flex items-center gap-3">
            <img src={spriteURL(k)} alt="" width={24} height={24} className="pixel shrink-0" />
            <div className="text-[10px] leading-[1.5]">
              <div className="text-accent-2">{KIND_NAMES[k]}</div>
              <div className="text-muted">{KIND_SHORT[k]}</div>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 text-[10px] text-muted">УПРАВЛЕНИЕ</div>
      <ul className="mt-2 flex flex-col gap-1">
        {keys.map(([k, v]) => (
          <li key={k} className="flex items-center justify-between text-[10px]">
            <span className="chip">{k}</span>
            <span className="text-muted">{v}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 text-[9px] leading-[1.6] text-muted">Геймпад: стик — кран, A/B — сброс, Start — пауза.</div>
    </aside>
  );
}
