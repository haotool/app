import { clamp } from './math.js';
import { createRoad } from './terrain.js';
import { anticipate, driveAI, lane, traffic } from './traffic.js';
const { abs, exp, min, max, round } = Math;
export const STEP = 1 / 120;
export const result = (race) => race.t + race.hits * 2 - 3 * race.score;
// 每 12 個物理步長記錄一組距離、橫移與偏航。上限依賽程為 6、10 或 30 分鐘。
export const traceCap = (route) =>
  3 * (1 + 600 * (route.len > 10000 ? 30 : route.start != null ? 10 : 6));
const initial = (route) => ({
  s: 0,
  x: 0,
  t: 0,
  sectors: [],
  trace: [0, 0, 0],
  frame: 0,
  v: 0,
  u: 0,
  steer: 0,
  drift: 0,
  hits: 0,
  wait: 0,
  passed: 0,
  score: 0,
  flash: '',
  until: 0,
  top: 0,
  zero: 0,
  two: 0,
  done: false,
  cars: route.traffic ? traffic() : [],
  pulse: 0,
  honk: 0,
  changeCount: 0,
  request: 0,
  hold: 0,
  assist: 0,
  aiTime: 0,
  guide: 0,
  target: 0,
  pass: 0,
});

// z 與 t 分別為零百及零至兩百加速秒數。超過兩百後，接近極速時動力漸降。
function acceleration(car, kmh) {
  if (kmh < 100) return 100 / car.z;
  const midrange = 100 / (car.t - car.z);
  if (kmh < 200) return midrange;
  const remaining = max(0, (car.v - kmh) / (car.v - 200));
  return midrange * Math.pow(remaining, 0.77);
}
function updateSpeed(race, input, dt, car, route, wet, auto, road) {
  const { roadX, grade, planMountain } = road;
  const grip = wet ? 0.74 : 1,
    gas = input.gas || auto;

  const v = race.v * 3.6;
  const drive = acceleration(car, v) / 3.6;
  let accel = -(1.2 + 0.00042 * race.v * race.v);
  if (input.brake) accel = -13.6 * grip;
  else if (gas) accel = drive * (wet ? 0.84 : 1);
  const old = race.v;
  if (route.traffic) anticipate(race, input, dt, auto);
  race.v = clamp(
    race.v +
      dt *
        (min(
          accel - (route.start != null && race.v > 1 && !input.brake ? 9.81 * grade(race.s) : 0),
          auto && race.lift ? -race.lift : Infinity,
        ) -
          race.drift * (gas ? 1.15 : 4.7)),
    0,
    car.v / 3.6,
  );
  if (route.cornerAssist) {
    if (race.t >= (race.planTime || 0)) {
      let turn = 0;
      if (route.start == null)
        for (let k = 0; k <= 6; k++) turn = max(turn, abs(roadX(race.s + race.v * k * 0.33, 2)));
      race.limit =
        route.start != null ? planMountain(race) : Math.sqrt((wet ? 13 : 18) / max(0.0002, turn));
      race.planTime = race.t + 0.07;
    }
    if (auto && race.v > race.limit && !input.gas && !input.brake)
      race.v = max(race.limit, old - 9 * dt);
  }
  race.brakeUntil =
    input.brake ||
    (auto &&
      race.v < old - 2.2 * dt &&
      (race.lift || (!input.gas && race.limit && old > race.limit)))
      ? race.t + 0.12
      : race.brakeUntil;
  if (!race.zero && race.v >= 100 / 3.6) race.zero = race.t;
  if (!race.two && race.v >= 200 / 3.6) race.two = race.t;
  race.top = max(race.top, race.v * 3.6);

  return old;
}
function steer(race, input, dt, car, route, wet, roadX) {
  const grip = wet ? 0.74 : 1;
  const curve = roadX(race.s + 9, 2),
    side = clamp(curve * race.v * race.v, -24, 24),
    turn = car.turn * (1 - 0.3 * min(1, race.v / 97));
  if (abs(input.dir) > 0.08 || (race.hold > 0 && race.assist === 0))
    race.target = route.traffic ? lane(clamp(round((race.x + race.u * 0.1) / 3.6), -1, 1)) : 0;
  race.hold = abs(input.dir) > 0.08 ? 0.2 : max(0, race.hold - dt);
  const self =
    (race.target - race.x) *
    (route.traffic ? (race.assist ? 13 : 9) : 4.7) *
    (1 - 0.93 * abs(race.steer));
  const driveSide =
    race.steer * (34 * turn + 7 * race.drift * car.loose) + self - side * (wet ? 0.148 : 0.099);
  race.u +=
    dt * (driveSide * min(1, race.v / 8) - race.u * (5.7 - 2.45 * race.drift * car.loose) * grip);
  race.x += dt * race.u;
  race.wait = max(0, race.wait - dt);
  if (abs(race.x) > route.wall) {
    const sign = Math.sign(race.x);
    race.x = sign * (route.wall - 0.035);
    race.u = -sign * 3.6;
    race.steer = 0;
    if (!race.wait) {
      race.wait = 1.1;
      race.hits++;
      race.v *= 0.78;
      race.flash = '護欄 +2 秒';
      race.until = race.t + 1;
    }
  }
}
function checkGate(race, route, splits) {
  const g = route.gates[race.passed];
  if (g && race.s >= g[0]) {
    const ok = abs(race.x - g[1]) < 1.65;
    if (ok) race.score++;
    race.flash = g[2] + (ok ? ' −3 秒' : ' 未命中');
    race.until = race.t + 1.75;
    const ref = splits?.[race.passed],
      time = result(race);
    race.sectors.push(time);
    if (ref != null) race.flash += ' ' + (time > ref ? '+' : '') + (time - ref).toFixed(2) + 's';
    race.passed++;
  }
}
// JSON 和差分編碼都將負零寫成零。取樣時先統一，記憶體與兩種存檔才能逐值相同。
function traceInteger(value) {
  const integer = round(value);
  return Object.is(integer, -0) ? 0 : integer;
}

