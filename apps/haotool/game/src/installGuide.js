// Read platform hints only to tailor the instructions. Never treat a reduced UA
// or the Safari Version token as the installed OS, or gate gameplay on it.
export function platform(n) {
  const ua = n.userAgent || '',
    touchMac = /Macintosh|MacIntel/.test(ua + ' ' + n.platform) && n.maxTouchPoints > 1;
  const apple = /iPhone|iPad|iPod/.test(ua) || touchMac;
  const android = n.userAgentData?.platform === 'Android' || /Android/i.test(ua);
  const inApp = /FBAN|FBAV|Instagram|Line\/|MicroMessenger|ChatGPT|; wv\)/i.test(ua);
  if (apple) {
    const tablet = /iPad/.test(ua) || touchMac;
    const raw = ua.match(/(?:CPU (?:iPhone )?|iPhone )OS (\d+)[._](\d+)/);
    const major = raw && !(raw[1] === '18' && raw[2] === '6') ? +raw[1] : 0;
    return { id: 'apple', label: tablet ? 'iPadOS' : 'iOS', major, inApp };
  }
  if (android) {
    const raw = ua.match(/Android (\d+)/i);
    return {
      id: 'android',
      label: 'Android',
      major: raw && Number(raw[1]) !== 10 ? Number(raw[1]) : 0,
      inApp,
    };
  }
  return { id: 'desktop', label: '電腦', major: 0, inApp };
}
export async function platformMajor(n) {
  try {
    const value = await n.userAgentData?.getHighEntropyValues?.(['platformVersion']);
    const v = Number(value?.platformVersion?.split('.')[0]);
    if (Number.isInteger(v) && v >= 1 && v < 100) return v;
  } catch {
    /* Storage or browser API unavailable. Continue in memory. */
  }
  return 0;
}
export const platforms = { apple: 'iPhone / iPad', android: 'Android', desktop: '電腦' };
export function installSteps(id, pinned, legacy = false) {
  const rotate =
    id === 'apple'
      ? '在控制中心關閉「直向鎖定」，再把裝置轉橫。'
      : '開啟「自動旋轉」，再把裝置轉橫。';
  const start = ['橫握裝置', rotate];
  if (pinned)
    return id === 'desktop'
      ? [
          ['已從主畫面開啟', '視窗放大後，可看見更多賽道細節。'],
          ['開始駕駛', '用方向鍵或 W A S D 操控。'],
          ['下次遊玩', '從應用程式清單開啟 Revuelto。'],
        ]
      : [
          start,
          ['設定轉向', '點「操控設定」選搖桿或陀螺儀，握穩後校正。'],
          ['開始駕駛', '按住油門前進，入彎前滑到煞車。'],
        ];
  if (id === 'apple')
    return [
      ['用 Safari 開啟', '點「分享」。若沒看到，先點頁面選單或「⋯」。'],
      [
        '選「加入主畫面」',
        legacy ? '確認名稱後點「加入」。' : '若有「打開為網頁 App」，請開啟後點「加入」。',
      ],
      ['從主畫面啟動', '點 Revuelto 圖示。' + rotate],
    ];
  if (id === 'android')
    return [
      ['用 Chrome 開啟', '點網址列旁的「⋮」選單。'],
      ['安裝遊戲', '選「安裝並建立捷徑」或「加到主畫面」，再點「安裝」。'],
      ['從主畫面啟動', '點 Revuelto 圖示。' + rotate],
    ];
  return [
    ['使用 Chrome 或 Edge', '開啟遊戲首頁，等待載入。'],
    ['安裝遊戲', '點網址列的安裝圖示，或在選單中找「安裝」。'],
    ['開啟 Revuelto', '放大視窗後用方向鍵駕駛。手機請切換到上方裝置指南。'],
  ];
}
export function guideMarkup({
  device,
  id,
  pinned,
  installed,
  offer,
  busy,
  status,
  orientation,
  canLock,
  canRetry,
}) {
  const local = id === device.id;
  const steps = installSteps(
    id,
    pinned || (local && installed),
    local && device.major > 0 && device.major < 26,
  );
  if (local && installed && !pinned)
    steps.unshift(['開啟遊戲', '從主畫面或應用程式清單點選 Revuelto。']);
  if (local && installed && id === 'desktop' && !pinned) steps.splice(1, 1);
  const tab = Object.entries(platforms)
    .map(
      ([key, label]) =>
        '<button data-action="os-' +
        key +
        '" aria-pressed="' +
        (key === id) +
        '">' +
        label +
        '</button>',
    )
    .join('');
  const mismatch = local && device.inApp && id !== 'desktop' && !pinned;
  const warning = mismatch
    ? '<p class="browserTip">目前可能是內建瀏覽器。請複製網址，改用 ' +
      (id === 'apple' ? 'Safari' : 'Chrome') +
      ' 開啟。</p>'
    : '';
  const label =
    local && device.id !== 'desktop'
      ? device.label + (device.major ? ' ' + device.major : '') + '  '
      : '';
  return (
    '<h2>' +
    (pinned ? '橫向遊玩' : installed && local ? '已安裝 Revuelto' : '加入主畫面') +
    '</h2><div class="pinGuide">' +
    (pinned ? '' : '<div class="platforms" role="group" aria-label="裝置指南">' + tab + '</div>') +
    warning +
    '<ol>' +
    steps
      .map(([name, hint]) => '<li><strong>' + name + '</strong><span>' + hint + '</span></li>')
      .join('') +
    '</ol>' +
    (id === 'apple' && !pinned
      ? '<details><summary>找不到「加入主畫面」？</summary><p>滑到分享選單底部，點「編輯動作」，加入「加入主畫面」。</p></details>'
      : '') +
    '<div class="pinState" role="status">' +
    label +
    status +
    (orientation ? ' · ' + orientation : '') +
    '</div><div class="row">' +
    (local && offer && !installed && !pinned
      ? '<button data-action="pin" class="hot" ' + (busy ? 'disabled' : '') + '>立即安裝</button>'
      : '') +
    (!pinned && id !== 'desktop' ? '<button data-action="copyGame">複製遊戲網址</button>' : '') +
    (canRetry ? '<button data-action="retryPwa">重試離線快取</button>' : '') +
    (canLock && local ? '<button data-action="wide">橫向顯示</button>' : '') +
    '<button data-action="back" class="' +
    (!offer || !local ? 'hot' : '') +
    '">完成</button></div></div>'
  );
}
