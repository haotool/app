import { useEffect, useRef } from 'react';

interface SnowCanvasProps {
  /** 雪量倍率（1 = 標準）。 */
  density: number;
  /** 每次遞增觸發一次約 6 秒的暴風雪。 */
  burst: number;
}

import crystal1 from '../assets/crystal-1.webp';
import crystal2 from '../assets/crystal-2.webp';
import crystal3 from '../assets/crystal-3.webp';

/**
 * 三層景深：遠景柔光雪點；中景為結晶（緩慢旋轉）；近景少量大結晶並帶景深模糊。
 * size 為直徑（CSS px），blur 為烘焙進 sprite 的景深模糊。
 */
const DEPTHS = [
  {
    share: 0.6,
    size: [1.6, 3],
    speed: [0.25, 0.45],
    alpha: 0.6,
    drift: 0.4,
    blur: 0,
    crystal: false,
  },
  {
    share: 0.32,
    size: [11, 18],
    speed: [0.45, 0.75],
    alpha: 1,
    drift: 0.7,
    blur: 0,
    crystal: true,
  },
  {
    share: 0.08,
    size: [18, 28],
    speed: [0.9, 1.3],
    alpha: 0.5,
    drift: 1,
    blur: 1.6,
    crystal: true,
  },
] as const;

/** Codex 生成的去背冰晶（128px WebP，合計約 20KB，僅於落雪 chunk 載入）。 */
const CRYSTAL_URLS = [crystal1, crystal2, crystal3];

const BURST_MS = 6000;
const BURST_GAIN = 1.6; // 暴風雪時額外的雪量倍率
const MAX_DPR = 1.5;
const FADE_IN_MS = 1500;

interface Flake {
  x: number;
  y: number;
  size: number;
  speed: number;
  phase: number;
  sway: number;
  depth: number;
  variant: number;
  rotation: number;
  spin: number;
}

const rand = (min: number, max: number) => min + Math.random() * (max - min);

/** 依目前主題的 --color-background 判斷是否為淺色背景。 */
function isLightBackground(): boolean {
  const raw = getComputedStyle(document.documentElement).getPropertyValue('--color-background');
  const [r = 255, g = 255, b = 255] = raw.trim().split(/\s+/).map(Number);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
}

/** 載入冰晶圖；失敗時回傳 null，該景深退回柔光雪點。 */
function loadCrystals(): Promise<(HTMLImageElement | null)[]> {
  return Promise.all(
    CRYSTAL_URLS.map(
      (url) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const image = new Image();
          image.decoding = 'async';
          image.onload = () => resolve(image);
          image.onerror = () => resolve(null);
          image.src = url;
        }),
    ),
  );
}

/**
 * 預先繪製每層 sprite（逐幀只做 drawImage）。雪花一律白色：
 * 淺色背景另烘焙冷灰柔影，讓白雪在白底上仍有輪廓，而不是改成藍點。
 */
interface Sprite {
  image: HTMLCanvasElement;
  /** sprite 總尺寸／雪花本體尺寸（含模糊與陰影留白）。 */
  scale: number;
}

