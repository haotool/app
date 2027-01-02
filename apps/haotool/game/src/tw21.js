import { Vector3 } from 'three';
import { clamp, mix } from './road.js';
import { elevations, headings } from './tw21Data.js';

// Road.project and timing both measure distance on the horizontal plane.
// All three time trials share one continuous road, including the transitions.
export const TW21_SPACING = 2.5;
export const TW21_START = 200 / TW21_SPACING;
export const TW21_SEGMENT = 7000 / TW21_SPACING;
export const TW21_END = TW21_START + 3 * TW21_SEGMENT;

// Monotone cubic interpolation keeps the summit at the 7 km post. Extend
// the endpoint grades into the approach and runout without a slope change.
const grades = elevations.map((height, i) => {
  if (!i) return elevations[1] - height;
  const left = height - elevations[i - 1];
  if (i === elevations.length - 1) return left;
  const right = elevations[i + 1] - height;
  return left * right <= 0 ? 0 : (2 * left * right) / (left + right);
});

function altitude(km) {
  const last = elevations.length - 1;
  if (km <= 0) return elevations[0] + grades[0] * km;
  if (km >= last) return elevations[last] + grades[last] * (km - last);
  const i = Math.floor(km);
  const t = km - i;
  return (
    mix(elevations[i], elevations[i + 1], t * t * (3 - 2 * t)) +
    t * (1 - t) * ((1 - t) * grades[i] - t * grades[i + 1])
  );
}

// Interpolate the unwrapped heading at each step's midpoint, then advance
// by one fixed-length step. Extending the end headings gives straight buffers.
function heading(metres) {
  const sample = clamp(metres / 10 - 0.5, 0, headings.length - 1);
  const i = Math.min(Math.floor(sample), headings.length - 2);
  return mix(headings[i], headings[i + 1], sample - i) / 1000;
}

export function tw21Track() {
  const points = [];
  const approach = TW21_START * TW21_SPACING;
  let x = -approach * Math.cos(heading(0));
  let z = approach * Math.sin(heading(0));
  for (let i = 0; i <= TW21_END + TW21_START; i++) {
    const metres = (i - TW21_START) * TW21_SPACING;
    points.push(new Vector3(x, altitude(metres / 1000) - elevations[0], z));
    const angle = heading(metres + TW21_SPACING / 2);
    x += TW21_SPACING * Math.cos(angle);
    z -= TW21_SPACING * Math.sin(angle);
  }
  return {
    id: 'tw21',
    points,
    width: 10,
    barrier: 5.6,
    guideSpeed: 35, // m/s for AI pace planning in the valley S-bends
    // Road derives spacing from length / point count, including the end sample.
    length: points.length * TW21_SPACING,
    open: true,
  };
}
