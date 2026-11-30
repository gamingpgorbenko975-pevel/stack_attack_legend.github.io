import type { RefObject } from 'react';
import { getLevel } from '../game/levels';
import {
  KINDS,
  KIND_NAMES,
  MOD_INFO,
  formatScore,
  formatTime,
  type CrateKind,
  type LevelConfig,
  type LevelStats,
  type LifeLostReason,
  type Novelty,
} from '../game/types';
import { SHAPES, makeShape } from '../game/pieces';
import { spriteURL } from '../game/sprites';
import { PiecePreview, fitCell } from './PiecePreview';
import { NavMenu, type NavItem, type NavState } from './NavMenu';
import { PixelHeart } from './Icons';

export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
}

const REASON_TEXT: Record<LifeLostReason, string> = {
  fall: 'ЯЩИК УПАЛ МИМО!',
  ceiling: 'СТАК ДОСТИГ ПОТОЛКА!',
  time: 'ВРЕМЯ ВЫШЛО!',
};

function NoveltyIcon({ n }: { n: Novelty }) {
  if (n.kind) return <img src={spriteURL(n.kind)} alt="" width={26} height={26} className="pixel" />;
  if (n.shape) {
    const p = makeShape(n.shape, 'wood');
    return <PiecePreview piece={p} cell={fitCell(p, 34, 26, 14)} />;
  }
  if (n.mod) {
    return (
      <span className="flex h-[26px] w-[30px] items-center justify-center border-2 border-accent text-[9px] text-accent-2">
        {MOD_INFO[n.mod].icon}
      </span>
    );
  }
  return null;
}

export function IntroOverlay({ cfg, world, count }: { cfg: LevelConfig; world: string; count: number }) {
  const chance: Record<CrateKind, number> = {
    wood: 1,
    steel: cfg.steelChance,
    bomb: cfg.bombChance,
    gold: cfg.goldChance,
    heavy: cfg.heavyChance,
    ice: cfg.iceChance,
    laser: cfg.laserChance,
  };
  const kinds = KINDS.filter((k) => k !== 'wood' && chance[k] > 0);
  const shapes = [...new Set(cfg.shapePool.map((id) => SHAPES[id]?.name))].length;
  return (
    <div className="overlay anim-fadein" style={{ justifyContent: 'safe center' }}>
      <div className="text-[10px] text-muted">
        МИР {cfg.world + 1} · {world.toUpperCase()}
      </div>
      <div className="text-shadow mt-3 text-[22px]">УРОВЕНЬ {cfg.index}</div>
      <div className="mt-2 text-[12px] text-accent-2">«{cfg.name}»</div>
      <div className="mt-3 text-[11px]">
        Цель: {cfg.target} {plural(cfg.target, 'линия', 'линии', 'линий')}
      </div>
      {cfg.mods.length > 0 && (
        <div className="mt-3 flex max-w-[290px] flex-wrap justify-center gap-1.5">
          {cfg.mods.map((m) => (
            <span key={m} className="chip" title={MOD_INFO[m].desc}>
              {MOD_INFO[m].name}
            </span>
          ))}
        </div>
      )}
      {(kinds.length > 0 || shapes > 0) && (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-1.5 text-[8px] text-muted">
          <span>ГРУЗ:</span>
          {kinds.map((k) => (
            <img key={k} src={spriteURL(k)} alt={KIND_NAMES[k]} title={KIND_NAMES[k]} width={18} height={18} className="pixel" />
          ))}
          {shapes > 0 && <span className="chip">ФИГУРЫ ×{shapes}</span>}
        </div>
      )}
      {cfg.novelties.length > 0 && (
        <div className="anim-slideup mt-3 w-full max-w-[290px] border-2 border-accent bg-[rgba(242,177,52,0.1)] px-2.5 py-2 text-left">
          <div className="anim-pulse text-center text-[9px] text-accent-2">★ НОВИНКА ★</div>
          {cfg.novelties.slice(0, 3).map((n) => (
            <div key={n.key} className="mt-2 flex items-center gap-2.5">
              <div className="flex w-[36px] shrink-0 items-center justify-center">
                <NoveltyIcon n={n} />
              </div>
              <div className="text-[8px] leading-[1.55]">
                <div className="text-accent-2">{n.title}</div>
                <div className="text-muted">{n.desc}</div>
              </div>
            </div>
          ))}
        </div>
      )}
      <div key={count} className="anim-pop mt-3 text-[40px] text-accent" style={{ textShadow: '4px 4px 0 #0B0F14' }}>
        {count}
      </div>
      <div className="mt-2 text-[8px] text-muted">ПРОБЕЛ / ТАП — начать сразу</div>
    </div>
  );
}

