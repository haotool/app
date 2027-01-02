// Shengang's White Dolphin House. Original scale adaptation, see ROAD50.md.
export const house = 60,
  guide = 37;
export function routePlaque(c) {
  c.fillStyle = '#633820';
  c.fillRect(0, 0, 512, 176);
  c.strokeStyle = c.fillStyle = '#fffbe8';
  c.lineWidth = 5;
  c.strokeRect(6, 6, 500, 164);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 74px "Noto Sans CJK TC",sans-serif';
  c.fillText('白色海豚屋', 256, 63, 468);
  c.font = 'bold 39px Arial';
  c.fillText('White Dolphin House', 256, 132, 462);
}
// Local axes in metres. The paired curved walls rise out of the grass roof.
export function buildHouse(w, bulk, lights, box) {
  const at = (x, z, y) => w.at(house + z * 0.4, x, y);
  const block = (x, z, y, sx, sz, sy, c, b = bulk) =>
    box(w, b, house + z * 0.4, x, y, sx, sy, sz, c);
  const snow = 0xfdfdfa,
    shadow = 0xc5d3dc,
    glass = 0x315c73;
  block(31, 0, -5, 44, 80, 4.25, 0x799847);
  block(29, -22, -0.74, 38, 29, 0.12, 0x397e91);
  block(29, 1, -0.7, 30, 24, 0.9, shadow);
  block(29, 2, 0.2, 26, 20, 8.1, glass);
  block(28, 1, 4.25, 29, 23, 0.34, snow);
  for (let j = 0; j < 8; j++) {
    const x = 14.6 + j * 4;
    block(x, -10, 0.2, 0.5, 0.53, 8.1, snow);
    if (j < 7)
      for (const y of [0.39, 4.59]) {
        block(x + 2, -8.09, y, 0.13, 0.15, 3.64, shadow);
        block(x + 2, -8.18, y + 3.13, 3.75, 0.09, 0.19, 0x92dede, lights);
      }
  }
  for (let j = 0; j < 6; j++) {
    block(14, -10 + 4 * j, 0.2, 0.51, 0.52, 8.1, snow);
    block(15.93, -8 + 4 * j, 0.22, 0.2, 0.14, 8.05, shadow);
  }
  // Sloping crest of lawn and white cantilevered fascia.
  block(29, 0.5, 8.28, 32, 25, 0.51, snow);
  block(29, 0.5, 8.79, 31.42, 24.43, 0.14, 0x88ac4b);
  for (const sign of [-1, 1]) {
    const x = 29 + 16 * sign;
    bulk.quad(at(x, 13, 8.79), at(x, 13, 8.28), at(x, 37, -0.75), at(x, 37, -0.24), snow);
    bulk.quad(at(x, 13, 8.28), at(x, 37, -0.75), at(x, 36.5, -0.76), at(x, 13, -0.76), shadow);
  }
  bulk.quad(at(13, 13, 8.79), at(45, 13, 8.79), at(45, 37, -0.24), at(13, 37, -0.24), 0x88ac4b);
  block(29, 3, 8.9, 10, 9, 5.2, snow);
  block(29, -1.53, 9.2, 9.6, 0.11, 3.31, glass);
  for (let i = -2; i <= 2; i++) block(29 + i * 1.84, -1.63, 9.2, 0.12, 0.17, 3.33, shadow);
  block(29, -1.67, 12.25, 9.5, 0.16, 0.19, 0xffd79c, lights);
  block(29, 3, 14.1, 10.35, 9.29, 0.37, snow);
  for (const sign of [-1, 1])
    for (let row = 0; row < 3; row++) {
      const wall = (n, u, top) => {
        const t = n / 14,
          a = t * Math.PI;
        return at(
          29 + sign * (3.25 + row * 4.53 + 2.68 * Math.sin(a) + u),
          -8 + 19 * t + row * 0.68,
          top ? 10 + (9.1 - 1.92 * row) * (sign > 0 ? 1 - t : t) ** 1.36 : 8.88,
        );
      };
      for (let n = 0; n < 14; n++) {
        for (const s of [0, 0.48])
          bulk.quad(
            wall(n, s, 0),
            wall(n + 1, s, 0),
            wall(n + 1, s, 1),
            wall(n, s, 1),
            s ? snow : shadow,
          );
        bulk.quad(wall(n, 0, 1), wall(n + 1, 0, 1), wall(n + 1, 0.48, 1), wall(n, 0.48, 1), snow);
        bulk.quad(
          wall(n, 0.5, 0),
          wall(n + 1, 0.5, 0),
          wall(n + 1, 0.5, 0).add({ x: 0, y: 0.19, z: 0 }),
          wall(n, 0.5, 0).add({ x: 0, y: 0.19, z: 0 }),
          0xffd893,
          lights,
        );
      }
      for (const n of [0, 14])
        bulk.quad(wall(n, 0, 0), wall(n, 0.48, 0), wall(n, 0.48, 1), wall(n, 0, 1), snow);
    }
  for (const x of [10.3, 14.1]) box(w, bulk, guide, x, 0, 0.18, 4.68, 0.17, 0x7a868d);
}
export function drawHouse(c, x, y, z, night) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  const white = night ? '#c1bec0' : '#fcfcfa',
    shade = night ? '#627582' : '#b9cbd8';
  const rect = (col, x, y, w, h) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  rect(night ? '#33463b' : '#809d45', -19, 0.1, 38, 1.2);
  rect(night ? '#234152' : '#347589', -17, 0.27, 33, 0.81);
  rect(night ? '#123446' : '#285772', -14, -8.55, 28, 8.55);
  for (let i = -14; i <= 14; i += 4) rect(white, i, -8.6, 0.48, 8.6);
  for (const t of [-8, -3.75]) rect(night ? '#83cabb' : '#76aab7', -13.8, t, 27.6, 0.23);
  rect(white, -14.2, -4.5, 28.6, 0.34);
  rect(white, -16, -8.9, 32, 0.6);
  rect(night ? '#506644' : '#9cb456', -15.72, -9.3, 31.44, 0.42);
  rect(shade, -5, -14, 10, 4.77);
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    for (let j = 0; j < 3; j++) {
      const a = 2 + j * 4.5,
        peak = -19 + j * 1.9;
      c.fillStyle = white;
      c.beginPath();
      c.moveTo(a, -9.25);
      c.lineTo(a, peak);
      c.quadraticCurveTo(a + 0.8, -12, a + 4, -10);
      c.lineTo(a + 4, -9.25);
      c.fill();
      rect(shade, a, peak, 0.49, -9.25 - peak);
    }
    c.restore();
  }
  c.restore();
}
