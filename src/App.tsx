import { useCallback, useEffect, useState } from 'react';
import { audio } from './game/audio';
import { input } from './game/input';
import { loadSave, persistSave, type SaveData } from './game/storage';
import { TOTAL_LEVELS } from './game/types';
import { GameScreen, type Run } from './components/GameScreen';
import { Menu } from './components/Menu';
import { Splash } from './components/Splash';
import { WarehouseScreen } from './components/WarehouseScreen';
import type { WarehouseStart } from './components/WarehouseLobby';
import { loadWarehouseProgress, saveWarehouseProgress } from './game/warehouse/storage';
import type { WarehouseProgress, WarehouseSnapshot } from './game/warehouse/types';

type Screen = 'splash' | 'menu' | 'game' | 'warehouse';
let runSeq = 0;
const newRun = (level: number, score: number, lives: number, startScore: number): Run => ({
  id: ++runSeq,
  level,
  score,
  lives,
  startScore,
});

export default function App() {
  const [screen, setScreen] = useState<Screen>('splash');
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [run, setRun] = useState<Run>(() => newRun(1, 0, 3, 0));
  const [warehouseProgress, setWarehouseProgress] = useState(loadWarehouseProgress);
  const [warehouseRun, setWarehouseRun] = useState<{ level: number; snapshot: WarehouseSnapshot | null }>({ level: 1, snapshot: null });

  useEffect(() => {
    input.attach();
  }, []);

  useEffect(() => {
    const unlock = () => audio.unlock();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    audio.setMuted(save.muted);
    audio.setMusicEnabled(save.music);
  }, [save.muted, save.music]);

  useEffect(() => {
    if (screen === 'menu') audio.playMusic(0);
    else if (screen === 'splash') audio.stopMusic();
  }, [screen]);

  const patchSave = useCallback((patch: Partial<SaveData> | ((s: SaveData) => Partial<SaveData>)) => {
    setSave((s) => {
      const p = typeof patch === 'function' ? patch(s) : patch;
      const n = { ...s, ...p };
      persistSave(n);
      return n;
    });
  }, []);

  const toggleMute = useCallback(() => patchSave((s) => ({ muted: !s.muted })), [patchSave]);
  const toggleMusic = useCallback(() => patchSave((s) => ({ music: !s.music })), [patchSave]);

  const startGame = useCallback((level: number) => {
    setRun(newRun(level, 0, 3, 0));
    setScreen('game');
  }, []);

  const continueGame = useCallback(() => {
    setRun(newRun(save.level, save.score, save.lives, save.score));
    setScreen('game');
  }, [save.level, save.score, save.lives]);

  const onNext = useCallback(
    (level: number, score: number, lives: number) => {
      patchSave((s) => ({
        level,
        score,
        lives,
        unlocked: Math.max(s.unlocked, level),
        highScore: Math.max(s.highScore, score),
      }));
      setRun(newRun(level, score, lives, score));
    },
    [patchSave],
  );

  const onRetry = useCallback(() => {
    setRun((r) => newRun(r.level, r.startScore, 3, r.startScore));
  }, []);

  const onExit = useCallback(
    (score: number) => {
      patchSave((s) => ({
        ...(run.level > 1 || run.startScore > 0 ? { level: run.level, score: run.startScore, lives: run.lives } : {}),
        highScore: Math.max(s.highScore, score),
      }));
      setScreen('menu');
    },
    [patchSave, run.level, run.startScore, run.lives],
  );

  const onGameOver = useCallback(
    (score: number) => {
      patchSave((s) => ({
        level: run.level,
        score: run.startScore,
        lives: 3,
        highScore: Math.max(s.highScore, score),
      }));
    },
    [patchSave, run.level, run.startScore],
  );

  const onVictory = useCallback(
    (score: number) => {
      patchSave((s) => ({
        level: 1,
        score: 0,
        lives: 3,
        unlocked: TOTAL_LEVELS,
        highScore: Math.max(s.highScore, score),
        wins: s.wins + 1,
      }));
    },
    [patchSave],
  );

  const onSplashDone = useCallback(() => setScreen('menu'), []);
  const onReplayLogo = useCallback(() => setScreen('splash'), []);
  const onWarehouseProgress = useCallback((progress: WarehouseProgress) => {
    saveWarehouseProgress(progress);
    setWarehouseProgress(progress);
  }, []);
  const startWarehouse = useCallback((start: WarehouseStart) => {
    const snapshot = start.resume ? warehouseProgress.checkpoint : null;
    const level = snapshot?.level ?? Math.min(warehouseProgress.unlocked, Math.max(1, start.level));
    setWarehouseRun({ level, snapshot });
    setScreen('warehouse');
  }, [warehouseProgress]);
  const exitWarehouse = useCallback(() => setScreen('menu'), []);

  if (screen === 'splash') return <Splash onDone={onSplashDone} />;

  if (screen === 'menu') {
    return (
      <Menu
        save={save}
        onNewGame={() => startGame(1)}
        onContinue={continueGame}
        onPickLevel={(level) => startGame(level)}
        onToggleMute={toggleMute}
        onToggleMusic={toggleMusic}
        onReplayLogo={onReplayLogo}
        warehouseProgress={warehouseProgress}
        onStartWarehouse={startWarehouse}
      />
    );
  }

  if (screen === 'warehouse') return (
    <WarehouseScreen
      initialLevel={warehouseRun.level}
      initialSnapshot={warehouseRun.snapshot}
      progress={warehouseProgress}
      muted={save.muted}
      music={save.music}
      onProgress={onWarehouseProgress}
      onExit={exitWarehouse}
      onToggleMute={toggleMute}
      onToggleMusic={toggleMusic}
    />
  );

  return (
    <GameScreen
      run={run}
      highScore={save.highScore}
      muted={save.muted}
      music={save.music}
      onToggleMute={toggleMute}
      onToggleMusic={toggleMusic}
      onNext={onNext}
      onRetry={onRetry}
      onExit={onExit}
      onGameOver={onGameOver}
      onVictory={onVictory}
    />
  );
}
