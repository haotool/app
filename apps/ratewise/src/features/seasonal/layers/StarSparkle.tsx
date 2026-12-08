/**
 * 星光：頂端散落的四角星芒依序閃爍。形狀清晰、無模糊暈染，
 * 避免大面積柔光在手機上讀成螢幕髒污。位置固定，同一天畫面一致。
 */
const SPARKLES = [
  { x: 8, y: 4, size: 14, delay: 0 },
  { x: 22, y: 11, size: 11, delay: 1.6 },
  { x: 37, y: 3, size: 12, delay: 3.1 },
  { x: 51, y: 9, size: 15, delay: 0.8 },
  { x: 66, y: 2.5, size: 11, delay: 2.4 },
  { x: 79, y: 12, size: 13, delay: 4 },
  { x: 92, y: 5, size: 12, delay: 1.2 },
  { x: 14, y: 22, size: 10, delay: 2.8 },
  { x: 45, y: 24, size: 11, delay: 4.6 },
  { x: 72, y: 21, size: 10, delay: 3.6 },
  { x: 88, y: 27, size: 11, delay: 0.4 },
  { x: 30, y: 30, size: 10, delay: 5.2 },
];

// 四角星：細長十字並帶內凹，比圓點更像燈光反射的星芒。
const STAR_PATH =
  'M12 0 C12.8 7.6 16.4 11.2 24 12 C16.4 12.8 12.8 16.4 12 24 C11.2 16.4 7.6 12.8 0 12 C7.6 11.2 11.2 7.6 12 0 Z';

export default function StarSparkle() {
  return (
    <div aria-hidden="true" className="rw-season-layer inset-x-0 top-0 h-[38vh]">
      {SPARKLES.map((sparkle, index) => (
        <svg
          key={index}
          viewBox="0 0 24 24"
          className="rw-season-sparkle absolute"
          style={{
            left: `${sparkle.x}%`,
            top: `${sparkle.y}vh`,
            width: sparkle.size,
            height: sparkle.size,
            animationDelay: `${sparkle.delay}s`,
          }}
        >
          <path d={STAR_PATH} fill="currentColor" />
        </svg>
      ))}
    </div>
  );
}