function capture(race, route, car) {
  if (++race.frame % 12 === 0 && race.trace.length < traceCap(route)) {
    // 碰撞解算可能將車輛短暫推回。僅限制影車取樣里程，不改變實際速度與計時。
    const distance = max(race.trace[race.trace.length - 3], traceInteger(race.s * 10));
    race.trace.push(
      distance,
      traceInteger(race.x * 100),
      traceInteger(-race.steer * (0.075 + car.loose * race.drift * 0.275) * 100),
    );
  }
  if (race.done && race.frame % 12 !== 0 && race.trace.length < traceCap(route))
    race.trace.push(route.len * 10, traceInteger(race.x * 100), 0);
}
export function createRace(car, route, wet, splits) {
  const road = createRoad(route, wet);
  const race = initial(route);
  function step(input, auto = true) {
    if (race.done) return;
    const dt = STEP;
    const slide = !!input.slide && race.v > 8;
    race.t += dt;
    race.steer +=
      (input.dir - race.steer) *
      (1 - exp(-dt * (abs(input.dir) > 0.07 ? car.steeringRate : car.centeringRate)));
    race.drift += (Number(slide) - race.drift) * (1 - exp(-dt * (slide ? 6 : 8)));

    const old = updateSpeed(race, input, dt, car, route, wet, auto, road);
    steer(race, input, dt, car, route, wet, road.roadX);
    race.s = min(route.len, race.s + (dt * (old + race.v)) / 2);
    if (route.traffic) driveAI(race, dt);
    for (const p of ['pulse', 'honk', 'request']) race[p] = max(0, race[p] - dt);

    checkGate(race, route, splits);
    race.done = race.s >= route.len;
    capture(race, route, car);
  }
  return { state: race, step, road };
}
