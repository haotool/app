// Measured from published specifications. Torque interpolation, drivetrain
// losses, effective rolling radius and driver load are game estimates.
export const mxDatum = {
  axle: 90.9 * 0.0127,
  r: 0.2159 + 0.205 * 0.45,
  nose: -1.896,
  tail: -1.896 + 154.1 * 0.0254 - 0.0275,
  tracks: [58.9 * 0.0254, 59.2 * 0.0254],
};
export const mxMass = 2467 * 0.45359237 + 75;
const { max, PI } = Math;
export const redline = 7500,
  finalDrive = 2.87;
export const gears = [0, 5.09, 2.99, 2.04, 1.59, 1.29, 1];
export const radius = mxDatum.r * 0.979;
const atRedline = (g) => (g ? ((((redline * PI) / 30) * radius) / (g * finalDrive)) * 3.6 : 0);
export const mxSpeeds = gears.map(atRedline);
export const mxReverse = atRedline(4.7);
const points = [
  [0, 0],
  [900, 120],
  [1800, 158],
  [3000, 188],
  [4000, 151 * 1.355818],
  [5500, 198],
  [7000, (181 * 745.7 * 30) / (PI * 7000)],
  [7500, 159],
];
export function mxTorque(rpm) {
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [z, w] = points[i];
    if (rpm <= z) return y + ((w - y) * (max(0, rpm) - x)) / (z - x);
  }
  return 0;
}
