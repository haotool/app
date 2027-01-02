// 2026 Canadian Premium 6MT. +75 kg loaded; effective tyre radius and
// between-peak torque samples estimated for play. See GR86-DRIVE.md.
export const mass = 1286.84 + 75,
  wheelbase = 2.575,
  track = [1.519, 1.55];
export const redline = 7400,
  finalDrive = 4.1,
  radius = (0.2286 + 0.215 * 0.4) * 0.979;
export const ratios = [0, 3.626, 2.189, 1.541, 1.213, 1, 0.767];
const cutoff = (g) => (g ? (((redline * Math.PI) / 30) * radius * 3.6) / (g * finalDrive) : 0);
export const speeds = ratios.map(cutoff),
  reverse = cutoff(3.437);
const points = [
  [0, 0],
  [900, 144],
  [1800, 196],
  [2900, 227],
  [3700, 184 * 1.355818],
  [4350, 231],
  [5450, 241],
  [6300, 239],
  [7000, (228 * 745.7 * 30) / (Math.PI * 7000)],
  [7400, 209],
];
export function fa24Torque(rpm) {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [z, w] = points[i];
    if (rpm <= z) return y + ((w - y) * (Math.max(0, rpm) - x)) / (z - x);
  }
  return 0;
}
