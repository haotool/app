// Atlas coordinates match the 880 × 495 panels in tools/emira49.mjs.
const poses = [
  ['前斜', '前葉子板的弧線一路收進直立式頭燈。'],
  ['後斜', '從車尾看雙邊排氣與上揚的尾翼。'],
  ['側面', '軸距 2,570 mm，車門後方是側進氣口。'],
  ['正面', '前輪距 1,626 mm，後輪距 1,608 mm。'],
];
export function study() {
  return (
    '<h2>Lotus Emira V6 SE</h2><div class="study49"><div id="studioCar" role="img"></div><aside><strong>MY26  ／  六速手排</strong><p>3.5 L 機械增壓 V6 · 中置後驅</p><div class="pick49">' +
    poses
      .map(([label], i) => '<button data-action="pose' + i + '">' + label + '</button>')
      .join('') +
    '</div><p aria-live="polite" id="studioCopy"></p><div class="lotusPick"><button data-action="car-emira">選這台</button><button data-action="back">返回</button></div></aside></div>'
  );
}
export function attachStudy(root) {
  const el = root.querySelector('#studioCar');
  const buttons = root.querySelectorAll('.pick49 button');
  let current = 0,
    start = null;
  const show = (i) => {
    current = (i + 4) % 4;
    el.setAttribute('aria-label', 'Lotus Emira V6 SE ' + poses[current][0] + '渲染圖');
    el.style.backgroundPosition =
      (current % 2 ? 97.872 : 2.128) + '% ' + (current >= 2 ? 89.64 : 15.683) + '%';
    buttons.forEach((b, index) => b.setAttribute('aria-pressed', String(current === index)));
    root.querySelector('#studioCopy').textContent = poses[current][1];
  };
  buttons.forEach((b, i) => (b.onclick = () => show(i)));
  el.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    el.setPointerCapture(e.pointerId);
    start = e.clientX;
  };
  el.onpointercancel = () => {
    start = null;
  };
  el.onpointerup = (e) => {
    if (start === null || !e.isPrimary) return;
    const dx = e.clientX - start;
    start = null;
    if (Math.abs(dx) > 30) show(current - Math.sign(dx));
  };
  show(0);
}
