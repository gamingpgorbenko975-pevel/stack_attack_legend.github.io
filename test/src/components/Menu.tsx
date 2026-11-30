import { useEffect, useMemo, useRef, useState } from 'react';
import titleArt from '../assets/title.jpg';
import { audio } from '../game/audio';
import { input } from '../game/input';
import { hasProgress, type SaveData } from '../game/storage';
import { KINDS, formatScore } from '../game/types';
import { getLevel } from '../game/levels';
import { spriteURL } from '../game/sprites';
import { HelpContent } from './HelpContent';
import { LevelSelect } from './LevelSelect';
import { Modal } from './Modal';
import { NavMenu, type NavItem, type NavState } from './NavMenu';
import { StudioBadge } from './StudioLogo';
import { WarehouseLobby, type WarehouseStart } from './WarehouseLobby';
import type { WarehouseProgress } from '../game/warehouse/types';

interface Props {
  save: SaveData;
  onNewGame: () => void;
  onContinue: () => void;
  onPickLevel: (level: number) => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onReplayLogo: () => void;
  warehouseProgress: WarehouseProgress;
  onStartWarehouse: (start: WarehouseStart) => void;
}

type ModalKind = 'none' | 'help' | 'levels' | 'confirm' | 'warehouse';

export function Menu({ save, onNewGame, onContinue, onPickLevel, onToggleMute, onToggleMusic, onReplayLogo, warehouseProgress, onStartWarehouse }: Props) {
  const [modal, setModal] = useState<ModalKind>('none');
  const mainNav = useRef<NavState | null>(null);
  const confirmNav = useRef<NavState | null>(null);
  const warehouseNav = useRef<NavState | null>(null);

  const rain = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        kind: KINDS[i % KINDS.length],
        left: (i * 37 + 11) % 100,
        dur: 9 + ((i * 7) % 8),
        delay: -((i * 13) % 10),
        size: 28 + ((i * 5) % 3) * 8,
      })),
    [],
  );

  const items: NavItem[] = [
    { id: 'new', label: 'Новая игра' },
    {
      id: 'continue',
      label: hasProgress(save) ? `Продолжить · Ур. ${save.level}` : 'Продолжить',
      disabled: !hasProgress(save),
    },
    { id: 'warehouse', label: <span className="warehouse-menu-label">Склад</span>, variant: 'secondary' },
    { id: 'levels', label: 'Уровни', variant: 'secondary', small: true },
    { id: 'help', label: 'Как играть', variant: 'secondary', small: true },
    { id: 'sound', label: `Звук: ${save.muted ? 'Выкл' : 'Вкл'}`, variant: 'secondary', small: true },
    { id: 'music', label: `Музыка: ${save.music ? 'Вкл' : 'Выкл'}`, variant: 'secondary', small: true },
  ];

  const activate = (id: string) => {
    switch (id) {
      case 'new':
        if (hasProgress(save)) setModal('confirm');
        else onNewGame();
        break;
      case 'continue':
        onContinue();
        break;
      case 'levels':
        setModal('levels');
        break;
      case 'warehouse':
        setModal('warehouse');
        break;
      case 'help':
        setModal('help');
        break;
      case 'sound':
        onToggleMute();
        break;
      case 'music':
        onToggleMusic();
        break;
    }
  };

  useEffect(() => {
    input.clear();
    let raf = 0;
    const loop = () => {
      input.poll();
      for (const a of input.consume()) {
        if (a === 'mute') {
          onToggleMute();
          continue;
        }
        if (modal === 'confirm' || modal === 'warehouse') {
          const nav = modal === 'warehouse' ? warehouseNav.current : confirmNav.current;
          if (!nav) continue;
          if (a === 'up' || a === 'left') nav.move(-1);
          else if (a === 'down' || a === 'right') nav.move(1);
          else if (a === 'action') nav.activate();
          else if (a === 'pause') nav.back();
        } else if (modal !== 'none') {
          if (a === 'pause' || a === 'action') {
            audio.sfx('back');
            setModal('none');
          }
        } else {
          const nav = mainNav.current;
          if (!nav) continue;
          if (a === 'up') nav.move(-1);
          else if (a === 'down') nav.move(1);
          else if (a === 'action') nav.activate();
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [modal, onToggleMute]);

  const levelName = getLevel(save.level).name;

  return (
    <div className="fixed inset-0 overflow-hidden" style={{ background: '#0E1620' }}>
      <img
        src={titleArt}
        alt=""
        draggable={false}
        className="pixel absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: 'center 35%' }}
      />
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, rgba(11,15,20,0.15) 0%, rgba(11,15,20,0.25) 35%, rgba(11,15,20,0.92) 72%, #0B0F14 100%)' }}
      />
      <div className="scanlines pointer-events-none absolute inset-0" />

      {rain.map((c, i) => (
        <img
          key={i}
          src={spriteURL(c.kind)}
          alt=""
          draggable={false}
          className="pixel pointer-events-none absolute"
          style={{
            left: `${c.left}%`,
            top: 0,
            width: c.size,
            height: c.size,
            opacity: 0.35,
            animation: `crateFall ${c.dur}s linear ${c.delay}s infinite`,
          }}
        />
      ))}

      <div className="scrollbox relative z-10 h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-[460px] flex-col items-center justify-end px-5 pb-5">
        <div className="anim-slideup mb-5 flex flex-col items-center text-center">
          <StudioBadge onReplay={onReplayLogo} />
          <div className="mt-2 text-[8px] tracking-[3px] text-accent-2" style={{ textShadow: '2px 2px 0 #0B0F14' }}>
            ПРЕДСТАВЛЯЕТ
          </div>
          <h1 className="title-main mt-3 text-[clamp(22px,min(7vw,8vh),42px)]">STACK</h1>
          <h1 className="title-main text-[clamp(22px,min(7vw,8vh),42px)]">ATTACK</h1>
          <div className="title-legend mt-2.5 text-[clamp(13px,min(3.6vw,4vh),22px)]">LEGEND</div>
        </div>

        <NavMenu items={items} onActivate={activate} navRef={mainNav} className="anim-slideup" />

        {hasProgress(save) && (
          <div className="mt-4 text-center text-[9px] text-muted">
            Сохранение: уровень {save.level} «{levelName}» · счёт {formatScore(save.score)}
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[9px] text-muted">
          <span>
            РЕКОРД <span className="text-accent-2">{formatScore(save.highScore)}</span>
          </span>
          {save.wins > 0 && <span className="text-ok">ЛЕГЕНДА ×{save.wins}</span>}
        </div>
        <div className="kb-hint mt-3 text-center text-[8px] text-[#5F7284]">↑↓ — выбор · ENTER — OK · ESC — назад · M — звук</div>
      </div>
      </div>

      {modal === 'help' && (
        <Modal title="КАК ИГРАТЬ" onClose={() => setModal('none')}>
          <HelpContent />
          <div className="mt-4 text-center text-[8px] text-muted">ESC / ENTER — закрыть</div>
        </Modal>
      )}
      {modal === 'levels' && <LevelSelect unlocked={save.unlocked} onPick={onPickLevel} onClose={() => setModal('none')} />}
      {modal === 'warehouse' && <WarehouseLobby progress={warehouseProgress} navRef={warehouseNav} onStart={onStartWarehouse} onClose={() => setModal('none')} />}
      {modal === 'confirm' && (
        <Modal title="НОВАЯ ИГРА" onClose={() => setModal('none')}>
          <p className="mb-5 text-[11px] leading-[1.8]">
            Текущий прогресс (уровень {save.level}, счёт {formatScore(save.score)}) будет сброшен. Рекорд и открытые уровни сохранятся. Начать заново?
          </p>
          <NavMenu
            navRef={confirmNav}
            initial={1}
            onActivate={(id) => {
              setModal('none');
              if (id === 'yes') onNewGame();
            }}
            onBack={() => setModal('none')}
            items={[
              { id: 'yes', label: 'Да, начать' },
              { id: 'no', label: 'Нет, остаться', variant: 'secondary' },
            ]}
          />
        </Modal>
      )}
    </div>
  );
}
