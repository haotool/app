import { useEffect, useRef } from 'react';

interface SnowCanvasProps {
  /** 雪量倍率（1 = 標準）。 */
  density: number;
  /** 每次遞增觸發一次約 6 秒的暴風雪。 */
  burst: number;
}

/** 遠、中、近三層景深：越近越大、越快、越柔。 */
const DEPTHS = [
  { share: 0.5, radius: [1, 1.8], speed: [0.25, 0.5], alpha: 0.45, softness: 0.25, drift: 0.4 },
  { share: 0.32, radius: [1.8, 3], speed: [0.5, 0.85], alpha: 0.65, softness: 0.5, drift: 0.7 },
  { share: 0.18, radius: [3, 4.5], speed: [0.9, 1.4], alpha: 0.8, softness: 0.85, drift: 1 },
] as const;

const BURST_MS = 6000;
const BURST_GAIN = 1.6; // 暴風雪時額外的雪量倍率
const MAX_DPR = 1.5;
const FADE_IN_MS = 1500;
const LIGHT_SCALE = 1.35;

interface Flake {
  x: number;
  y: number;
  r: number;
  speed: number;
  phase: number;
  sway: number;
  depth: number;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** 依目前主題的 --color-background 判斷是否為淺色背景。 */
function isLightBackground(): boolean {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--color-background');
  const [r = 255, g = 255, b = 255] = raw.trim().split(/\s+/).map(Number);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

/**
 * 預先繪製每層的柔邊雪點，逐幀只做 drawImage。
 * 深色背景：白色柔光點；淺色背景：冰藍雪點（呼應品牌藍），否則白雪在白底上看不見。
 */
function buildSprites(light: boolean, dpr: number) {
  return DEPTHS.map((depth) => {
    const size = Math.ceil(depth.radius[1] * 2 * LIGHT_SCALE * dpr) + 2;
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = size;
    const ctx = sprite.getContext('2d');
    if (!ctx) return sprite;
    const c = size / 2;
    const gradient = ctx.createRadialGradient(c, c, 0, c, c, c);
    if (light) {
      gradient.addColorStop(0, 'rgb(219 234 254 / 1)');
      gradient.addColorStop(0.5, 'rgb(191 219 254 / 1)');
      gradient.addColorStop(0.85, 'rgb(147 197 253 / 0.55)');
      gradient.addColorStop(1, 'rgb(147 197 253 / 0)');
    } else {
      gradient.addColorStop(0, 'rgb(255 255 255 / 1)');
      gradient.addColorStop(1 - depth.softness * 0.6, 'rgb(255 255 255 / 0.9)');
      gradient.addColorStop(1, 'rgb(255 255 255 / 0)');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
    return sprite;
  });
}

function spawn(width: number, height: number, depth: number, top = false): Flake {
  const d = DEPTHS[depth] ?? DEPTHS[0];
  return {
    x: rand(0, width),
    y: top ? rand(-40, -4) : rand(0, height),
    r: rand(d.radius[0], d.radius[1]),
    speed: rand(d.speed[0], d.speed[1]),
    phase: rand(0, Math.PI * 2),
    sway: rand(0.15, 0.45),
    depth,
  };
}

/**
 * Canvas 2D 落雪：不佔版面、不攔截點擊、分頁隱藏時停止。
 * ponytail: 單一 canvas 全畫面重繪，粒子上限約 260；若要更多粒子再改 OffscreenCanvas + worker。
 */
export default function SnowCanvas({ density, burst }: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstUntil = useRef(0);

  useEffect(() => {
    if (burst > 0) burstUntil.current = performance.now() + BURST_MS;
  }, [burst]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let baseCount = 0;
    let flakes: Flake[] = [];
    let sprites: HTMLCanvasElement[] = [];
    let light = false;
    let frame = 0;
    let last = 0;
    const started = performance.now();

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const lowEnd = (navigator.hardwareConcurrency || 8) <= 4;
      baseCount = Math.round(
        Math.min(100, Math.max(45, (width * height) / 12000)) * density * (lowEnd ? 0.6 : 1),
      );
      const pool = Math.round(baseCount * (1 + BURST_GAIN));
      light = isLightBackground();
      sprites = buildSprites(light, dpr);
      // 手機網址列伸縮也會觸發 resize；數量差距小時沿用現有雪點，避免整片重置。
      if (Math.abs(pool - flakes.length) <= flakes.length * 0.2) return;
      // 依索引交錯分配景深（黃金比例序列），任何前綴（一般雪量只畫前段）都涵蓋三層。
      flakes = Array.from({ length: pool }, (_, i) => {
        const ratio = (i * 0.618034) % 1;
        const depth =
          ratio < DEPTHS[0].share ? 0 : ratio < DEPTHS[0].share + DEPTHS[1].share ? 1 : 2;
        return spawn(width, height, depth);
      });
    };

    const draw = (now: number) => {
      const dt = Math.min(now - (last || now), 50) * 0.06; // 以 60fps 為 1
      last = now;
      const burstLeft = Math.max(0, burstUntil.current - now) / BURST_MS;
      // 暴風雪先快速增強再緩慢消退。
      const boost =
        burstLeft > 0
          ? Math.sin(Math.min(1, (1 - burstLeft) * 4) * (Math.PI / 2)) * burstLeft ** 0.5
          : 0;
      const visible = Math.round(baseCount * (1 + BURST_GAIN * boost));
      const wind = Math.sin(now / 4000) * 0.25 + Math.sin(now / 1700) * 0.1 + boost * 1.2;

      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = 1;
      const fade = Math.min(1, (now - started) / FADE_IN_MS);
      for (let i = 0; i < flakes.length; i += 1) {
        const flake = flakes[i];
        if (!flake) continue;
        if (i >= visible) {
          // 未啟用的粒子停在畫面上方，增強時從頂端自然落下。
          if (flake.y >= 0) flakes[i] = spawn(width, height, flake.depth, true);
          continue;
        }
        const depth = DEPTHS[flake.depth] ?? DEPTHS[0];
        flake.y += flake.speed * (1 + boost * 0.8) * dt;
        flake.x += (wind * depth.drift + Math.sin(flake.phase + now * 0.0012) * flake.sway) * dt;
        if (flake.y > height + 8 || flake.x < -20 || flake.x > width + 20) {
          flakes[i] = { ...spawn(width, height, flake.depth, true), x: rand(-10, width + 10) };
          continue;
        }
        const sprite = sprites[flake.depth];
        if (!sprite) continue;
        // 淺色背景對比低，雪點放大並提高不透明度。
        const r = light ? flake.r * LIGHT_SCALE : flake.r;
        ctx.globalAlpha = Math.min(1, depth.alpha * (light ? 1.3 : 1)) * fade;
        ctx.drawImage(sprite, flake.x - r, flake.y - r, r * 2, r * 2);
      }
      frame = requestAnimationFrame(draw);
    };

    const start = () => {
      if (frame) return;
      last = 0;
      frame = requestAnimationFrame(draw);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    // 切換主題時重建雪點顏色。
    const themeObserver = new MutationObserver(() => {
      light = isLightBackground();
      sprites = buildSprites(light, dpr);
    });

    resize();
    start();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-style', 'class', 'style'],
    });
    return () => {
      stop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      themeObserver.disconnect();
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="seasonal-snow"
      className="pointer-events-none fixed inset-0 h-full w-full"
    />
  );
}
