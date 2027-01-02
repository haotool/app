/* global Image */
// Only the selected Canvas car needs decoded views. Hosted builds use
// content-addressed WebP assets. The portable file keeps inline images.
export function framesFor(sources) {
  let frames;
  return () => {
    if (frames) return frames;
    frames = {};
    if (typeof Image !== 'undefined')
      for (const [key, value] of Object.entries(sources)) {
        const img = (frames[key] = new Image());
        img.decoding = 'async';
        img.src = value.startsWith('./') ? value : 'data:image/webp;base64,' + value;
      }
    return frames;
  };
}

export function drawEngineBay(g, frames) {
  const bay = frames.bay;
  if (!bay?.naturalWidth) return;
  const W = g.canvas.width,
    H = g.canvas.height,
    h = Math.min(H * 0.76, W * 0.5625),
    w = (h * 16) / 9;
  const left = (W - w) / 2,
    top = Math.max(0, (H * 0.76 - h) / 2);
  g.save();
  g.fillStyle = '#080f19';
  g.fillRect(0, 0, W, H);
  g.drawImage(bay, left, top, w, h);
  // Extend the studio floor out to the sides and fade below the controls.
  for (const d of [-1, 1]) {
    g.save();
    g.translate(W / 2 + (d * w) / 2, top);
    g.scale(d, 1);
    g.drawImage(bay, d < 0 ? 0 : bay.naturalWidth - 2, 0, 2, bay.naturalHeight, -1, 0, left + 1, h);
    const fade = g.createLinearGradient(-w * 0.18, 0, left, 0);
    fade.addColorStop(0, '#080f1900');
    fade.addColorStop(1, '#080f19');
    g.fillStyle = fade;
    g.fillRect(-w * 0.18, 0, left + w * 0.18, h);
    g.restore();
  }
  const shade = g.createLinearGradient(0, top + h * 0.79, 0, top + h);
  shade.addColorStop(0, '#080f1900');
  shade.addColorStop(1, '#080f19');
  g.fillStyle = shade;
  g.fillRect(0, top + h * 0.79, W, h * 0.21 + 1);
  g.restore();
}
