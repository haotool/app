/** 頂端燈串：兩段淺弧上的暖色小燈錯開閃爍；限制在頂端 16px，避開 logo 與導覽。 */
const BULBS = 16;
const SWAGS = 2;
const SAG = 6; // px
const COLORS = ['#FFE7B3', '#FFD27A', '#FFC9B0', '#FFF4DC'];

/** 每段弧為拋物線：x 位於該段端點時 y=0，中點時 y=SAG。 */
const sagAt = (x: number) => {
  const t = ((x * SWAGS) % 1) * 2 - 1;
  return SAG * (1 - t * t);
};

export default function FairyLights() {
  const path = Array.from({ length: 41 }, (_, i) => {
    const x = i / 40;
    return `${i === 0 ? 'M' : 'L'}${(x * 100).toFixed(2)} ${(sagAt(x) + 1).toFixed(2)}`;
  }).join(' ');
  return (
    <div aria-hidden="true" className="rw-season-layer inset-x-0 top-0 h-4">
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 100 16"
        preserveAspectRatio="none"
      >
        <path
          d={path}
          fill="none"
          stroke="rgb(var(--color-text-muted) / 0.35)"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {Array.from({ length: BULBS }, (_, i) => {
        const x = (i + 0.5) / BULBS;
        const color = COLORS[i % COLORS.length] ?? '#FFE7B3';
        return (
          <span
            key={i}
            className="rw-season-bulb"
            style={{
              left: `${x * 100}%`,
              top: sagAt(x) + 1,
              background: color,
              boxShadow: `0 0 8px 2px ${color}99`,
              animationDelay: `${(i * 0.37) % 3}s`,
              ['--rw-bulb-duration' as string]: `${2.4 + (i % 4) * 0.4}s`,
            }}
          />
        );
      })}
    </div>
  );
}
