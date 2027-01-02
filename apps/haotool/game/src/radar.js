// Reuse the minimap's 20 Hz canvas and thumb-safe footprint.
export function proximity(s, others, active) {
  const sn = Math.sin(s.a),
    cs = Math.cos(s.a),
    markers = [];
  for (let i = 0; i < others.length; i++) {
    const o = others[i];
    if (o.finished || o.ghost || Math.abs(o.y - s.y) > 3) continue;
    const dx = o.x - s.x,
      dz = o.z - s.z,
      x = dx * cs + dz * sn,
      f = dx * sn - dz * cs;
    if (Math.abs(x) > 11 || Math.abs(f) > (active ? 15 : 12)) continue;
    markers.push({
      x,
      f,
      yaw: o.a - s.a,
      index: i,
      braking: o.brake > 0.06,
      close: Math.abs(x) < 3.45 && Math.abs(f) < 5.6,
    });
  }
  return markers;
}
export function drawRadar(g, markers) {
  g.save();
  g.beginPath();
  g.roundRect(20, 3, 420, 314, 48);
  g.clip();
  g.fillStyle = '#051321dc';
  g.fillRect(0, 0, 460, 320);
  g.translate(230, 160);
  g.lineWidth = 3;
  g.strokeStyle = '#96cce451';
  for (const r of [79, 142]) {
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.stroke();
  }
  g.fillStyle = '#b1dcf65c';
  g.fillRect(-200, -1, 400, 2);
  g.fillRect(-1, -154, 2, 308);
  const car = (x, y, yaw, color, hot, braking) => {
    g.save();
    g.translate(x, y);
    g.rotate(yaw);
    g.fillStyle = color;
    g.strokeStyle = hot ? '#ff4325' : '#011124';
    g.lineWidth = hot ? 8 : 3;
    g.beginPath();
    g.roundRect(-17, -25, 34, 50, 8);
    g.stroke();
    g.fill();
    g.fillStyle = '#102131';
    g.fillRect(-12, -14, 24, 10);
    g.fillRect(-11, 11, 22, 6);
    if (braking) {
      g.fillStyle = '#ff2510';
      g.fillRect(-14, 19, 28, 6);
    }
    g.restore();
  };
  for (const m of markers)
    car(
      m.x * 17,
      Math.max(-132, Math.min(132, -m.f * 10.6)),
      m.yaw,
      ['#42cafa', '#fff', '#c4eb38'][m.index],
      m.close,
      m.braking,
    );
  car(0, 0, 0, '#ff9229', false, false);
  g.beginPath();
  g.moveTo(0, -47);
  g.lineTo(11, -32);
  g.lineTo(-11, -32);
  g.closePath();
  g.fillStyle = '#ff9229';
  g.fill();
  g.restore();
}