function buildSprite(
  depthIndex: number,
  variant: HTMLImageElement | null,
  light: boolean,
  dpr: number,
): Sprite {
  const depth = DEPTHS[depthIndex] ?? DEPTHS[0];
  // 近景已模糊，再加陰影在淺底會變成灰色污點，故只給遠、中景。
  const shadow = light && !depth.blur ? 3 : 0;
  const pad = Math.ceil((depth.blur + shadow) * 2 * dpr) + 2;
  const inner = Math.ceil(depth.size[1] * dpr);
  const size = inner + pad * 2;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = size;
  const result = { image: sprite, scale: size / inner };
  const ctx = sprite.getContext('2d');
  if (!ctx) return result;
  // 深色底提亮冰晶（素材帶灰階立體陰影）；近景再加景深模糊。
  const filters = [depth.blur ? `blur(${depth.blur * dpr}px)` : '', light ? '' : 'brightness(1.8)'];
  ctx.filter = filters.filter(Boolean).join(' ') || 'none';
  if (shadow) {
    ctx.shadowColor = 'rgb(30 41 59 / 0.35)';
    ctx.shadowBlur = shadow * dpr;
  }
  if (depth.crystal && variant) {
    ctx.drawImage(variant, pad, pad, inner, inner);
  } else {
    const c = size / 2;
    const gradient = ctx.createRadialGradient(c, c, 0, c, c, inner / 2);
    gradient.addColorStop(0, 'rgb(255 255 255 / 1)');
    gradient.addColorStop(0.55, 'rgb(255 255 255 / 0.85)');
    gradient.addColorStop(1, 'rgb(255 255 255 / 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(c, c, inner / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  return result;
}

function spawn(width: number, height: number, depth: number, top = false): Flake {
  const d = DEPTHS[depth] ?? DEPTHS[0];
  return {
    x: rand(0, width),
    y: top ? rand(-40, -4) : rand(0, height),
    size: rand(d.size[0], d.size[1]),
    speed: rand(d.speed[0], d.speed[1]),
    phase: rand(0, Math.PI * 2),
    sway: rand(0.15, 0.45),
    depth,
    variant: Math.floor(rand(0, CRYSTAL_URLS.length)),
    rotation: rand(0, Math.PI * 2),
    spin: rand(-0.006, 0.006),
  };
}

/**
 * Canvas 2D 落雪：不佔版面、不攔截點擊、分頁隱藏時停止。
 * ponytail: 單一 canvas 全畫面重繪，粒子上限約 240；若要更多粒子再改 OffscreenCanvas + worker。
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
    // sprites[景深][冰晶種類]；遠景只用第 0 張（柔光雪點）。
    let sprites: Sprite[][] = [];
    let crystals: (HTMLImageElement | null)[] = [];
    let light = false;
    let disposed = false;
    let frame = 0;
    let last = 0;
    const started = performance.now();
    const rebuildSprites = () => {
      light = isLightBackground();
      sprites = DEPTHS.map((_, depth) =>
        CRYSTAL_URLS.map((__, variant) =>
          buildSprite(depth, crystals[variant] ?? null, light, dpr),
        ),
      );
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const lowEnd = (navigator.hardwareConcurrency || 8) <= 4;
      // 結晶比柔光點醒目，數量收斂到「看得見但不干擾」。
      baseCount = Math.round(
        Math.min(90, Math.max(50, (width * height) / 10000)) * density * (lowEnd ? 0.6 : 1),
      );
      const pool = Math.round(baseCount * (1 + BURST_GAIN));
      rebuildSprites();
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
        // 淺色底上模糊近景會讀成灰色污點（真雪在白底本就看不見），只留遠、中景。
        if (light && depth.blur) continue;
        const sprite = sprites[flake.depth]?.[depth.crystal ? flake.variant : 0];
        if (!sprite) continue;
        const drawn = flake.size * sprite.scale;
        ctx.globalAlpha = depth.alpha * fade;
        if (depth.crystal) {
          flake.rotation += flake.spin * dt;
          ctx.setTransform(dpr, 0, 0, dpr, flake.x * dpr, flake.y * dpr);
          ctx.rotate(flake.rotation);
          ctx.drawImage(sprite.image, -drawn / 2, -drawn / 2, drawn, drawn);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        } else {
          ctx.drawImage(sprite.image, flake.x - drawn / 2, flake.y - drawn / 2, drawn, drawn);
        }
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
    const themeObserver = new MutationObserver(rebuildSprites);

    resize();
    start();
    void loadCrystals().then((images) => {
      if (disposed) return;
      crystals = images;
      rebuildSprites();
    });
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-style', 'class', 'style'],
    });
    return () => {
      disposed = true;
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
      // 下半部淡出：雪集中在上方，數字與按鈕區保持乾淨。
      className="pointer-events-none fixed inset-0 h-full w-full [mask-image:linear-gradient(to_bottom,#000_0%,#000_40%,transparent_88%)]"
    />
  );
}
