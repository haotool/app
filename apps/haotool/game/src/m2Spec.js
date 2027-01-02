// US G87 MY26 6MT. BMW curb + 75 kg game driver. See M2-DRIVE.md.
// Nominal sidewalls at rest, estimated 2% effective radius reduction in motion.
export const mass = 3814 * 0.45359237 + 75,
  wheelbase = 2.746,
  track = [1.617, 1.605];
export const redline = 7200,
  finalDrive = 3.46,
  radius = [0.2413 + 0.275 * 0.35, 0.254 + 0.285 * 0.3].map((r) => r * 0.98);
export const ratios = [0, 4.11, 2.32, 1.54, 1.18, 1, 0.85];
const cutoff = (g) => (g ? (((redline * Math.PI) / 30) * radius[1] * 3.6) / (g * finalDrive) : 0);
export const speeds = ratios.map(cutoff),
  reverse = cutoff(3.73);
const plateau = 406 * 1.355818,
  peakW = 473 * 745.7;
export const modeLimits = [211000, 301000, 340000, peakW],
  governor = 155 * 1.609344;
// Interpolate up to published torque plateau. Blend to rated peak
// power at 6250, then taper to the limiter. Not a measured dyno trace.
export function s58Torque(rpm) {
  if (rpm < 1000) return Math.max(rpm, 0) * 0.255;
  if (rpm < 2650) return 255 + ((plateau - 255) * (rpm - 1000)) / 1650;
  if (rpm <= 6130) return plateau;
  const peakTorque = (peakW * 30) / (Math.PI * 6250);
  if (rpm < 6250) return plateau + ((peakTorque - plateau) * (rpm - 6130)) / 120;
  return Math.max(0, ((peakW - 19 * (rpm - 6250)) * 30) / (Math.PI * rpm));
}
