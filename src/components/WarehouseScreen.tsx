import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { audio } from '../game/audio';
import { input, type Action } from '../game/input';
import { spriteURL } from '../game/sprites';
import { formatScore, formatTime } from '../game/types';
import { WarehouseGame } from '../game/warehouse/engine';
import { getWarehouseLevel } from '../game/warehouse/levels';
import { renderWarehouse, warehouseWorkerPortrait } from '../game/warehouse/render';
import { W_AREAS, W_HEIGHT, W_LEVELS, W_WIDTH, type CranePiece, type WarehousePhase, type WarehouseProgress, type WarehouseReason, type WarehouseSnapshot } from '../game/warehouse/types';
import { PauseIcon, PixelHeart } from './Icons';
import { NavMenu, type NavState } from './NavMenu';
import { Modal } from './Modal';
import { WarehouseRules } from './WarehouseLobby';

interface Props {
  initialLevel: number;
  initialSnapshot: WarehouseSnapshot | null;
  progress: WarehouseProgress;
  muted: boolean;
  music: boolean;
  onProgress: (progress: WarehouseProgress) => void;
  onExit: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
}

function stateOf(g: WarehouseGame) {
  return {
    phase: g.phase, score: g.score, lives: g.lives, lines: g.lines, elapsed: g.elapsed, moves: g.moves,
    nextCells: { cells: g.crane.piece.cells.map((c) => ({ ...c })), w: g.crane.piece.w, h: g.crane.piece.h } as CranePiece,
    timer: g.crane.timer, grabbed: g.worker.grabbed !== null, reason: g.reason, bonus: g.bonus,
  };
}

const HURT_TEXT: Record<WarehouseReason, { title: string; detail: string }> = {
  head: { title: 'БЕРЕГИ КАСКУ!', detail: 'Груз упал прямо на тебя.' },
  overflow: { title: 'СКЛАД ПЕРЕПОЛНЕН', detail: 'Штабель вырос выше потолка.' },
  bomb: { title: 'ВЗРЫВ!', detail: 'Держись подальше от бомб.' },
};

function NextPiece({ piece }: { piece: CranePiece }) {
  const s = 13;
  return (
    <span className="warehouse-next-piece" style={{ width: piece.w * s, height: piece.h * s }} aria-hidden="true">
      {piece.cells.map((c, i) => (
        <img key={i} src={spriteURL(c.kind)} className="pixel" width={s} height={s} style={{ left: c.dx * s, top: c.dy * s }} alt="" />
      ))}
    </span>
  );
}

