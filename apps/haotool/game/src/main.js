/* global URLSearchParams, addEventListener, clearTimeout, console, document, history, innerWidth, location, matchMedia, navigator, performance, requestAnimationFrame, setTimeout */
import { poster, showroom, syncPreview, nextVehicle } from './showroom.js';
import { study, attachStudy } from './study49.js';
import { CruisePedal, PedalTap } from './cruisePedal.js';
import { railNotice } from './railRun.js';
import { displayPose } from './framePose.js';
import { bankMessage } from './drift.js';
import { syncLights, setSignal, lampNames } from './lighting.js';
import { rdLogo } from './brand.js';
import { LaunchControl } from './launch.js';
import { guideText } from './guide.js';
import { followDisplay } from './display.js';
import { gateNotice, goals } from './stars.js';
import { groupOf, routePicker, modePicker } from './selection.js';
import { scoreArchive } from './mountainMenu.js';
import { timedStage, challenge } from './stage.js';
import { installGame } from './pwa.js';
import { addIcons, icon as glyph } from './icons.js';
import { vehicleFor, vehicles } from './vehicles.js';
import {
  driveAddress,
  events,
  routeEntry,
  invitation,
  invitationMenu,
  shareRace,
  results,
} from './events.js';
import { courseFor, courseMap, runway, eventCourse, modeAfterTrackChange } from './courses.js';
import { steerTestHTML, demoPad } from './steerTest.js';
import { TouchPads, Stick, Motion, travelIndex, inputNames } from './controls.js';
import { coach, driftWindow } from './handling.js';
import { precipitation } from './weather.js';
import { Graphics, views, presets } from './render.js';
import { Fallback } from './fallback.js';
import { Road, clamp, wrap } from './road.js';
import {
  dt,
  modes,
  emiraModes,
  m2Modes,
  gr86Modes,
  mxModes,
  horseModes,
  supraModes,
  nismoModes,
  gtbModes,
  zrModes,
  turboModes,
  strategies,
} from './sim.js';
import { Session, saved, save, previewRecord } from './session.js';
import { Sound } from './sound.js';
import { $, createHUD, clock } from './hud.js';
const btn = (action, label, on = false) =>
  '<button data-action="' + action + '" class="' + (on ? 'hot' : '') + '">' + label + '</button>';
