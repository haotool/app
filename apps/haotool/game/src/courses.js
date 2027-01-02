import { kilometre, tw21Stages } from './mountainStages.js';
import { driftStart, driftEnd } from './drift.js';
import { timedStage } from './stage.js';
import { trackData } from './world.js';
export const courses = [
  { id: 'freeway', name: '北部國道', tag: 'EXPRESSWAY', desc: '國一・國三｜ETC 雙門計時', laps: 2 },
  { id: 'taiwan', name: '環島之旅', tag: 'FORMOSA', desc: '西岸南下・東岸北返', laps: 1 },
  { id: 'ridge', name: '暮光山脊', tag: 'RIDGELINE', desc: '濱海山道・隧道髮夾彎', laps: 3 },
  { id: 'west', name: '台61西濱', tag: 'WEST COAST', desc: '伸港・崙尾灣光電・彰濱風場', laps: 2 },
  { id: 'beiyi', name: '台9北宜', tag: 'BEIYI PASS', desc: '坪林・石牌・九彎十八拐', laps: 2 },
  { id: 'hehuan', name: '台14甲合歡山', tag: 'HEHUAN', desc: '鳶峰・昆陽・武嶺', laps: 2 },
  { id: 'cape', name: '台2線東北角', tag: 'NORTHEAST', desc: '南雅・鼻頭角・福隆', laps: 2 },
  {
    id: 'east',
    name: '台11花東海岸',
    tag: 'EAST COAST',
    desc: '石梯坪・長虹橋・北回歸線',
    laps: 2,
  },
  { id: 'ali', name: '台18阿里山', tag: 'ALISHAN', desc: '隙頂・石棹・十字路', laps: 2 },
  {
    id: 'tw21',
    name: '台21線',
    tag: 'TAIWAN 21',
    desc: '天冷・長流｜山道計時',
    pointToPoint: true,
    laps: 1,
  },
];
export const courseFor = (id) => courses.find((a) => a.id === id) || courses[0];
export const runway = {
  id: 'speed',
  name: '極速試車場',
  tag: 'V MAX',
  desc: '5 km 加速測試',
  laps: 1,
};
// The URL, menu and route miniature must agree on each event's road.
const fixedTracks = new Map([
  ...Array.from(tw21Stages.keys(), (id) => [id, 'tw21']),
  ['rail', 'ali'],
  ['wind', 'west'],
  ['stars', 'cape'],
  ['summit', 'hehuan'],
  ['drift', 'beiyi'],
  ['coast', 'taiwan'],
  ['traffic', 'freeway'],
  ['speed', 'speed'],
]);
export function eventCourse(mode, track) {
  const id = fixedTracks.get(mode);
  if (id === runway.id) return runway;
  const course = courseFor(id ?? track);
  // Generic lap modes require a circuit. The mountain road has no return leg.
  return !id && course.pointToPoint ? courses[0] : course;
}
export function modeAfterTrackChange(mode, track) {
  if (track === 'tw21') return 'tw21';
  if (mode === 'traffic' && track === 'freeway') return mode;
  return fixedTracks.has(mode) ? 'practice' : mode;
}
const maps = new Map();
export function courseMap({ id }) {
  if (id === 'speed')
    return {
      km: '5.00 KM',
      svg: '<svg viewBox="0 0 154 100" aria-hidden="true"><path d="M12 74L142 26M32 79L139 40M114 28l11 20"/></svg>',
    };
  if (maps.has(id)) return maps.get(id);
  const stage = timedStage(id);
  const data = trackData(fixedTracks.get(id) ?? id);
  const segment = stage ? [stage.start, stage.end] : id === 'drift' ? [driftStart, driftEnd] : null;
  const points = segment ? data.points.slice(segment[0], segment[1] + 1) : data.points;
  const length = stage?.pointToPoint
    ? stage.km.at(-1) * 1000
    : segment
      ? ((points.length - 1) * data.length) / data.points.length
      : data.length;
  const span = (k) => {
    const a = points.map((p) => p[k]),
      l = Math.min(...a),
      r = Math.max(...a);
    return [(l + r) / 2, r - l];
  };
  const [cx, w] = span('x'),
    [cz, h] = span('z'),
    scale = Math.min(137 / w, 85 / h);
  const xy = (p) => [(77 + (p.x - cx) * scale).toFixed(1), (50 + (p.z - cz) * scale).toFixed(1)];
  const stride = Math.max(7, Math.ceil(points.length / 400));
  const path =
    'M' +
    points
      .filter((_, i) => i % stride === 0 || i === points.length - 1)
      .map(xy)
      .join('L') +
    (segment ? '' : 'Z');
  const [x, y] = xy(points[0]);
  const [fx, fy] = xy(points.at(-1));
  const endMarker = stage?.pointToPoint
    ? '<circle cx="' + fx + '" cy="' + fy + '" r="5" fill="#ff7021" />'
    : '';
  const svg =
    '<svg aria-hidden="true" viewBox="0 0 154 100"><path d="' +
    path +
    '"/><circle cx="' +
    x +
    '" cy="' +
    y +
    '" r="5" fill="white" stroke="#ff7021" />' +
    endMarker +
    '</svg>';
  const item = { svg, km: (length / 1e3).toFixed(2) + ' KM' };
  maps.set(id, item);
  return item;
}
const locations = {
  ali: [
    [0, '隙頂'],
    [403, '石棹'],
    [570, '迷糊步道'],
    [914, '十字路'],
    [1320, '雲霧杉林'],
    [1800, '山谷連彎'],
    [2190, '茶園下坡'],
    [2530, '隙頂'],
  ],
  east: [
    [0, '豐濱'],
    [228, '港口'],
    [382, '石梯漁港'],
    [482, '石梯坪'],
    [688, '長虹橋'],
    [742, '靜浦'],
    [855, '北回歸線'],
    [1016, '樟原'],
    [1320, '海岸山脈'],
    [2050, '望海坡'],
    [2500, '豐濱下坡'],
  ],
  cape: [
    [0, '南雅'],
    [198, '鼻頭角'],
    [320, '龍洞'],
    [638, '澳底'],
    [973, '福隆'],
    [1400, '山脊連彎'],
    [1720, '望海坡'],
    [2280, '南雅下坡'],
  ],
  hehuan: [
    [0, '鳶峰'],
    [286, '昆陽'],
    [548, '武嶺'],
    [700, '合歡山'],
    [912, '小風口'],
    [1425, '雲海彎'],
    [2290, '箭竹坡'],
  ],
  beiyi: [
    [0, '坪林'],
    [260, '石槽'],
    [557, '石牌'],
    [709, '金面大觀'],
    [1017, '九彎十八拐'],
    [1310, '山谷連彎'],
    [1780, '茶園彎道'],
    [2200, '坪林'],
  ],
  west: [
    [0, '伸港'],
    [290, '線西'],
    [686, '崙尾灣'],
    [1030, '彰濱'],
    [1460, '肉粽角'],
    [1830, '伸港'],
  ],
  taiwan: [
    [0, '臺北'],
    [158, '桃園'],
    [362, '新竹'],
    [742, '臺中'],
    [1138, '嘉義'],
    [1424, '臺南'],
    [1630, '高雄'],
    [1750, '屏東'],
    [1926, '南迴'],
    [2270, '臺東'],
    [2542, '成功'],
    [3028, '蘇花'],
    [3394, '宜蘭'],
    [3550, '東北角'],
    [3774, '基隆'],
  ],
  freeway: [
    [0, '內湖'],
    [154, '臺北'],
    [387, '林口'],
    [506, '桃園'],
    [808, '楊梅'],
    [1175, '新竹'],
    [1489, '關西'],
    [1714, '大溪'],
    [1948, '樹林'],
    [2209, '新店'],
    [2360, '南港'],
    [2388, '汐止'],
  ],
};
export function sectorName(id, k) {
  if (id === 'tw21') return '台21線 ' + kilometre(k).toFixed(1) + ' K';
  const list = locations[id];
  k += id === 'freeway' ? 64 : 28;
  if (!list) return '暮光山脊';
  return (list.find((p) => p[0] > k) || list[0])[1];
}
