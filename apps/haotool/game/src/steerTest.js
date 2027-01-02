import { Stick, travelOptions } from './controls.js';

// Use the actual steering function without advancing the race or sending the
// practice pointer to the live controls. A fresh pad lives only in this menu.
export function steerTestHTML(tilt, travel, sensitivity, btn, row) {
  const labels = tilt ? travelOptions.tilt.map((v) => v + '°') : ['短', '標準', '長'];
  const pad = tilt
    ? btn('center', '重新校正')
    : '<div id="testPad" aria-label="按住左右滑動試轉"><div><i></i></div></div>';
  return (
    '<h2>' +
    (tilt ? '陀螺儀' : '搖桿') +
    '試轉</h2><div class="controlGrid"><div>' +
    '<h3>' +
    (tilt ? '傾斜幅度' : '滑動行程') +
    '</h3>' +
    row(...labels.map((label, i) => btn('travel' + i, label, travel === i))) +
    '<h3>靈敏度</h3>' +
    row(
      ...[0.76, 1, 1.34].map((v, i) =>
        btn('sense' + i, ['細膩', '標準', '靈敏'][i], sensitivity === v),
      ),
    ) +
    '<p>' +
    (tilt ? '角度越小，越容易轉到底。' : '短行程適合急彎，長行程方便微調。') +
    '</p></div>' +
    '<div><div class="testReadout"><span>' +
    (tilt ? '左右傾斜手機' : '按住下方左右滑') +
    '</span><b id="testPct">回正</b></div>' +
    '<div class="testGauge"><i id="testNeedle"></i></div>' +
    pad +
    row(btn('defaultTravel', '重設'), btn('back', '完成', true)) +
    '</div></div>'
  );
}

export function demoPad(zone, index) {
  const demo = new Stick(zone);
  demo.travel = index;
  zone.addEventListener('pointerdown', (e) => demo.begin(e));
  zone.addEventListener('pointermove', (e) => demo.move(e));
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    zone.addEventListener(type, (e) => {
      if (demo.id === e.pointerId) demo.reset();
    });
  }
  return demo;
}
