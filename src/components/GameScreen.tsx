import { useEffect, useMemo, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { Game, type Held } from '../game/engine';
import { input } from '../game/input';
import { getLevel, WORLDS } from '../game/levels';
import { render } from '../game/render';
import { makeMono } from '../game/pieces';
import { CANVAS_H, CANVAS_W, type LevelStats, type LifeLostReason, type Phase } from '../game/types';
import { Hud, type HudState } from './Hud';
import { GameOverOverlay, IntroOverlay, LevelClearOverlay, LifeLostBanner, PauseOverlay, VictoryOverlay } from './Overlays';
import { TouchControls } from './TouchControls';
import { LegendPanel, LevelPanel } from './SidePanels';
import { cn } from '../utils/cn';
import type { NavState } from './NavMenu';

export interface Run {
  id: number;
  level: number;
  score: number;
  lives: number;
  startScore: number;
}

interface Props {
  run: Run;
  highScore: number;
  muted: boolean;
  music: boolean;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onNext: (level: number, score: number, lives: number) => void;
  onRetry: () => void;
  onExit: (score: number) => void;
  onGameOver: (score: number) => void;
  onVictory: (score: number) => void;
}

const NO_HOLD: Held = { left: false, right: false };

function detectTouch(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window;
  } catch {
    return false;
  }
}

