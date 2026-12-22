/** 勝利慶祝:金星、寶石、箔片由左右兩側噴泉式灑出。圖層 z-index 為 0,勝利卡片需 z-index ≥ 1 才會蓋在上方。 */
interface Kind {
  readonly count: number;
  readonly drag: number;
  readonly hue: number;
  readonly hueStep: number;
  readonly clip: string;
}
const LIFE_MS = 2500;
const STEPS = 16;
const GRAVITY = 6; // 以 parent 高度為單位、壽命正規化為 1 的重力加速度
const KINDS: readonly Kind[] = [
  {
    count: 14,
    drag: 1.6,
    hue: 45,
    hueStep: 0,
    clip: '50% 0,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%',
  },
  { count: 12, drag: 1.3, hue: 285, hueStep: -65, clip: '25% 8%,75% 8%,100% 38%,50% 100%,0 38%' },
  { count: 14, drag: 2.6, hue: 40, hueStep: -25, clip: '30% 0,85% 8%,70% 100%,15% 92%' },
];
const rand = (min: number, max: number): number => min + Math.random() * (max - min);

function flight(drag: number, n: number, width: number, height: number): Keyframe[] {
  const side = n % 2 ? -1 : 1;
  const vx = rand(0.12, 0.7) * width * side;
  const vy = rand(2.6, 4.2) * height;
  const spin = rand(180, 720) * side;
  const flip = rand(360, 1080);
  const terminal = (GRAVITY * height) / drag;
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const t = i / STEPS;
    const glide = (1 - Math.exp(-drag * t)) / drag; // 線性空氣阻力的解析解
    const y = terminal * t - (terminal + vy) * glide;
    return {
      opacity: Math.min(1, t * STEPS, (1 - t) * 5),
      filter: `brightness(${(i + n) % 4 ? 1 : 1.9})`, // 錯開的單顆閃光,不會全螢幕閃爍
      transform: `translate3d(${vx * glide}px,${y}px,0) rotate(${spin * t}deg) rotateY(${flip * t}deg)`,
    };
  });
}

export function celebrate(parent: HTMLElement): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const { clientWidth: width, clientHeight: height } = parent; // 版面尺寸,不受 CSS 旋轉影響
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0';
  parent.append(layer);
  window.setTimeout(() => layer.remove(), LIFE_MS);
  KINDS.forEach(({ count, drag, hue, hueStep, clip }) => {
    for (let n = 0; n < count; n++) {
      const [h, size, sprite] = [
        hue + (n % 3) * hueStep,
        height * rand(0.022, 0.045),
        document.createElement('i'),
      ];
      sprite.style.cssText = `position:absolute;top:95%;${n % 2 ? 'right' : 'left'}:0;width:${size}px;height:${size}px;clip-path:polygon(${clip});background:linear-gradient(135deg,hsl(${h} 95% 88%),hsl(${h} 90% 58%) 45%,hsl(${h} 85% 38%))`;
      layer.append(sprite);
      sprite.animate(flight(drag, n, width, height), {
        duration: rand(1600, 1950),
        delay: rand(0, 500),
        fill: 'both',
      });
    }
  });
}
