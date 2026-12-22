import { celebrate } from './victory';
import './style.css';
import { Battlefield } from './battlefield';
import { Soundtrack } from './audio';
import * as game from './engine';
import { read, write, key as storageKey } from './save';
import { perRegion, region, sector, total } from './maps';
import * as ui from './menu';

function el(id: string) {
  const node = document.getElementById(id);
  if (!node) throw new Error('缺少介面元件 ' + id);
  return node;
}
const canvas = el('stage') as HTMLCanvasElement;
const overlay = el('overlay'),
  hud = el('hud'),
  app = el('app');
let book = read();
const audio = new Soundtrack();
audio.setEnabled(book.sound);
let board: Battlefield | undefined;
let current: game.Game | undefined;
let stopped = false,
  selected = -1,
  speed = 1,
  stage = 0,
  endless = false,
  offline = '準備離線資源中';
let auto = false,
  secondsToStart = 3,
  lastBoss = 0;
let lastSave = 0,
  lastFrame = 0,
  toastTimer = 0,
  failedSave = false;
function toast(message: string) {
  el('toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (el('toast').textContent = ''), 2100);
}
function save() {
  lastSave = performance.now();
  const ok = write(book);
  if (!ok && !failedSave) toast('裝置無法儲存，目前僅能在本頁遊玩');
  failedSave = !ok;
  return ok;
}
function home() {
  current = undefined;
  stopped = false;
  app.className = '';
  hud.replaceChildren();
  board?.clear();
  overlay.innerHTML = ui.home(book, offline);
  audio.setScene('menu', 0);
}
function pick(id: number) {
  stage = id;
  overlay.innerHTML = ui.selectLevel(book, id);
}
function update() {
  const g = current;
  if (!g) return;
  const text = (id: string, n: number | string) => {
    const item = document.getElementById(id);
    if (item && item.textContent !== String(n)) item.textContent = String(n);
  };
  text('hp', g.lives);
  text('gold', g.gold);
  text('left', g.queue.length + g.enemies.length);
  const boss = g.enemies.find((e) => e.kind === 'boss');
  const banner = document.getElementById('bossbar');
  if (banner) banner.hidden = !boss;
  if (boss && banner) {
    const hp = Math.ceil((boss.hp / boss.maxHp) * 100);
    text('bossnum', hp + '%');
    el('bossfill').style.width = hp + '%';
    if (lastBoss !== boss.id) {
      lastBoss = boss.id;
      audio.play('leak');
      flash('魔王降臨', 'boss');
    }
  }
  const hero = document.querySelector('.hero');
  if (hero) {
    text(
      'charge',
      g.overdrive > 0 ? Math.ceil(g.overdrive) + ' s' : g.charge >= 12 ? '超載' : g.charge + '/12',
    );
    hero.classList.toggle('waiting', g.charge < 12 && g.overdrive <= 0);
    hero.classList.toggle('charged', g.charge >= 12 && g.phase === 'wave');
  }
  app.classList.toggle('overdrive', g.overdrive > 0);
  text(
    'incoming',
    auto && g.wave && g.towers.length ? '迎戰 ' + Math.ceil(secondsToStart) : '迎戰',
  );
  const cd = document.getElementById('cd');
  if (cd) {
    text('cd', g.cooldown > 0 ? Math.ceil(g.cooldown) + ' s' : '空襲');
    cd.parentElement?.classList.toggle(
      'waiting',
      g.phase !== 'wave' || g.cooldown > 0 || !g.enemies.length,
    );
  }
}
function redraw() {
  const g = current;
  if (!g) return;
  const shell = stopped
    ? ui.paused(g, book)
    : g.phase === 'perk'
      ? ui.award(g)
      : g.phase === 'won' || g.phase === 'lost'
        ? ui.result(g)
        : '';
  overlay.innerHTML = shell;
  hud.inert = Boolean(shell);
  el('pads').inert = Boolean(shell);
  hud.innerHTML = ui.hud(g, selected, speed, auto);
  audio.setScene(
    !stopped && g.phase === 'wave' ? (g.wave % 4 === 0 ? 'boss' : 'battle') : 'calm',
    region(g.map),
  );
  update();
}
function launch(g: game.Game) {
  try {
    board ??= new Battlefield(canvas, el('pads'));
    board.load(g.map);
  } catch (error) {
    console.error(error);
    toast('無法啟動 3D，請使用支援 WebGL 2 的瀏覽器');
    return;
  }
  current = g;
  book.save = g;
  stage = g.map;
  endless = g.endless;
  selected = -1;
  stopped = false;
  secondsToStart = 3;
  lastBoss = 0;
  app.className = 'playing';
  redraw();
  board.draw(g, 0, -1);
  save();
}
function flash(label: string, kind: string) {
  const strip = document.createElement('div');
  strip.className = 'streak ' + kind;
  strip.textContent = label;
  app.append(strip);
  window.setTimeout(() => strip.remove(), 1250);
}
function newRun() {
  launch(game.create(stage, endless));
}
function events(fx: game.Fx[]) {
  if (!fx.length) return;
  board?.fire(fx);
  for (const e of fx) {
    if (e.type === 'shot') {
      if (e.kind) audio.play(e.kind);
    } else audio.play(e.type);
    if (e.type === 'leak') {
      app.classList.remove('hurt');
      requestAnimationFrame(() => app.classList.add('hurt'));
    }
  }
}
function settle(g: game.Game) {
  secondsToStart = 3;
  selected = -1;
  if (g.phase === 'won' || g.phase === 'lost') {
    book.save = null;
    if (g.endless) book.best = Math.max(book.best, g.wave - 1);
    else if (g.phase === 'won') book.stars[g.map] = Math.max(book.stars[g.map], ui.starsFor(g));
    audio.play(g.phase);
    if (g.phase === 'won')
      requestAnimationFrame(() => {
        const layer = overlay.querySelector<HTMLElement>('.shade');
        if (layer) celebrate(layer);
      });
  } else if (g.phase === 'perk') audio.play('perk');
  else toast('第 ' + g.wave + ' 波完成　補給已送達');
  save();
  redraw();
}
function frame(now: number) {
  const delta = Math.min(0.1, Math.max(0, (now - lastFrame) / 1000));
  lastFrame = now;
  const g = current;
  if (g && board && !document.hidden) {
    const running = !stopped && (g.phase === 'wave' || g.phase === 'ready');
    const dt = running ? delta * (selected >= 0 ? 0.25 : speed) : 0;
    if (running) {
      if (auto && selected < 0 && g.phase === 'ready' && g.wave > 0 && g.towers.length) {
        secondsToStart -= delta;
        if (secondsToStart <= 0) action('start');
      }
      const before = g.phase;
      if (before === 'wave') book.seconds += delta;
      const gold = g.gold;
      events(game.step(g, dt));
      if (before !== g.phase) settle(g);
      else {
        if (gold !== g.gold && selected >= 0)
          for (const item of hud.querySelectorAll<HTMLElement>('[data-price]'))
            item.closest('button')?.classList.toggle('dim', Number(item.dataset.price) > g.gold);
        update();
      }
      if (now - lastSave > 3500 && g.phase === 'wave') save();
    }
    if (running || g.phase === 'perk' || g.phase === 'won' || g.phase === 'lost')
      board.draw(g, running ? Math.min(dt, delta * 1.55) : delta * 0.42, selected);
  }
  requestAnimationFrame(frame);
}
function action(cmd: string) {
  const [key, value] = cmd.split('-');
  switch (key) {
    case 'home':
      home();
      return;
    case 'full':
      if (document.fullscreenElement)
        void document.exitFullscreen().catch(() => toast('請從系統離開全螢幕'));
      else
        void document.documentElement
          .requestFullscreen()
          .catch(() => toast('請用主畫面圖示啟動全螢幕'));
      return;
    case 'sound':
      book.sound = !book.sound;
      audio.setEnabled(book.sound);
      save();
      if (current) redraw();
      else home();
      return;
    case 'guide':
      overlay.innerHTML = ui.guide(offline);
      return;
    case 'maps':
      overlay.innerHTML = ui.selectMap(book);
      return;
    case 'region': {
      const first = Number(value) * perRegion;
      const n = book.stars.slice(first, first + perRegion).findIndex((v) => !v);
      pick(first + (n < 0 ? 0 : n));
      return;
    }
    case 'pick':
      pick(Number(value));
      return;
    case 'prev':
    case 'next':
      pick(
        region(stage) * perRegion +
          ((sector(stage) - 1 + (key === 'next' ? 12 : -12) + perRegion) % perRegion),
      );
      return;
    case 'cancel':
      pick(stage);
      return;
    case 'play': {
      const id = book.stars.findIndex((v) => !v);
      stage = id < 0 ? 0 : id;
      endless = false;
      newRun();
      return;
    }
    case 'resume':
      if (book.save) launch(book.save);
      return;
    case 'begin':
    case 'endless':
      endless = key === 'endless';
      if (book.save) overlay.innerHTML = ui.confirmNew();
      else newRun();
      return;
    case 'replace':
      newRun();
      return;
  }
  const g = current;
  if (!g) return;
  switch (key) {
    case 'camera':
      board?.reset();
      return;
    case 'speed':
      speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
      toast('戰鬥速度 ×' + speed);
      break;
    case 'auto':
      auto = !auto;
      secondsToStart = 3;
      toast(auto ? '連戰開啟 · 清場後 3 秒接波' : '連戰關閉 · 手動迎戰');
      break;
    case 'boost':
      if (!game.boost(g)) {
        toast(g.charge < 12 ? '每擊退 12 隻，可啟動 8 秒雙倍攻速' : '等敵軍進場後啟動超載');
        return;
      }
      audio.play('perk');
      flash('全塔超載 · 雙倍攻速', 'boosted');
      break;
    case 'pause':
      stopped = true;
      selected = -1;
      break;
    case 'unpause':
      stopped = false;
      break;
    case 'leave':
      if (!save() && book.save) {
        if (!window.confirm('存檔失敗。回到主畫面後，關閉分頁可能會遺失這局進度。仍要離開嗎？'))
          return;
      }
      home();
      return;
    case 'restart':
      newRun();
      return;
    case 'advance':
      if (stage < total - 1) {
        stage++;
        newRun();
      }
      return;
    case 'deselect':
      selected = -1;
      break;
    case 'build': {
      const kind = value as game.Kind;
      if (g.gold < game.cost[kind]) {
        toast('還差 ' + (game.cost[kind] - g.gold) + ' 金幣');
        return;
      }
      game.build(g, selected, kind);
      audio.play('build');
      selected = -1;
      break;
    }
    case 'upgrade': {
      const t = g.towers.find((t) => t.pad === selected);
      if (!t) return;
      const price = game.upgradeCost(t);
      if (!Number.isFinite(price)) {
        toast('已達最高等級');
        return;
      }
      if (g.gold < price) {
        toast('還差 ' + (price - g.gold) + ' 金幣');
        return;
      }
      game.upgrade(g, selected);
      audio.play('build');
      selected = -1;
      break;
    }
    case 'sell':
      game.sell(g, selected);
      selected = -1;
      break;
    case 'perk':
      game.choose(g, value as game.Perk);
      audio.play('perk');
      break;
    case 'start':
      if (!g.towers.length && g.gold >= Math.min(...Object.values(game.cost))) {
        toast('先點地基上的 ＋ 建造防禦塔');
        return;
      }
      game.start(g);
      secondsToStart = 3;
      audio.play('start');
      if (g.wave % 4 === 0) flash('警戒 · 魔王波', 'boss');
      break;
    case 'strike': {
      if (g.cooldown > 0) {
        toast('赤翼號正在補給');
        return;
      }
      if (!g.enemies.length) {
        toast('等敵軍進場再呼叫全場空襲');
        return;
      }
      const targets = g.enemies.map(({ x, z }) => ({ type: 'strike' as const, x, z }));
      const fx = game.strike(g);
      if (fx.length) {
        flash('赤翼空襲', 'raid');
        board?.flyover();
        board?.fire(targets.slice(1, 14));
        events(fx);
      }
      break;
    }
  }
  save();
  redraw();
}
app.addEventListener('click', (e) => {
  const target = (e.target as Element).closest('button');
  if (!target) return;
  try {
    if (book.sound || target.dataset.cmd === 'sound') audio.unlock();
    audio.play('tap');
  } catch {
    book.sound = false;
  }
  const index = target.dataset.pad;
  if (index !== undefined && current && !stopped && !overlay.childElementCount) {
    selected = selected === Number(index) ? -1 : Number(index);
    redraw();
  } else if (target.dataset.cmd) action(target.dataset.cmd);
});
const pointers = new Map<number, [number, number]>();
let travel = 0;
function coords(e: PointerEvent): [number, number] {
  return innerWidth < innerHeight ? [-e.clientY, e.clientX] : [e.clientX, e.clientY];
}
canvas.addEventListener('pointerdown', (e) => {
  if (!current) return;
  if (!pointers.size) travel = 0;
  pointers.set(e.pointerId, coords(e));
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  const prev = pointers.get(e.pointerId);
  if (!prev) return;
  const p = coords(e),
    dx = p[0] - prev[0],
    dy = p[1] - prev[1];
  travel += Math.hypot(dx, dy);
  if (pointers.size > 1) {
    const other = Array.from(pointers.values()).find((v) => v !== prev);
    if (!other) return;
    const distance = (v: number[]) => Math.max(16, Math.hypot(other[0] - v[0], other[1] - v[1]));
    board?.orbit(0, 0, distance(p) / distance(prev));
  } else if (travel > 4) board?.orbit(dx, dy);
  pointers.set(e.pointerId, p);
});
canvas.addEventListener('pointerup', (e) => {
  if (travel < 5 && pointers.size === 1 && selected >= 0) action('deselect');
  pointers.delete(e.pointerId);
});
canvas.addEventListener('lostpointercapture', (e) => pointers.delete(e.pointerId));
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    board?.orbit(0, 0, Math.exp(-e.deltaY * 0.001));
  },
  { passive: false },
);
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  if (current) {
    save();
    stopped = true;
    redraw();
  }
  toast('3D 暫停，進度已保留');
});
canvas.addEventListener('webglcontextrestored', () => {
  if (current) {
    board?.draw(current, 0, selected);
    redraw();
  }
});
window.addEventListener('resize', () => {
  if (current) {
    board?.resize();
    board?.draw(current, 0, selected);
  }
});
function hide() {
  if (current && (current.phase === 'ready' || current.phase === 'wave')) {
    stopped = true;
    selected = -1;
    redraw();
  }
  if (current && book.save) save();
  audio.suspend(true);
}
window.addEventListener('storage', (e) => {
  if (e.key !== storageKey) return;
  if (current) {
    stopped = true;
    toast('另一個分頁已更新進度，請從主畫面繼續');
  }
  book = read();
  audio.setEnabled(book.sound);
  if (current || overlay.querySelector('.home')) home();
});
window.addEventListener('pagehide', hide);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hide();
  else audio.suspend(false);
});
window.addEventListener('pageshow', () => audio.suspend(document.hidden));
function status(label: string) {
  offline = label;
  const item = document.getElementById('offline');
  if (item) {
    item.textContent = offline;
    item.classList.toggle('error', !label.includes('就緒'));
  }
}
async function install() {
  if (
    !import.meta.env.PROD ||
    !('serviceWorker' in navigator) ||
    !window.isSecureContext ||
    location.protocol === 'file:'
  ) {
    status(location.protocol === 'file:' ? '單檔離線版' : '未啟用離線快取');
    return;
  }
  try {
    const url = new URL('sw.js', document.baseURI);
    // 同源首頁的根 SW 可能早已 ready；只確認遊戲自己的 registration。
    const registration = await navigator.serviceWorker.register(url, { scope: './' });
    if (registration.active?.state !== 'activated') {
      const worker = registration.installing ?? registration.waiting ?? registration.active;
      if (!worker) throw new Error('找不到遊戲快取程序');
      await new Promise<void>((resolve, reject) => {
        const finish = () => {
          window.clearTimeout(timer);
          worker.removeEventListener('statechange', check);
          if (worker.state === 'activated') resolve();
          else reject(new Error('遊戲快取安裝未完成'));
        };
        const check = () => {
          if (worker.state === 'activated' || worker.state === 'redundant') finish();
        };
        const timer = window.setTimeout(finish, 20000);
        worker.addEventListener('statechange', check);
        check();
      });
    }
    const assets = [
      'index.html',
      'boss.webp',
      'sky.webp',
      'region0.webp',
      'region1.webp',
      'region2.webp',
      'gear.webp',
      'manifest.webmanifest',
      ...Array.from(
        document.querySelectorAll<HTMLScriptElement>('script[type=module][src]'),
        (s) => s.src,
      ),
      ...Array.from(
        document.querySelectorAll<HTMLLinkElement>('link[rel=stylesheet]'),
        (s) => s.href,
      ),
    ];
    const complete = await Promise.all(
      assets.map(
        async (asset) =>
          (await caches.match(new URL(asset, document.baseURI), { ignoreSearch: true }))?.ok,
      ),
    );
    if (registration.active?.scriptURL === url.href && complete.every(Boolean)) status('離線就緒');
    else status('請重新開啟以確認快取');
  } catch {
    status('離線資源未完成，請連線重試');
  }
}
home();
void install();
requestAnimationFrame(frame);
