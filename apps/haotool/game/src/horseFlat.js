import { lampFlat } from './lampFlat.js';
import images from './horseSprites.js';
import { framesFor, drawEngineBay } from './frames.js';
const prepare = framesFor(images);
export function drawHorse(g, x, y, width, s, view = 'rear', game = {}) {
  const frames = prepare();
  if (game.phase === 'garage' && game.preset === 9) return drawEngineBay(g, frames);
  if (view === 'hood') {
    const shade = g.createLinearGradient(0, y - width * 0.05, 0, y);
    shade.addColorStop(0, '#112237');
    shade.addColorStop(0.5, '#4079ad');
    shade.addColorStop(1, '#162c55');
    g.fillStyle = shade;
    g.beginPath();
    g.moveTo(0, y);
    g.quadraticCurveTo(0.09 * width, y - width * 0.08, 0.235 * width, y - 0.029 * width);
    g.lineTo(width * 0.765, y - 0.029 * width);
    g.quadraticCurveTo(0.91 * width, y - width * 0.08, width, y);
    g.fill();
    return;
  }
  const turn = view === 'rear' && Math.abs(s.yaw) > 0.12 && game.phase !== 'garage';
  if (turn) view = Math.abs(s.yaw) > 0.37 ? 'swivel' : 'turn';
  if (s.doorL > 0.3 || s.doorR > 0.3) view = 'open';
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
  lampFlat(g, 'horse', view, s, width, h, turn && s.yaw < 0);
  g.restore();
}

drawHorse.preload = prepare;
