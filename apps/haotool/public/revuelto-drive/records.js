import { result, traceCap } from './race.js';
import { packGhost, unpackGhost, validTrack } from './ghost.js';

const BOOK = 'rd26.finish.v1';
const keyFor = ({ car, route, wet }) => [route.id, car.id, Number(wet)].join('.');
function validRow(row) {
  return (
    Array.isArray(row) &&
    row.length === 4 &&
    row.every((value) => Number.isFinite(value) && value > 0)
  );
}

// 儲存空間不可用時，以當頁記憶體繼續比賽。寫入前重讀，保留其他分頁新增的成績。
export function createRecords(storage) {
  const scores = new Map();
  const ghosts = new Map();
  function readBook() {
    try {
      const book = JSON.parse(storage.getItem(BOOK) ?? '{}');
      if (book && typeof book === 'object' && !Array.isArray(book)) return book;
    } catch {}
    return null;
  }
  function adopt(key, row) {
    const previous = scores.get(key);
    if (validRow(row) && (!previous || row[3] < previous[3])) {
      scores.set(key, row);
      ghosts.delete(key);
    }
    return scores.get(key);
  }
  function best(config) {
    const key = keyFor(config);
    return adopt(key, readBook()?.[key]);
  }
  function loadGhost(config) {
    const key = keyFor(config);
    const score = best(config)?.[3];
    if (!score) return null;
    if (ghosts.has(key)) return ghosts.get(key);
    const { route, car } = config;
    for (const version of [2, 1]) {
      try {
        const raw = storage.getItem('rd26.ghost' + version + '.' + key);
        const track = unpackGhost(
          raw,
          score,
          traceCap(route),
          (p) => validTrack(p, route, car),
          version,
        );
        if (track) {
          ghosts.set(key, track);
          return track;
        }
      } catch {}
    }
    return null;
  }
  function save(config, race) {
    if (!race.done || race.sectors.length !== 3) return '';
    const key = keyFor(config),
      book = readBook(),
      previous = adopt(key, book?.[key]);
    const score = result(race);
    race.record = !previous || score < previous[3];
    const valid = validTrack(race.trace, config.route, config.car);
    if (!race.record && (score !== previous[3] || !valid || loadGhost(config))) return '';
    adopt(key, [...race.sectors, score]);
    if (valid) ghosts.set(key, race.trace);
    const temporary = '本次成績僅保留在此頁';
    if (!book || (book[key] !== undefined && !validRow(book[key]))) return temporary;
    try {
      book[key] = scores.get(key);
      storage.setItem(BOOK, JSON.stringify(book));
    } catch {
      return temporary;
    }
    if (!valid) return '已儲存成績，超出影車記錄範圍';
    try {
      storage.setItem('rd26.ghost2.' + key, packGhost(score, race.trace));
      return '';
    } catch {
      return '成績已儲存，影車僅保留在此頁';
    }
  }
  return { best, loadGhost, save };
}
