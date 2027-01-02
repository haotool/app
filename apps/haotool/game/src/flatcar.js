import { lampFlat } from './lampFlat.js';
// Software renderer. Blender Cycles views exported from our own car.js + cockpit.js geometry.
// Each silhouette is trimmed to its bounds. Contact and lights use local coordinates.
import { framesFor } from './frames.js';
const yawBin = new WeakMap();
const prepare = framesFor({
  turnL: './art/flatcar-0.webp',
  swivelL: './art/flatcar-1.webp',
  turn: './art/flatcar-2.webp',
  swivel: './art/flatcar-3.webp',
  rear: './art/flatcar-4.webp',
  hero: './art/flatcar-5.webp',
  front: './art/flatcar-6.webp',
  side: './art/flatcar-7.webp',
  chase: './art/flatcar-8.webp',
  open: './art/flatcar-9.webp',
  engine: './art/flatcar-10.webp',
  hatch: './art/flatcar-11.webp',
});
function soft(c, x, y, a, b, t, tint) {
  c.save();
  c.translate(x, y);
  c.rotate(t);
  c.scale(a, b);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, tint);
  g.addColorStop(0.66, tint);
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function hood(c) {
  const g = c.createLinearGradient(0, -172, 0, -5);
  g.addColorStop(0, '#ffbe82');
  g.addColorStop(0.16, '#fd8646');
  g.addColorStop(0.72, '#d1460c');
  g.addColorStop(1, '#42120b');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(-500, -122);
  c.bezierCurveTo(-367, -211, -318, -121, -201, -117);
  c.quadraticCurveTo(0, -107, 201, -117);
  c.bezierCurveTo(318, -121, 367, -211, 500, -122);
  c.lineTo(500, 0);
  c.lineTo(-500, 0);
  c.fill();
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    c.beginPath();
    c.moveTo(305, -138);
    c.quadraticCurveTo(285, -91, 443, -4);
    c.lineTo(362, 0);
    c.fillStyle = 'rgba(255,210,158,.46)';
    c.fill();
    c.beginPath();
    c.moveTo(305, -138);
    c.quadraticCurveTo(251, -92, 367, -5);
    c.fillStyle = 'rgba(61,12,4,.45)';
    c.fill();
    c.restore();
  }
}
export function drawBody(ctx, x, y, width, s = {}, view = 'rear', game = {}) {
  const frames = prepare();
  if (!(width > 0)) return;
  const c = ctx;
  c.save();
  c.translate(x, y);
  c.scale(width / 1000, width / 1000);
  if (view === 'hood') {
    hood(c, s);
    c.restore();
    return;
  }
  const open = Math.max(s.doorL || 0, s.doorR || 0);
  if ((view === 'side' || view === 'hero' || view === 'hatch') && open > 0.4) view = 'open';
  // Pick a rendered yaw bin using the simulated yaw rate, with a small
  // hysteresis to keep steering corrections from flickering across frames.
  const yaw = s.yaw || 0;
  if (view === 'rear' && width > 144 && game.phase !== 'garage') {
    const a = Math.abs(yaw),
      last = yawBin.get(s) || 0;
    const next = a > (last === 2 ? 0.46 : 0.56) ? 2 : a > (last ? 0.125 : 0.211) ? 1 : 0;
    if (s && typeof s === 'object') yawBin.set(s, next);
    if (next) {
      view = next === 1 ? 'turn' : 'swivel';
      if (yaw < 0) c.scale(-1, 1);
      c.scale(next === 1 ? 1.031 : 1.115, next === 1 ? 1.031 : 1.115);
    }
  }
  const flip = yaw < 0 && (view === 'turn' || view === 'swivel');
  const img = frames[flip ? view + 'L' : view] || frames.rear;
  if (!img?.naturalWidth) {
    c.restore();
    return;
  }
  const h = (img.naturalHeight * 1000) / img.naturalWidth;
  if (view !== 'engine') {
    const [cx, cy, rx, ry, angle] = {
      hero: [0, -86, 609, 119, 0.16],
      chase: [0, -85, 607, 122, -0.18],
      hatch: [0, -140, 626, 180, 0.32],
      side: [0, -33, 580, 58, 0.041],
      open: [0, -33, 580, 58, 0.041],
      turn: [0, -62, 573, 122, -0.036],
      swivel: [0, -77, 578, 123, -0.072],
      rear: [0, -62, 583, 126, 0],
      front: [0, -14, 562, 56, 0],
    }[view] || [0, -32, 557, 82, 0];
    soft(c, cx, cy, rx, ry, angle, 'rgba(7,6,10,.56)');
    soft(c, cx, cy, rx * 0.9, ry * 0.74, angle, 'rgba(2,4,8,.68)');
  }
  const steer = Math.max(-0.14, Math.min(0.14, s.steer || 0));
  if (view === 'rear') c.transform(1, 0, -steer * 0.36, 1, 0, 0);
  c.save();
  if (flip) c.scale(-1, 1);
  c.drawImage(img, -500, -h, 1000, h);
  c.restore();
  lampFlat(c, 'revuelto', view, s, 1000, h, flip);
  c.restore();
}

drawBody.preload = prepare;
