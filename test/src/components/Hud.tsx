import { pieceName } from '../game/pieces';
import { KIND_NAMES, formatScore, formatTime, type LevelConfig, type Piece } from '../game/types';
import { PiecePreview, fitCell } from './PiecePreview';
import { PauseIcon, PixelHeart } from './Icons';

export interface HudState {
  score: number;
  lines: number;
  lives: number;
  next: Piece;
  timeLeft: number;
  combo: number;
}

interface Props extends HudState {
  cfg: LevelConfig;
  worldName: string;
  hudScale: number;
  onPause: () => void;
}

export function Hud({ score, lines, lives, next, timeLeft, combo, cfg, worldName, hudScale, onPause }: Props) {
  const pct = Math.min(100, (lines / cfg.target) * 100);
  return (
    <div className="hud" style={{ ['--hud-s' as string]: hudScale }}>
      <div className="hud-row">
        <div className="flex items-center gap-1" aria-label={`Жизни: ${lives}`}>
          {[0, 1, 2].map((i) => (
            <PixelHeart key={i} on={i < lives} size={Math.round(16 * hudScale)} />
          ))}
        </div>
        <div className="hud-mid flex items-center gap-2">
          <span>
            УР. {cfg.index} <span className="text-muted">·</span> {worldName.toUpperCase()}
          </span>
          {combo >= 2 && (
            <span key={combo} className="anim-pop hud-mid text-accent-2">
              x{combo}
            </span>
          )}
        </div>
        <button
          type="button"
          className="pbtn secondary small"
          style={{ minWidth: Math.round(40 * hudScale), minHeight: Math.round(32 * hudScale), padding: '6px 8px' }}
          onClick={onPause}
          aria-label="Пауза"
          title="Пауза (ESC)"
        >
          <PauseIcon />
        </button>
      </div>
      <div className="hud-row">
        <div className="hud-stat">
          <span className="hud-lbl">СЧЁТ</span>
          <span className="hud-val">{formatScore(score)}</span>
        </div>
        <div className="hud-stat mx-2 flex-1">
          <span className="hud-lbl">
            ЛИНИИ {lines}/{cfg.target}
          </span>
          <div className="hud-bar">
            <div style={{ width: `${pct}%` }} />
          </div>
        </div>
        {cfg.timeLimit > 0 && (
          <div className="hud-stat items-end">
            <span className="hud-lbl">ВРЕМЯ</span>
            <span className="hud-val" style={{ color: timeLeft < 10 ? 'var(--danger)' : undefined }}>
              {formatTime(timeLeft)}
            </span>
          </div>
        )}
        <div className="hud-stat items-center">
          <span className="hud-lbl">ДАЛЕЕ</span>
          <div
            className="flex items-center justify-center"
            style={{ width: Math.round(36 * hudScale), height: Math.round(24 * hudScale) }}
            title={pieceName(next, (k) => KIND_NAMES[k])}
          >
            <PiecePreview piece={next} cell={fitCell(next, 36 * hudScale, 24 * hudScale, 22 * hudScale)} />
          </div>
        </div>
      </div>
    </div>
  );
}
