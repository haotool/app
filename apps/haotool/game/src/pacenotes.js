// Sample once per route, then use a constant-time lookup each frame.
// Signed heading change per 22.5 m normalises the cues across road spacings.
import { angle, wrap } from './road.js';
export function paceNotes(road, finish = null) {
  const { spacing, n } = road;
  const heading = road.points.map((_, i) => road.at(i).a);
  const span = Math.max(1, Math.round(11.25 / spacing));
  const curves = heading.map(
    (_, i) =>
      (angle(heading[wrap(i + span, n)] - heading[wrap(i - span, n)]) * 22.5) /
      (2 * span * spacing),
  );
  const look = Math.ceil(285 / spacing);
  const notes = new Array(n);
  for (let start = 0; start < n; start++) {
    const end = finish == null ? start + look : Math.min(start + look, finish - span);
    let first = -1,
      dir = 0,
      peak = 0,
      link = 0,
      last = 0;
    for (let i = start; i <= end; i++) {
      const c = curves[i % n],
        k = Math.abs(c);
      if (k < 0.09) continue;
      const sign = Math.sign(c);
      if (!dir) {
        first = i;
        dir = sign;
      }
      if ((i - last) * spacing > 85 && last > 0) break;
      if (sign !== dir) {
        link = sign;
        break;
      }
      if (last > 0 && (i - last) * spacing > 30) break;
      peak = Math.max(k, peak);
      last = i;
    }
    if (!dir) continue;
    const m = Math.round(((first - start) * spacing) / 5) * 5;
    notes[start] = {
      m,
      dir,
      peak,
      link,
      arrow: dir > 0 ? '↱' : '↰',
      text: m > 10 ? m + ' M' : peak >= 0.245 ? '急彎' : '入彎',
    };
  }
  return notes;
}
export function turnInfo(note, speed, wet) {
  if (!note || note.m > Math.min(285, Math.max(115, speed * 1.18))) return null;
  const limit = 3.6 * Math.sqrt(((wet ? 5.1 : 7.7) * 22.5) / note.peak);
  const brake =
    Math.max(0, (speed * speed - limit * limit) / 12.96 / (wet ? 10 : 14)) + (speed / 3.6) * 0.6;
  return {
    arrow: note.arrow,
    text: note.text,
    then: note.link && note.m <= 65 ? (note.link > 0 ? '再右彎' : '再左彎') : '',
    risk: speed > limit + 4 && note.m <= brake ? 'brake' : note.peak >= 0.245 ? 'tight' : 'normal',
  };
}
