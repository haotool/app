// Station labels are references to the southbound freeway. Only the game
// course has a 350 m split. No real road timing or network requests.
export const tollStations = new Map([
  [120, '46.7K'],
  [260, '53.2K'],
]);
const [entry, exit] = tollStations.keys();
export class FlyingSplit {
  constructor(best) {
    this.best = best;
    this.lap = 0;
  }
  update(session, prev, dt, saveBest) {
    const { car, lap, road, elapsed, valid } = session;
    if (this.lap !== lap) {
      this.lap = lap;
      this.phase = 0;
    }
    if (!valid || this.phase === 2) return;
    const base = (lap - 1) * road.n;
    const gate = base + (this.phase ? exit : entry);
    if (prev >= gate || car.index < gate || car.v <= 0) return;
    const tm = elapsed - (dt * (car.index - gate)) / (car.index - prev);
    if (!this.phase) {
      this.start = tm;
      this.hits = car.hits;
      this.phase = 1;
      return 'flying';
    }
    this.phase = 2;
    if (this.hits !== car.hits) return 'scrape';
    this.last = tm - this.start;
    this.delta = this.best ? this.last - this.best : null;
    if (!this.best || this.delta < 0) {
      this.best = this.last;
      saveBest(this.best);
      return 'flyingBest';
    }
    return 'flyingTime';
  }
}
