export type Point = [number, number];
export const regions = ['風車群島', '落日峽谷', '極光霜境'];
export const perRegion = 120;
export const total = perRegion * regions.length;
export const region = (id: number) => Math.floor(id / perRegion);
export const sector = (id: number) => (id % perRegion) + 1;
export function random(seed: number) {
  let state = (seed + 1) * 23971;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
const routes: Point[][] = [
  [
    [-8, 1.8],
    [-5.6, 1.8],
    [-5.6, -2.4],
    [-1.9, -2.4],
    [-1.9, 2.5],
    [2, 2.5],
    [2, -2.2],
    [5.6, -2.2],
    [5.6, 1.4],
    [8, 1.4],
  ],
  [
    [-8, -2.4],
    [1.6, -2.4],
    [1.6, 0],
    [-4.9, 0],
    [-4.9, 2.6],
    [5.2, 2.6],
    [5.2, -1.6],
    [8, -1.6],
  ],
  [
    [-8, 0],
    [-5.5, 0],
    [-3.4, 2.7],
    [-1, 0],
    [-3.4, -2.7],
    [1.3, -2.7],
    [4, 0],
    [1.4, 2.7],
    [5.6, 2.7],
    [6, -1.5],
    [8, -1.5],
  ],
  [
    [-8, -2.5],
    [-5, -2.5],
    [-5, 2.5],
    [5, 2.5],
    [5, -2.5],
    [-1.9, -2.5],
    [-1.9, -0.1],
    [2.2, -0.1],
  ],
  [
    [-8, 2.6],
    [-5.4, 2.6],
    [-5.4, -2.6],
    [0, -2.6],
    [0, 2.6],
    [5.4, 2.6],
    [5.4, -2.6],
    [8, -2.6],
  ],
  [
    [-8, -2.5],
    [-3, -2.5],
    [-3, 0.1],
    [-6, 0.1],
    [-6, 2.7],
    [1, 2.7],
    [1, -2.4],
    [5.2, -2.4],
    [5.2, 1.7],
    [8, 1.7],
  ],
  [
    [-8, 0],
    [-6.4, 0],
    [-4.6, -2.7],
    [-2.2, 2.7],
    [0, -2.7],
    [2.4, 2.7],
    [4.8, -2.7],
    [6.6, 0],
    [8, 0],
  ],
  [
    [-8, -1],
    [-6.1, -1],
    [-6.1, 2.6],
    [-2.5, 2.6],
    [-2.5, -2.6],
    [4.4, -2.6],
    [4.4, 0.1],
    [0.7, 0.1],
    [0.7, 2.7],
    [6.6, 2.7],
    [8, 0.7],
  ],
];
function distance([x, z]: Point, [a, b]: Point, [c, d]: Point) {
  const dx = c - a,
    dz = d - b,
    t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - a - t * dx, z - b - t * dz);
}
function layout(id: number) {
  const rng = random(id + 21);
  const n = sector(id) - 1;
  const shape = routes[(n + region(id) * 3 + Math.floor(n / 8) * 3) % routes.length];
  const xs = n % 4 === 3 ? -1 : 1,
    zs = (Math.floor(n / 8) + region(id)) % 2 ? -1 : 1;
  const path: Point[] = shape.map(([x, z]) => [
    xs * (x + (Math.abs(x) < 7 ? (rng() - 0.5) * 0.47 : 0)),
    zs * (z + (rng() - 0.5) * 0.42),
  ]);
  if (Math.floor(n / 4) % 2 === 1) path.reverse();
  const pads: Point[] = [];
  function valid(p: Point, min: number) {
    const gap = Math.min(...path.slice(1).map((q, i) => distance(p, q, path[i])));
    return (
      gap >= 1.14 &&
      gap <= 2.05 &&
      [path[0], path[path.length - 1]].every(([x, z]) => Math.hypot(p[0] - x, p[1] - z) > 1.74) &&
      pads.every(([x, z]) => Math.hypot(p[0] - x, p[1] - z) > min)
    );
  }
  for (let i = 0; i < 8; i++) {
    let best: Point | undefined;
    let score = -1;
    for (let j = 0; j < 160; j++) {
      const p: Point = [rng() * 13.2 - 6.6, rng() * 5.8 - 2.9];
      if (!valid(p, j < 100 ? 2 : 1.72)) continue;
      const coverage = path.slice(1).filter((q, k) => distance(p, q, path[k]) < 2.75).length;
      const spread = Math.min(4, ...pads.map(([x, z]) => Math.hypot(x - p[0], z - p[1])));
      const value = coverage * 0.48 + spread + rng() * 0.9;
      if (value > score) {
        score = value;
        best = p;
      }
    }
    if (best) pads.push(best);
  }
  return { path, pads };
}
const cached = new Map<number, ReturnType<typeof layout>>();
export function getMap(id: number) {
  let map = cached.get(id);
  if (!map) {
    map = layout(id);
    cached.set(id, map);
  }
  return map;
}
