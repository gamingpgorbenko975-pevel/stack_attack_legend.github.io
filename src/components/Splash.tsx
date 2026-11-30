import { useEffect, useRef, useState } from 'react';
import { audio } from '../game/audio';
import { StudioEmblem } from './StudioLogo';

const LETTERS = 'RETRO NASTYA'.split('');

const STARS = [
  { x: 12, y: 18, d: 0.1 },
  { x: 24, y: 74, d: 0.8 },
  { x: 82, y: 22, d: 0.4 },
  { x: 88, y: 68, d: 1.2 },
  { x: 18, y: 42, d: 1.5 },
  { x: 76, y: 46, d: 0.6 },
  { x: 35, y: 14, d: 1.0 },
  { x: 64, y: 82, d: 0.3 },
];

export function Splash({ onDone }: { onDone: () => void }) {
  const [stage, setStage] = useState(0);
  const [fading, setFading] = useState(false);
  const doneRef = useRef(false);

  useEffect(() => {
    audio.unlock();
    audio.sfx('studio');

    const close = () => {
      if (doneRef.current) return;
      doneRef.current = true;
      setFading(true);
      window.setTimeout(onDone, 320);
    };

    const t1 = window.setTimeout(() => setStage(1), 1000);
    const t2 = window.setTimeout(() => setStage(2), 2100);
    const t3 = window.setTimeout(close, 4200);

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        audio.unlock();
        audio.sfx('studio');
        close();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.removeEventListener('keydown', onKey);
    };
  }, [onDone]);

  const handleClick = () => {
    audio.unlock();
    if (!doneRef.current) {
      audio.sfx('studio');
      doneRef.current = true;
      setFading(true);
      window.setTimeout(onDone, 260);
    }
  };

  return (
    <div
      className="fixed inset-0 flex cursor-pointer flex-col items-center justify-center overflow-hidden px-4 transition-opacity duration-300"
      style={{
        background: 'radial-gradient(circle at 50% 42%, #13254A 0%, #0A1429 58%, #060B16 100%)',
        opacity: fading ? 0 : 1,
      }}
      onClick={handleClick}
    >
      <div className="scanlines pointer-events-none absolute inset-0" />
      <div
        className="absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {STARS.map((s, i) => (
        <div
          key={i}
          className="anim-twinkle pointer-events-none absolute h-1.5 w-1.5 bg-[#FFD166]"
          style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${s.d}s` }}
        />
      ))}

      <div className="anim-pop relative">
        <StudioEmblem size="clamp(164px, 26vh, 224px)" animated />
      </div>

      <div
        className="relative mt-6 flex flex-wrap justify-center text-[clamp(18px,5vw,34px)] text-[#FFF6D5]"
        style={{ textShadow: '3px 3px 0 #0B0F14, 6px 6px 0 #D9821E' }}
      >
        {LETTERS.map((ch, i) => (
          <span
            key={i}
            className="anim-dropin inline-block"
            style={{ animationDelay: `${0.25 + i * 0.06}s`, width: ch === ' ' ? '0.65em' : undefined }}
          >
            {ch === ' ' ? '\u00A0' : ch}
          </span>
        ))}
      </div>

      <div
        className="anim-fadein relative mt-4 border-2 border-[#F2B134] bg-[#0B0F14]/85 px-5 py-1.5 text-[clamp(11px,2.4vw,16px)] tracking-[0.45em] text-[#FFD166]"
        style={{
          animationDelay: '1.05s',
          boxShadow: '0 4px 0 #0B0F14',
          textShadow: '2px 2px 0 #0B0F14',
        }}
      >
        STUDIO
      </div>

      {stage >= 1 && <div className="anim-fadein relative mt-7 text-[11px] text-[#9FB1BF]">представляет</div>}
      {stage >= 2 && (
        <div className="anim-blink absolute bottom-6 text-[9px] text-[#6E8296]">нажми любую клавишу или экран</div>
      )}
    </div>
  );
}
