import {
  TW21_CAMERA,
  houses,
  roadSigns,
  trafficCameras,
  tw21Bridge,
  templeJunction,
  crestShelter,
  station,
  canal,
  forestJunction,
  overlook,
  countyLine,
  villageEntry,
} from './tw21Streets.js';

const shops = ['鮮果・山產', '高山茶', '農產行', '山城咖啡'];
const walls = ['#dbd3bd', '#b4c9be', '#a74032', '#f2e6cc'];
const trim = ['#aa3018', '#086354', '#9a362f', '#1a4164'];
const pictograms = new Set(['children', 'speed', 'radar']);
const signs = [...new Set(roadSigns.values())];

function facade(c, style) {
  c.fillStyle = walls[style];
  c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#29262527';
  for (let x = 0; x < 256; x += 8) c.fillRect(x, 0, style === 2 ? 4 : 1, 256);
  for (let y = 0; y < 256; y += 15) c.fillRect(0, y, 256, 1);
  c.fillStyle = '#23313b88';
  c.fillRect(0, 0, 256, 19);
  // Sliding windows in aluminium frames, grilles and a window AC unit.
  for (const x of [19, 143]) {
    c.fillStyle = '#7a716b';
    c.fillRect(x - 4, 49, 101, 163);
    const glass = c.createLinearGradient(0, 50, 0, 211);
    glass.addColorStop(0, '#1a2a35');
    glass.addColorStop(0.55, '#718697');
    glass.addColorStop(1, '#374952');
    c.fillStyle = glass;
    c.fillRect(x, 55, 93, 145);
    c.fillStyle = '#23313b';
    c.fillRect(x + 44, 55, 5, 145);
    for (let a = 0; a < 94; a += 12) c.fillRect(x + a, 110, 2, 95);
    c.fillStyle = '#dbe3d9';
    for (const y of [90, 106, 178, 202]) c.fillRect(x, y, 93, 5);
  }
  c.fillStyle = '#2c2526aa';
  c.fillRect(27, 182, 59, 65);
  c.fillStyle = '#dedcd0';
  c.fillRect(25, 174, 59, 62);
  c.fillStyle = '#54646b';
  for (let y = 184; y < 228; y += 6) c.fillRect(30, y, 32, 3);
}

function storefront(c, style) {
  c.fillStyle = '#3a4146';
  c.fillRect(0, 0, 256, 256);
  c.fillStyle = '#17232e';
  c.fillRect(8, 84, 100, 160);
  c.fillStyle = '#58717b';
  for (const x of [15, 60]) c.fillRect(x, 94, 39, 104);
  c.fillStyle = '#656e71';
  for (let y = 80; y < 245; y += 7) c.fillRect(116, y, 130, 5);
  c.fillStyle = trim[style];
  c.fillRect(0, 0, 256, 75);
  c.fillStyle = '#fff8ce';
  c.fillRect(5, 64, 246, 3);
  c.font = 'bold 48px "Noto Sans CJK TC", sans-serif';
  c.fillText(shops[style], 128, 34, 234);
}

