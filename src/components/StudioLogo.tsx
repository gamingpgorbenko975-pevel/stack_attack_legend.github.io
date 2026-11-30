import { cn } from '../utils/cn';

/** Пиксельная эмблема Retro Nastya studio на прозрачном фоне (сетка 40×40). */
export function StudioEmblem({ size = 160, animated = false, className }: { size?: number | string; animated?: boolean; className?: string }) {
  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 40 40"
        shapeRendering="crispEdges"
        aria-label="Логотип Retro Nastya studio"
        className="overflow-visible"
      >
        <defs>
          <clipPath id="shield-clip">
            <rect x="9" y="11" width="22" height="19" />
            <rect x="8" y="13" width="24" height="15" />
            <rect x="11" y="30" width="18" height="2" />
            <rect x="13" y="32" width="14" height="2" />
            <rect x="16" y="34" width="8" height="2" />
          </clipPath>
        </defs>
        {/* Золотая корона сверху */}
        <g>
          {/* контур короны */}
          <rect x="13" y="2" width="2" height="2" fill="#0B0F14" />
          <rect x="19" y="1" width="2" height="2" fill="#0B0F14" />
          <rect x="25" y="2" width="2" height="2" fill="#0B0F14" />
          <rect x="12" y="3" width="16" height="7" fill="#0B0F14" />
          {/* пики короны */}
          <rect x="13" y="3" width="2" height="4" fill="#FFD166" />
          <rect x="19" y="2" width="2" height="5" fill="#FFF0B0" />
          <rect x="25" y="3" width="2" height="4" fill="#FFD166" />
          <rect x="15" y="5" width="4" height="2" fill="#F2B134" />
          <rect x="21" y="5" width="4" height="2" fill="#F2B134" />
          {/* основание короны */}
          <rect x="13" y="6" width="14" height="3" fill="#F2B134" />
          <rect x="13" y="6" width="14" height="1" fill="#FFE48F" />
          <rect x="13" y="8" width="14" height="1" fill="#A86B2A" />
          {/* самоцветы */}
          <rect x="19" y="6" width="2" height="2" fill="#E8574A" />
          <rect x="15" y="7" width="1" height="1" fill="#6EC1E4" />
          <rect x="24" y="7" width="1" height="1" fill="#6EC1E4" />
        </g>

        {/* Ретро-щит */}
        <g>
          {/* тёмный контур щита */}
          <rect x="8" y="10" width="24" height="21" fill="#0B0F14" />
          <rect x="7" y="12" width="26" height="17" fill="#0B0F14" />
          <rect x="10" y="31" width="20" height="2" fill="#0B0F14" />
          <rect x="12" y="33" width="16" height="2" fill="#0B0F14" />
          <rect x="15" y="35" width="10" height="2" fill="#0B0F14" />
          <rect x="18" y="37" width="4" height="1" fill="#0B0F14" />

          {/* золотая рамка */}
          <rect x="9" y="11" width="22" height="19" fill="#F2B134" />
          <rect x="8" y="13" width="24" height="15" fill="#F2B134" />
          <rect x="11" y="30" width="18" height="2" fill="#F2B134" />
          <rect x="13" y="32" width="14" height="2" fill="#A86B2A" />
          <rect x="16" y="34" width="8" height="2" fill="#A86B2A" />
          <rect x="19" y="36" width="2" height="1" fill="#A86B2A" />

          {/* блик рамки */}
          <rect x="9" y="11" width="22" height="1" fill="#FFF0B0" />
          <rect x="8" y="13" width="1" height="15" fill="#FFF0B0" />
          <rect x="30" y="13" width="2" height="15" fill="#A86B2A" />

          {/* внутренний тёмно-синий фон щита */}
          <rect x="11" y="13" width="18" height="16" fill="#0E1E44" />
          <rect x="10" y="14" width="20" height="13" fill="#0E1E44" />
          <rect x="13" y="29" width="14" height="2" fill="#0E1E44" />
          <rect x="16" y="31" width="8" height="2" fill="#0E1E44" />
          {/* мягкое свечение внутри щита */}
          <rect x="13" y="18" width="14" height="11" fill="#18326E" />
        </g>

        {/* Мини-кран и ящик с сердцем внутри щита */}
        <g>
          {/* трос и блок */}
          <rect x="19" y="13" width="2" height="2" fill="#9AA6B3" />
          <rect x="18" y="15" width="4" height="2" fill="#FFD166" />
          <rect x="19" y="15" width="1" height="2" fill="#0B0F14" />
          {/* крюк */}
          <rect x="19" y="17" width="2" height="1" fill="#E6ECF2" />
          <rect x="20" y="18" width="1" height="1" fill="#E6ECF2" />
          <rect x="18" y="18" width="1" height="1" fill="#E6ECF2" />
          <rect x="18" y="19" width="3" height="1" fill="#B8C0C8" />

          {/* ящик */}
          <rect x="14" y="20" width="12" height="10" fill="#3A1E0A" />
          <rect x="15" y="21" width="10" height="8" fill="#C98A3D" />
          <rect x="15" y="21" width="10" height="1" fill="#FFE48F" />
          <rect x="15" y="21" width="1" height="8" fill="#E3B06A" />
          <rect x="24" y="21" width="1" height="8" fill="#8A521C" />
          <rect x="15" y="28" width="10" height="1" fill="#8A521C" />
          <rect x="16" y="22" width="8" height="6" fill="#A86B2A" />

          {/* пиксельное сердце на ящике */}
          <rect x="17" y="23" width="2" height="1" fill="#E8574A" />
          <rect x="21" y="23" width="2" height="1" fill="#E8574A" />
          <rect x="17" y="24" width="6" height="1" fill="#E8574A" />
          <rect x="18" y="23" width="1" height="1" fill="#FF9E91" />
          <rect x="18" y="25" width="4" height="1" fill="#E8574A" />
          <rect x="19" y="26" width="2" height="1" fill="#C0392B" />
        </g>

        {/* Звёздочки по бокам */}
        <g className={animated ? 'anim-twinkle' : undefined} style={{ transformOrigin: '4px 10px' }}>
          <rect x="4" y="8" width="1" height="3" fill="#FFD166" />
          <rect x="3" y="9" width="3" height="1" fill="#FFD166" />
          <rect x="4" y="9" width="1" height="1" fill="#FFFFFF" />
        </g>
        <g
          className={animated ? 'anim-twinkle' : undefined}
          style={{ transformOrigin: '36px 10px', animationDelay: '0.6s' }}
        >
          <rect x="35" y="8" width="1" height="3" fill="#FFD166" />
          <rect x="34" y="9" width="3" height="1" fill="#FFD166" />
          <rect x="35" y="9" width="1" height="1" fill="#FFFFFF" />
        </g>
        <g
          className={animated ? 'anim-twinkle' : undefined}
          style={{ transformOrigin: '3px 23px', animationDelay: '1.1s' }}
        >
          <rect x="2" y="22" width="1" height="3" fill="#FFF0B0" />
          <rect x="1" y="23" width="3" height="1" fill="#FFF0B0" />
        </g>
        <g
          className={animated ? 'anim-twinkle' : undefined}
          style={{ transformOrigin: '37px 23px', animationDelay: '0.3s' }}
        >
          <rect x="37" y="22" width="1" height="3" fill="#FFF0B0" />
          <rect x="36" y="23" width="3" height="1" fill="#FFF0B0" />
        </g>
        <g
          className={animated ? 'anim-twinkle' : undefined}
          style={{ transformOrigin: '7px 34px', animationDelay: '0.9s' }}
        >
          <rect x="6" y="34" width="2" height="2" fill="#F2B134" />
        </g>
        <g
          className={animated ? 'anim-twinkle' : undefined}
          style={{ transformOrigin: '33px 34px', animationDelay: '1.4s' }}
        >
          <rect x="32" y="34" width="2" height="2" fill="#F2B134" />
        </g>

        {animated && (
          <g clipPath="url(#shield-clip)" opacity="0.24">
            <g className="anim-shine">
              <rect x="0" y="10" width="5" height="28" fill="#FFF6D5" />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}

/** Компактный значок студии для главного меню (по клику запускает заставку). */
export function StudioBadge({ onReplay }: { onReplay?: () => void }) {
  // Badge uses its own component instance; note clipPath only runs when animated=true.
  return (
    <button
      type="button"
      onClick={onReplay}
      title="Показать логотип Retro Nastya studio"
      className="group inline-flex cursor-pointer items-center gap-2.5 border-2 border-[#3A4D5E] bg-[#0B0F14]/80 px-3 py-1.5 transition hover:border-[#F2B134] hover:bg-[#162230]"
      style={{ boxShadow: '0 3px 0 #0B0F14' }}
    >
      <StudioEmblem size={28} />
      <span className="flex flex-col items-start text-left">
        <span className="text-[9px] tracking-[2px] text-[#F5E9C9] group-hover:text-accent-2">RETRO NASTYA</span>
        <span className="mt-0.5 text-[7px] tracking-[3px] text-[#F2B134]">STUDIO</span>
      </span>
    </button>
  );
}
