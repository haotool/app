import { flashPhase } from './lighting.js';
// Distinct filament groups. Reuse the batched body geometry, without any shadow lights.
export function withBeams(m, sequential = false) {
  for (const key of ['low', 'high']) {
    const lens = (m[key] = m.front.clone());
    lens.name = key === 'low' ? 'Dipped' : 'Main beam';
    lens.color.setHex(0x283449);
    lens.emissive.setHex(key === 'low' ? 0xcfe4ff : 0xe2f4ff);
  }
  if (sequential)
    m.blades = [0, 1].map((side) =>
      [0, 1, 2].map((i) => {
        const blade = m.tail.clone();
        blade.name = 'Tri-bar ' + (side ? 'R' : 'L') + (i + 1);
        return blade;
      }),
    );
  return m;
}
export function updateLamps(m, state) {
  const { signal = 0, lights = false, parking = false, high = false, brake = 0 } = state;
  const phase = flashPhase(state);
  const stop = state.stopLight ?? brake > 0.06;
  const marker = lights || parking;
  m.front.emissiveIntensity = marker ? 0.48 : 1.18;
  m.low.emissiveIntensity = lights ? 2.1 : 0;
  m.high.emissiveIntensity = lights && high ? 4.5 : 0;
  m.tail.emissiveIntensity = stop ? 3.3 : marker ? 1.07 : 0.17;
  m.stop.emissiveIntensity = stop ? 3.5 : 0.005;
  m.reverse.emissiveIntensity = state.reverse ? 3.1 : 0;
  for (let i = 0; i < 2; i++) {
    const selected = signal === 2 || signal === (i ? 1 : -1);
    m.amber[i].emissiveIntensity = selected && phase < 0.5 ? 3.5 : 0;
    if (m.blades)
      for (let k = 0; k < 3; k++) {
        const blade = m.blades[i][k];
        const lit = selected && phase < 0.5 && phase >= k * 0.128;
        blade.emissive.setHex(lit ? 0xff2307 : 0xff0010);
        blade.emissiveIntensity = lit ? 5.3 : m.tail.emissiveIntensity;
      }
  }
}