export function LifeLostBanner({ reason, lives }: { reason: LifeLostReason; lives: number }) {
  return (
    <div className="overlay" style={{ background: 'rgba(60,10,10,0.35)', justifyContent: 'center' }}>
      <div className="anim-pop text-shadow text-[18px] text-[#FF8A7A]">{REASON_TEXT[reason]}</div>
      <div className="mt-5 flex gap-1">
        {[0, 1, 2].map((i) => (
          <PixelHeart key={i} on={i < lives} size={24} />
        ))}
      </div>
      <div className="mt-3 text-[10px]">{lives > 0 ? `Осталось жизней: ${lives}` : 'Жизни закончились…'}</div>
    </div>
  );
}

interface PauseProps {
  cfg: LevelConfig;
  muted: boolean;
  music: boolean;
  navRef: RefObject<NavState | null>;
  onActivate: (id: string) => void;
}

export function PauseOverlay({ cfg, muted, music, navRef, onActivate }: PauseProps) {
  const items: NavItem[] = [
    { id: 'resume', label: 'Продолжить' },
    { id: 'retry', label: 'Заново уровень', variant: 'secondary' },
    { id: 'sound', label: `Звук: ${muted ? 'Выкл' : 'Вкл'}`, variant: 'secondary' },
    { id: 'music', label: `Музыка: ${music ? 'Вкл' : 'Выкл'}`, variant: 'secondary' },
    { id: 'menu', label: 'В меню', variant: 'danger' },
  ];
  return (
    <div className="overlay anim-fadein">
      <div className="panel w-full max-w-[320px] p-5">
        <div className="text-shadow text-[20px]">ПАУЗА</div>
        <div className="mt-2 text-[10px] text-muted">
          Уровень {cfg.index} «{cfg.name}»
        </div>
        <NavMenu className="mt-5" items={items} navRef={navRef} onActivate={onActivate} onBack={() => onActivate('resume')} />
      </div>
    </div>
  );
}

interface ClearProps {
  cfg: LevelConfig;
  stats: LevelStats;
  score: number;
  navRef: RefObject<NavState | null>;
  onActivate: (id: string) => void;
}

function StatRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b-2 border-line py-2 text-[10px]">
      <span className="text-muted">{label}</span>
      <span>{value}</span>
    </div>
  );
}

