import { lampFlat } from './lampFlat.js';
import images from './emiraSprites.js';
import { framesFor, drawEngineBay } from './frames.js';
import { cachedCabin } from './nineCabin.js';
import { createEmiraCabin, emiraFrames } from './emiraCabin.js';
import { createEmira } from './emira49.js';
export const drawEmiraDash = cachedCabin(createEmiraCabin, createEmira, emiraFrames, 14, true);
const prepare = framesFor(images);
export function drawEmira(g, x, y, width, s, view = 'rear', game = {}) {
  const frames = prepare();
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
    lampFlat(g, 'emira', 'bay', s, w, h);
    g.restore();
    return;
  }
  if (view === 'hood') {
    const shade = g.createLinearGradient(0, y - width * 0.05, 0, y);
    shade.addColorStop(0, '#315726');
    shade.addColorStop(0.5, '#9be96a');
    shade.addColorStop(1, '#3f852c');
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
  if (view === 'hatch')
    g.ellipse(-width * 0.015, -h * 0.24, width * 0.49, h * 0.21, 0.34, 0, Math.PI * 2);
  else g.ellipse(0, -h * 0.077, width * 0.54, h * 0.115, 0, 0, Math.PI * 2);
  g.fill();
  g.drawImage(img, -width / 2, -h, width, h);
  lampFlat(g, 'emira', view, s, width, h, turn && s.yaw < 0);
  g.restore();
}

drawEmira.preload = prepare;