const row = (...args) => '<div class="row">' + args.join('') + '</div>';
function validIndex(index, max, fallback) {
  return Number.isInteger(index) && index >= 0 && index <= max ? index : fallback;
}
function start() {
  addIcons();
  const params = new URLSearchParams(location.search);
  let { course, mode: event } = routeEntry(
    params,
    saved('track', 'freeway'),
    saved('event', 'practice'),
  );
  const densityLabel = ['關', '稀疏', '熱鬧'];
  const requested = params.get('flow');
  let density = /^[012]$/.test(requested) ? Number(requested) : saved('flow', 0);
  if (![0, 1, 2].includes(density)) density = 0;
  function densityUI() {
    $('density').hidden = event !== 'practice';
    $('density').classList.toggle('enabled', density > 0);
    $('density').innerHTML = glyph('traffic') + '車流 ' + densityLabel[density];
    $('density').setAttribute('aria-label', '隨機車流 ' + densityLabel[density]);
    if (event === 'practice')
      $('eventPick').querySelector('b').textContent = density
        ? '車流・' + densityLabel[density]
        : events.practice[0];
  }
  let hand = saved('hand', 'right'),
    preset = validIndex(saved('preset', 2), 3, 2),
    big = saved('large', false);
  let raised = saved('raised', false),
    split = saved('split', true);
  function arrangement() {
    document.body.dataset.highPad = String(raised);
    document.body.dataset.split = String(split);
    document.body.dataset.hand = hand;
    document.body.dataset.large = String(big);
    $('preset').innerHTML =
      driveModes[event === 'speed' ? 3 : preset].toUpperCase() + glyph('right');
    $('preset').disabled = event === 'speed';
    const toggle = $('shiftToggle');
    toggle.hidden = !sixSpeed;
    toggle.disabled = event === 'speed';
    const manual = manualChoice && !toggle.disabled;
    toggle.textContent = manual ? '6MT 手排' : '輔助換檔';
    toggle.setAttribute('aria-pressed', String(manual));
  }
  function syncAddress() {
    try {
      history.replaceState(
        history.state,
        '',
        driveAddress(location.href, course, event, carType, density),
      );
    } catch {
      /* Storage or browser API unavailable. Continue in memory. */
    }
  }
  const carType = vehicleFor(params.get('car') || saved('car', 'revuelto'));
  const emira = carType.id === 'emira',
    m2 = carType.id === 'm2',
    gr86 = carType.id === 'gr86',
    supra = carType.id === 'supra',
    horse = carType.id === 'horse',
    mx5 = carType.id === 'mx5',
    hasHood = m2 || supra || horse || carType.id === 'nismo',
    sixSpeed = supra || horse || mx5 || gr86 || m2 || emira;
  let manualChoice = sixSpeed && saved(carType.id + '.manual', false);
  const nismo = carType.id === 'nismo',
    gtb = carType.id === 'gtb',
    zr = carType.id === 'zr1',
    sideDoor = carType.id !== 'revuelto',
    driveModes = emira
      ? emiraModes
      : m2
        ? m2Modes
        : gr86
          ? gr86Modes
          : mx5
            ? mxModes
            : horse
              ? horseModes
              : supra
                ? supraModes
                : nismo
                  ? nismoModes
                  : gtb
                    ? gtbModes
                    : zr
                      ? zrModes
                      : sideDoor
                        ? turboModes
                        : modes;
  let contrast = saved('contrast', matchMedia('(prefers-contrast: more)').matches);
  document.body.dataset.contrast = String(contrast);
  document.body.dataset.car = carType.id;
  $('cover').src = poster(carType);
  document.querySelector('#garTitle small').textContent =
    carType.name.toUpperCase() + '  /  STUDIO';
  arrangement();
  $('make').textContent = horse ? 'FORD MUSTANG' : carType.make.toUpperCase();
  document.querySelector('h1').textContent = carType.name.toUpperCase();
  document.querySelector('.sub').innerHTML = carType.spec.join('<em></em>');
  for (const item of document.querySelectorAll('.logo'))
    item.innerHTML = rdLogo + carType.name.toUpperCase();
  document.querySelector('.wordmark i').outerHTML = rdLogo;
  const mobile = matchMedia(
    '(pointer:coarse),(max-width:760px),(max-width:1024px) and (max-height:510px)',
  );
  let canvas = $('view'),
    render;
  const mountainStage = () => (course.pointToPoint ? timedStage(event) : undefined);
  const soft = () => {
    const copy = canvas.cloneNode();
    canvas.replaceWith(copy);
    canvas = copy;
    render = new Fallback(canvas, course.id, carType, mountainStage());
  };
  try {
    if (
      !new URLSearchParams(location.search).has('lite') &&
      canvas.getContext('webgl2', {
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      })
    )
      render = new Graphics(canvas, course.id, carType, mountainStage());
    else soft();
  } catch (e) {
    console.warn('改用相容模式', e);
    soft();
  }
  const rain = precipitation(canvas),
    sound = new Sound();
  let road, hud;
  function setCourse() {
    render.setCourse(course.id, mountainStage());
    road = new Road(render.world);
    hud = createHUD(road, event);
    const { km } = courseMap(timedStage(event) || event === 'drift' ? { id: event } : course);
    document.body.dataset.event = event;
    const [name, , icon] = events[event];
    document.title =
      carType.name +
      ' ｜ ' +
      course.name +
      '・' +
      (event === 'practice' && density ? '車流 ' + densityLabel[density] : name) +
      ' ｜ Revuelto Drive';
    $('eventPick').innerHTML =
      glyph(icon) + '<div><small>賽事模式</small><b>' + name + '</b></div>' + glyph('right');
    arrangement();
    densityUI();
    $('choose').innerHTML =
      glyph('location') +
      '<span><small>選擇賽道</small><b>' +
      course.name +
      ' <em>' +
      km +
      '</em></b></span>' +
      glyph('right');
    $('course').innerHTML = '<i></i>' + course.name + ' <b>' + km + '</b>';
    $('choose').setAttribute('aria-label', '選擇賽道，目前是' + course.name);
  }
  setCourse();
  // An explicit per-car preference, separate from temporary replay/camera cycling.
  const cameraKey = carType.id + '.startCamera';
  let startCamera = saved(cameraKey, 0);
  if (!Number.isInteger(startCamera) || !views[startCamera]) startCamera = 0;
  const game = {
    phase: 'home',
    radar: saved('raceRadar', true),
    cam: 0,
    preset: 0,
    t: 0,
    night: 0,
    high: false,
    others: [],
    head: 0,
  };
  const layers = [...document.querySelectorAll('.hud,section')];
  function lockBackground(open) {
    for (const node of layers) node.inert = open;
  }
  const keys = new Set(),
    touches = new TouchPads(),
    startControl = new LaunchControl();
  let show = '',
    r,
    c,
    seat = false,
    down = 0,
    acc = 0,
    prev = 0,
    drag,
    toastTimer,
    qTime = 0;
  let bench = false,
    testBrake = false;
  let left = 0,
    right = 0,
    cover = 0,
    light = 0,
    weather = saved('weather', false),
    assist = saved('assist', true);
  let quality = saved('quality', innerWidth > 1100 ? '高' : '標準'),
    night = saved('night', 0);
  let ghosts = saved('ghost', true),
    pad = [],
    analog = { turn: 0, brake: 0, gas: 0 },
    stick = 0;
  let redraw = true,
    returnTo = '';
  let steering = saved('steer', 'stick'),
    sensitivity = saved('sense', 1);
  if (!['stick', 'arrows'].includes(steering)) steering = 'stick';
  let guide = saved('coach', mobile.matches),
    auto = saved('auto', false),
    resumeGas = auto && saved('resumeGas', false);
  const throttle = new CruisePedal(),
    quick = new PedalTap();
  touches.linear = !auto && saved('linear', false);
  document.body.dataset.linear = String(touches.linear);
  let tutorial = saved('tutorial', true),
    fromPanel = '',
    driftTap = 0,
    schemeReturn = '';
  const joy = new Stick($('steerZone'));
  const gyro = new Motion(changeScheme, note);
  let demo = null;
  const analogSteering = () => (steering === 'tilt' ? gyro : joy);
  gyro.travel = travelIndex(saved('travel.tilt', 1));
  joy.travel = travelIndex(saved('travel.stick', 1));
  let onboarding = false;
  const pwa = installGame(() => {
    if (show === 'install' || show === 'settings') panel(show);
  }, note);
  function changeScheme(id) {
    if (id !== 'tilt') gyro.stop();
    steering = document.body.dataset.steer = id;
    sensitivity = saved('sense.' + id, saved('sense', 1));
    if (id === 'arrows') sensitivity = Math.min(1, sensitivity);
    if (id !== 'tilt') save('steer', id);
    $('scheme').querySelector('span').textContent = inputNames[id];
    if (show === 'controls' || show === 'tune') panel('controls');
    joy.reset();
  }
  changeScheme(steering);
  sound.enabled = saved('sound', true);
  render.resize(quality);
  function icon() {
    $('sound').innerHTML =
      '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="' +
      (sound.enabled ? 'M16 8q4 4 0 8M19 5q7 7 0 14' : 'M16 9l6 6m0-6-6 6') +
      '"/></svg>';
  }
  icon();
  const held = (k) => keys.has(k) || touches.held(k);
  const pedal = (k, alt, padValue) =>
    Math.max(+(keys.has(k) || keys.has(alt)), touches.pressure(k), padValue);
  function pressPedal(key, level = 1) {
    if (game.phase !== 'run' || show) return;
    if (!r.count && !c.hold && c.ready) quick.press(key, level);
    if (!auto) return;
    if ((key === 'KeyW' || key === 'ArrowUp') && !brake())
      throttle.sample(1, 0, c, resumeGas, performance.now());
    if (key === 'KeyS' || key === 'ArrowDown')
      throttle.sample(0, 1, c, resumeGas, performance.now());
  }
  const brake = () => pedal('KeyS', 'ArrowDown', analog.brake) > 0.2;
  function clear() {
    quick.clear();
    throttle.clear();
    keys.clear();
    touches.clear();
    joy.reset();
    driftTap = 0;
    gyro.turn = 0;
    drag = null;
    game.head = 0;
    down = qTime = stick = 0;
    startControl.reset();
    analog = { turn: 0, brake: 0, gas: 0 };
    if (c) c.launch = false;
  }
  function flyingHint() {
    note('ETC 雙門挑戰 · 350 m 不撞欄', 2600);
  }
  function note(t, duration = 1800) {
    $('toast').textContent = t;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ($('toast').hidden = true), duration);
  }
  function resetCamera() {
    render.look = render.incline = 0;
    render.zoom = 1;
    render.heading = c.a;
  }
  function phase(p) {
    redraw = true;
    game.pose = null;
    game.phase = p;
    document.body.dataset.phase = p;
    for (const id of ['home', 'garage', 'photo']) $(id).hidden = p !== id;
    $('panel').hidden = true;
    lockBackground(false);
    show = '';
    $('toast').hidden = true;
    clear();
    resetCamera();
    document.activeElement?.blur();
    $('pause').title = p === 'replay' ? '離開重播' : '暫停 Esc';
  }
  function fresh(p) {
    const race = p === 'run' && event === 'race';
    acc = 0;
    throttle.clear();
    r = new Session(
      road,
      course.pointToPoint ||
        (p === 'run' && (timedStage(event) || event === 'traffic' || event === 'drift'))
        ? event
        : race,
      weather,
      course,
      carType,
      p === 'run' && event === 'practice' ? density : 0,
    );
    c = r.car;
    c.assist = assist;
    if (!r.sprint) c.setMode(preset);
    if (sixSpeed && p === 'run' && !r.sprint) c.manual = manualChoice;
    game.traffic = [];
    game.auto = false;
    document.body.dataset.cruise = String(!!r.cruise);
    game.pose = null;
    game.others = r.others;
    game.night = r.summit ? 0.94 : night;
    if (r.summit) c.wipers = 2;
    game.cam = p === 'run' ? startCamera : 0;
    game.high = false;
    bench = testBrake = false;
    left = right = cover = light = 0;
    seat = false;
    syncLights(c, light, false, game.night, course.id);
    phase(p);
    if (p === 'garage') {
      c.g = -2;
      c.ready = false;
      c.rpm = 0;
      choose(0);
    }
    if (p === 'home') {
      c.ready = false;
      rain(c, game);
    }
    if (p === 'run') {
      seat = true;
      slow = 0;
      frameAverage = 1 / 60;
      hud(c, game, r);
      if (mobile.matches && tutorial && event === 'practice' && !r.cruise) {
        panel('tips');
        redraw = true;
      } else if (r.driftRun)
        note(
          r.targetLine
            ? '追分 ' + r.best + ' 分 · 每 25 m 比對分差'
            : guide && mobile.matches
              ? '甩尾鍵亮起時輕點 · 50 分銅牌'
              : '入彎輕點甩尾 · 出彎補油  50 分銅牌',
          2900,
        );
      else if (r.flying) flyingHint();
      else if (r.rail) note('三站倒數  前兩段不撞欄各加 3 秒', 2600);
      else if (r.wind) note('橋上向左吹  最大偏移控制在 1.5 m 內', 2800);
      else if (r.stars) note('每公里摘一星  ' + goals(c.wet).join(' / ') + ' 秒', 2300);
      else if (r.pointToPoint) note('過綠門 −3 秒 · 擦撞 +2 秒 · 挑戰成績另計', 3300);
      else if (r.stage) {
        const { next, goal } = challenge(r.best, c.wet, r.summit);
        note((r.summit ? '武嶺雨夜 · 3 KM  ' : '3 KM  ') + next + '目標 ' + clock(goal), 2200);
      } else if (r.sprint) note('按住油門起跑 · 5 公里測速', 2400);
      else if (r.cruise)
        note(r.traffic.twoWay ? '靠右行駛 · 留意對向來車' : '隨機車流 · 自行轉向換道', 2300);
      else if (r.traffic) note('無碰撞超車＋1  ・  兩圈挑戰', 2400);
    }
  }
  function choose(i) {
    game.preset = i;
    resetCamera();
    if (i === 3) left = right = 1;
    if (hasHood && i === 9) left = right = 0;
    if (i === 6 && !sideDoor) cover = 1;
    const labels = sideDoor
      ? [
          '俯視',
          '車尾',
          '正面',
          '車門',
          '座艙',
          nismo ? '三連錶' : zr || sixSpeed ? '中控' : '副駕',
          '方向盤',
          sixSpeed ? '排檔桿' : gtb || nismo ? '換檔座' : '儀表',
          m2
            ? '四出排氣'
            : mx5 || gr86 || emira
              ? '尾燈'
              : horse
                ? '尾翼'
                : supra || nismo
                  ? '鴨尾'
                  : gtb
                    ? '引擎'
                    : '尾翼',
        ]
      : presets.map((a) => a[0]);
    if (hasHood) labels.push('引擎艙');
    $('garLabel').textContent = String(i + 1).padStart(2, '0') + '  ' + labels[i];
    $('garTip').textContent =
      render instanceof Graphics ? '拖曳環看 · 點下方切換視角' : '相容模式 · 選擇下方鏡位';
    $('presets').innerHTML = labels.map((name, j) => btn('view' + j, name, j === i)).join('');
    $('presets').children[i].scrollIntoView({ block: 'nearest', inline: 'nearest' });
    garageButtons();
  }
  function hoodOpen() {
    return hasHood && game.phase === 'garage' && game.preset === 9;
  }
  function garageButtons() {
    $('garageActions').classList.toggle('bench', bench);
    if (bench) {
      $('garageActions').innerHTML =
        btn('bench', '完成', true) +
        btn('light', lampNames[light], light !== 0) +
        btn('high', '遠燈', game.high) +
        btn('testBrake', '煞車', testBrake) +
        btn('testReverse', '倒車', c.reverse) +
        btn('signalL', '左轉', c.signal === -1) +
        btn('hazard', '雙閃', c.signal === 2) +
        btn('signalR', '右轉', c.signal === 1);
      return;
    }
    $('garageActions').innerHTML =
      btn('drive', '立即試駕', true) +
      btn('bench', '測試燈光') +
      (hasHood ? btn(hoodOpen() ? 'view2' : 'view9', hoodOpen() ? '闔引擎蓋' : '開引擎蓋') : '') +
      btn('left', left ? '關左門' : '開左門') +
      btn('right', right ? '關右門' : '開右門') +
      btn('seat', seat ? '離座' : '入座') +
      (sideDoor ? '' : btn('cover', cover ? '闔蓋' : '掀蓋')) +
      btn('power', c.ready ? '關機' : '啟動') +
      (c.ready ? btn('into', '入檔出發', true) : '');
  }
  let menuOrigin = null;
  let preview,
    modeTab,
    lookCar = carType;
  const currentCircuit = () =>
    course === runway || course.pointToPoint
      ? eventCourse('practice', saved('circuit', 'freeway'))
      : course;
  function bestTime(id, mode = id) {
    const pb = previewRecord(eventCourse(mode, id), carType, mode, density, weather);
    return pb ? clock(pb) : '';
  }
  function panel(p) {
    demo = null;
    if (p !== 'install') onboarding = false;
    redraw = true;
    if (!p) {
      $('panel').hidden = true;
      lockBackground(false);
      show = '';
      clear();
      document.activeElement?.blur();
      if (game.phase === 'home') menuOrigin?.focus({ preventScroll: true });
      menuOrigin = null;
      return;
    }
    const same = p === show,
      pos = same ? $('content').scrollTop : 0;
    const focusAction = same ? document.activeElement?.dataset?.action : null;
    if (p !== show) {
      if (p === 'courses') preview = course === runway ? currentCircuit() : course;
      if (p === 'cars' && show !== 'study') lookCar = carType;
      if (p === 'events') modeTab = groupOf(event);
      if (p === 'controls' && show !== 'tune') schemeReturn = show;
      if (p === 'credits') returnTo = show;
      if (p === 'install') fromPanel = show;
    }
    show = p;
    clear();
    if ($('panel').hidden) $('panel').hidden = false;
    lockBackground(true);
    $('toast').hidden = true;
    const modeButtons = driveModes.map((m, i) => btn('mode' + i, m, c.modeIndex === i));
    const k =
      '<h3>行車模式</h3>' +
      row(...modeButtons) +
      '<h3>車輛設定</h3>' +
      row(
        zr || sixSpeed || nismo || gtb || c.turbo ? '' : btn('energy', c.energy),
        btn('assist', assist ? '穩定輔助 開' : '穩定輔助 關'),
        btn('manual', c.manual ? '手排' : sixSpeed ? '輔助換檔' : '自排'),
        btn('damper', c.damp ? '硬阻尼' : '標準阻尼'),
        ...((event === 'practice' || event === 'drift' || r.pointToPoint) && !r.cruise
          ? [btn('ghost', ghosts ? '幽靈車 開' : '幽靈車 關')]
          : []),
      );
    const viewPicker =
      '<h3>' +
      carType.name +
      ' 起跑視角</h3><div class="viewPicker">' +
      views.map((label, i) => btn('startCam-' + i, label, i === startCamera)).join('') +
      '</div>';
    const settings =
      '<h3>環境與效能</h3>' +
      row(
        ...(event === 'summit'
          ? ['<b>武嶺雨夜 · 固定濕地</b>']
          : [btn('night', night ? '暮色' : '日間'), btn('wet', weather ? '濕地' : '乾地')]),
        btn('quality', '畫質 ' + (render.quality || quality)),
        btn('contrast', '高對比 ' + (contrast ? '開' : '關'), contrast),
        btn('sound', sound.enabled ? '音效 開' : '音效 關'),
        ...(event === 'race'
          ? [btn('radar', '近車雷達 ' + (game.radar ? '開' : '關'), game.radar)]
          : []),
      );
    const best = r.rail
      ? r.perfectBest
        ? '  全準點最佳 ' + clock(r.perfectBest)
        : '  準時過三站'
      : r.race && r.cleanBest
        ? '  零碰撞全程 ' + clock(r.cleanBest)
        : r.best
          ? (r.race || r.traffic ? '  單圈最佳 ' : '  最佳 ') +
            (r.driftRun ? r.best + ' 分' : r.sprint ? r.best.toFixed(1) + ' km/h' : clock(r.best))
          : '';
    const replay = r.frames.length > 2 ? btn('replay', glyph('replay') + '重播') : '';
    const inputRow = row(
      ...Object.entries(inputNames).map(([id, name]) =>
        btn(
          'input-' + id,
          id === 'tilt' && steering === 'tilt' ? '重新校正' : name,
          steering === id,
        ),
      ),
    );
    const goBack = btn('back', '完成', true);
    const screens = {
      study: p === 'study' ? study() : '',
      cars: p === 'cars' ? showroom(carType, lookCar) : '',
      events:
        p === 'events'
          ? modePicker({
              tab: modeTab,
              selected: event,
              circuit: currentCircuit(),
              best: bestTime,
              flow: densityLabel,
              density,
            })
          : '',
      courses:
        p === 'courses'
          ? routePicker(preview, event, bestTime, density, densityLabel) + scoreArchive(clock)
          : '',
      tune:
        p === 'tune'
          ? steerTestHTML(steering === 'tilt', analogSteering().travel, sensitivity, btn, row)
          : '',
      controls:
        '<h2>操控設定</h2><div class="controlGrid"><div><h3>轉向方式</h3>' +
        inputRow +
        '<h3>' +
        (steering === 'arrows' ? '轉向幅度' : '靈敏度') +
        '</h3>' +
        row(
          ...(steering === 'arrows' ? [0.76, 1] : [0.76, 1, 1.34]).map((v, i) =>
            btn(
              'sense' + i,
              ['細膩', '標準', '靈敏'][i],
              sensitivity === v || (steering === 'arrows' && v === 1 && sensitivity > 1),
            ),
          ),
          ...(steering === 'arrows' ? [] : [btn('trySteering', '試轉')]),
        ) +
        '<h3>駕駛輔助' +
        (steering === 'tilt' ? '<span class="level42"><i id="response42"></i></span>' : '') +
        '</h3>' +
        row(
          btn('coach', '彎道輔助 ' + (guide ? '開' : '關'), guide),
          ...(steering === 'tilt' ? [btn('split', split ? '分側煞車' : '同側煞車', split)] : []),
        ) +
        '</div><div><h3>油門與煞車</h3>' +
        row(
          btn('pad-full', '按住', !auto && !touches.linear),
          btn('pad-linear', '滑動', touches.linear),
          btn('pad-auto', '自動油門', auto && !resumeGas),
          btn('pad-resume', '續油', resumeGas),
        ) +
        '<h3>按鍵位置</h3>' +
        row(
          btn('hand', hand === 'right' ? '右油門' : '左油門'),
          btn('large', big ? '加大' : '標準', big),
          btn('raise', raised ? '偏高' : '偏低', raised),
        ) +
        '<p>' +
        (touches.linear
          ? '上滑加深、下滑減輕，放手鬆開。'
          : resumeGas
            ? '點油門起步。輕煞後續油，長煞 0.65 秒取消。'
            : auto
              ? '點油門持續加速，踩煞車解除。'
              : '按住踩到底，放手鬆開。') +
        '</p>' +
        row(goBack) +
        '</div></div>',
      install: pwa.help,
      invitation: p === 'invitation' ? invitationMenu(course, event, carType, density) : '',
      tips:
        '<h2>駕駛提示</h2><div class="lessons"><p><b>01  轉向</b>' +
        (steering === 'tilt'
          ? '左右傾斜手機，按校正可重設中心。'
          : steering === 'stick'
            ? '按住搖桿再左右滑，放手回正。'
            : '輕點方向鍵轉向。') +
        '</p><p><b>02  入彎</b>彎前踩煞車，出彎補油。</p><p><b>03  甩尾</b>超過 35 km/h，轉向並點甩尾，再補油。</p></div>' +
        row(btn('go', '開始駕駛', true), btn('controls', '操控設定'), btn('home', '返回')),
      credits:
        '<h2>路線與製作資料</h2><p>道路｜內政部國土測繪中心、交通部高速公路局（政府資料開放授權條款第 1 版）<br>地形｜Mapzen、USGS、NOAA（SRTM／GMTED2010／ETOPO1）</p><p>花東海岸、東北角、北宜與西濱參考交通小幫手里程點及公路局資料。台 18 線以阿里山公路沿線景觀為參考。路網取樣、地形簡化、縮短里程，並為競速加入閉環接道。沿線建物、招牌和植被為遊戲美術。請勿用於實際導航。</p><p>台 21 線｜內政部國土測繪中心<a href="https://data.gov.tw/dataset/73232" target="_blank" rel="noopener">國道及省道道路中線</a>（政府資料開放授權條款第 1 版）。天冷至長流以中線資料取樣，坡度與街景為遊戲模擬。路況攝影機僅供場景辨識，長福國小附近的腳架參考歷史移動測速公告。此區間未依<a href="https://data.gov.tw/dataset/7320" target="_blank" rel="noopener">警政署固定測速資料</a>設置固定式測速桿，遊戲不提供即時執法資訊。</p><p>非原廠授權模擬器。車輛依照片建模，動力與操控參數包含估算值。</p>' +
        row(goBack),
      help:
        guideText(supra || mx5 || gr86 || m2 || emira) +
        row(btn('back', '返回', true), btn('controls', '操控設定'), btn('credits', '路線資料')),
      vehicle:
        '<h2>車輛與環境</h2>' +
        k +
        row(
          zr || sixSpeed || nismo ? '' : btn('aero', '尾翼 ' + ['低', '自動', '高'][c.aero]),
          btn('light', lampNames[light], light !== 0),
          btn('high', game.high ? '遠燈 開' : '遠燈 關', game.high),
          btn('wipers', ['雨刷關', '間歇雨刷', '連續雨刷'][c.wipers]),
        ) +
        '<h3>方向燈</h3>' +
        row(
          btn('signalL', '← 左轉', c.signal === -1),
          btn('hazard', '警示雙閃', c.signal === 2),
          btn('signalR', '右轉 →', c.signal === 1),
        ) +
        settings +
        viewPicker +
        row(goBack),
      pause:
        '<h2 class="pauseTitle">已暫停<time>' +
        clock(r.total) +
        '</time></h2><p>' +
        course.name +
        '  ' +
        (r.cruise ? '車流・' + densityLabel[density] : events[event][0]) +
        best +
        (r.flying?.best ? '  雙門最佳 ' + r.flying.best.toFixed(3) + ' 秒' : '') +
        (r.pointToPoint
          ? ` · 綠門 ${r.targets.filter(Boolean).length}/${r.stage.targets.length} · 撞欄 ${c.hits} 次${r.valid ? '' : ' · 本次不列入紀錄'}`
          : ' · 甩尾 ' + Math.floor(r.driftRun?.score ?? c.driftScore) + ' 分') +
        '</p><div class="pauseMenu">' +
        btn('resume', glyph('go') + '繼續駕駛', true) +
        btn('reset', glyph('reset') + '回正') +
        btn('restart', glyph('restart') + '重新開始') +
        btn('controls', glyph('wheel') + '操控設定') +
        btn('vehicle', glyph('tune') + '車輛與環境') +
        btn('help', glyph('help') + '操作說明') +
        btn('photo', glyph('camera') + '拍照') +
        (replay || btn('garage', glyph('garage') + '車庫')) +
        btn('home', glyph('home') + '主選單') +
        '</div>',
      settings:
        '<h2>設定</h2>' +
        '<div class="settingsDesk"><div>' +
        row(
          btn('controls', glyph('wheel') + '操控設定'),
          btn('credits', '路線資料'),
          btn('wideHelp', pwa.pinned ? '橫向遊玩' : '安裝指南'),
        ) +
        settings +
        '<p>' +
        pwa.summary +
        '</p></div><div>' +
        viewPicker +
        '<div class="applyRow"><small>' +
        (render instanceof Graphics ? 'WebGL 2 · 即時 3D' : '相容模式') +
        '</small>' +
        btn('back', '完成', true) +
        '</div></div></div>',
      restart:
        '<h2>重新開始本場？</h2><p>將清除本場進度和重播，保留個人最佳紀錄。</p>' +
        row(btn('again', '重新開始', true), btn('back', '取消')),
      finish:
        results(r, clock) +
        row(
          btn('again', '再比一場', true),
          replay,
          btn('share', '分享賽道'),
          btn('home', '主選單'),
        ),
    };
    $('content').innerHTML =
      screens[p] +
      (p === 'pause'
        ? '<p id="metrics">' +
          (render instanceof Graphics ? 'WebGL 2' : '相容模式') +
          '  ' +
          canvas.width +
          ' × ' +
          canvas.height +
          '  ' +
          Math.round(1 / frameAverage) +
          ' FPS  ' +
          (c.iceOnly ? c.mode : c.energy) +
          '</p>'
        : '');
    if (sideDoor && p === 'help')
      $('content').innerHTML = $('content')
        .innerHTML.replaceAll('Corsa', driveModes[3])
        .replace(' → I 掀蓋', '');
    if ((gtb || c.turbo) && p === 'help')
      $('content').innerHTML = $('content')
        .innerHTML.replace('T 能源策略', 'T 查看混動模式')
        .replaceAll(' + Performance', '');
    if ((zr || sixSpeed || nismo) && p === 'help')
      $('content').innerHTML = $('content')
        .innerHTML.replace('T 能源策略', '後輪驅動')
        .replace('G 尾翼', '固定尾翼')
        .replaceAll(' + Performance', '');
    $('panel').dataset.screen = show;
    if (p === 'study') attachStudy($('content'));
    if (p === 'tune' && steering === 'stick') demo = demoPad($('testPad'), joy.travel);
    if (p === 'controls' || p === 'tune') {
      for (const b of $('content').querySelectorAll(
        'button:not([data-action=back],[data-action=trySteering],[data-action=defaultTravel],[data-action=center])',
      ))
        b.setAttribute(
          'aria-pressed',
          String(b.classList.contains('hot') || (b.dataset.action === 'hand' && hand === 'left')),
        );
    }
    for (const el of $('content').querySelectorAll('.viewPicker button,[data-action="contrast"]'))
      el.setAttribute('aria-pressed', String(el.classList.contains('hot')));
    const title = $('content').querySelector('h2');
    document.querySelector('.card .top h2')?.remove();
    if (title) {
      title.id = 'menuTitle';
      $('close').before(title);
      $('panel').setAttribute('aria-labelledby', 'menuTitle');
    }
    $('close').setAttribute(
      'aria-label',
      p === 'finish' || p === 'tips' ? '回主選單' : p === 'restart' ? '取消重新開始' : '關閉選單',
    );
    $('content').scrollTop = pos;
    if (p === 'cars')
      $('content')
        .querySelector('.models [aria-pressed=true]')
        .scrollIntoView({ block: 'nearest', inline: 'center' });
    if (!same) $('close').focus({ preventScroll: true });
    else if (focusAction)
      $('panel')
        .querySelector('[data-action="' + focusAction + '"]')
        ?.focus({ preventScroll: true });
  }
  function action(a, touch = false) {
    redraw = true;
    const p = game.phase,
      ready = c.speed < 0.6 && (brake() || touch);
    if (/^startCam-[0-5]$/.test(a)) {
      startCamera = Number(a.at(-1));
      save(cameraKey, startCamera);
      if (p === 'run') {
        game.cam = startCamera;
        resetCamera();
      }
      panel(show);
      return;
    }
    if (a.startsWith('preview-')) {
      preview = courseFor(a.slice(8));
      panel('courses');
      // On short screens keep the primary action and the keyboard focus together.
      const apply = $('content').querySelector('.routeFocus button');
      if ($('content').scrollTop > 0) {
        $('content').scrollTop = 0;
        apply.focus({ preventScroll: true });
      }
      return;
    }
    if (a.startsWith('tab-')) {
      modeTab = a.slice(4);
      return panel('events');
    }
    if (a.startsWith('os-')) return pwa.select(a.slice(3));
    if (a.startsWith('flow-')) {
      density = Number(a.at(-1));
      save('flow', density);
      return action('event-practice');
    }
    if (a.startsWith('inspect-') || a === 'shuffleCar' || a === 'nextCar' || a === 'previousCar') {
      if (a.startsWith('inspect-')) lookCar = vehicleFor(a.slice(8));
      else {
        const shift =
          a === 'shuffleCar'
            ? 1 + Math.floor(Math.random() * (vehicles.length - 1))
            : a === 'nextCar'
              ? 1
              : -1;
        lookCar = nextVehicle(lookCar, shift);
      }
      syncPreview($('content'), carType, lookCar);
      return;
    }
    if (a.startsWith('car-')) {
      const item = vehicleFor(a.slice(4));
      if (item === carType) return panel('');
      save('car', item.id);
      location.assign(driveAddress(location.href, course, event, item, density));
      return;
    }
    if (a.startsWith('track-') || a.startsWith('event-')) {
      if (!course.pointToPoint && course !== runway) save('circuit', course.id);
      if (a.startsWith('track-')) {
        course = courseFor(a.slice(6));
        event = modeAfterTrackChange(event, course.id);
      } else {
        event = a.slice(6);
        course = eventCourse(event, currentCircuit().id);
      }
      if (course !== runway) save('track', course.id);
      save('event', event);
      syncAddress();
      setCourse();
      fresh('home');
      return;
    }
    if (a.startsWith('input-')) {
      const id = a.slice(6);
      if (id === 'tilt') {
        if (gyro.enabled) return action('center');
        if (!gyro.pending) gyro.start();
      } else changeScheme(id);
      return;
    }
    if (a.startsWith('pad-')) {
      resumeGas = a === 'pad-resume';
      save('resumeGas', resumeGas);
      auto = resumeGas || a === 'pad-auto';
      touches.linear = a === 'pad-linear';
      document.body.dataset.linear = String(touches.linear);
      save('linear', touches.linear);
      save('auto', auto);
      return panel('controls');
    }
    if (a === 'trySteering') return panel('tune');
    if (show === 'tune' && (a === 'defaultTravel' || /^travel[012]$/.test(a))) {
      const device = analogSteering();
      device.travel = a === 'defaultTravel' ? 1 : travelIndex(+a.at(-1));
      save('travel.' + steering, device.travel);
      if (a === 'defaultTravel') {
        sensitivity = 1;
        save('sense.' + steering, sensitivity);
      }
      return panel('tune');
    }
    if (a.startsWith('sense')) {
      sensitivity = [0.76, 1, 1.34][+a.at(-1)];
      save('sense.' + steering, sensitivity);
      return panel(show);
    }
    if (a.startsWith('view')) return choose(+a.slice(4));
    if (a.startsWith('mode')) {
      c.setMode(+a.slice(4));
      if (show) panel(show);
      return note(c.mode + ' · ' + (c.iceOnly ? 'RWD' : c.energy), 1050);
    }
    switch (a) {
      case 'density':
        density = (density + 1) % 3;
        save('flow', density);
        densityUI();
        syncAddress();
        document.title =
          carType.name +
          ' ｜ ' +
          course.name +
          '・' +
          (density ? '車流 ' + densityLabel[density] : '自由計時') +
          ' ｜ Revuelto Drive';
        return note(density ? '隨機車流 · 一圈獨立計時' : '車流已關閉 · 自由計時', 1250);
      case 'hand':
        hand = hand === 'right' ? 'left' : 'right';
        save('hand', hand);
        arrangement();
        break;
      case 'large':
        big = !big;
        save('large', big);
        arrangement();
        break;
      case 'preset':
        preset = (preset + 1) % 4;
        save('preset', preset);
        arrangement();
        return note('駕駛模式 · ' + driveModes[preset], 1100);
      case 'invitation':
        return panel(a);
      case 'shareHome':
      case 'share':
        if (show === 'invitation') panel('');
        return shareRace(course, event, note, carType, density, a === 'shareHome');
      case 'study':
      case 'cars':
      case 'vehicle':
      case 'events':
      case 'courses':
      case 'controls':
      case 'credits':
        return panel(a);
      case 'install':
      case 'wideHelp':
        pwa.open();
        return panel('install');
      case 'wide':
        return pwa.landscape();
      case 'copyGame':
        return pwa.copy(invitation(course, event, carType, density).url);
      case 'retryPwa':
        return pwa.prepare();
      case 'pin':
        return pwa.pin();
      case 'go':
        tutorial = false;
        save('tutorial', false);
        panel('');
        if (r.flying) flyingHint();
        return;
      case 'center':
        gyro.calibrate();
        return note('已校正中心');
      case 'raise':
        raised = !raised;
        save('raised', raised);
        arrangement();
        break;
      case 'split':
        split = !split;
        save('split', split);
        arrangement();
        break;
      case 'coach':
        guide = !guide;
        save('coach', guide);
        break;
      case 'drive':
        return fresh('run');
      case 'again':
        return fresh('run');
      case 'garage':
        return fresh('garage');
      case 'home':
        return fresh('home');
      case 'dismiss':
        if (
          show === 'finish' ||
          show === 'tips' ||
          ((show === 'controls' || show === 'tune') && schemeReturn === 'tips')
        )
          return fresh('home');
        if (show === 'restart') return panel('pause');
        return panel('');
      case 'back':
        if (show === 'study') return panel('cars');
        if (show === 'tune') return panel('controls');
        if (show === 'finish') return fresh('home');
        if (show === 'controls') return panel(schemeReturn);
        if (show === 'credits') return panel(returnTo);
        if (show === 'tips') return fresh('home');
        if (show === 'install') return panel(fromPanel);
        if (show === 'settings' || show === 'help') return panel(p === 'home' ? '' : 'pause');
        if (show) return panel(show === 'pause' || p === 'home' ? '' : 'pause');
        if (p === 'garage') return fresh('home');
        if (p === 'replay') {
          phase('run');
          return panel(r.done ? 'finish' : 'pause');
        }
        if (p === 'photo') return phase('run');
        if (p === 'run') return panel('pause');
        return;
      case 'pause':
        return action('back');
      case 'resume':
        throttle.clear();
        return phase('run');
      case 'restart':
      case 'settings':
      case 'help':
        return panel(a);
      case 'contrast':
        contrast = !contrast;
        document.body.dataset.contrast = String(contrast);
        save('contrast', contrast);
        break;
      case 'sound':
        sound.enabled = !sound.enabled;
        icon();
        sound.start();
        save('sound', sound.enabled);
        break;
      case 'radar':
        game.radar = !game.radar;
        save('raceRadar', game.radar);
        break;
      case 'ghost':
        ghosts = !ghosts;
        save('ghost', ghosts);
        break;
      case 'assist':
        assist = c.assist = !assist;
        save('assist', assist);
        break;
      case 'quality':
        slow = 0;
        quality =
          (render.quality || quality) === '高'
            ? '低'
            : (render.quality || quality) === '低'
              ? '標準'
              : '高';
        render.resize(quality);
        save('quality', quality);
        break;
      case 'night':
        if (event === 'summit') return;
        night = game.night = night ? 0 : 0.84;
        save('night', night);
        break;
      case 'wet':
        if (event === 'summit') return;
        weather = !weather;
        r.changeWeather(weather);
        save('weather', weather);
        break;
      case 'photo':
        return phase(p === 'photo' ? 'run' : 'photo');
      case 'export': {
        const link = document.createElement('a');
        link.download = carType.name + '-' + Date.now() + '.png';
        link.href = canvas.toDataURL('image/png');
        link.click();
        return;
      }
      case 'toggleFilm':
        return r.toggleReplay();
      case 'jumpBack':
      case 'jumpAhead':
        r.cursor = clamp(r.cursor + (a === 'jumpBack' ? -3 : 3), 0, (r.frames.length - 1) / 30);
        return;
      case 'rate':
        r.rate = r.rate === 4 ? 0.25 : r.rate * 2;
        return;
      case 'replay':
        $('seek').max = r.frames.length - 1;
        r.cursor = Math.max(0, r.frames.length / 30 - 18);
        r.rate = 1;
        r.freeze = false;
        return phase('replay');
      case 'cam':
        game.cam = (game.cam + 1) % views.length;
        resetCamera();
        return note(views[game.cam], 850);
      case 'reset':
        if (p === 'replay') {
          r.cursor = 0;
          r.freeze = false;
          return;
        }
        if (r.sprint) return panel('restart');
        throttle.clear();
        r.reset();
        seat = true;
        left = right = c.doorL = c.doorR = 0;
        phase('run');
        return note(r.stage ? '已回正 · 本段無效' : '已回正 · 本圈無效');
      case 'swapShift':
        manualChoice = !manualChoice;
        save(carType.id + '.manual', manualChoice);
        arrangement();
        return note(manualChoice ? '按鍵亮綠時按 ＋ 升檔，減速按 − 降檔' : '輔助換檔已開啟', 2300);
      case 'manual':
        c.manual = !c.manual;
        if (sixSpeed && !r.sprint) {
          manualChoice = c.manual;
          save(carType.id + '.manual', manualChoice);
          arrangement();
        }
        note(c.manual ? '手排' : sixSpeed ? '輔助換檔' : '自排');
        break;
      case 'hold':
        if (c.speed > 0.6) return note('請先停穩');
        c.hold = !c.hold;
        return note(c.hold ? '駐車保持' : '已解除保持');
      case 'left':
      case 'right':
        if (c.g !== -2 || c.speed > 0.5) return note('請停穩並排入 P 檔');
        if (hoodOpen()) choose(0);
        if (a === 'left') left = 1 - left;
        else right = 1 - right;
        break;
      case 'seat':
        if (c.g !== -2) return note('請先排入 P 檔');
        if (!left) return note('請先打開左門');
        seat = !seat;
        if (p === 'garage') choose(seat ? 4 : 0);
        else game.cam = seat ? 2 : 0;
        break;
      case 'cover':
        if (sideDoor) return;
        cover = 1 - cover;
        note(cover ? '啟動鍵已開啟' : '已闔蓋');
        break;
      case 'power':
        if (c.g !== -2) return note('請先停穩並排入 P 檔');
        if (!sideDoor && !cover) return note('請先按 I 掀開紅色護蓋');
        if (!ready) return note('請踩住煞車');
        if (!seat) return note('請先開左門入座');
        c.ready = !c.ready;
        note(c.ready ? 'READY · 踩住煞車按 E 出發' : '已關閉動力');
        break;
      case 'reverse':
      case 'park':
      case 'into':
        if (p === 'replay') {
          r.toggleReplay();
          return;
        }
        if (!ready) return note('停穩後踩住煞車再換檔');
        if (a !== 'park' && !seat) return note('請先開左門入座');
        if (a !== 'park' && !c.ready) return note('請先啟動車輛');
        if (a !== 'park' && (left || right || c.doorL > 0.02 || c.doorR > 0.02))
          return note('請先關妥車門');
        c.g = a === 'park' ? -2 : a === 'into' || (touch && c.reverse) ? 1 : -1;
        c.hold = false;
        c.launch = false;
        c.v = c.side = 0;
        if (p === 'garage' && c.g === 1) {
          fresh('run');
          game.cam = 2;
          seat = true;
        }
        note(c.gear + '  ' + (c.g === 1 ? '前進' : c.reverse ? '倒車' : '駐車'), 900);
        break;
      case 'neutral':
        if (c.ready && c.g !== -2) {
          c.g = 0;
          c.launch = false;
        }
        break;
      case 'up':
        if (c.g < 1) return action('into', touch);
        c.shift(1);
        break;
      case 'down':
        if (c.manual && c.g > 1 && !c.canDownshift) return note('轉速過高 · 減速再降檔', 900);
        c.shift(-1);
        break;
      case 'energy':
        if (c.turbo) return note('T-Hybrid · 自動調節');
        if (gtb) return note('eManettino · ' + c.mode);
        if (emira) return note('3.5 L 機械增壓 V6 · 中置後驅');
        if (m2) return note('3.0 L 雙渦輪直列六缸 · 後輪驅動');
        if (gr86) return note('2.4 L 水平對臥四缸 · 後輪驅動');
        if (mx5) return note('2.0 L 自然進氣直四 · 後輪驅動');
        if (horse) return note('5.0 L 自然進氣 V8 · 後輪驅動');
        if (supra) return note('直列六缸渦輪 · 後輪驅動');
        if (nismo) return note('V6 雙渦輪 · 後輪驅動');
        if (zr) return note('V8 雙渦輪 · 後輪驅動');
        c.energyIndex = (c.energyIndex + 1) % strategies[c.modeIndex].length;
        c.launch = false;
        note(c.energy);
        break;
      case 'damper':
        c.damp = !c.damp;
        note(c.damp ? '硬阻尼' : '標準阻尼');
        break;
      case 'lift':
        if (c.speed > 40) return note('時速 40 以下才能抬升');
        c.lift = !c.lift;
        note(c.lift ? '前軸抬升' : '前軸復位');
        break;
      case 'aero':
        if (zr || sixSpeed || nismo) return note('固定式尾翼');
        c.aero = (c.aero + 1) % 3;
        note('尾翼 · ' + ['Min', 'Auto', 'Max'][c.aero]);
        break;
      case 'bench':
        bench = !bench;
        testBrake = false;
        c.g = -2;
        seat = false;
        left = right = light = 0;
        game.high = false;
        setSignal(c, 0);
        if (bench) {
          choose(1);
          $('garageActions').scrollLeft = 0;
        } else choose(0);
        return;
      case 'testBrake':
        if (!bench) return;
        testBrake = !testBrake;
        if (game.preset !== 1) choose(1);
        break;
      case 'testReverse':
        if (!bench) return;
        c.g = c.reverse ? -2 : -1;
        if (game.preset !== 1) choose(1);
        break;
      case 'light':
        light = (light + 1) % 3;
        game.high = false;
        if (bench && game.preset !== 2) choose(2);
        else if (!bench) note(lampNames[light]);
        break;
      case 'high':
        game.high = !game.high;
        if (light === 1 || (game.high && light === 0 && !c.lights)) light = 2;
        if (bench && game.preset !== 2) choose(2);
        else if (!bench) note(game.high ? '遠燈' : '遠燈已關');
        break;
      case 'wipers':
        c.wipers = (c.wipers + 1) % 3;
        note(['雨刷關閉', '間歇雨刷', '連續雨刷'][c.wipers]);
        break;
      case 'hazard':
      case 'signalL':
      case 'signalR': {
        const sig = a === 'hazard' ? 2 : a === 'signalL' ? -1 : 1;
        setSignal(c, sig);
        break;
      }
    }
    syncLights(c, light, game.high, game.night, course.id);
    if (p === 'garage') garageButtons();
    if (show) panel(show);
  }
  const seek = $('seek');
  seek.addEventListener('input', () => {
    if (game.phase !== 'replay') return;
    r.cursor = Number(seek.value) / 30;
    r.freeze = true;
  });
  const keyboard = {
    KeyQ: 'down',
    KeyE: 'up',
    KeyP: 'park',
    KeyR: 'reverse',
    KeyN: 'neutral',
    CapsLock: 'hold',
    KeyB: 'damper',
    KeyG: 'aero',
    KeyM: 'manual',
    KeyL: 'light',
    KeyK: 'high',
    KeyT: 'energy',
    KeyJ: 'lift',
    KeyF: 'seat',
    KeyI: 'cover',
    KeyO: 'left',
    KeyU: 'right',
    KeyY: 'wipers',
    Comma: 'signalL',
    Period: 'signalR',
    Slash: 'hazard',
    Enter: 'power',
    Tab: 'pause',
    KeyC: 'cam',
    Digit0: 'photo',
  };
  addEventListener('keydown', (e) => {
    const k = e.code,
      p = game.phase;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === 'Escape') {
      e.preventDefault();
      if (!e.repeat) action('back');
      return;
    }
    if (show) {
      if (show === 'cars' && (k === 'ArrowLeft' || k === 'ArrowRight')) {
        e.preventDefault();
        action(k === 'ArrowRight' ? 'nextCar' : 'previousCar');
        $('content').querySelector('.modelView button').focus({ preventScroll: true });
        return;
      }
      if (k === 'Tab') {
        const items = [...$('panel').querySelectorAll('button,summary,a[href]')].filter(
          (b) => b.offsetWidth && !b.disabled,
        );
        const index = items.indexOf(document.activeElement);
        if (
          index < 0 ||
          (e.shiftKey && index === 0) ||
          (!e.shiftKey && index === items.length - 1)
        ) {
          e.preventDefault();
          (e.shiftKey ? items.at(-1) : items[0])?.focus();
        }
      }
      return;
    }
    if ((k === 'Enter' || k === 'Space') && document.activeElement?.matches('button, a[href]'))
      return;
    if (k === 'Tab' && (p === 'home' || p === 'garage')) return;
    if (k in keyboard || k === 'Space' || k.startsWith('Arrow') || k === 'Backspace')
      e.preventDefault();
    if (e.repeat) return;
    if (p === 'home') {
      if (['Enter', 'ArrowUp', 'KeyW'].includes(k)) {
        sound.start();
        fresh('run');
        keys.add(k);
        pressPedal(k);
      }
      return;
    }
    if (p === 'photo') {
      if (k === 'Enter') action('export');
      else if (k === 'Digit0') action('resume');
      return;
    }
    if (p === 'replay') {
      if (k === 'Space') r.toggleReplay();
      if (k === 'ArrowDown' || k === 'ArrowUp')
        r.rate = clamp(r.rate * (k === 'ArrowUp' ? 2 : 0.5), 0.25, 4);
      if (k === 'ArrowLeft' || k === 'ArrowRight') r.cursor += k === 'ArrowLeft' ? -3 : 3;
      if (k === 'KeyC') action('cam');
      return;
    }
    keys.add(k);
    sound.start();
    pressPedal(k);
    if (k === 'Space') driftTap = 0.27;
    if (/^Digit[1-9]$/.test(k)) {
      const i = Number(k.slice(-1)) - 1;
      if (p === 'garage' && !seat) return choose(i);
      if (i < 4) return action('mode' + i);
    }
    if (bench && ['KeyE', 'KeyF', 'KeyO', 'KeyU', 'KeyQ', 'KeyP', 'Enter'].includes(k)) return;
    if (k === 'KeyV' && c.launch) {
      startControl.cancel(c);
      startControl.duration = 1;
      note('取消起跑控制');
    }
    if (p === 'garage' && ['Tab', 'Digit0', 'KeyC', 'KeyR', 'KeyN'].includes(k)) return;
    if (keyboard[k]) action(keyboard[k]);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  document.addEventListener('click', (e) => {
    if (e.target === $('panel') && show) return action('dismiss');
    const b = e.target.closest('button');
    if (!b || b.dataset.key) return;
    if (!show && game.phase === 'home') menuOrigin = b;
    if (b.closest('.pick49')) return;
    if (!show) b.blur();
    sound.start();
    action(b.dataset.action || b.id, true);
  });
  document.addEventListener('pointerdown', (e) => {
    if (show) return;
    if (e.target.closest('#steerZone')) return joy.begin(e);
    const el = e.target.closest('[data-key]');
    if (el) {
      if (el.dataset.key === 'Space') {
        driftTap = 0.27;
        if (c.speed < 33) note('超過 35 km/h，轉向時輕點甩尾', 1350);
      }
      sound.start();
      el.setPointerCapture(e.pointerId);
      touches.begin(e.pointerId, el, e.clientY);
      pressPedal(el.dataset.key, touches.pressure(el.dataset.key));
      e.preventDefault();
    } else if (e.target === canvas && !show) {
      canvas.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    }
  });
  function release(e) {
    const cancelled = touches.endPointer(e);
    if (cancelled === 'Space') driftTap = 0;
    if (cancelled === 'KeyW' || cancelled === 'KeyS') {
      if (!r.sprint) startControl.cancel(c);
      quick.clear();
      throttle.clear();
    }
    if (joy.id === e.pointerId) joy.reset();
    if (drag?.id === e.pointerId) {
      drag = null;
      if (['run', 'replay'].includes(game.phase)) resetCamera();
    }
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
    addEventListener(type, release);
  addEventListener('pointermove', (e) => {
    joy.move(e);
    if (touches.contacts.has(e.pointerId)) {
      const dest = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest('.right [data-key],.left [data-key]');
      const change = touches.move(e.pointerId, e.clientX, e.clientY, dest);
      if (change === 'Space') driftTap = 0.27;
      if (change) pressPedal(change, touches.pressure(change));
      return;
    }
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    const eye = game.phase === 'run' && game.cam >= 2;
    render.look += (eye ? 1 : -1) * dx * 0.007;
    render.incline = clamp(render.incline + dy * (eye ? -0.003 : 0.005), -0.8, 1.35);
  });
  addEventListener(
    'wheel',
    (e) => {
      redraw = true;
      if (!show && ['garage', 'photo', 'home'].includes(game.phase))
        render.zoom = clamp(render.zoom * Math.exp(e.deltaY * 0.0008), 0.48, 1.55);
    },
    { passive: true },
  );
  addEventListener('contextmenu', (e) => e.preventDefault());
  for (const type of ['selectstart', 'dragstart', 'gesturestart', 'gesturechange'])
    addEventListener(
      type,
      (e) => {
        if ((!show || e.type === 'selectstart') && e.cancelable) e.preventDefault();
      },
      { passive: false },
    );
  for (const type of ['touchstart', 'touchmove'])
    document.addEventListener(
      type,
      (e) => {
        if (
          e.cancelable &&
          !show &&
          (e.target.closest?.('[data-key],#steerZone') || e.target === canvas)
        )
          e.preventDefault();
      },
      { passive: false },
    );
  followDisplay(
    () => canvas,
    () => {
      redraw = true;
      render.resize(render.quality || quality);
    },
  );
  const rotate = () => {
    demo?.reset();
    clear();
    if (onboarding && !pwa.portrait && show === 'install') {
      panel('');
      return;
    }
    if (game.phase === 'run' && !show) panel('pause');
  };
  matchMedia('(orientation: portrait)').addEventListener?.('change', rotate);
  function suspend() {
    demo?.reset();
    clear();
    sound.update(c, false);
    if (game.phase === 'run' && !show) panel('pause');
    if (game.phase === 'replay') r.freeze = true;
  }
  addEventListener('blur', suspend);
  addEventListener('visibilitychange', () => {
    if (document.hidden) suspend();
    prev = performance.now();
  });
  addEventListener('gamepaddisconnected', () => {
    pad = [];
    suspend();
  });
  function poll() {
    let gp;
    try {
      gp = Array.from(navigator.getGamepads?.() || []).find((p) => p?.mapping === 'standard');
    } catch {
      return;
    }
    if (!gp) {
      if (pad.length) {
        pad = [];
        analog = { turn: 0, gas: 0, brake: 0 };
        stick = 0;
      }
      return;
    }
    const was = pad;
    pad = gp.buttons.map((b) => b.pressed);
    const hit = (n) => pad[n] && !was[n],
      dead = (v) => Math.sign(v) * clamp((Math.abs(v) - 0.11) / 0.89);
    if (hit(9) || (hit(1) && (show || game.phase !== 'run'))) return action('back');
    if (show) {
      const bs = [...$('panel').querySelectorAll('button:not([hidden])')],
        idx = bs.indexOf(document.activeElement);
      if (hit(13) || hit(15)) bs[wrap(idx + 1, bs.length)].focus();
      if (hit(12) || hit(14)) bs[wrap(idx - 1, bs.length)].focus();
      if (hit(0)) (bs[idx] || bs.find((b) => b.className === 'hot') || bs[0]).click();
      return;
    }
    if (game.phase === 'home') {
      if (hit(0) || hit(7)) {
        sound.start();
        fresh('run');
      }
      return;
    }
    if (game.phase !== 'run') return;
    analog = { turn: dead(gp.axes[0]), brake: gp.buttons[6].value, gas: gp.buttons[7].value };
    stick = pad[11] ? Math.PI : dead(gp.axes[2]) * 1.6;
    if (hit(0)) driftTap = 0.27;
    for (const [i, a] of [
      [10, 'hold'],
      [1, 'reverse'],
      [2, 'manual'],
      [3, 'cam'],
      [4, 'down'],
      [5, 'up'],
      [12, 'energy'],
      [13, 'pause'],
      [14, 'mode' + wrap(c.modeIndex - 1, 4)],
      [15, 'mode' + wrap(c.modeIndex + 1, 4)],
    ])
      if (hit(i)) action(a, true);
  }
  const dir = (a, b) => Number(held(a) || held(b));
  function advance(d) {
    if (held('Backspace')) {
      down += d;
      if (down >= 1) {
        action('reset');
        return;
      }
    } else down = 0;
    const gas = pedal('KeyW', 'ArrowUp', analog.gas),
      foot = pedal('KeyS', 'ArrowDown', analog.brake);
    const dual =
      (touches.pressure('KeyS') > 0.85 && touches.pressure('KeyW') > 0.85) ||
      (analog.brake > 0.85 && analog.gas > 0.85);
    const cue = startControl.tick(c, d, {
      brake: brake(),
      gas: gas > 0.7,
      key: held('KeyV'),
      dual,
      blocked: r.sprint || r.count > 0,
    });
    if (cue) note(cue, 2500);
    if (held('KeyQ') && brake()) {
      qTime += d;
      if (qTime > 0.32) {
        c.shift(-1);
        qTime = 0.12;
      }
    } else qTime = 0;
    const wheel = dir('KeyD', 'ArrowRight') - dir('KeyA', 'ArrowLeft');
    const arrows = steering === 'arrows' && (touches.held('KeyD') || touches.held('KeyA'));
    const input = { drift: driftTap > 0 || held('Space') || !!pad[0], turn: 0, gas, brake: foot };
    if (auto) throttle.sample(gas, foot, c, resumeGas, performance.now());
    driftTap -= d;
    acc += d;
    while (acc >= dt && !r.done) {
      acc -= dt;
      // Sample controls at the fixed physics rate so a slow frame cannot
      // apply the last steering value to every earlier tick.
      const turn = steering === 'tilt' ? gyro.value(dt, sensitivity) : joy.value(dt, sensitivity);
      const touchTurn = touches.steer(
        arrows ? wheel : 0,
        dt,
        sensitivity,
        input.drift || c.drift > 0.08,
      );
      input.turn = clamp(turn + (arrows ? touchTurn : wheel) + analog.turn, -1, 1);
      quick.apply(input, gas, foot);
      const command = coach(
        c,
        input,
        auto && throttle.driving,
        guide && !r.sprint,
        !!r.traffic,
        !!r.driftRun,
      );
      const targets = r.targets?.length;
      const ev = r.step(r.traffic && guide ? r.traffic.follow(c, command, r.total) : command);
      if (r.pointToPoint && r.targets.length > targets)
        note(
          r.stage.targets[targets].label + (r.targets[targets] ? ' · 命中 −3 秒' : ' · 錯過'),
          1350,
        );
      if (ev === 'finish') panel('finish');
      if (ev === 'bank') note(bankMessage(r), 1450);
      if (ev === 'checkpoint') {
        const n = r.marks.length,
          previous = r.reference?.[n - 1];
        const gap = previous && r.valid ? r.elapsed - previous : null;
        note(
          r.rail
            ? railNotice(r.rail)
            : r.stars
              ? gateNotice(r)
              : (r.stage.km?.[n - 1] ?? n) +
                ' KM  ' +
                clock(r.elapsed) +
                (gap == null
                  ? ''
                  : '  ' + (gap <= 0 ? '快 ' : '慢 ') + Math.abs(gap).toFixed(2) + ' 秒'),
          1900,
        );
      }
      if (ev === 'flying')
        note(
          '350 m 計時中' +
            (r.flying.best ? '  目標 ' + r.flying.best.toFixed(3) + ' 秒' : '  別碰護欄'),
          1650,
        );
      if (ev === 'scrape') note('擦撞護欄 · 本段未計分');
      if (ev === 'flyingBest' || ev === 'flyingTime') {
        const { last, delta } = r.flying;
        note(
          (ev === 'flyingBest' ? '雙門最佳 ' : '雙門 ') +
            last.toFixed(3) +
            ' 秒' +
            (delta === null
              ? ''
              : Math.abs(delta) < 0.0005
                ? '  平紀錄'
                : '  ' + (delta < 0 ? '快 ' : '慢 ') + Math.abs(delta).toFixed(3)),
          2700,
        );
      }
      if (ev === 'sector') note('S' + r.gate + '  ' + clock(r.elapsed), 1350);
      if (ev === 'lap' || ev === 'best')
        note((ev === 'best' ? '個人最佳  ' : '上一圈  ') + clock(r.splits.at(-1).tm));
    }
    if (steering === 'tilt') $('tiltDot').style.transform = 'translateX(' + gyro.turn * 45 + 'px)';
  }
  const slideButton = document.querySelector('.slideKey'),
    gasKey = document.querySelector('.pedal.gas');
  const switchDir = document.querySelector('[data-action=reverse]'),
    rec = document.querySelector('[data-action=reset]');
  const smoothPose = {};
  let first = true,
    slow = 0,
    frameAverage = 1 / 60;
  function frame(now) {
    const raw = (now - prev) / 1000,
      d = clamp(raw, 0, 0.16);
    prev = now;
    poll();
    if (show === 'tune' || (show === 'controls' && steering === 'tilt')) {
      const level = $(show === 'tune' ? 'testNeedle' : 'response42');
      if (level) {
        const pos = Math.round(100 * (demo || gyro).target(sensitivity));
        if (level.dataset.pos !== String(pos)) {
          level.dataset.pos = pos;
          level.style.left = 50 + pos * 0.47 + '%';
          if (show === 'tune')
            $('testPct').textContent = pos
              ? (pos < 0 ? '左 ' : '右 ') + Math.abs(pos) + '%'
              : '回正';
        }
      }
    }
    if (show && !first) {
      if (redraw && game.phase === 'run') {
        redraw = false;
        syncLights(c, light, game.high, game.night, course.id);
        try {
          render.draw(c, game, 0);
        } catch {
          soft();
          render.draw(c, game, 0);
        }
      }
      sound.update(c, false);
      requestAnimationFrame(frame);
      return;
    }
    if (game.phase === 'home') {
      if (first) {
        $('boot').hidden = true;
        first = false;
      }
      sound.update(c, false);
      requestAnimationFrame(frame);
      return;
    }
    redraw = false;
    if (raw > 0 && raw < 1) frameAverage += 0.05 * (raw - frameAverage);
    const p = game.phase;
    const active = p === 'run' || p === 'garage';
    if (active) game.t += d;
    const towards = (a, b) => a + clamp(b - a, -d * 1.6, d * 1.6);
    if (hasHood) c.hood = towards(c.hood || 0, +hoodOpen());
    c.doorL = towards(c.doorL, left);
    c.doorR = towards(c.doorR, right);
    c.cover = towards(c.cover, cover);
    syncLights(c, light, game.high, game.night, course.id);
    if (p === 'garage') {
      c.time += d;
      c.brake = +(testBrake || brake());
      c.stopLight = !!c.brake;
      c.rpm += (Number(c.ready && !c.ev) * 970 - c.rpm) * Math.min(1, d * 8);
      if (!seat) {
        render.look += d * (dir('KeyA', 'ArrowLeft') - dir('KeyD', 'ArrowRight'));
        render.zoom = clamp(
          render.zoom + d * (dir('KeyS', 'ArrowDown') - dir('KeyW', 'ArrowUp')),
          0.48,
          1.55,
        );
      }
    }
    if (p === 'run') {
      // Count sustained dropped frames only, not isolated hitches at track load.
      if (raw > 0 && raw < 0.5) slow = clamp(slow + (raw > 0.04 ? 1 : -0.62), 0, 30);
      if (slow >= 26 && frameAverage > 0.041 && render.quality !== '低') {
        render.resize(render.quality === '高' ? '標準' : '低');
        slow = 0;
        note('已自動調低解析度', 1200);
      }
      advance(d);
    }
    game.head =
      held('ShiftLeft') || held('ShiftRight')
        ? Math.PI
        : held('KeyZ')
          ? -1.24
          : held('KeyX')
            ? 1.24
            : stick;
    const replay = p === 'replay',
      snap = replay ? r.replay(d) : null,
      s = snap?.car || c;
    if (replay) {
      game.t = s.time;
      const playback = r.freeze ? '播放' : '暫停';
      if ($('playFilm').textContent !== playback) $('playFilm').textContent = playback;
      if ($('rate').textContent !== r.rate + '×') $('rate').textContent = r.rate + '×';
      seek.value = Math.round(r.cursor * 30);
    }
    game.pose = p === 'run' && !r.done && !r.count ? displayPose(smoothPose, c, acc) : null;
    game.others = snap?.others || r.others;
    game.traffic =
      r.traffic && p !== 'garage'
        ? r.traffic.near(s, snap?.session.total ?? r.total, snap?.session.traffic?.delays)
        : [];
    if (
      p === 'run' &&
      (event === 'practice' || ((r.driftRun || r.pointToPoint) && r.valid)) &&
      !r.cruise &&
      ghosts &&
      r.total
    ) {
      const g = r.ghost.pose(r.elapsed);
      if (g && Math.hypot(s.x - g.x, s.z - g.z) > 3.2) game.others = [g];
    }
    if (p === 'run' || replay) {
      $('paddles').hidden = replay || !s.manual || s.ev || s.g < 1;
      if (s.manual) $('shiftUp').classList.toggle('shiftReady', s.upshiftCue);
      game.auto = auto && throttle.driving && !replay;
      const power = auto && throttle.on && !replay ? (throttle.braking ? '待續' : '巡航') : '油門';
      if (gasKey.lastElementChild.textContent !== power) {
        gasKey.lastElementChild.textContent = power;
        gasKey.dataset.power = power;
      }
      const cue = p === 'run' && !!r.driftRun && guide && driftWindow(s);
      if (slideButton.classList.contains('ready') !== cue)
        slideButton.classList.toggle('ready', cue);
      hud(s, game, snap?.session || r);
      const dirLabel = replay ? (r.freeze ? '播放' : '暫停') : s.reverse ? 'D' : 'R',
        recLabel = replay ? '重看' : r.sprint ? '重跑' : '回正';
      if (switchDir.textContent !== dirLabel) {
        switchDir.textContent = dirLabel;
        switchDir.setAttribute(
          'aria-label',
          replay ? dirLabel : s.reverse ? '切換前進' : '切換倒車',
        );
      }
      if (rec.textContent !== recLabel) rec.textContent = recLabel;
    }
    sound.update(s, active || (replay && !r.freeze), held('KeyH'), game.cam === 2);
    try {
      render.draw(s, game, d);
    } catch (error) {
      if (render instanceof Fallback) throw error;
      console.warn('改用相容模式', error);
      soft();
      render.draw(s, game, d);
    }
    rain(s, game);
    requestAnimationFrame(frame);
  }
  fresh('home');
  if (pwa.pinned && pwa.handheld && pwa.portrait && !saved('orientation38', false)) {
    onboarding = true;
    pwa.open();
    panel('install');
    save('orientation38', true);
  }
  prev = performance.now();
  frame(prev);
}
try {
  start();
} catch (e) {
  $('load').textContent = '載入失敗 · ' + e.message;
  console.error(e);
}