export function LevelClearOverlay({ cfg, stats, score, navRef, onActivate }: ClearProps) {
  const next = getLevel(cfg.index + 1);
  const items: NavItem[] = [
    { id: 'next', label: 'Дальше ▶' },
    { id: 'menu', label: 'В меню', variant: 'secondary' },
  ];
  return (
    <div className="overlay anim-fadein">
      <div className="panel w-full max-w-[340px] p-5">
        <div className="anim-pop text-shadow text-[18px] text-ok">УРОВЕНЬ ПРОЙДЕН!</div>
        <div className="mt-2 text-[10px] text-accent-2">
          {cfg.index}. «{cfg.name}»
        </div>
        <div className="mt-4">
          <StatRow label="Линий" value={`${stats.lines} / ${cfg.target}`} />
          <StatRow label="Ящиков сброшено" value={String(stats.crates)} />
          <StatRow label="Макс. комбо" value={`x${Math.max(1, stats.maxCombo)}`} />
          <StatRow label="Взрывов" value={String(stats.bombs)} />
          <StatRow label="Время" value={formatTime(stats.time)} />
          <StatRow label="Бонус за уровень" value={`+${stats.base}`} />
          <StatRow label="Бонус за жизни" value={`+${stats.livesBonus}`} />
          {cfg.timeLimit > 0 && <StatRow label="Бонус за время" value={`+${stats.timeBonus}`} />}
        </div>
        <div className="mt-4 flex items-center justify-between text-[12px]">
          <span className="text-muted">СЧЁТ</span>
          <span className="text-accent-2">{formatScore(score)}</span>
        </div>
        <div className="mt-3 text-[9px] text-muted">
          Далее: уровень {next.index} «{next.name}»
        </div>
        <NavMenu className="mt-4" items={items} navRef={navRef} onActivate={onActivate} onBack={() => onActivate('next')} />
      </div>
    </div>
  );
}

interface GameOverProps {
  cfg: LevelConfig;
  score: number;
  highScore: number;
  navRef: RefObject<NavState | null>;
  onActivate: (id: string) => void;
}

export function GameOverOverlay({ cfg, score, highScore, navRef, onActivate }: GameOverProps) {
  const record = score > 0 && score >= highScore;
  const items: NavItem[] = [
    { id: 'retry', label: 'Заново уровень' },
    { id: 'menu', label: 'В меню', variant: 'secondary' },
  ];
  return (
    <div className="overlay anim-fadein">
      <div className="panel w-full max-w-[320px] p-5">
        <div className="anim-pop text-shadow text-[18px] text-danger">ИГРА ОКОНЧЕНА</div>
        <div className="mt-2 text-[10px] text-muted">
          Уровень {cfg.index} «{cfg.name}»
        </div>
        <div className="mt-4 text-[11px]">
          СЧЁТ <span className="ml-2 text-accent-2">{formatScore(score)}</span>
        </div>
        <div className="mt-2 text-[10px] text-muted">
          РЕКОРД <span className="ml-2">{formatScore(Math.max(highScore, score))}</span>
        </div>
        {record && <div className="anim-pulse mt-3 text-[11px] text-ok">НОВЫЙ РЕКОРД!</div>}
        <div className="mt-3 text-[9px] text-muted">Прогресс сохранён: «Продолжить» начнёт этот уровень заново.</div>
        <NavMenu className="mt-4" items={items} navRef={navRef} onActivate={onActivate} onBack={() => onActivate('menu')} />
      </div>
    </div>
  );
}

interface VictoryProps {
  score: number;
  navRef: RefObject<NavState | null>;
  onActivate: (id: string) => void;
}

export function VictoryOverlay({ score, navRef, onActivate }: VictoryProps) {
  const items: NavItem[] = [
    { id: 'again', label: 'Играть сначала' },
    { id: 'menu', label: 'В меню', variant: 'secondary' },
  ];
  return (
    <div className="overlay anim-fadein" style={{ background: 'rgba(11,15,20,0.6)' }}>
      <div className="panel w-full max-w-[340px] p-5">
        <div className="anim-pop text-shadow text-[20px] text-accent-2">ТЫ — ЛЕГЕНДА!</div>
        <div className="mt-3 text-[10px]">Все 40 уровней пройдены. Кран, ящики и бомбы склоняются перед тобой.</div>
        <div className="mt-4 text-[11px]">
          ИТОГОВЫЙ СЧЁТ <span className="ml-2 text-accent-2">{formatScore(score)}</span>
        </div>
        <NavMenu className="mt-5" items={items} navRef={navRef} onActivate={onActivate} onBack={() => onActivate('menu')} />
      </div>
    </div>
  );
}
