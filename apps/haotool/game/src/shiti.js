// Shiti harbour. Compressed, race-side interpretation. See EAST46.md.
export const whale = 382,
  boats = [358, 369, 394, 406],
  breakwater = [352, 411];
export const inPort = (k) => k >= 348 && k < 416;
export function shiti(w, mesh, box) {
  const at = (i, x, y) => w.at(i, -x, y);
  const black = 0x172334,
    white = 0xfff9e7,
    blue = 0x1969a8;
  for (let i = 348; i < 416; i += 4) {
    mesh.quad(
      at(i, 8, -0.12),
      at(i + 4, 8, -0.12),
      at(i + 4, 18, -0.12),
      at(i, 18, -0.12),
      0xafa491,
    );
    mesh.quad(at(i, 18, -0.12), at(i + 4, 18, -0.12), at(i + 4, 18, -3), at(i, 18, -3), 0x706858);
    mesh.quad(
      at(i, 18, -2),
      at(i + 4, 18, -2),
      at(i + 4, 66, -2),
      at(i, 66, -2),
      i % 12 ? 0x167885 : 0x197f8e,
    );
    box(i + 2, -61, -8, 6, 8.3, 10.15, 0x958e82);
    box(i + 2, -63, 0.3, 1, 0.7, 10.15, 0xaeaba6);
    for (let j = 0; j < 8; j++)
      box(i + j * 0.5, -17.8, -0.15, 0.46, 0.35, 1.26, j % 2 ? 0xfab511 : black);
  }
  for (const i of breakwater) {
    const color = i === 352 ? 0xd73c20 : 0x098460;
    box(i, -39, -8, 42, 7.8, 5, 0x96978d);
    box(i, -34, -0.2, 3.35, 1.4, 3.35, white);
    for (const [y, r, h, c] of [
      [1.2, 1.32, 5, color],
      [6.2, 1.71, 0.32, white],
      [6.52, 1, 1.4, color],
      [7.92, 0.83, 0.83, white],
      [8.75, 1.14, 0.25, color],
    ]) {
      const point = (k, a) =>
        at(i + Math.cos((k * Math.PI) / 6) * r * 0.4, 34 + Math.sin((k * Math.PI) / 6) * r, a);
      for (let k = 0; k < 12; k++)
        mesh.quad(point(k, y), point(k + 1, y), point(k + 1, y + h), point(k, y + h), c);
    }
  }
  for (const i of boats) {
    const paint = i % 2 ? blue : 0x079c9c;
    const p = (x, h, z) => at(i + z * 0.4, 27 + x, h);
    for (const s of [-1, 1]) {
      mesh.quad(
        p(-5, -2.1, 1.65 * s),
        p(4, -2.1, 1.65 * s),
        p(5, 0.6, 2.22 * s),
        p(-5, 0.6, 2.22 * s),
        paint,
      );
      mesh.quad(p(4, -2.1, 1.65 * s), p(6, -2.1, 0), p(8, 1.55, 0), p(5, 0.6, 2.22 * s), white);
      for (const x of [-2.6, -1.14, 0.32, 1.78])
        box(i + 0.64 * s, -27 - x, 1.36, 1.25, 1.45, 0.12, black);
      box(i + 0.67 * s, -27, 1.3, 6.3, 0.15, 0.11, blue);
    }
    box(i, -27, -1.88, 9.97, 2.41, 4.05, paint);
    box(i, -27, 0.54, 10, 0.17, 4.52, white);
    box(i, -26.65, 0.71, 6.4, 2.31, 3.13, white);
    box(i, -26.65, 3, 7.12, 0.32, 3.86, paint);
    box(i, -25, 3.32, 0.13, 4, 0.13, white);
    box(i, -25, 6.18, 2.6, 0.15, 0.13, black);
    box(i, -25, 6.95, 0.67, 0.31, 0.17, 0xff5522);
    box(i, -21, 0.78, 5.6, 0.14, 0.39, 0xf84617);
  }
  // Raised whale-watching harbour marker, facing the approaching driver.
  const p = (x, h, z) => at(whale + 0.4 * (z * 0.93 - x * 0.37), 13.7 + x * 0.93 + z * 0.37, h);
  box(whale, -13.7, -0.15, 8.2, 1.35, 3.55, 0x755f4d);
  box(whale, -13.7, 1.2, 8.52, 0.24, 3.85, 0xb5ac98);
  box(whale, -13.7, 1.44, 7.7, 0.3, 3.37, 0x337455);
  const rings = [
    [-4, 1.8, 0.05],
    [-3, 2.1, 0.5],
    [-1, 2.58, 1.19],
    [0.5, 3.06, 1.39],
    [1.5, 3.4, 1.28],
    [2.35, 3.69, 1.06],
    [3.1, 3.95, 0.77],
    [3.45, 4.02, 0.48],
    [3.66, 4.09, 0.05],
  ];
  const pt = (j, k) => {
    const [x, y, r] = rings[j],
      a = (k * Math.PI) / 10;
    return p(x, y + Math.cos(a) * r, Math.sin(a) * r * 0.95);
  };
  for (let j = 0; j < rings.length - 1; j++)
    for (let k = 0; k < 20; k++) {
      const b = k < 10 ? k : 19 - k;
      const ivory = b >= 6 || (j === 4 && b === 4) || (j === 3 && b === 4);
      mesh.quad(pt(j, k), pt(j + 1, k), pt(j + 1, k + 1), pt(j, k + 1), ivory ? white : 0x1b2e42);
    }
  for (const s of [-1, 1]) {
    mesh.quad(
      p(-1.4, 3.4, 0.25 * s),
      p(-0.8, 4.7, 0.16 * s),
      p(-1.06, 6.41, 0),
      p(0.6, 4, 0.28 * s),
      0x112233,
    );
    mesh.quad(
      p(0.2, 3, 1 * s),
      p(1.53, 3.06, 1 * s),
      p(0.63, 1.5, 2.11 * s),
      p(-0.21, 1.35, 2.21 * s),
      0x263847,
    );
  }
}
