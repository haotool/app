/* global document */
// Camera-plane rain and a pair of swept arcs in cockpit view.
export function precipitation(view) {
  const can = document.createElement('canvas');
  can.className = 'droplets';
  view.after(can);
  const ctx = can.getContext('2d');
  let empty = true;
  const droplets = Array.from({ length: 240 }, (_, i) => [
    Math.abs(Math.sin(i * 12.73) * 322.745) % 1,
    Math.abs(Math.sin(i * 3.825) * 52.62) % 1,
    0.35 + (0.65 * (i % 7)) / 7,
  ]);
  return (s, g) => {
    const active = g.phase === 'run' || g.phase === 'replay',
      cab = g.cam === 2,
      wet = s.wet;
    if (!active || (!wet && !(cab && s.wipers))) {
      if (!empty) {
        ctx.clearRect(0, 0, can.width, can.height);
        empty = true;
      }
      return;
    }
    const w = Math.min(view.width, 1300),
      h = Math.round((view.height / view.width) * w);
    if (can.width !== w || can.height !== h) {
      can.width = w;
      can.height = h;
    }
    empty = false;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (cab) {
      ctx.beginPath();
      ctx.rect(0.13 * w, 0.112 * h, w * 0.87, h * 0.41);
      ctx.clip();
    }
    if (wet) {
      ctx.strokeStyle = 'rgba(232,248,255,.31)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const [a, b, size] of droplets) {
        const y = ((b + g.t * size * (cab ? 0.16 : 1.6)) % 1) * h,
          x = a * w;
        const len = size * (cab ? 2 : h * 0.026);
        ctx.moveTo(x, y);
        ctx.lineTo(x + (cab ? 0.4 : (x - w * 0.5) * s.speed * 0.000085), y + len);
      }
      ctx.stroke();
    }
    if (cab && s.wipers) {
      const t = g.t % (s.wipers === 2 ? 1.05 : 3);
      if (t < 1.05)
        for (const x of [0.64, 0.993]) {
          const a = -(Math.sin((t / 1.05) * Math.PI) ** 2) * 1.34;
          ctx.save();
          ctx.translate(x * w, 0.532 * h);
          ctx.rotate(0.058 - a);
          ctx.globalCompositeOperation = 'destination-out';
          ctx.beginPath();
          ctx.arc(0, 0, w * 0.41, Math.PI - 0.29, Math.PI + 0.05);
          ctx.lineTo(0, 0);
          ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          ctx.lineCap = 'round';
          ctx.strokeStyle = '#171c23';
          ctx.lineWidth = h * 0.006;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-w * 0.24, -h * 0.024);
          ctx.stroke();
          ctx.lineWidth = h * 0.009;
          ctx.beginPath();
          ctx.moveTo(-w * 0.094, -h * 0.024);
          ctx.lineTo(-w * 0.394, -h * 0.024);
          ctx.stroke();
          ctx.restore();
        }
    }
    ctx.restore();
  };
}
