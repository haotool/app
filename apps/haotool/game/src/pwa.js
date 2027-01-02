/* global clearTimeout, document, location, matchMedia, navigator, screen, setTimeout, window */
import { platform, platforms, platformMajor, guideMarkup } from './installGuide.js';
export function installGame(redraw, note) {
  const standalone = matchMedia('(display-mode: standalone)'),
    wide = matchMedia('(orientation: landscape)');
  const device = platform(navigator);
  const file = location.protocol === 'file:';
  let id = device.id,
    offer,
    offline = false,
    installed = false,
    busy = false,
    failed = false,
    checked = false;
  const pinned = () => standalone.matches || !!navigator.standalone;
  const lockable = () =>
    device.id === 'android' &&
    !!screen.orientation?.lock &&
    (pinned() || document.fullscreenEnabled);
  const status = () =>
    file
      ? '單檔離線版'
      : offline
        ? '離線遊玩已就緒'
        : failed
          ? '尚未確認離線可用，請保持連線'
          : '正在準備離線遊玩…';
  const refresh = () => {
    document.getElementById('install').hidden = !!(file || pinned() || installed);
    document.body.dataset.pinned = String(pinned());
    redraw();
  };
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    offer = e;
    refresh();
  });
  window.addEventListener('appinstalled', () => {
    offer = null;
    installed = true;
    refresh();
  });
  standalone.addEventListener?.('change', () => {
    id = device.id;
    refresh();
  });
  wide.addEventListener?.('change', refresh);
  refresh();
  const supported =
    !file && 'serviceWorker' in navigator && document.querySelector('link[rel=manifest]');
  let retryId = 0;
  async function prepare() {
    if (!supported || offline) return;
    const id = ++retryId;
    failed = false;
    refresh();
    const fail = () => {
      if (!offline && retryId === id) {
        failed = true;
        refresh();
      }
    };
    const watchdog = setTimeout(fail, 30000);
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      const worker = reg.installing;
      worker?.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !reg.active) {
          clearTimeout(watchdog);
          fail();
        }
      });
      // The parent's service worker can already be ready. Only our own active scope counts.
      if (!reg.active && worker)
        await new Promise((resolve, reject) => {
          const check = () => {
            if (worker.state === 'activated') resolve();
            if (worker.state === 'redundant') reject(new Error('Game installation failed'));
          };
          worker.addEventListener('statechange', check);
          check();
        });
      if (!reg.active) throw new Error('Game unavailable offline');
      if (retryId === id) {
        offline = true;
        failed = false;
        refresh();
      }
    } catch {
      fail();
    } finally {
      clearTimeout(watchdog);
    }
  }
  if (supported) {
    prepare();
    window.addEventListener('online', () => {
      if (failed) prepare();
    });
  } else failed = !file;
  return {
    get pinned() {
      return pinned();
    },
    get portrait() {
      return !wide.matches;
    },
    prepare,
    get handheld() {
      return device.id !== 'desktop';
    },
    get summary() {
      return (pinned() ? '主畫面版' : '網頁版') + ' · ' + status();
    },
    open() {
      id = device.id;
      if (!checked && id === 'android') {
        checked = true;
        platformMajor(navigator).then((v) => {
          if (v) {
            device.major = v;
            refresh();
          }
        });
      }
    },
    select(key) {
      if (!pinned() && Object.hasOwn(platforms, key)) {
        id = key;
        refresh();
      }
    },
    get help() {
      const orientation =
        device.id !== 'desktop' && id === device.id ? (wide.matches ? '已橫向' : '直向') : '';
      return guideMarkup({
        device,
        id,
        pinned: pinned(),
        installed,
        offer: !!offer,
        busy,
        status: status(),
        canRetry: failed && !!supported,
        orientation,
        canLock: lockable() && !wide.matches,
      });
    },
    async copy(url = location.href) {
      try {
        await navigator.clipboard.writeText(url);
        note('已複製遊戲網址');
      } catch {
        window.prompt('複製遊戲網址', url);
      }
    },
    async landscape() {
      try {
        if (!lockable()) throw Error();
        if (!pinned() && !document.fullscreenElement)
          await document.documentElement.requestFullscreen();
        await screen.orientation.lock('landscape');
        refresh();
      } catch {
        note('請開啟自動旋轉，再橫握裝置', 3100);
      }
    },
    async pin() {
      if (!offer || busy) return;
      const pending = offer;
      busy = true;
      let message;
      try {
        await pending.prompt();
        const choice = await pending.userChoice;
        message = choice?.outcome === 'accepted' ? '已送出安裝要求' : '可稍後從瀏覽器選單安裝';
      } catch {
        message = '請改用瀏覽器選單安裝';
      } finally {
        if (pending === offer) offer = null;
        busy = false;
        refresh();
        if (!installed) note(message, 2600);
      }
    },
  };
}
