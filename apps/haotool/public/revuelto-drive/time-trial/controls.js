import { clamp } from './math.js';
import { createLayout, cleanLayout, names } from './layout.js';
const { abs, round, max } = Math;
export function createControls({
  buttons,
  canvas,
  find,
  ui,
  change,
  getState,
  tilt,
  target = window,
}) {
  const active = new Map(),
    keys = {};
  let W, H, settle, clash, constrain;
  let layout = {},
    pos = {},
    draft = {},
    rollback = '',
    audioCtx,
    editId = null,
    editKey = null,
    dx = 0,
    dy = 0;
  const storeKey = 'rd26.touch.2';
  try {
    layout = cleanLayout(JSON.parse(localStorage.getItem(storeKey)));
  } catch {}
  function paintPads() {
    for (const k of names) {
      const [x, y, d] = pos[k],
        s = buttons[k].style;
      s.left = x + 'px';
      s.top = y + 'px';
      s.width = d + 'px';
      s.height = d + 'px';
    }
  }
  function setPads() {
    pos = settle(ui.mode === 'edit' ? draft : layout);
    paintPads();
  }
  function input() {
    const out = {
      dir: Number(!!(keys.ArrowRight || keys.KeyD)) - Number(!!(keys.ArrowLeft || keys.KeyA)),
      slide: !!keys.KeyX,
      brake: !!(keys.KeyS || keys.Space || keys.ArrowDown),
      gas: !!(keys.KeyW || keys.ArrowUp),
      horn: !!keys.KeyH,
      light: !!keys.KeyF,
    };
    if (!out.dir) out.dir = tilt.direction() ?? 0;
    for (const v of active.values()) {
      if (v.k === 'stick') out.dir = v.dir;
      else out[v.k] = true;
      if (v.combo) out.slide = true;
    }
    return out;
  }
  function pressed(b = input()) {
    for (let k of names)
      buttons[k].classList.toggle('down', k === 'stick' ? abs(b.dir) > 0.02 : b[k]);
    find('.pads b').style.transform = 'translateX(' + round(b.dir * 44) + '%)';
  }
  function clear() {
    active.clear();
    for (const k in keys) delete keys[k];
    if (editKey) buttons[editKey].style.opacity = '1';
    editId = editKey = null;
    pressed();
  }
  function wakeSound() {
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      if (!audioCtx) audioCtx = new C();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    } catch {}
  }
  function pulse(k) {
    if (k !== 'horn' && k !== 'light') return;
    const a = getState();
    if (k === 'horn') {
      if (a.honk > 0) return;
      a.honk = 0.41;
      a.request = 1.3;
      wakeSound();
      if (!audioCtx) return;
      try {
        const t = audioCtx.currentTime;
        for (let hz of [415, 510]) {
          let o = audioCtx.createOscillator(),
            g = audioCtx.createGain();
          o.type = 'triangle';
          o.frequency.value = hz;
          g.gain.setValueAtTime(0.001, t);
          g.gain.exponentialRampToValueAtTime(0.093, t + 0.025);
          g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
          o.connect(g);
          g.connect(audioCtx.destination);
          o.start(t);
          o.stop(t + 0.35);
        }
      } catch {}
    } else if (k === 'light') {
      a.pulse = 0.32;
      a.request = 1.25;
    }
  }
  function pointer(e, k, start) {
    const rect = canvas.getBoundingClientRect(),
      x = e.clientX - rect.left,
      y = e.clientY - rect.top,
      id = e.pointerId;
    if (ui.mode === 'edit') {
      if (start && editId === null) {
        editId = id;
        editKey = k;
        dx = pos[k][0] - x;
        dy = pos[k][1] - y;
      }
      if (editId !== id || k !== editKey) return;
      const p = constrain(x + dx, y + dy, pos[k][2]);
      if (!clash(k, p, pos)) {
        pos[k] = p;
        draft[k] = [p[0] / W, p[1] / H];
        paintPads();
        buttons[k].style.opacity = '1';
      } else buttons[k].style.opacity = '.55';
      return;
    }
    if (ui.mode !== 'run') return;
    if (start) {
      active.set(id, { k, combo: false, dir: 0 });
      pulse(k);
    }
    const v = active.get(id);
    if (!v) return;
    if (k === 'stick') {
      const f = clamp((x - pos.stick[0]) / (pos.stick[2] * 0.39), -1, 1);
      v.dir = Math.sign(f) * max(0, (abs(f) - 0.086) / 0.914) ** 1.27;
    } else if (k === 'gas') {
      const [sx, sy, d] = pos.slide;
      v.combo = Math.hypot(x - sx, y - sy) < d * (v.combo ? 0.78 : 0.61);
    }
    pressed();
  }
  function releasePointer(e) {
    const id = e.pointerId;
    if (id === editId) {
      buttons[editKey].style.opacity = '1';
      editId = editKey = null;
    }
    if (active.delete(id)) pressed();
  }
  function movePointer(e) {
    const k = editId === e.pointerId ? editKey : active.get(e.pointerId)?.k;
    if (!k) return;
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      releasePointer(e);
      return;
    }
    pointer(e, k, false);
  }
  for (const k of names) {
    const el = buttons[k];
    el.onpointerdown = (e) => {
      if (
        (ui.mode !== 'run' && ui.mode !== 'edit') ||
        (e.pointerType === 'mouse' && e.button !== 0)
      )
        return;
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      pointer(e, k, true);
    };
    el.onlostpointercapture = releasePointer;
    el.oncontextmenu = (e) => e.preventDefault();
  }
  target.addEventListener('pointermove', movePointer, true);
  for (const event of ['pointerup', 'pointercancel'])
    target.addEventListener(event, releasePointer, true);
  target.addEventListener(
    'pointerout',
    (e) => {
      if (e.relatedTarget === null && e.pointerType === 'mouse') releasePointer(e);
    },
    true,
  );
  function moveKey(k, code) {
    let [x, y, d] = pos[k];
    const p = constrain(
      x + ({ ArrowLeft: -6, ArrowRight: 6 }[code] || 0),
      y + ({ ArrowDown: 6, ArrowUp: -6 }[code] || 0),
      d,
    );
    if (!clash(k, p, pos)) {
      draft[k] = [p[0] / W, p[1] / H];
      pos[k] = p;
      paintPads();
    }
  }
  for (const type of ['keydown', 'keyup'])
    target.addEventListener(type, (e) => {
      const k = e.code,
        down = type === 'keydown';
      if (ui.mode === 'edit' && names.includes(e.target?.dataset?.k) && k.startsWith('Arrow')) {
        e.preventDefault();
        if (down) moveKey(e.target.dataset.k, k);
        return;
      }
      if (!down && keys[k]) {
        delete keys[k];
        pressed();
        return;
      }
      if (ui.mode !== 'run' || !down || e.altKey || e.ctrlKey || e.metaKey) return;
      if (k === 'Escape') {
        change('pause');
        return;
      }
      if (
        ![
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown',
          'KeyA',
          'KeyD',
          'KeyS',
          'KeyW',
          'Space',
          'KeyH',
          'KeyF',
          'KeyX',
        ].includes(k)
      )
        return;
      e.preventDefault();
      if (!keys[k]) pulse({ KeyH: 'horn', KeyF: 'light' }[k]);
      keys[k] = true;
      pressed();
    });
  buttons.edit.onclick = () => {
    rollback = ui.mode === 'run' ? 'pause' : ui.mode;
    draft = JSON.parse(JSON.stringify(layout));
    change('edit');
  };
  buttons.flip.onclick = () => {
    for (let k of names) draft[k] = [1 - pos[k][0] / W, pos[k][1] / H];
    setPads();
  };
  buttons.reset.onclick = () => {
    draft = {};
    setPads();
  };
  buttons.cancel.onclick = () => change(rollback);
  buttons.save.onclick = () => {
    layout = cleanLayout(draft);
    ui.notice = '按鍵已儲存';
    try {
      localStorage.setItem(storeKey, JSON.stringify(layout));
    } catch {
      ui.notice = '本次試跑已套用';
    }
    change(rollback);
  };

  function resize({ width, height }) {
    W = width;
    H = height;
    ({ settle, clash, constrain } = createLayout(W, H));
    setPads();
  }
  return { resize, input, pressed, clear, setPads, wakeSound };
}
