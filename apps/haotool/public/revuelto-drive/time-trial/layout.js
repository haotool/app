import { clamp } from './math.js';
const { min, max, abs } = Math;
export const names = ['stick', 'gas', 'brake', 'slide', 'horn', 'light'];

export function cleanLayout(data) {
  let out = {};
  for (let k of names)
    if (
      Array.isArray(data?.[k]) &&
      data[k].length === 2 &&
      data[k].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)
    )
      out[k] = data[k];
  return out;
}

export function createLayout(W, H) {
  function standard() {
    const p = max(44, min(clamp(W * 0.101, 58, 84), H * 0.277)),
      q = max(44, p * 0.806),
      r = max(44, p * 0.674),
      s = min(H * 0.389, max(80, p * 1.38));
    const edge = clamp(W * 0.039, 12, 34),
      x = W - edge - p / 2,
      y = H - max(15, H * 0.071) - p / 2,
      l = edge + s * 0.5;
    return {
      stick: [l, H - s * 0.5 - max(15, H * 0.069), s],
      gas: [x, y, p],
      brake: [x - p * 0.5 - q * 0.5 - 9, y, q],
      slide: [x, y - p * 0.5 - q * 0.5 - 10, q],
      horn: [edge + r * 0.5, H - s - r * 0.5 - max(15, H * 0.069) - 12, r],
      light: [edge + r * 1.5 + 8, H - s - r * 0.5 - max(15, H * 0.069) - 12, r],
    };
  }
  function constrain(x, y, d) {
    return [
      clamp(x, d / 2 + 8, W - d / 2 - 8),
      clamp(y, d / 2 + max(56, H * 0.196), H - d / 2 - 10),
      d,
    ];
  }
  function clash(k, p, all) {
    for (const [key, v] of Object.entries(all))
      if (
        k !== key &&
        abs(v[0] - p[0]) < (v[2] + p[2]) * 0.5 + 5 &&
        abs(v[1] - p[1]) < (v[2] + p[2]) * 0.5 + 5
      )
        return true;
    return false;
  }
  function settle(custom) {
    let fixed = standard(),
      out = {};
    for (let k of names) {
      let [x, y, d] = fixed[k];
      if (custom[k]) {
        x = W * custom[k][0];
        y = H * custom[k][1];
      }
      let p = constrain(x, y, d);
      if (clash(k, p, out)) {
        let short = Infinity,
          alt;
        for (let v = 0; v <= H + 5; v += 7)
          for (let u = 0; u <= W + 5; u += 7) {
            let a = constrain(u, v, d),
              dis = (a[0] - x) ** 2 + (a[1] - y) ** 2;
            if (dis < short && !clash(k, a, out)) {
              short = dis;
              alt = a;
            }
          }
        if (!alt) return fixed;
        p = alt;
      }
      out[k] = p;
    }
    return out;
  }

  return { settle, clash, constrain };
}
