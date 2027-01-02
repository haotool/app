// Shared by the straight-line bench and Emira gameplay. Gearset per JUBU OEM comparison (not MY26-specific).
export const mass = 1479 + 75,
  wheelbase = 2.57,
  track = [1.626, 1.608];
export const redline = 6800,
  peakW = 298000;
export const ratios = [0, 3.528, 1.913, 1.407, 1.091, 0.97, 0.861];
export const finalDrives = [0, 3.777, 3.777, 3.777, 3.777, 3.238, 3.238];
export const radius = [0.254 + 0.245 * 0.35, 0.254 + 0.295 * 0.3];
export const speeds = ratios.map((g, i) =>
  g ? (redline * 0.06 * 2 * Math.PI * radius[1]) / (g * finalDrives[i]) : 0,
);
// Unknown low rpm shape and effective rolling radius. Retain peak power limit.
export function v6Torque(rpm) {
  if (rpm <= 0 || rpm > redline) return 0;
  const curve = rpm < 1000 ? 0.25 * rpm : rpm < 2700 ? 250 + (rpm - 1000) * 0.1 : 420;
  return Math.min(curve, (peakW * 30) / (Math.PI * rpm));
}
export function axleForce(gear, rpm) {
  if (!Number.isInteger(gear) || gear < 1 || gear > 6) return 0;
  return (v6Torque(rpm) * ratios[gear] * finalDrives[gear] * 0.91) / radius[1];
}
