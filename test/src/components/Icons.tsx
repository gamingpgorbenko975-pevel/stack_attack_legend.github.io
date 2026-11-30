const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];

export function PixelHeart({ on, size = 16 }: { on: boolean; size?: number }) {
  const color = on ? '#E8574A' : '#2E3F4F';
  const hi = on ? '#FF8A7A' : '#3A4D5E';
  return (
    <svg width={size} height={(size * 6) / 7} viewBox="0 0 7 6" shapeRendering="crispEdges" aria-hidden="true">
      {HEART.map((row, y) =>
        [...row].map((ch, x) =>
          ch === 'X' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={x === 1 && y === 1 ? hi : color} /> : null,
        ),
      )}
    </svg>
  );
}

export function PauseIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="1" width={2} height={5} fill="currentColor" />
      <rect x="4" y="1" width={2} height={5} fill="currentColor" />
    </svg>
  );
}

export function ArrowIcon({ dir, size = 22 }: { dir: 'left' | 'right'; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
      {dir === 'left'
        ? [3, 2, 1, 2, 3].map((x, y) => <rect key={y} x={x} y={y} width={7 - x} height={1} fill="currentColor" />)
        : [3, 4, 5, 4, 3].map((x, y) => <rect key={y} x={0} y={y} width={x + 1} height={1} fill="currentColor" />)}
    </svg>
  );
}

export function CloseIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="1" y="1" width={1} height={1} fill="currentColor" />
      <rect x="5" y="1" width={1} height={1} fill="currentColor" />
      <rect x="2" y="2" width={1} height={1} fill="currentColor" />
      <rect x="4" y="2" width={1} height={1} fill="currentColor" />
      <rect x="3" y="3" width={1} height={1} fill="currentColor" />
      <rect x="2" y="4" width={1} height={1} fill="currentColor" />
      <rect x="4" y="4" width={1} height={1} fill="currentColor" />
      <rect x="1" y="5" width={1} height={1} fill="currentColor" />
      <rect x="5" y="5" width={1} height={1} fill="currentColor" />
    </svg>
  );
}