function trafficSign(c, label) {
  if (label === 'speed') {
    c.fillStyle = '#fff';
    c.strokeStyle = '#da2021';
    c.lineWidth = 22;
    c.beginPath();
    c.arc(128, 128, 112, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = '#191925';
    c.font = 'bold 142px Arial';
    c.fillText(TW21_CAMERA.speed, 128, 138);
  } else if (label === 'children' || label === 'radar') {
    c.strokeStyle = '#da2021';
    c.lineWidth = 18;
    c.lineJoin = 'round';
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(128, 14);
    c.lineTo(243, 238);
    c.lineTo(13, 238);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = c.strokeStyle = '#171f25';
    if (label === 'radar') {
      c.fillRect(79, 139, 98, 62);
      c.fillRect(103, 126, 36, 16);
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(128, 170, 24, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#171f25';
      c.beginPath();
      c.arc(128, 170, 16, 0, Math.PI * 2);
      c.fill();
      return;
    }
    c.lineWidth = 11;
    c.lineCap = 'round';
    for (const [x, y] of [
      [138, 102],
      [97, 147],
    ]) {
      c.beginPath();
      c.arc(x, y, 12, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(x - 16, 210);
      c.lineTo(x + 6, 183);
      c.lineTo(x, y + 22);
      c.lineTo(x + 28, y + 40);
      c.moveTo(x + 6, 183);
      c.lineTo(x + 31, 210);
      c.moveTo(x, y + 22);
      c.lineTo(x - 16, y + 38);
      c.stroke();
    }
  } else {
    c.fillStyle = '#f4f2dd';
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#09684c';
    c.fillRect(7, 7, 242, 242);
    c.fillStyle = '#fff';
    c.font = 'bold 56px "Noto Sans CJK TC", sans-serif';
    c.fillText(label, 128, 97, 225);
    c.font = 'bold 36px sans-serif';
    c.fillText(label.endsWith('國小') ? 'SCHOOL' : 'BUS STOP', 128, 181, 216);
  }
}

// Use the final three slots of the street sheet. Local offsets leave the
// line of travel clear and put the county marker on the bridge railing.
const landmarks = new Map([
  [forestJunction + 3, { tile: 21, x: -8.1, y: 1.42, width: 3.6, height: 1.14 }],
  [countyLine, { tile: 22, x: 6.24, y: 2.07, width: 1.02, height: 2.08 }],
  [villageEntry, { tile: 23, x: 6.39, y: 0.95, width: 1.38, height: 3.3 }],
]);

function landmarkFace(c, tile) {
  const green = '#075643';
  const white = '#f3f1dc';
  c.fillStyle = white;
  if (tile === 21) {
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#503924';
    c.fillRect(5, 12, 246, 232);
    c.fillStyle = white;
    c.scale(1, 3);
    c.font = 'bold 36px "Noto Sans CJK TC", sans-serif';
    c.fillText('← 白毛山林道', 128, 31, 225);
    c.font = 'bold 15px sans-serif';
    c.fillText('Baimaoshan Forest Road', 128, 61, 216);
    return;
  }
  const village = tile === 23;
  if (village) {
    // Oval landscape badge above the narrow village name board.
    c.beginPath();
    c.ellipse(128, 44, 122, 38, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#39829e';
    c.beginPath();
    c.ellipse(128, 44, 105, 32, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#31534f';
    c.beginPath();
    c.moveTo(36, 53);
    c.lineTo(85, 30);
    c.lineTo(136, 46);
    c.lineTo(186, 29);
    c.lineTo(215, 53);
    c.closePath();
    c.fill();
  }
  const x = village ? 55 : 0;
  const y = village ? 85 : 0;
  c.fillStyle = white;
  c.fillRect(x, y, 256 - x * 2, 256 - y);
  c.fillStyle = green;
  c.fillRect(x + 6, y + 3, 244 - x * 2, 250 - y);
  c.fillStyle = white;
  c.scale(2, 1);
  const name = village ? '國姓鄉長福村' : '南投縣';
  c.font = 'bold ' + (village ? 23 : 58) + 'px "Noto Sans CJK TC", sans-serif';
  for (let j = 0; j < name.length; j++)
    c.fillText(name[j], 64, village ? 102 + 26 * j : 42 + 64 * j);
  if (!village) {
    c.font = 'bold 16px sans-serif';
    c.fillText('Nantou', 64, 212);
    c.fillText('County', 64, 232);
  }
}

function mountainVerge(w, i, post, street, steel) {
  const marker = landmarks.get(i);
  if (marker) {
    const { tile, x, y, width, height } = marker;
    const base = i === countyLine ? 1.2 : -0.2;
    if (i === countyLine) post(i, 5.94, 1.16, 0.73, 0.11, 0.13, 0x939d9e);
    for (const dx of tile === 21 ? [-1.14, 1.14] : [0])
      post(i, x + dx, base, 0.13, y - base + height * 0.58, 0.13, 0x899394);
    const p = (s, t) => w.at(i - 0.07, x + (s * width) / 2, y + t * height);
    decal(street, tile, p(-1, 0), p(1, 0), p(1, 1), p(-1, 1));
  }
  if (i === forestJunction) {
    // Flared entrance tapering to a one-lane uphill spur.
    const p = (x, dz, h) => w.at(i + dz, x, h);
    steel.quad(p(-5.1, -1, -0.01), p(-5.1, 2, -0.01), p(-23, 2.6, 0.7), p(-23, 0.5, 0.7), 0x737376);
    for (const s of [0, 1]) {
      const a = s ? 1.8 : -0.8,
        b = s ? 2.42 : 0.68;
      steel.quad(
        p(-5.1, a, 0.018),
        p(-5.1, a + 0.06, 0.018),
        p(-23, b + 0.06, 0.734),
        p(-23, b, 0.734),
        0xf7f3df,
      );
    }
  }
  if (i === overlook) {
    // Follow the 7% descent instead of floating a single flat box above it.
    for (let j = -5; j <= 5; j++) {
      post(i + j, -9, -0.33, 6, 0.31, 2.5, 0xb7a182);
      for (const y of [0.46, 0.91]) post(i + j, -11.6, y, 0.16, 0.12, 2.5, 0x865f40);
      post(i + j, -11.6, -0.06, 0.21, 1.17, 0.21, 0x624536);
    }
    for (const j of [-2.5, 2.5]) {
      post(i + j, -9.6, 0.39, 0.64, 0.14, 3.12, 0x875436);
      for (const dz of [-0.47, 0.47]) post(i + j + dz, -9.6, -0.05, 0.58, 0.46, 0.25, 0x64584d);
    }
  }
}

// One 4×6 RGBA sheet shared by all the villages. Alpha cut-outs keep round
// and triangular signs legible without introducing a draw call per sign.
export function streetAtlas(c) {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (let tile = 0; tile < 24; tile++) {
    c.save();
    c.translate((tile % 4) * 256, Math.floor(tile / 4) * 256);
    if (tile < 4) facade(c, tile);
    else if (tile < 8) storefront(c, tile - 4);
    else if (tile === 17) palmFronds(c);
    else if (tile === 18) {
      c.fillStyle = '#fff9d8';
      c.font = 'bold 226px "Noto Sans CJK TC", sans-serif';
      c.fillText('慢', 128, 137, 227);
    } else if (tile === 19) {
      c.fillStyle = '#26423d';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#ffd890';
      c.font = 'bold 78px "Noto Serif CJK TC", serif';
      c.fillText('福天宮', 128, 126, 239);
    } else if (tile === 20) {
      c.fillStyle = '#a8382b';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#fff';
      c.font = 'bold 40px "Noto Sans CJK TC", sans-serif';
      c.scale(1, 5);
      c.fillText('白 冷 圳 五 號 渡 槽', 128, 25, 247);
    } else if (tile >= 21) landmarkFace(c, tile);
    else trafficSign(c, signs[tile - 8]);
    c.restore();
  }
}

function decal(batch, tile, a, b, c, d) {
  const u = (tile % 4) / 4,
    v = 1 - Math.floor(tile / 4) / 6;
  const put = (p, x, y) =>
    batch.put(p, 0xffffff, u + 0.002 + x * 0.246, v - 0.002 - y * (1 / 6 - 0.004));
  batch.faces(put(a, 0, 1), put(b, 1, 1), put(c, 1, 0), put(d, 0, 0));
}

function house(w, i, { side, floors, style }, street, post) {
  // Keep window sills horizontal on the grade, and step houses individually.
  const corner = (x, z, h) => {
    const v = w.at(i + z / 2.5, side * x);
    v.y = w.points[i].y + h;
    return v;
  };
  const front = 9.3 + (i % 3) * 0.7,
    back = front + 9,
    roof = floors * 3.3;
  const panel = (tile, p, q, y, top) => decal(street, tile, p(y), q(y), q(top), p(top));
  const a = (y) => corner(front, -5, y),
    b = (y) => corner(front, 5, y);
  const d = (y) => corner(back, -5, y),
    e = (y) => corner(back, 5, y);
  const colour = parseInt(walls[style].slice(1), 16);
  post(i, side * (front + 4.5), -2, 8.92, roof + 1.18, 9.93, colour);
  // Recess the shop under its arcade, with a shadow on the forecourt.
  post(i, side * (front - 1.03), -0.085, 2.1, 0.04, 10, 0x605e58);
  for (let level = 0; level < floors; level++) {
    const y = level === 0 ? -1 : 3.3 * level;
    const top = (level + 1) * 3.3;
    panel(level ? style : style + 4, side > 0 ? b : a, side > 0 ? a : b, y, top);
    panel(style, side > 0 ? a : d, side > 0 ? d : a, y, top);
    panel(style, side > 0 ? e : b, side > 0 ? b : e, y, top);
    if (level) post(i, side * (front - 0.4), y - 0.1, 1.2, 0.16, 10.2, 0xc7bfae);
  }
  post(i, side * (front - 1), 2.02, 2.2, 0.14, 10.2, parseInt(trim[style].slice(1), 16));
  for (const z of [-4.65, 4.65])
    post(i + z / 2.5, side * (front - 1.82), -0.2, 0.2, 2.32, 0.2, 0xa39b8a);
  post(i, side * (front + 4.5), roof - 0.1, 9.7, 0.38, 10.2, 0x6d7475);
  if (i % 2) {
    post(i + 0.95, side * (front + 3), roof + 0.2, 3.5, 1.7, 3.4, 0xb5b2a7);
    post(i + 0.95, side * (front + 3), roof + 1.85, 4, 0.17, 3.85, 0x597885);
  }
}

function warning(w, i, label, street, post) {
  const pictogram = pictograms.has(label);
  const x = label.endsWith('國小') ? -7.05 : 6.38,
    h = pictogram ? 1.48 : 1.74;
  const r = pictogram ? 0.74 : 1.36;
  const p = (dx, y) => w.at(i - 0.07, x + dx, y);
  post(i, x, -0.18, 0.13, 2.3, 0.13, 0xa5aaa8);
  decal(street, 8 + signs.indexOf(label), p(-r, h), p(r, h), p(r, h + 1.48), p(-r, h + 1.48));
}

// Concentric faceted lens barrel, retainer and coated glass. Reuse the
// existing roadside batch, including the two downstream-facing video units.
function lens(w, steel, index, x, y, radius, facing) {
  const profile = [
    [1, 0, 0x252e36],
    [1, 0.8, 0x697680],
    [0.84, 0.8, 0x10151b],
    [0.72, 0.67, 0x236281],
    [0.49, 0.71, 0x102232],
    [0, 0.76],
  ];
  function point(segment, [r, depth]) {
    const a = (segment * Math.PI) / 8;
    return w.at(
      index + (facing * depth * radius) / 2.5,
      x + radius * r * Math.cos(a),
      y + radius * r * Math.sin(a),
    );
  }
  for (let j = 0; j < 16; j++) {
    for (let k = 0; k < profile.length - 1; k++) {
      const from = profile[k],
        to = profile[k + 1];
      const glint = k === 3 && (j === 5 || j === 6);
      steel.quad(
        point(j, from),
        point(j + 1, from),
        point(j + 1, to),
        point(j, to),
        glint ? 0xa0d7f0 : from[2],
      );
    }
  }
}

function tripod(w, i, steel, post) {
  const x = 6.24;
  const legs = [
    [-0.46, -0.31],
    [0.47, -0.26],
    [-0.14, 0.52],
  ];
  // The curb at this station is 11 cm above the road. Place rubber feet
  // on its surface and tie the telescoping legs into a central spreader.
  for (const [dx, dz] of legs) {
    const pos = (t, u = 0, z = 0) => w.at(i + (dz * t + z) / 2.5, x + dx * t + u, 1.33 - 1.2 * t);
    for (const [start, end, width, colour] of [
      [0, 0.55, 0.034, 0x29333c],
      [0.55, 0.62, 0.043, 0x171e27],
      [0.62, 1, 0.023, 0x929ba0],
    ]) {
      steel.quad(pos(start, -width), pos(start, width), pos(end, width), pos(end, -width), colour);
      steel.quad(
        pos(start, 0, -width),
        pos(start, 0, width),
        pos(end, 0, width),
        pos(end, 0, -width),
        colour,
      );
    }
    post(i + dz / 2.5, x + dx, 0.094, 0.09, 0.07, 0.09, 0x24282b);
    const centre = w.at(i, x, 0.78);
    steel.quad(pos(0.59), pos(0.56), centre, centre.clone().setY(0.04 + centre.y), 0x354149);
  }
  post(i, x, 0.76, 0.072, 0.63, 0.072, 0x565c61);
  post(i, x, 1.27, 0.34, 0.14, 0.31, 0x292b30);
  post(i, x, 1.41, 0.65, 0.48, 0.56, 0xef9c17);
  post(i - 0.112, x, 1.46, 0.56, 0.38, 0.055, 0x242d36);
  post(i - 0.05, x, 1.87, 0.69, 0.05, 0.79, 0xffbb38);
  post(i, x, 1.91, 0.26, 0.05, 0.07, 0x242d36);
  for (const side of [-1, 1]) {
    for (let slot = 0; slot < 5; slot++)
      post(i - 0.05 + slot * 0.024, x + side * 0.325, 1.54, 0.012, 0.15, 0.024, 0x433b2b);
    post(i - 0.125, x + side * 0.29, 1.46, 0.026, 0.36, 0.022, 0x5c6266);
  }
  lens(w, steel, i - 0.12, x - 0.105, 1.65, 0.141, -1);
  post(i - 0.128, x + 0.15, 1.57, 0.157, 0.157, 0.073, 0x14191e);
  for (const y of [1.59, 1.63, 1.67]) post(i - 0.145, x + 0.15, y, 0.121, 0.031, 0.014, 0xfff9df);
}

function cctv(w, i, steel, post) {
  if (tw21Bridge(i)) post(i, -6.05, -0.48, 0.97, 0.56, 0.84, 0x858684);
  post(i, -6.21, -0.15, 0.26, 7, 0.26, 0x949ea2);
  post(i, -5.18, 6.58, 2.32, 0.17, 0.21, 0xd4d7ce);
  post(i, -4.23, 6.02, 0.15, 0.62, 0.12, 0xb5bfbb);
  post(i, -4.23, 5.69, 0.44, 0.39, 0.84, 0xdadcd5);
  post(i + 0.17, -4.23, 5.72, 0.35, 0.3, 0.1, 0x17212b);
  lens(w, steel, i + 0.187, -4.23, 5.87, 0.123, 1);
  post(i, -6.21, 2.54, 0.68, 0.09, 0.64, 0xa4acad);
  post(i - 0.117, -6.21, 1.93, 0.52, 0.55, 0.03, 0x8a9398);
  for (const h of [2.16, 2.24, 2.32]) post(i - 0.125, -6.21, h, 0.33, 0.028, 0.03, 0x3a4347);
  post(i + 0.06, -4.23, 6.05, 0.53, 0.09, 1.18, 0xe3e6db);
  post(i, -6.21, 1.8, 0.61, 0.78, 0.56, 0x667076);
}

const POLE_INTERVAL = 18;
function powerLine(w, i, steel, post) {
  const x = -6.35;
  post(i, x, -0.3, 0.27, 10, 0.27, 0x97968d);
  for (const y of [7.38, 9.12]) post(i, x, y, 2.45, 0.14, 0.14, 0x535253);
  for (const y of [0.2, 0.72, 1.24, 1.76]) {
    const a = (dx, h) => w.at(i - 0.065, x + dx, y + h);
    steel.quad(a(-0.14, 0), a(0.14, 0.19), a(0.14, 0.46), a(-0.14, 0.27), 0x282930);
    steel.quad(a(-0.14, 0.27), a(0.14, 0.46), a(0.14, 0.71), a(-0.14, 0.52), 0xf8b71a);
  }
  if (i % (POLE_INTERVAL * 4) === 0) {
    post(i, x - 0.4, 5.08, 0.63, 1.03, 0.62, 0x878d86);
    post(i, x - 0.4, 6.05, 0.73, 0.12, 0.72, 0xb7bdb6);
  }
  const end = i + POLE_INTERVAL;
  if (end >= w.points.length || tw21Bridge(end) || (i < canal && end > canal)) return;
  for (const [dx, y] of [
    [-1, 9.3],
    [1, 9.3],
    [0, 7.5],
  ]) {
    const start = w.at(i, x + dx, y);
    const finish = w.at(end, x + dx, y);
    const p = (t, h) => {
      const v = start.clone().lerp(finish, t);
      v.y += h - 2.7 * t * (1 - t);
      return v;
    };
    for (let t = 0; t < 1; t += 0.25)
      steel.quad(p(t, 0), p(t + 0.25, 0), p(t + 0.25, 0.045), p(t, 0.045), 0x2e3236);
  }
}

export function streetScene(w, lo, hi, post, steel, street) {
  for (let i = lo; i < hi; i++) {
    mountainVerge(w, i, post, street, steel);
    if (i % POLE_INTERVAL === 0 && !tw21Bridge(i)) powerLine(w, i, steel, post);
    if (houses.has(i)) house(w, i, houses.get(i), street, post);
    if (roadSigns.has(i)) warning(w, i, roadSigns.get(i), street, post);
    if (trafficCameras.has(i)) cctv(w, i, steel, post);
    if (i === TW21_CAMERA.index) tripod(w, i, steel, post);
    if (i === canal) aqueduct(w, i, post, street, steel);
    if (i === templeJunction) templeGate(w, i, post, street, steel);
    if (i === crestShelter) shelter(i, post);
    if (i === station(310) || i === station(17695)) {
      decal(
        street,
        18,
        w.at(i, 0.94, 0.034),
        w.at(i, 3.83, 0.034),
        w.at(i + 2, 3.83, 0.034),
        w.at(i + 2, 0.94, 0.034),
      );
    }
  }
}

// Project the same stations and atlas when WebGL is unavailable.
export function flatStreet(c, P, A, night, atlas) {
  const i = A.k;
  const pole = i % POLE_INTERVAL === 0 && !tw21Bridge(i);
  const landmark = landmarks.get(i);
  const model = houses.get(i),
    sign = roadSigns.get(i);
  if (
    !pole &&
    !landmark &&
    i !== overlook &&
    !model &&
    !sign &&
    !trafficCameras.has(i) &&
    i !== TW21_CAMERA.index &&
    i !== templeJunction &&
    i !== crestShelter &&
    i !== canal
  )
    return;
  const place = (x, draw) => {
    if (A.d + x * A.dd < 1) return;
    const [u, v, z] = P(A, x);
    c.save();
    c.translate(u, v);
    c.scale(z, z);
    draw();
    c.restore();
  };
  const tile = (id, x, y, w, h) =>
    c.drawImage(atlas, (id % 4) * 256, Math.floor(id / 4) * 256, 256, 256, x, y, w, h);
  const rect = (color, x, y, w, h) => {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  };
  if (landmark) {
    const { tile: id, x, y, width, height } = landmark;
    place(x, () => {
      const base = i === countyLine ? 1.2 : 0;
      for (const dx of id === 21 ? [-1.14, 1.14] : [0])
        rect('#83918c', dx - 0.07, -y - 0.5, 0.14, y + 0.5 - base);
      tile(id, -width / 2, -y - height, width, height);
    });
  }
  if (i === overlook)
    place(-9.6, () => {
      for (const x of [-1.3, 1.3]) rect('#64584d', x - 0.12, -0.44, 0.24, 0.44);
      rect('#875436', -1.6, -0.55, 3.2, 0.16);
    });
  if (model)
    place(model.side * 14, () => {
      const { floors, style } = model;
      for (let j = 0; j < floors; j++)
        tile(style + (j === 0 ? 4 : 0), -4.65, -(j + 1) * 3.3, 9.3, 3.35);
      rect('#5e6c7e', -4.8, -floors * 3.3 - 0.4, 9.6, 0.45);
      if (night) rect('#10132488', -4.8, -floors * 3.3, 9.6, floors * 3.3);
    });
  if (i === canal)
    place(0, () => {
      rect('#a8382b', -12, -7.5, 24, 0.8);
      for (const x of [-12, 11]) rect('#8b8075', x, -7.2, 1, 8);
      c.strokeStyle = '#9e3327';
      c.lineWidth = 0.4;
      c.beginPath();
      c.moveTo(-12, -7.5);
      c.quadraticCurveTo(0, -14.1, 12, -7.5);
      c.stroke();
      for (let j = -8; j <= 8; j += 4) rect('#a8382b', j, -7.5, 0.18, -3.3 * (1 - (j / 12) ** 2));
      tile(20, -5, -7.45, 10, 0.75);
    });
  if (i === templeJunction)
    place(12, () => {
      for (const x of [-3.6, 3.2]) rect('#a94221', x, -6.4, 0.4, 6.4);
      rect('#ca5628', -4.5, -7.2, 9, 1.1);
      tile(19, -1.5, -6.65, 3, 1.3);
      rect('#233738', -8, -5.7, 2.4, 0.7);
      rect('#48ea84', -7.81, -5.56, 0.41, 0.41);
    });
  if (i === crestShelter)
    place(-10, () => {
      for (const x of [-2, 2]) rect('#64655e', x, -3.8, 0.16, 3.8);
      rect('#576f69', -2.62, -4, 5.24, 0.29);
    });
  if (pole)
    place(-6.35, () => {
      rect('#797974', -0.12, -9.7, 0.24, 9.7);
      for (const h of [7.4, 9.1]) rect('#3f4346', -1.2, -h, 2.4, 0.15);
      for (const h of [1, 1.5, 2]) rect('#efae22', -0.13, -h, 0.26, 0.22);
    });
  if (sign)
    place(sign.endsWith('國小') ? -7.05 : 6.38, () => {
      const r = pictograms.has(sign) ? 0.74 : 1.36;
      rect('#8b8e84', -0.06, -2, 0.12, 2);
      tile(8 + signs.indexOf(sign), -r, -3, 2 * r, 1.48);
    });
  if (trafficCameras.has(i))
    place(-6.21, () => {
      if (tw21Bridge(i)) rect('#858684', -0.33, -0.08, 0.97, 0.56);
      rect('#787e83', -0.14, -6.75, 0.28, 6.75);
      rect('#bfcbc8', -0.14, -6.75, 2.44, 0.2);
      rect('#c7d1cc', 1.79, -6.55, 0.48, 0.88);
      rect('#303840', 1.88, -6, 0.32, 0.24);
    });
  if (i === TW21_CAMERA.index)
    place(6.16, () => {
      c.lineWidth = 0.07;
      c.strokeStyle = '#212932';
      c.beginPath();
      c.moveTo(-0.52, 0);
      c.lineTo(0, -1.42);
      c.lineTo(0.52, 0);
      c.stroke();
      rect('#444952', -0.03, -1.4, 0.06, 1.25);
      rect('#ffae28', -0.33, -1.9, 0.66, 0.49);
      rect('#19202a', -0.28, -1.84, 0.56, 0.38);
      rect('#ffc040', -0.35, -1.92, 0.7, 0.05);
      for (const [radius, tint] of [
        [0.141, '#758799'],
        [0.119, '#0c171d'],
        [0.095, '#306187'],
        [0.062, '#132735'],
      ]) {
        c.fillStyle = tint;
        c.beginPath();
        c.arc(-0.105, -1.65, radius, 0, 2 * Math.PI);
        c.fill();
      }
      rect('#fff8d5', 0.09, -1.71, 0.12, 0.12);
    });
}

function palmFronds(c) {
  for (let j = 0; j < 13; j++) {
    c.save();
    c.translate(128, 116);
    c.rotate(j * 2.4);
    const len = 60 + ((j * 43) % 59);
    c.strokeStyle = j % 3 ? '#375d2c' : '#799145';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(len * 0.55, -30, len, 7);
    c.stroke();
    for (let k = 0; k < 24; k++) {
      const t = k / 24,
        x = t * len,
        y = 7 * t * t - 60 * t * (1 - t);
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 16, y + side * (7 + 15 * Math.sin(Math.PI * t)));
        c.stroke();
      }
    }
    c.restore();
  }
}

export function areca(street, root, height) {
  const p = (x, y, z) => root.clone().add({ x, y, z });
  for (const [x, z] of [
    [1, 0],
    [0, 1],
  ]) {
    const a = (dx, y) => p(dx * x, y, dx * z);
    const paint = (dx, y) => street.put(a(dx, y), 0x797960, 0.064, 0.86);
    street.faces(paint(-0.15, 0), paint(0.15, 0), paint(0.1, height), paint(-0.1, height));
    decal(
      street,
      17,
      a(-3.3, height - 3.5),
      a(3.3, height - 3.5),
      a(3.3, height + 2.4),
      a(-3.3, height + 2.4),
    );
  }
}

function shelter(i, post) {
  for (const x of [-8, -12])
    for (const k of [-1.5, 1.5]) post(i + k, x, -7, 0.16, 10.6, 0.16, 0x656663);
  post(i, -10, 0.08, 5.5, 0.17, 8.6, 0x9c9c94);
  post(i, -10, 3.55, 5.8, 0.24, 9.12, 0x646f62);
  post(i, -10, 0.56, 1.3, 0.18, 5.2, 0x715440);
  for (const k of [-0.86, 0.86]) post(i + k, -10, 0.22, 0.86, 0.42, 0.31, 0x775634);
}

function templeGate(w, i, post, street, steel) {
  // Side road only. The main racing line stays on 台21.
  post(i, 18, -0.13, 26, 0.125, 10, 0x737376);
  for (const side of [-1, 1]) {
    post(i + side * 1.58, 18, 0.005, 24, 0.012, 0.14, 0xfffbe7);
    post(i + side * 0.055, 20, 0.005, 22, 0.012, 0.12, 0xffc242);
  }
  for (const z of [-1.85, 1.85]) {
    post(i + z, 10, 0, 0.85, 6.2, 0.81, 0xb33c25);
    post(i + z, 10, -0.1, 1.06, 1.4, 1.04, 0xb4afa6);
    post(i + z, 10, 5.4, 1.48, 0.6, 1.42, 0x2a705d);
    post(i + z, 9.54, 1.43, 0.09, 3.87, 0.59, 0x583c32);
    for (const h of [1.42, 5.28, 5.93]) post(i + z, 10, h, 1.12, 0.12, 1.05, 0xfaaf39);
  }
  post(i, 10, 5.67, 1.12, 0.8, 11.5, 0xa22e1c);
  const p = (x, y, z) => w.at(i + z / 2.5, x, y);
  decal(street, 19, p(9.4, 5.6, 1.95), p(9.4, 5.6, -1.95), p(9.4, 6.68, -1.95), p(9.4, 6.68, 1.95));
  for (const side of [-1, 1])
    for (let j = -6; j < 6; j++) {
      const roof = (z, t) =>
        p(10 + side * t * 1.7, 7.72 - t + Math.max(0, Math.abs(z) - 4) ** 2 * 0.21, z);
      steel.quad(roof(j, 0), roof(j, 1), roof(j + 1, 1), roof(j + 1, 0), 0xd14e22);
      steel.quad(roof(j, 1), roof(j, 1.08), roof(j + 1, 1.08), roof(j + 1, 1), 0xf9a634);
    }
  post(i - 2.8, 6.2, 0, 0.23, 6, 0.23, 0x606b70);
  post(i - 2.8, 4.45, 5.88, 3.7, 0.15, 0.15, 0x657375);
  post(i - 2.8, 3.04, 5.16, 1.91, 0.68, 0.39, 0x262a30);
  for (let j = 0; j < 3; j++)
    post(i - 2.9, 2.47 + j * 0.57, 5.29, 0.38, 0.38, 0.25, j ? 0x101b1f : 0x3ffa94);
  post(i - 3, 2.3, 0.029, 4.3, 0.01, 0.37, 0xf4eddb);
}

function aqueduct(w, i, post, street, steel) {
  const red = 0xac3429;
  for (const side of [-1, 1]) {
    post(i, side * 12, -8, 1.43, 15.1, 2.5, 0x998c80);
    const p = (x, y) => w.at(i + side * 0.44, x, y);
    const arch = (x, h) => p(x, 7.46 + 3.3 * (1 - (x / 12) ** 2) + h);
    for (let j = -12; j < 12; j++) {
      steel.quad(arch(j, 0), arch(j + 1, 0), arch(j + 1, 0.41), arch(j, 0.41), red);
      if (j % 4 === 0 && j > -12)
        steel.quad(p(j, 7), p(j + 0.14, 7), arch(j + 0.14, 0), arch(j, 0), red);
    }
    post(i + side * 0.44, 0, 6.72, 24.5, 0.83, 0.24, red);
  }
  post(i, 0, 6.71, 24, 0.76, 2.12, 0x753734);
  decal(
    street,
    20,
    w.at(i - 0.51, -5, 6.74),
    w.at(i - 0.51, 5, 6.74),
    w.at(i - 0.51, 5, 7.46),
    w.at(i - 0.51, -5, 7.46),
  );
}
