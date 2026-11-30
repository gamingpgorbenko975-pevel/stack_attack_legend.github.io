import { useEffect, useRef, useState, type RefObject } from 'react';
import { audio } from '../game/audio';
import { spriteURL } from '../game/sprites';
import { formatScore } from '../game/types';
import { getWarehouseLevel, WAREHOUSE_LEVELS } from '../game/warehouse/levels';
import { warehouseWorkerPortrait } from '../game/warehouse/render';
import { W_AREAS, type WarehouseProgress } from '../game/warehouse/types';
import { Modal } from './Modal';
import { NavMenu, type NavState } from './NavMenu';
import { PixelButton } from './PixelButton';

export interface WarehouseStart {
  resume: boolean;
  level: number;
}

interface Props {
  progress: WarehouseProgress;
  navRef: RefObject<NavState | null>;
  onStart: (start: WarehouseStart) => void;
  onClose: () => void;
}

export function WarehouseRules() {
  return (
    <div className="warehouse-rules">
      <p>Здесь ты управляешь <strong>рабочим, а не краном</strong>. Кран сам сбрасывает груз — и с каждой сменой всё быстрее и злее. Собирай горизонтальные ряды из 10 ящиков в размеченной зоне.</p>
      <dl>
        <div><dt>Ходить и толкать</dt><dd>Стрелки влево/вправо или A/D. Просто иди в деревянный ящик.</dd></div>
        <div><dt>Тянуть за собой</dt><dd>Встань вплотную к ящику, удерживай Shift или E и отступай. Сначала захват, потом направление.</dd></div>
        <div><dt>Прыгать</dt><dd>Пробел, стрелка вверх или W. Можно забраться на штабель высотой до двух ящиков.</dd></div>
        <div><dt>Бомбы</dt><dd>Тикают меньше двух секунд и взрывают всё в радиусе 3×3, кроме стали. Бомбу можно толкнуть или утащить — но лучше держаться подальше. Взрыв рядом с тобой отнимает жизнь.</dd></div>
        <div><dt>Фигуры</dt><dd>Кран носит связки из 2–4 ящиков: двойные, балки, уголки, кубы, ступеньки. При посадке фигура рассыпается, и ящики сами осыпаются по колонкам.</dd></div>
        <div><dt>Злой кран</dt><dd>Начиная с 12-й смены кран иногда целится в колонну, где стоишь ты. Мигающая метка — твоё предупреждение, уходи с линии сброса.</dd></div>
        <div><dt>Неподвижный груз</dt><dd>Стальные ящики с замком не сдвигаются, но исчезают с полным рядом. Ящик под другим грузом тоже не двигается: сначала сними верхний.</dd></div>
        <div><dt>Береги каску</dt><dd>Ящики падают быстро: попадание по голове отнимает жизнь. После очистки ряда верхние ящики тоже рушатся вниз. Три жизни на смену; переполнение склада выше потолка тоже отнимает жизнь.</dd></div>
        <div><dt>Телефон и геймпад</dt><dd>На телефоне включи кнопку «Захват», затем двигайся. На геймпаде: стик для ходьбы, A для прыжка, удерживай B или RB для захвата, Start для паузы.</dd></div>
      </dl>
      <p className="text-accent-2">Прогресс склада сохраняется отдельно. Режим крана и его сохранение не изменяются.</p>
    </div>
  );
}

