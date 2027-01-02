// Separate sprung mass from the wheel hubs. Keep the axle centres on the
// same local road plane as the vehicle base even on lift, rumble and braking.
export function setStance(rig, s) {
  const damp = s.damp ? 0.62 : 1;
  rig.rotation.x =
    (s.lift ? 0.018 : 0) + Math.max(-0.025, Math.min(0.022, (s.ax || 0) * 0.0014)) * damp;
  rig.rotation.z = Math.max(-0.035, Math.min(0.035, (s.ay || 0) * 0.0022)) * damp;
  const rise = (s.lift ? 0.025 : 0) + (s.rumble || 0) * 0.007 * Math.sin((s.time || 0) * 123);
  // Limit bump compression under simultaneous heavy braking and steering.
  const swing = 1.39 * Math.abs(rig.rotation.x) + 0.89 * Math.abs(rig.rotation.z);
  rig.position.y = Math.max(rise, swing - 0.014);
}
// Keep orbit shots clear of the shell. Detail views have their own pivot.
export function orbitScale(d, pivot, zoom) {
  // All four outside presets aim into this common padded vehicle envelope.
  const edge = (v, x, extent) => (Math.abs(v) < 1e-6 ? Infinity : (Math.sign(v) * extent - x) / v);
  const exit = Math.min(
    edge(d.x, pivot.x, 1.38),
    edge(d.y, pivot.y, 1.69),
    edge(d.z, pivot.z, 2.81),
  );
  return Math.max(zoom, exit);
}
