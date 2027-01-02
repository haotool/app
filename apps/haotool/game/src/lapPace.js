// First passage of each 25 m mark in a saved 10 Hz trace. Old traces can
// start on any lap and may contain short periods of reverse driving.
export function lapReference(ref, best, road) {
  if (!best || ref?.time !== best || !Array.isArray(ref.rows) || ref.rows.length < 3) return null;
  const n = road.n,
    start = Math.round(ref.rows[0]?.[8] / n) * n;
  const times = [0];
  for (let i = 1; i < ref.rows.length; i++) {
    const a = ref.rows[i - 1]?.[8] - start,
      b = ref.rows[i]?.[8] - start;
    if (!Number.isFinite(a + b) || b - a > 16) return null;
    if (b <= a) continue;
    for (
      let ix = (times.length * 25) / road.spacing;
      ix < n && ix <= b;
      ix = (times.length * 25) / road.spacing
    ) {
      if (ix < a) return null;
      times.push((i - 1 + (ix - a) / (b - a)) * 0.1);
    }
  }
  return times.length > 1 ? times : null;
}
export function lapGap(session, prev, dt) {
  const { ghost, best, road, lap, car, elapsed } = session;
  if (session.gapRef !== ghost.ref || session.gapLap !== lap) {
    session.gapRef = ghost.ref;
    session.gapLap = lap;
    session.gapTimes = lapReference(ghost.ref, best, road);
    session.gapSlot = 0;
    session.paceGap = null;
  }
  if (!session.gapTimes || !session.valid) return;
  const base = (lap - 1) * road.n;
  const slot = Math.floor(((car.index - base) * road.spacing) / 25);
  if (slot <= session.gapSlot || slot >= session.gapTimes.length || car.index <= prev) return;
  session.gapSlot = slot;
  const crossing = base + (slot * 25) / road.spacing;
  session.paceGap =
    elapsed - (dt * (car.index - crossing)) / (car.index - prev) - session.gapTimes[slot];
}