export function WarehouseLobby({ progress, navRef, onStart, onClose }: Props) {
  const [view, setView] = useState<'home' | 'help' | 'levels' | 'confirm'>('home');
  const [selected, setSelected] = useState(progress.checkpoint?.level ?? 1);
  const stateRef = useRef({ view, selected, onStart, onClose, progress });
  stateRef.current = { view, selected, onStart, onClose, progress };
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (view !== 'levels' && view !== 'help') return;
    navRef.current = {
      move: (d) => {
        const state = stateRef.current;
        if (state.view === 'help') scrollRef.current?.scrollBy({ top: d * 85, behavior: 'smooth' });
        else {
          const n = Math.max(1, Math.min(state.progress.unlocked, state.selected + d));
          stateRef.current.selected = n;
          setSelected(n);
          audio.sfx('move');
        }
      },
      activate: () => {
        const state = stateRef.current;
        if (state.view === 'levels') state.onStart({ resume: false, level: state.selected });
        else setView('home');
      },
      back: () => setView('home'),
    };
    return () => { navRef.current = null; };
  }, [view, navRef]);

  const checkpoint = progress.checkpoint;
  return (
    <Modal title="СКЛАД" onClose={onClose}>
      {view === 'home' && <>
        <div className="warehouse-lobby-intro">
          <img src={warehouseWorkerPortrait()} className="pixel" width={64} height={64} alt="Рабочий в жёлтой каске" />
          <div><h3>Классика возвращается</h3><p>Кран роняет. Ты переставляешь.<br />Полный ряд исчезает.</p></div>
        </div>
        <p className="warehouse-lobby-copy">40 жёстких смен. Толкай, тяни и прыгай. Уворачивайся от бомб, разбирай фигуры и не попадай под груз — кран с каждой сменой спешит всё сильнее.</p>
        <div className="warehouse-cargo-key">
          <img src={spriteURL('wood')} className="pixel" width={24} height={24} alt="" /><span>двигается</span>
          <img src={spriteURL('steel')} className="pixel" width={24} height={24} alt="" /><span>не сдвинуть</span>
          <img src={spriteURL('bomb')} className="pixel" width={24} height={24} alt="" /><span>не стой рядом</span>
        </div>
        <NavMenu navRef={navRef} onBack={onClose} onActivate={(id) => {
          if (id === 'new') {
            if (checkpoint) setView('confirm');
            else onStart({ resume: false, level: 1 });
          }
          if (id === 'continue' && checkpoint) onStart({ resume: true, level: checkpoint.level });
          if (id === 'levels') setView('levels');
          if (id === 'help') setView('help');
        }} items={[
          { id: 'new', label: 'Новая смена' },
          { id: 'continue', label: checkpoint ? `Продолжить · смена ${checkpoint.level}` : 'Продолжить', disabled: !checkpoint, variant: 'secondary' },
          { id: 'levels', label: 'Выбрать смену', variant: 'secondary', small: true },
          { id: 'help', label: 'Правила и управление', variant: 'secondary', small: true },
        ]} />
        <p className="warehouse-save-note">{checkpoint ? `Сохранено: «${getWarehouseLevel(checkpoint.level).name}», ряды ${checkpoint.lines}/${getWarehouseLevel(checkpoint.level).target}.` : 'Сохранение склада независимо от режима крана.'}</p>
        <p className="warehouse-record">РЕКОРД СКЛАДА <span>{formatScore(progress.highScore)}</span></p>
      </>}
      {view === 'confirm' && <>
        <p className="warehouse-lobby-copy">Начать с первой смены? Текущее сохранение склада будет заменено. Рекорд и открытые смены останутся.</p>
        <NavMenu navRef={navRef} initial={1} onBack={() => setView('home')} onActivate={(id) => id === 'yes' ? onStart({ resume: false, level: 1 }) : setView('home')} items={[
          { id: 'yes', label: 'Начать заново' }, { id: 'no', label: 'Отмена', variant: 'secondary' },
        ]} />
      </>}
      {view === 'help' && <>
        <div ref={scrollRef} className="warehouse-help-scroll scrollbox"><WarehouseRules /></div>
        <PixelButton small variant="secondary" onClick={() => setView('home')}>Назад</PixelButton>
      </>}
      {view === 'levels' && <>
        <p className="warehouse-lobby-copy">Начни открытую смену с нулевым счётом и тремя жизнями. Прогресс текущей смены будет заменён.</p>
        {W_AREAS.map((name, area) => <section className="warehouse-level-group" key={name}>
          <h3>{String(area + 1).padStart(2, '0')} / {name}</h3>
          <div className="warehouse-level-grid">
            {WAREHOUSE_LEVELS.slice(area * 10, area * 10 + 10).map((level) => <button type="button" key={level.index}
              className={`lvl ${level.index > progress.unlocked ? 'locked' : ''} ${level.index === selected ? 'warehouse-level-selected' : ''}`}
              disabled={level.index > progress.unlocked} title={level.name} aria-label={`Смена ${level.index}: ${level.name}`}
              onPointerEnter={() => { if (level.index <= progress.unlocked) setSelected(level.index); }}
              onClick={() => onStart({ resume: false, level: level.index })}>{level.index}</button>)}
          </div>
        </section>)}
        <p className="warehouse-save-note">{selected}. {getWarehouseLevel(selected).name}</p>
        <PixelButton small variant="secondary" onClick={() => setView('home')}>Назад</PixelButton>
      </>}
    </Modal>
  );
}