export function GameScreen({ run, highScore, muted, music, onToggleMute, onToggleMusic, onNext, onRetry, onExit, onGameOver, onVictory }: Props) {
  const cfg = useMemo(() => getLevel(run.level), [run.level]);
  const world = WORLDS[cfg.world];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const navRef = useRef<NavState | null>(null);
  const isTouch = useMemo(detectTouch, []);

  const [phase, setPhase] = useState<Phase>('intro');
  const [count, setCount] = useState(3);
  const [reason, setReason] = useState<LifeLostReason>('fall');
  const [stats, setStats] = useState<LevelStats | null>(null);
  const [hud, setHud] = useState<HudState>({ score: run.score, lines: 0, lives: run.lives, next: makeMono('wood'), timeLeft: cfg.timeLimit, combo: 0 });
  const [scale, setScale] = useState(1);
  const [hudScale, setHudScale] = useState(1);
  const [showSide, setShowSide] = useState(false);
  const [showStart, setShowStart] = useState(false);

  useEffect(() => {
    const calc = () => {
      const fixed = (isTouch ? 100 : 30) + 28;
      const clamp = (v: number) => Math.max(0.5, Math.min(2.6, v));
      const s0 = clamp(Math.min((window.innerWidth - 20) / CANVAS_W, (window.innerHeight - fixed - 82) / CANVAS_H));
      const hs = Math.max(1, Math.min(1.6, s0));
      const sc = clamp(Math.min((window.innerWidth - 20) / CANVAS_W, (window.innerHeight - fixed - 82 * hs) / CANVAS_H));
      setHudScale(hs);
      setScale(sc);
      setShowSide(!isTouch && window.innerWidth - CANVAS_W * sc >= 2 * (264 + 36));
    };
    calc();
    window.addEventListener('resize', calc);
    return () => window.removeEventListener('resize', calc);
  }, [isTouch]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const game = new Game(cfg, run.score, run.lives, audio);
    gameRef.current = game;
    setPhase('intro');
    setCount(3);
    setStats(null);
    setShowStart(false);
    setHud({ score: run.score, lines: 0, lives: run.lives, next: game.next, timeLeft: cfg.timeLimit, combo: 0 });

    game.events = {
      onPhase: (p) => {
        setPhase(p);
        if (p === 'levelClear' || p === 'victory') setStats(game.stats);
      },
      onCountdown: (n) => {
        setCount(n);
        if (n === 0) {
          setShowStart(true);
          window.setTimeout(() => setShowStart(false), 800);
        }
      },
      onLifeLost: (r) => setReason(r),
    };
    audio.playMusic(world.music);
    input.clear();

    let last = performance.now();
    let hudT = 0;
    let raf = 0;
    let ended = false;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      input.poll();
      const edges = input.consume();
      for (const a of edges) {
        if (a === 'mute') {
          onToggleMute();
          continue;
        }
        const p = game.phase;
        if (p === 'playing' || p === 'clearing' || p === 'intro') {
          if (a === 'action' || a === 'down') {
            if (p === 'intro') game.startNow();
            else game.drop();
          } else if (a === 'pause') {
            game.togglePause();
          }
        } else if (p === 'paused' || p === 'levelClear' || p === 'gameOver' || p === 'victory') {
          const nav = navRef.current;
          if (!nav) continue;
          if (a === 'up') nav.move(-1);
          else if (a === 'down') nav.move(1);
          else if (a === 'action') nav.activate();
          else if (a === 'pause') nav.back();
        }
      }

      game.update(dt, game.phase === 'playing' ? { left: input.held('left'), right: input.held('right') } : NO_HOLD);

      if (!ended && (game.phase === 'gameOver' || game.phase === 'victory')) {
        ended = true;
        audio.stopMusic();
        if (game.phase === 'gameOver') onGameOver(game.score);
        else onVictory(game.score);
      }

      render(ctx, game, now / 1000);

      hudT += dt;
      if (hudT >= 0.1) {
        hudT = 0;
        setHud({ score: game.score, lines: game.lines, lives: game.lives, next: game.next, timeLeft: game.timeLeft, combo: game.combo });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    const onVis = () => {
      if (document.hidden && game.phase === 'playing') game.togglePause();
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run.id]);

  const handle = (id: string) => {
    const g = gameRef.current;
    if (!g) return;
    switch (id) {
      case 'resume':
        g.togglePause();
        break;
      case 'retry':
        onRetry();
        break;
      case 'sound':
        onToggleMute();
        break;
      case 'music':
        onToggleMusic();
        break;
      case 'menu':
        onExit(g.score);
        break;
      case 'next':
        onNext(run.level + 1, g.score, g.lives);
        break;
      case 'again':
        onNext(1, 0, 3);
        break;
    }
  };

  const quickAction = () => {
    const g = gameRef.current;
    if (!g) return;
    if (g.phase === 'intro') g.startNow();
    else if (g.phase === 'playing') g.drop();
  };

  const live = gameRef.current;
  const liveScore = live ? live.score : run.score;
  const liveLives = live ? live.lives : run.lives;

  return (
    <div className="bg-grid fixed inset-0 flex items-center justify-center overflow-hidden">
      {showSide && <LevelPanel cfg={cfg} world={world} className="mr-7 hidden shrink-0 lg:block" />}
      <div className="flex shrink-0 flex-col" style={{ width: CANVAS_W * scale }}>
        <Hud
          score={hud.score}
          lines={hud.lines}
          lives={hud.lives}
          next={hud.next}
          timeLeft={hud.timeLeft}
          combo={hud.combo}
          cfg={cfg}
          worldName={world.short}
          hudScale={hudScale}
          onPause={() => {
            const g = gameRef.current;
            if (g) g.togglePause();
          }}
        />
        <div
          className="scanlines relative"
          style={{
            width: CANVAS_W * scale,
            height: CANVAS_H * scale,
            boxShadow: '0 0 0 3px #0B0F14, 0 0 0 7px #2A3A49, 0 18px 40px rgba(0,0,0,0.5)',
            background: '#0B0F14',
          }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_W}
            height={CANVAS_H}
            className="pixel block"
            style={{ width: '100%', height: '100%', touchAction: 'none' }}
            onPointerDown={(e) => {
              e.preventDefault();
              quickAction();
            }}
            onContextMenu={(e) => e.preventDefault()}
          />
          {phase === 'intro' && <IntroOverlay cfg={cfg} world={world.name} count={Math.max(1, count)} />}
          {showStart && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <div className="anim-pop text-[34px] text-accent" style={{ textShadow: '4px 4px 0 #0B0F14' }}>
                СТАРТ!
              </div>
            </div>
          )}
          {phase === 'lifeLost' && <LifeLostBanner reason={reason} lives={liveLives} />}
          {phase === 'paused' && <PauseOverlay cfg={cfg} muted={muted} music={music} navRef={navRef} onActivate={handle} />}
          {phase === 'levelClear' && stats && <LevelClearOverlay cfg={cfg} stats={stats} score={liveScore} navRef={navRef} onActivate={handle} />}
          {phase === 'gameOver' && <GameOverOverlay cfg={cfg} score={liveScore} highScore={highScore} navRef={navRef} onActivate={handle} />}
          {phase === 'victory' && stats && <VictoryOverlay score={liveScore} navRef={navRef} onActivate={handle} />}
        </div>
        {isTouch ? (
          <TouchControls onDrop={quickAction} />
        ) : (
          <div className={cn('hint kb-hint', showSide && 'lg:hidden')}>← → — кран · ПРОБЕЛ — сброс · ESC — пауза</div>
        )}
      </div>
      {showSide && <LegendPanel className="ml-7 hidden shrink-0 lg:block" />}
    </div>
  );
}
