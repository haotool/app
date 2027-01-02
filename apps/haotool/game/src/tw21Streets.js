import { TW21_START, TW21_SPACING } from './tw21.js';

export const station = (metres) => TW21_START + Math.round(metres / TW21_SPACING);

// NLSC BRITUNNAME spans interpolated against the kilometre posts. Their ends
// are snapped to the same 2.5 m samples as the driving surface.
export const bridges = [
  [0, 162, '天福大橋'],
  [1674, 1691, '自強橋'],
  [12289, 12335, '二櫃橋'],
  [14826, 14838, '永興橋'],
  [15131, 15151, '豐埔14橋'],
  [16500, 16511, '豐埔15橋'],
  [17010, 17030, '豐埔十六橋'],
  [17397, 17490, '長福橋'],
  [17829, 17884, '長榮橋'],
  [17925, 17951, '長源橋'],
  [18745, 18769, '東福橋'],
  [19220, 19239, '長青橋'],
  [19666, 19764, '長福一號橋'],
  [20306, 20378, '長春橋'],
].map(([a, b, name]) => ({ start: station(a), end: station(b), name }));
export const tw21Bridge = (i) => bridges.find(({ start, end }) => start <= i && i < end);

// Historical non-fixed enforcement location from 南投縣警察局 (2019).
// This is a tripod prop for the race, not a live enforcement map.
export const TW21_CAMERA = {
  metres: 17900,
  index: station(17900),
  speed: 40,
  label: '長福國小',
  kind: 'mobile',
};
// Highway traffic video units, separate from the historical mobile camera.
export const trafficCameras = new Set([station(350), station(17400)]);

// Building footprints and shop colours are illustrative. Keep the mountain
// between the two populated ends forested. Pad village edges to grade the banks.
const hamlets = [
  [170, 552],
  [890, 990],
  [1410, 1460],
  [17490, 17605],
  [17665, 17826],
  [17884, 17925],
  [18055, 18295],
  [18620, 18735],
  [19110, 19218],
  [19825, 19938],
  [20045, 20300],
  [20440, 21200],
].map(([start, end]) => [station(start), station(end)]);

export function village(i) {
  for (const [a, b] of hamlets) {
    if (i >= a - 8 && i <= b + 8) return Math.min(1, (i - a + 8) / 8, (b - i + 8) / 8);
  }
  return 0;
}

// The near-frontage school markers denote approaches, not classroom buildings.
export const roadSigns = new Map([
  [station(285), 'children'],
  [station(410), '大林國小'],
  [station(17493), '富山商店'],
  [station(17660), 'children'],
  [station(17746), '長福國小'],
  [station(17715), 'radar'],
  [station(17815), 'speed'],
  [station(17886), 'speed'],
  [station(18127), '受聖宮'],
  [station(20172), '長豐衛生室'],
  [station(20610), '長流郵局'],
]);

export const houses = new Map();
for (const [a, b] of hamlets) {
  for (let i = a + 3; i < b - 2; i += 5) {
    if (i % 7 === 0 || (i > station(255) && i < station(400) && i % 3 !== 0)) continue;
    const side = i % 3 === 0 ? -1 : 1;
    // The school sign projects across the frontage. Reserve its sightline.
    if (side < 0 && Math.abs(i - station(17746)) < 3) continue;
    houses.set(i, { side, floors: 2 + (i % 4 === 1 ? 2 : i % 2), style: i % 4 });
  }
}
// Stepped houses and the red sheet-metal building at the south abutment.
houses.set(station(177.5), { side: -1, floors: 3, style: 2 });
houses.set(station(190), { side: -1, floors: 2, style: 0 });
houses.set(station(202.5), { side: -1, floors: 4, style: 1 });
houses.set(station(215), { side: -1, floors: 3, style: 3 });

export const templeJunction = station(685);
export const canal = station(1100);

// Forestry Agency trailhead and THB sightline improvement. The openings,
// furniture and sign sizes are scenery approximations, not drivable branches.
// Projecting the published TWD97 entrance (237441, 2670459) onto the
// smoothed road gives 7.32–7.33 km, near the historical 7.5 km designation.
export const forestJunction = station(7325);
export const crestShelter = station(7310);
export const overlook = station(10700);
export const bendMirror = station(7000);
const gardenStart = station(11700);
const gardenEnd = station(11900);
export const floweringVerge = (i) => i >= gardenStart && i < gardenEnd;
export const countyLine = station(17463);
export const villageEntry = station(17505);

// The public road photos show a row of arcades opposite the village marker.
for (const [offset, style] of [
  [-3, 2],
  [2, 3],
  [7, 0],
]) {
  houses.set(villageEntry + offset, { side: -1, floors: style === 3 ? 4 : 2, style });
}

// Distances are in 2.5 m road samples. Grade both banks into their opening
// and reserve a wider sightline than the break in the guardrail.
export const sideRoad = (i, side) =>
  side < 0 ? Math.abs(i - forestJunction) < 2 : Math.abs(i - templeJunction) < 5;
export const clearVerge = (i, side) =>
  side < 0
    ? Math.abs(i - forestJunction) <= 9 || Math.abs(i - overlook) <= 16 || floweringVerge(i)
    : Math.abs(i - templeJunction) < 6;
export function vergeGrade(i, side) {
  const edge =
    side < 0
      ? Math.min(
          Math.abs(i - forestJunction) - 9,
          Math.abs(i - overlook) - 9,
          Math.max(gardenStart - i, i - gardenEnd),
        )
      : Math.abs(i - templeJunction) - 5;
  return Math.min(1, Math.max(0, edge / 6));
}

// Southbound marker sides from the 2019 route photo series. For the missing
// 11 km view retain the right-hand placement from the original scene.
const leftPosts = new Set([2, 3, 4, 5, 6, 7, 8, 12, 13, 14, 15, 16, 17]);
export const kilometrePosts = new Map(
  Array.from({ length: 22 }, (_, km) => [
    station(km * 1000),
    { km, x: leftPosts.has(km) ? -6.06 : 6.06 },
  ]),
);
