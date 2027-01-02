import { lampFlat } from './lampFlat.js';
import images from './m2Sprites.js';
import { framesFor, drawEngineBay } from './frames.js';
import { cachedCabin } from './nineCabin.js';
import { createM2Cabin, m2Frames } from './m2Cabin.js';
import { createM2 } from './m2.js';
export const drawM2Dash = cachedCabin(createM2Cabin, createM2, m2Frames, 15, true);
const prepare = framesFor(images);
export function drawM2(g, x, y, width, s, view = 'rear', game = {}) {
  const frames = prepare();
  if (game.phase === 'garage' && game.preset === 9) return drawEngineBay(g, { bay: frames.engine });
  if (game.phase === 'garage' && game.preset === 8) {
    if (!frames.bay?.naturalWidth) return;
    drawEngineBay(g, frames);
    const W = g.canvas.width,
      H = g.canvas.height,
      h = Math.min(H * 0.76, W * 0.5625),
      w = (h * 16) / 9;
    g.save();
    g.translate(W / 2, (H * 0.76 + h) / 2);
    g.beginPath();
    g.rect(-w / 2, -h, w, h);
    g.clip();
    lampFlat(g, 'm2', 'bay', s, w, h);
    g.restore();
    return;
  }
  if (view === 'hood') {
    const shade = g.createLinearGradient(0, y - width * 0.05, 0, y);
    shade.addColorStop(0, '#395d7f');
    shade.addColorStop(0.5, '#9bd0f5');
    shade.addColorStop(1, '#547696');
    g.fillStyle = shade;
    g.beginPath();
    g.moveTo(0, y);
    g.quadraticCurveTo(0.09 * width, y - width * 0.08, 0.235 * width, y - 0.029 * width);
    g.lineTo(width * 0.765, y - 0.029 * width);
    g.quadraticCurveTo(0.91 * width, y - width * 0.08, width, y);
    g.fill();
    return;
  }
  const left = s.doorL > 0.3,
    right = s.doorR > 0.3;
  const turn =
    !left && !right && view === 'rear' && Math.abs(s.yaw) > 0.12 && game.phase !== 'garage';
  if (turn) view = Math.abs(s.yaw) > 0.37 ? 'swivel' : 'turn';
  if (left || right) view = left ? (right ? 'open' : 'openL') : 'openR';
  const img = frames[view] || frames.rear;
  if (!img?.naturalWidth) return;
  g.save();
  g.translate(x, y);
  if (turn && s.yaw < 0) g.scale(-1, 1);
  if (turn) width *= view === 'turn' ? 1.035 : 1.12;
  const h = (img.naturalHeight * width) / img.naturalWidth;
  g.fillStyle = '#03071180';
  g.beginPath();
  g.ellipse(0, -h * 0.077, width * 0.54, h * 0.115, 0, 0, Math.PI * 2);
  g.fill();
  g.drawImage(img, -width / 2, -h, width, h);
  lampFlat(g, 'm2', view, s, width, h, turn && s.yaw < 0);
  g.restore();
}

drawM2.preload = prepare;