export function WarehouseScreen(props: Props) {
  const [run, setRun] = useState({ id: 0, level: props.initialLevel, score: props.initialSnapshot?.startScore ?? 0, snapshot: props.initialSnapshot });
  const [view, setView] = useState({ phase: 'intro' as WarehousePhase, score: run.score, lives: 3, lines: 0, elapsed: 0, moves: 0, nextCells: { cells: [{ dx: 0, dy: 0, kind: 'wood' as const }], w: 1, h: 1 } as CranePiece, timer: 4, grabbed: false, reason: 'head' as WarehouseReason, bonus: 0 });
  const [width, setWidth] = useState(384);
  const [touchGrab, setTouchGrab] = useState(false);
  const [help, setHelp] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const helpScrollRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<WarehouseGame | null>(null);
  const navRef = useRef<NavState | null>(null);
  const saveRef = useRef<(() => void) | null>(null);
  const propsRef = useRef(props);
  const progressRef = useRef(props.progress);
  const flagsRef = useRef({ touchGrab, help });
  propsRef.current = props;
  flagsRef.current = { touchGrab, help };
  const cfg = getWarehouseLevel(run.level);

  useEffect(() => {
    const resize = () => {
      const side = window.innerWidth >= 1100 ? 290 : 0;
      const available = Math.max(250, window.innerHeight - 310);
      setWidth(Math.max(250, Math.min(680, window.innerWidth - 32 - side, available * W_WIDTH / W_HEIGHT)));
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const game = new WarehouseGame(getWarehouseLevel(run.level), audio, run.score, run.snapshot);
    gameRef.current = game;
    setView(stateOf(game));
    setTouchGrab(false);
    input.setMode('warehouse');
    input.poll();
    input.clear();
    audio.playMusic(5);
    let recorded = false;
    const commit = (patch: Partial<WarehouseProgress>) => {
      const next = { ...progressRef.current, ...patch, highScore: Math.max(progressRef.current.highScore, game.score) };
      progressRef.current = next;
      propsRef.current.onProgress(next);
    };
    const save = () => {
      const checkpoint = game.snapshot();
      if (checkpoint) commit({ checkpoint });
    };
    saveRef.current = save;
    game.onPhase = (phase) => {
      setView(stateOf(game));
      if (phase !== 'playing') setTouchGrab(false);
      if ((phase === 'won' || phase === 'victory' || phase === 'lost') && !recorded) {
        recorded = true;
        audio.stopMusic();
        if (phase === 'lost') {
          const retry = new WarehouseGame(game.cfg, audio, game.startScore);
          commit({ checkpoint: retry.snapshot() });
        } else if (phase === 'victory') {
          commit({ checkpoint: null, unlocked: W_LEVELS, wins: progressRef.current.wins + 1 });
        } else {
          const next = new WarehouseGame(getWarehouseLevel(game.cfg.index + 1), audio, game.score);
          commit({ checkpoint: next.snapshot(), unlocked: Math.max(progressRef.current.unlocked, game.cfg.index + 1) });
        }
      } else if (phase === 'paused' || phase === 'hurt') save();
    };
    save();
    let frame = 0;
    let last = performance.now();
    let hudTime = 0;
    let saveTime = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      input.poll();
      for (const action of input.consume()) {
        if (action === 'mute') { propsRef.current.onToggleMute(); continue; }
        if (flagsRef.current.help) {
          if (action === 'pause' || action === 'action' || action === 'grab') setHelp(false);
          if (action === 'up' || action === 'down') helpScrollRef.current?.scrollBy({ top: action === 'up' ? -80 : 80, behavior: 'smooth' });
          continue;
        }
        if (game.phase === 'playing' || game.phase === 'clearing') {
          if (action === 'action' || action === 'up') game.jump();
          if (action === 'pause') game.pause();
        } else if (game.phase !== 'hurt') {
          if (action === 'up' || action === 'left') navRef.current?.move(-1);
          if (action === 'down' || action === 'right') navRef.current?.move(1);
          if (action === 'action') navRef.current?.activate();
          if (action === 'pause' || action === 'grab') navRef.current?.back();
        }
      }
      game.update(dt, { left: input.held('left'), right: input.held('right'), grab: input.held('grab') || input.held('down') || flagsRef.current.touchGrab });
      renderWarehouse(ctx, game, game.elapsed);
      hudTime += dt;
      saveTime += dt;
      if (hudTime >= 0.08) { setView(stateOf(game)); hudTime = 0; }
      if (saveTime >= 2.5) { save(); saveTime = 0; }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    const stop = () => {
      if (game.phase === 'playing' || game.phase === 'clearing') game.pause();
      input.setMode('warehouse');
      save();
    };
    const visibility = () => { if (document.hidden) stop(); };
    window.addEventListener('blur', stop);
    window.addEventListener('pagehide', stop);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      save();
      cancelAnimationFrame(frame);
      input.setMode('crane');
      audio.stopMusic();
      window.removeEventListener('blur', stop);
      window.removeEventListener('pagehide', stop);
      document.removeEventListener('visibilitychange', visibility);
      saveRef.current = null;
    };
  }, [run]);

  const exit = useCallback(() => {
    saveRef.current?.();
    propsRef.current.onExit();
  }, []);

  const activate = (id: string) => {
    const game = gameRef.current;
    if (!game) return;
    if (id === 'start' || id === 'resume') game.start();
    if (id === 'menu') exit();
    if (id === 'sound') props.onToggleMute();
    if (id === 'music') props.onToggleMusic();
    if (id === 'retry') setRun({ id: run.id + 1, level: cfg.index, score: game.startScore, snapshot: null });
    if (id === 'next') setRun({ id: run.id + 1, level: cfg.index + 1, score: game.score, snapshot: null });
    if (id === 'again') setRun({ id: run.id + 1, level: 1, score: 0, snapshot: null });
  };

  const bindDirection = (action: Action) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      audio.unlock();
      e.currentTarget.setPointerCapture(e.pointerId);
      input.setTouch(action, true);
    },
    onPointerUp: () => input.setTouch(action, false),
    onPointerCancel: () => input.setTouch(action, false),
    onLostPointerCapture: () => input.setTouch(action, false),
    onContextMenu: (e: { preventDefault: () => void }) => e.preventDefault(),
  });

  const overlay = !['playing', 'clearing', 'hurt'].includes(view.phase);
  const style = { '--warehouse-width': `${width}px` } as CSSProperties;
  return (
    <main className="warehouse-screen bg-grid" style={style} aria-label="Stack Attack Legend: режим Склад">
      <div className="warehouse-layout">
        <section className="warehouse-machine">
          <header className="warehouse-header">
            <div><span className="warehouse-brand">STACK ATTACK LEGEND</span><h1>СКЛАД <span>/ {String(cfg.index).padStart(2, '0')}</span></h1></div>
            <div className="warehouse-header-actions">
              <button type="button" className="warehouse-icon-button" aria-label="Правила склада" onClick={() => { if (view.phase === 'playing' || view.phase === 'clearing') gameRef.current?.pause(); setHelp(true); }}>?</button>
              <button type="button" className="warehouse-icon-button" aria-label="Пауза склада" disabled={['hurt', 'won', 'lost', 'victory', 'intro'].includes(view.phase)} onClick={() => gameRef.current?.pause()}><PauseIcon /></button>
            </div>
          </header>
          <div className="warehouse-hud">
            <div><span>СЧЁТ</span><strong>{formatScore(view.score)}</strong></div>
            <div className="warehouse-row-progress"><span>РЯДЫ {view.lines}/{cfg.target}</span><div role="progressbar" aria-label="Собранные ряды" aria-valuemin={0} aria-valuemax={cfg.target} aria-valuenow={view.lines}><i style={{ width: `${Math.min(100, view.lines / cfg.target * 100)}%` }} /></div></div>
            <div className="warehouse-lives" aria-label={`Жизни: ${view.lives}`}><span>ЖИЗНИ</span><div>{[0, 1, 2].map((i) => <PixelHeart key={i} on={i < view.lives} size={16} />)}</div></div>
          </div>
          <div className="warehouse-stage scanlines">
            <canvas ref={canvasRef} width={W_WIDTH} height={W_HEIGHT} className="pixel" aria-label="Рабочий и падающие ящики на складе" />
            {view.phase === 'hurt' && <div className="warehouse-hurt" role="status"><strong>{HURT_TEXT[view.reason].title}</strong><p>{HURT_TEXT[view.reason].detail} {view.lives ? `Жизней: ${view.lives}` : 'Смена окончена.'}</p></div>}
            {overlay && <div className={`warehouse-overlay warehouse-overlay-${view.phase} scrollbox`}>
              {view.phase === 'intro' && <>
                <img src={warehouseWorkerPortrait()} alt="" className="pixel warehouse-intro-worker" width={64} height={64} />
                <span className="warehouse-eyebrow">СМЕНА {cfg.index} ИЗ 40</span>
                <h2>{cfg.name}</h2>
                <p className="warehouse-overlay-copy">{cfg.index === 1 ? 'Ты управляешь рабочим. Кран работает сам. Толкай и тяни ящики, чтобы заполнить ряд.' : cfg.tip}</p>
                <div className="warehouse-intro-keys"><span><kbd>A D</kbd> ходить</span><span><kbd>SPACE</kbd> прыгать</span><span><kbd>SHIFT</kbd> тянуть</span></div>
                {(cfg.bombChance > 0 || cfg.shapePool.length > 0 || cfg.aimWorker > 0 || cfg.steelChance > 0) && (
                  <div className="warehouse-intro-chips">
                    {cfg.bombChance > 0 && <span className="chip chip-danger">БОМБЫ</span>}
                    {cfg.shapePool.length > 0 && <span className="chip">ФИГУРЫ</span>}
                    {cfg.steelChance > 0 && <span className="chip">СТАЛЬ</span>}
                    {cfg.aimWorker > 0 && <span className="chip chip-danger">КРАН ЦЕЛИТСЯ В ТЕБЯ</span>}
                  </div>
                )}
                <p className="warehouse-goal">Цель: {cfg.target} {cfg.target < 5 ? 'полных ряда' : 'полных рядов'}. Три жизни. Кран спешит.</p>
                <NavMenu navRef={navRef} onActivate={activate} onBack={exit} items={[{ id: 'start', label: 'Начать смену' }, { id: 'menu', label: 'В меню', variant: 'secondary', small: true }]} />
              </>}
              {view.phase === 'paused' && <>
                <span className="warehouse-eyebrow">СКЛАД / СМЕНА {cfg.index}</span><h2>Пауза</h2>
                <p className="warehouse-overlay-copy">Расстановка ящиков сохранена.</p>
                <NavMenu navRef={navRef} onActivate={activate} onBack={() => activate('resume')} items={[
                  { id: 'resume', label: 'Продолжить' }, { id: 'retry', label: 'Смена заново', variant: 'secondary', small: true },
                  { id: 'sound', label: `Звук: ${props.muted ? 'выкл' : 'вкл'}`, variant: 'secondary', small: true },
                  { id: 'music', label: `Музыка: ${props.music ? 'вкл' : 'выкл'}`, variant: 'secondary', small: true },
                  { id: 'menu', label: 'Сохранить и выйти', variant: 'secondary', small: true },
                ]} />
              </>}
              {(view.phase === 'won' || view.phase === 'victory') && <>
                <img src={warehouseWorkerPortrait()} className="pixel warehouse-intro-worker" width={64} height={64} alt="" />
                <span className="warehouse-eyebrow">ОТЛИЧНАЯ РАБОТА</span><h2>{view.phase === 'victory' ? 'Легенда склада!' : 'Смена выполнена!'}</h2>
                <p className="warehouse-overlay-copy">{view.phase === 'victory' ? 'Все 40 складских головоломок пройдены.' : 'Следующая смена открыта. Прогресс сохранён.'}</p>
                <dl className="warehouse-result"><div><dt>Ряды</dt><dd>{view.lines}</dd></div><div><dt>Перестановки</dt><dd>{view.moves}</dd></div><div><dt>Время</dt><dd>{formatTime(view.elapsed)}</dd></div><div><dt>Бонус</dt><dd>+{view.bonus}</dd></div><div><dt>Счёт</dt><dd>{formatScore(view.score)}</dd></div></dl>
                <NavMenu navRef={navRef} onActivate={activate} onBack={exit} items={[{ id: view.phase === 'victory' ? 'again' : 'next', label: view.phase === 'victory' ? 'С первой смены' : 'Следующая смена' }, { id: 'menu', label: 'В меню', variant: 'secondary', small: true }]} />
              </>}
              {view.phase === 'lost' && <>
                <span className="warehouse-eyebrow">СМЕНА {cfg.index}</span><h2>Не сдавайся</h2>
                <p className="warehouse-overlay-copy">Кран оказался быстрее. Попробуй другую расстановку: тяни груз из углов и освобождай проходы.</p>
                <p className="warehouse-goal">СЧЁТ {formatScore(view.score)}</p>
                <NavMenu navRef={navRef} onActivate={activate} onBack={exit} items={[{ id: 'retry', label: 'Попробовать ещё' }, { id: 'menu', label: 'В меню', variant: 'secondary', small: true }]} />
              </>}
            </div>}
          </div>
          <div className="warehouse-status"><span>{view.grabbed ? 'ЯЩИК ЗАХВАЧЕН' : touchGrab ? 'ЗАХВАТ ВКЛЮЧЁН' : W_AREAS[cfg.area]}</span><span><NextPiece piece={view.nextCells} /> СБРОС {Math.max(0, view.timer).toFixed(1)} с</span></div>
          <div className="warehouse-controls">
            <button type="button" aria-label="Рабочий влево" disabled={view.phase !== 'playing'} {...bindDirection('left')}><span aria-hidden="true">◀</span><small>A / ←</small></button>
            <button type="button" aria-label="Рабочий вправо" disabled={view.phase !== 'playing'} {...bindDirection('right')}><span aria-hidden="true">▶</span><small>D / →</small></button>
            <button type="button" className="warehouse-jump" aria-label="Прыжок рабочего" disabled={view.phase !== 'playing'} {...bindDirection('action')}><span>ПРЫЖОК</span><small>ПРОБЕЛ / ↑</small></button>
            <button type="button" className={`warehouse-grab ${touchGrab ? 'is-grabbing' : ''}`} aria-label="Захват ящика" aria-pressed={touchGrab} disabled={view.phase !== 'playing'} onClick={() => setTouchGrab((v) => !v)}><span>ЗАХВАТ</span><small>{touchGrab ? 'ВКЛЮЧЁН' : 'SHIFT / E'}</small></button>
          </div>
        </section>
        <aside className="warehouse-guide">
          <span className="warehouse-eyebrow">ОРИГИНАЛЬНАЯ МЕХАНИКА</span>
          <h2>Думай.<br />Двигай.<br /><span>Береги каску.</span></h2>
          <p>Кран не ждёт и с каждой сменой спешит всё сильнее. Выстраивай ряды из десяти ящиков и оставляй себе путь к отступлению.</p>
          <div className="warehouse-guide-rule"><img src={spriteURL('wood')} width={28} height={28} alt="" className="pixel" /><div><strong>Толкай и тяни</strong><p>Иди в ящик, чтобы толкнуть. Для тяги удерживай Shift/E и отступай.</p></div></div>
          <div className="warehouse-guide-rule"><img src={spriteURL('bomb')} width={28} height={28} alt="" className="pixel" /><div><strong>Бомбы</strong><p>Тикают меньше двух секунд и рвут всё в радиусе 3×3. Держись подальше — или успевай оттолкнуть.</p></div></div>
          <div className="warehouse-guide-rule"><img src={spriteURL('steel')} width={28} height={28} alt="" className="pixel" /><div><strong>Не сдвинуть</strong><p>Сталь убирается только рядом. Сначала снимай груз с деревянных ящиков.</p></div></div>
          <p className="warehouse-guide-tip">{cfg.tip}</p>
          <button type="button" className="warehouse-text-button" onClick={() => { if (view.phase === 'playing' || view.phase === 'clearing') gameRef.current?.pause(); setHelp(true); }}>Все правила и управление ↗</button>
        </aside>
      </div>
      {help && <Modal title="КАК ИГРАТЬ НА СКЛАДЕ" onClose={() => setHelp(false)}><div className="warehouse-help-scroll scrollbox" ref={helpScrollRef}><WarehouseRules /></div></Modal>}
    </main>
  );
}