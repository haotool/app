/* global document */
import { flatStreet, streetAtlas } from './tw21Art.js';
import { kilometrePosts, bendMirror, floweringVerge } from './tw21Streets.js';
import {
  tw21Signs,
  tw21Panel,
  bridgeExit,
  kilometreFace,
  mirrorFace,
  flowerBed,
} from './tw21Scenery.js';
import { aliBoards, cherryTree, aliPanel, mihuStone } from './ali.js';
import { flatToll } from './tollMesh.js';
import { tollStations } from './toll47.js';
import { whale, inPort, boats, breakwater } from './shiti.js';
import { eastSigns, river, rise, braces, monument } from './east11.js';
import {
  marketPanel,
  escarpment,
  strata,
  capeSigns,
  capePanel,
  beacon,
  footbridge,
  inlet,
  beach,
} from './cape.js';
import { wulingStone, summitBoards, summitPanel } from './hehuan.js';
import { passPanel, passSigns, hydrangeas, stoneFace, deckIndex, monumentIndex } from './beiyi.js';
import { house, guide, routePlaque, drawHouse } from './dolphin50.js';
import {
  westPanel,
  pvRows,
  pvService,
  windStations,
  cupAngle,
  westTowers,
  westSigns,
  windsocks,
  overBay,
  bayStart,
  flutter,
  warningLevel,
} from './west.js';
import { eastBoards, paintEast, ports, bridgeIndex } from './east.js';
// Projected roadside objects for the Canvas renderer. Reuse course indices,
// destination strings, interchange numbers and test distance from the 3D game.
import { signs } from './tw-highway.js';
import { FINISH } from './sprint.js';
import { drawTraffic } from './traffic.js';

const { abs, cos, sin, PI, floor, min } = Math;
const loop = (x, n) => ((x % n) + n) % n;
const vertical = (g, h, a, b) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, a);
  grad.addColorStop(1, b);
  return grad;
};
function surface(w, h, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  return canvas;
}
function rectangle(c, fill, x, y, w, h) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
}
function solid(c, col, ...xy) {
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(xy[0], xy[1]);
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.closePath();
  c.fill();
}
function lettering(g, v, x, y, h, w, italic = false) {
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font =
    (italic ? 'italic ' : '') +
    'bold ' +
    h +
    'px "Noto Sans CJK TC","PingFang TC",Arial,sans-serif';
  g.fillText(String(v), x, y, w);
}

function directionBoard([, route, zh, en, zh2, en2, exit, place, latin]) {
  return surface(768, 208, (g) => {
    const green = vertical(g, 208, '#0b7e61', '#005943');
    const arrow = (x, diagonal = false) => {
      g.save();
      g.translate(x, 174);
      if (diagonal) g.rotate(PI / 4);
      solid(g, '#fff', -6, 18, 6, 18, 6, -1, 14, 6, 20, -1, 0, -20, -20, -1, -14, 6, -6, -1);
      g.restore();
    };
    for (const [x, w] of [
      [0, 222],
      [230, 222],
      [460, 308],
    ]) {
      rectangle(g, '#304746', x, 39, w, 169);
      rectangle(g, '#efefe3', x + 3, 41, w - 6, 162);
      rectangle(g, green, x + 6, 44, w - 12, 156);
    }
    if (typeof route === 'number') {
      g.fillStyle = '#f9fcf7';
      for (let i = 0; i < 5; i++) {
        const t = (i * PI * 2) / 5;
        g.beginPath();
        g.arc(111 + 16 * sin(t), 119 - 16 * cos(t), 19, 0, 2 * PI);
        g.fill();
      }
      g.fillStyle = '#1f282e';
      lettering(g, route, 111, 122, 43, 130);
      g.fillStyle = '#fff';
      lettering(g, route === 1 ? '南' : '北', 111, 68, 40, 160);
      lettering(g, route === 1 ? 'SOUTH' : 'NORTH', 111, 176, 33, 183);
      rectangle(g, '#ecb832', 460, 0, 308, 40);
      g.fillStyle = '#101d24';
      lettering(g, exit + '  出 口', 614, 20, 34, 272);
    } else {
      solid(g, '#f2f4ed', 47, 78, 111, 64, 175, 78, 162, 148, 111, 185, 60, 148);
      solid(g, '#144787', 51, 81, 111, 68, 171, 81, 158, 145, 111, 180, 64, 145);
      g.fillStyle = '#fff';
      lettering(g, route, 111, 117, 67, 94);
    }
    for (const [x, a, b, turn] of [
      [341, place === zh ? zh2 : zh, place === zh ? en2 : en, false],
      [614, place || zh2, latin || en2, !!exit],
    ]) {
      g.fillStyle = '#fff';
      lettering(g, a.split('').join(' '), x, 86, 63, turn ? 274 : 203);
      lettering(g, b, x, 137, 34, turn ? 270 : 203);
      arrow(x, turn);
    }
  });
}
function speedBoard(metres) {
  return surface(768, 72, (g, w, h) => {
    rectangle(g, '#0b1d34', 0, 0, w, h);
    rectangle(g, '#ff7126', 0, h - 6, w, 6);
    rectangle(g, '#ff7126', 0, 0, 58, h);
    rectangle(g, '#ff7126', w - 14, 0, 14, h);
    const label = !metres
      ? 'START'
      : metres === FINISH
        ? 'FINISH   ' + FINISH + ' M'
        : metres + ' M';
    g.fillStyle = '#fff';
    lettering(g, 'V MAX     /     ' + label, 403, 35, 46, 657, true);
  });
}

function building(style, night) {
  return surface(150, 234, (g, w) => {
    const warm = style === 0,
      glazed = style === 1;
    const tile = night ? '#283345' : warm ? '#c4a390' : glazed ? '#96a8ac' : '#d8d3c9';
    rectangle(g, tile, 15, 2, 64, 9);
    rectangle(g, tile, 83, 5, 18, 6);
    rectangle(g, tile, 0, 11, w, 223);
    for (let j = 0; j < 13; j++) {
      const y = j * 17 + 11;
      for (let i = 0; i < 8; i++) {
        const x = 18 * i + 4,
          lit = (i * 125 + j * 143 + style * 19) % 17 < 4;
        const color = night
          ? lit
            ? '#ffe3a4'
            : '#172032'
          : glazed
            ? '#425c72'
            : lit
              ? '#78828a'
              : '#344556';
        rectangle(g, color, x, y + 2, glazed ? 17 : 13, glazed ? 15 : 11);
        rectangle(g, night ? '#374455' : '#a5afad', x + 6, y + 2, 1, 11);
        if (warm && lit) rectangle(g, night ? '#3a4551' : '#e8e5e0', x + 6, y + 10, 7, 4);
      }
      rectangle(g, '#182a355c', 0, y, w, 3);
      if (warm) rectangle(g, night ? '#5a525a' : '#d7cab6', 0, y + 13, w, 3);
    }
    rectangle(g, '#0e182d55', 109, 10, 41, 224);
    rectangle(g, '#07142f77', 0, 10, w, 3);
  });
}

function tower(night) {
  return surface(96, 410, (g) => {
    const green = night ? '#18435b' : '#2b7780',
      chamfer = night ? '#479386' : '#83c3bd';
    rectangle(g, green, 21, 304, 54, 106);
    rectangle(g, green, 36, 35, 24, 28);
    rectangle(g, green, 46, 1, 4, 42);
    rectangle(g, '#f56140', 45, 0, 6, 6);
    for (let i = 0; i < 8; i++) {
      const y = 56 + 31 * i;
      solid(g, green, 14, y, 82, y, 75, y + 31, 21, y + 31);
      solid(g, '#142e4480', 64, y, 82, y, 75, y + 31, 60, y + 31);
      for (let j = 0; j < 4; j++) rectangle(g, chamfer, 16 + j, y + 7 * j, 62 - 2 * j, 2);
      rectangle(g, '#cedbd6', 11, y, 74, 3);
    }
  });
}

function streetLight(c, x, y, z, speed, side, night) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  const h = speed ? 7.6 : 10;
  const steel = night ? '#253046' : '#50606c';
  rectangle(c, steel, -0.075, -h + 1, 0.15, h - 1);
  rectangle(c, '#727d80', -0.19, -1.44, 0.38, 0.69);
  for (let s = -1; s <= 1; s += 2) {
    if (speed && s === side) continue;
    c.lineWidth = 0.108;
    c.strokeStyle = steel;
    c.beginPath();
    c.moveTo(0, 1.16 - h);
    c.quadraticCurveTo(0.4 * s, -h, 3.21 * s, -h);
    c.stroke();
    rectangle(c, steel, 3.42 * s - 0.46, -h - 0.08, 0.92, 0.19);
    rectangle(c, night ? '#ffe8b5' : '#f4efe1', 3.42 * s - 0.42, -h + 0.06, 0.84, 0.092);
    if (night) rectangle(c, '#ffda7040', 3.42 * s - 0.57, -h + 0.05, 1.14, 0.28);
  }
  c.restore();
}
function turbine(c, x, y, z, k, t, night) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  const tone = night ? '#abb4c0' : '#f3f0de';
  solid(c, tone, -0.93, 0, 0.91, 0, 0.42, -43, -0.42, -43);
  solid(c, night ? '#667788' : '#a6b1b7', 0.24, 0, 0.97, 0, 0.45, -43, 0.04, -43);
  rectangle(c, '#ff6651', -0.52, -43.88, 1.04, 0.45);
  c.translate(0, -43);
  c.rotate(t * 0.48 + k * 0.65);
  for (let i = 0; i < 3; i++) {
    solid(c, tone, 0, -0.41, 7, -0.97, 22, 0.05, 5, 0.74, 0, 0.42);
    solid(c, night ? '#846167' : '#e3785b', 19, -0.16, 22, 0.05, 19, 0.19);
    c.rotate((PI * 2) / 3);
  }
  c.fillStyle = '#c9d3d9';
  c.beginPath();
  c.arc(0, 0, 1.07, 0, PI * 2);
  c.fill();
  c.restore();
}

// Front three-quarter silhouettes for beyond the median. Vehicles in the
// player's lane continue to use drawTraffic with actual simulation poses.
function frontCar(kind, j) {
  const tone = '#' + vehiclePaint[j].toString(16).padStart(6, '0');
  return surface(190, 136, (g) => {
    const truck = kind === 2,
      suv = kind === 1;
    const hi = truck ? 9 : suv ? 65 : 73,
      paint = truck ? '#ecede6' : tone;
    solid(g, '#13192288', 7, 134, 115, 134, 188, 121, 84, 119);
    if (truck) {
      solid(g, '#b7bdbe', 72, 8, 187, 22, 187, 108, 74, 113);
      solid(g, '#376279', 105, 44, 187, 51, 187, 58, 105, 53);
      for (let i = 0; i < 10; i++) rectangle(g, '#67778388', 107 + i * 8, 22, 1, 21);
      rectangle(g, '#f3ece5', 12, 9, 85, 96);
      solid(g, '#7192a4', 94, 51, 114, 55, 114, 121, 94, 127);
    } else {
      solid(g, paint, 89, hi, 136, hi + 2, 154, 97, 166, 100, 167, 119, 82, 125);
      solid(g, '#253a49', 94, hi + 5, 129, hi + 6, 149, 96, 99, 98);
      solid(g, '#122b435c', 89, hi, 136, hi + 2, 154, 97, 166, 100, 167, 119, 82, 125);
    }
    for (const x of [22, 86, truck ? 159 : 139]) {
      const y = x > 105 ? 118 : 124;
      g.fillStyle = '#181923';
      g.beginPath();
      g.ellipse(x, y, 7, 10, 0, 0, PI * 2);
      g.fill();
      if (x > 30) {
        g.fillStyle = '#8d979b';
        g.beginPath();
        g.ellipse(x, y, 3.5, 6, 0, 0, PI * 2);
        g.fill();
      }
    }
    const h = truck ? 50 : hi,
      x = truck ? 12 : 17;
    solid(g, truck ? '#668eab' : paint, x + 6, h, 90, h, 101, 95, 101, 124, x - 5, 124, x - 4, 94);
    solid(g, '#223546', x + 9, h + 4, 85, h + 4, 94, 94, x + 1, 94);
    solid(g, '#819ead77', x + 10, h + 5, 79, h + 5, 42, 89, x + 2, 92);
    rectangle(g, '#141722', 32, 106, 47, 13);
    rectangle(g, '#36404d', 35, 109, 42, 2);
    rectangle(g, '#36404d', 35, 113, 42, 2);
    for (const x of [16, 81]) rectangle(g, '#fff7d6', x, 104, 15, 5);
    rectangle(g, '#f4f3e8', 45, 115, 21, 6);
    rectangle(g, '#262626', x - 4, 122, 101 - x, 4);
  });
}

const bridges = {
  freeway: [83, 212, 412, 584, 694, 815, 947, 996, 1150, 1281, 1585, 1741, 1881, 2037, 2123, 2344],
  taiwan: [120, 241, 423, 682, 854, 1142, 1384, 1498, 1602, 3770],
};
const vehiclePaint = [0xdadbd9, 0x91adca, 0x99654e, 0x4e5356, 0xf8b73d, 0xffffff];
const opposing = [
  [-11, 40, 11, 1],
  [-15, 48, 10, 2],
  [-19, 60, 8, 7],
];

// All dimensions on these sprites are in road-space metres. A small transient
// cache avoids rebuilding text, window lights and vehicle silhouettes per frame.
export class FlatRoad {
  cliffs(c, P, A, far, night) {
    let [a, b] = P(A, ...this.beds[A.k][0]),
      [x, y] = P(far, ...this.beds[far.k][0]);
    for (let j = 0; j < strata.length; j++) {
      const [u, v] = P(A, ...this.beds[A.k][j + 1]),
        [l, m] = P(far, ...this.beds[far.k][j + 1]);
      solid(
        c,
        A.k % 7 === 0 ? '#584a47' : this.colors[+!!night][j],
        a,
        b + 0.6,
        x,
        y + 0.6,
        l,
        m - 0.5,
        u,
        v - 0.5,
      );
      a = u;
      b = v;
      x = l;
      y = m;
    }
  }
  eastBridge(c, P, A, far, k, night) {
    if (inPort(k) && A.d > 2 && A.d - 13.7 * A.dd > 2) {
      if (A.d - 34 * A.dd > 3 && (breakwater.includes(k) || boats.includes(k))) {
        const tower = breakwater.includes(k);
        const [x, y, z] = P(A, tower ? -34 : -27);
        c.save();
        c.translate(x, y);
        c.scale(z, z);
        if (tower) {
          rectangle(c, k === breakwater[0] ? '#ca3425' : '#128162', -1.45, -7.94, 2.9, 10);
          rectangle(c, '#f5ede1', -1.86, -6.6, 3.72, 0.49);
          rectangle(c, '#ffdf95', -0.82, -9.04, 1.64, 1.1);
        } else {
          const color = k % 2 ? '#1969a8' : '#079c9c';
          rectangle(c, '#596476', -0.2, -7, 0.2, 4);
          rectangle(c, '#ed6a2d', -0.35, -7.2, 0.74, 0.36);
          rectangle(c, night ? '#aaaeba' : '#fdf5ec', -3.5, -3, 7, 2.65);
          for (let j = -3; j <= 2; j++) rectangle(c, '#152334', j, -2.9, 0.89, 1.87);
          rectangle(c, color, -3.9, -3.3, 7.8, 0.36);
          solid(c, color, -7, -1.3, -5, 1.82, 5, 1.82, 5, -0.66);
        }
        c.restore();
      }
      if (k === whale) {
        const [x, y, z] = P(A, -13.7);
        c.save();
        c.translate(x, y);
        c.scale(z, z);
        rectangle(c, '#775e48', -4.1, -1.22, 8.2, 1.4);
        rectangle(c, '#b5ac98', -4.26, -1.48, 8.52, 0.26);
        rectangle(c, '#367047', -3.86, -1.77, 7.72, 0.29);
        solid(
          c,
          '#101a28',
          -3.72,
          -4.1,
          -3.25,
          -4.75,
          -1.6,
          -4.78,
          -0.5,
          -4.42,
          1.04,
          -6.41,
          0.85,
          -4.45,
          1.62,
          -3.36,
          4,
          -1.76,
          0,
          -1.61,
          -2.8,
          -3.13,
        );
        solid(c, '#eeeaea', -2.52, -4.07, -1.89, -4.3, -1.18, -4, -1.92, -3.64);
        solid(c, '#eeeaea', -3, -3.35, -0.22, -2.54, 1.12, -1.74, -0.18, -1.73);
        solid(c, '#263847', -1.5, -3, 0.11, -3, 0.34, -1.22, -0.47, -1.47);
        c.restore();
      }
    }
    if (k === monument && A.d > 2) {
      const [x, y, z] = P(A, -17);
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      rectangle(c, '#868176', -4.8, -0.6, 9.6, 1.35);
      for (const s of [-1, 1])
        solid(
          c,
          night ? '#aaa7ae' : '#fdfbf4',
          s * 0.1,
          -0.6,
          s * 3.65,
          -0.6,
          s * 1.62,
          -8,
          s * 0.93,
          -18,
          s * 0.1,
          -18,
        );
      rectangle(c, '#88878a', -0.12, -20, 0.24, 2);
      c.fillStyle = '#6db5cb';
      c.beginPath();
      c.arc(0, -20, 1.2, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    if (!river(k) || A.d < 2 || far.d < 2) return;
    const h = rise(k),
      H = rise(far.k),
      paint = night ? '#a7351d' : '#ed4829';
    for (const s of [-1, 1]) {
      const x = s * 8.49,
        [a, b, z] = P(A, x, h),
        [u, v, w] = P(far, x, H);
      solid(c, paint, a, b, u, v, u, v - w * 1.62, a, b - z * 1.62);
      if (k % 2 === 0) rectangle(c, '#584945', a, b, z * 0.12 + 0.33, h * z);
    }
    if (braces(k)) {
      const [x, y, z] = P(A, -8.5, h),
        [u, v, w] = P(A, 8.5, h);
      solid(c, paint, x, y - 0.1 * z, u, v - 0.1 * w, u, v - w * 1.1, x, y - z * 1.1);
    }
  }
  cape(c, P, A, k, night, t) {
    const town = inlet(k) || beach(k);
    if (A.d < 7 || !(k === beacon || k === footbridge || town)) return;
    if (k === footbridge) {
      const [x, y, z] = P(A, -10);
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      for (let i = 0; i <= 32; i += 2) {
        const h = 0.68 + 7.7 * Math.sin((Math.PI * i) / 32);
        if (i % 8 === 0) rectangle(c, '#bbb5a4', -i * 2, -h, 1.76, h + 5);
        rectangle(c, '#8f572f', -i * 2, -h - 1.5, 0.23, 1.5);
      }
      for (const dy of [0, 1.5]) {
        c.beginPath();
        c.moveTo(0, -0.68 - dy);
        for (let i = 1; i <= 32; i++)
          c.lineTo(-2 * i, -0.68 - dy - 7.7 * Math.sin((Math.PI * i) / 32));
        c.lineWidth = dy ? 0.24 : 1;
        c.strokeStyle = dy ? '#834a29' : '#dfc99e';
        c.stroke();
      }
      c.restore();
    }
    if (k === beacon) {
      const [x, y, z] = P(A, -18);
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      solid(c, '#705842', -6, -4, 6, -4, 10, 4, -10, 4);
      solid(c, night ? '#b3aea3' : '#fff9ef', -2.7, -4, 2.7, -4, 2, -13, -2, -13);
      for (const j of [7, 10]) rectangle(c, '#253441', -0.35, -j, 0.7, 1.4);
      rectangle(c, '#303c48', -3, -13.8, 6, 0.82);
      rectangle(c, t % 11 < 6 ? '#fff7a6' : '#576573', -1.6, -15.5, 3.2, 1.7);
      solid(c, '#a13029', -2, -15.5, 0, -16.5, 2, -15.5);
      c.restore();
    }
    if (!town) return;
    if (k % 8 === 0) {
      const [x, y, z] = P(A, 17),
        h = 5 + (k % 3) * 3;
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      rectangle(c, night ? '#454350' : '#dad2be', -6, -h, 12, h + 1);
      rectangle(c, k % 3 ? '#218593' : '#b44830', -6.25, -h - 0.5, 12.5, 0.58);
      for (let j = 1; j < h; j += 3)
        for (const u of [-5, -1.4, 2.2])
          rectangle(c, night ? '#ffc466' : '#354550', u, -j - 1.8, 2.8, 1.8);
      if (inlet(k)) {
        for (let j = 0; j < 10; j++)
          rectangle(c, j % 2 ? '#eed5b2' : '#b53226', -6 + j * 1.2, -3.8, 1.22, 1.17);
        rectangle(c, '#a92e20', -6, -2.68, 12, 0.29);
        rectangle(c, '#47a9a9', -5.8, -1.5, 11, 0.88);
        rectangle(c, '#e6f2ef', -5.8, -1.6, 11, 0.14);
        c.drawImage(
          this.asset('seafood', () => surface(512, 288, marketPanel)),
          128 * ((k / 8) % 4),
          0,
          128,
          288,
          -8,
          -8.46,
          2.16,
          4.86,
        );
      }
      c.restore();
    }
    if (inlet(k) && k % 11 === 0) {
      const [x, y, z] = P(A, -22);
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      solid(c, '#0c4d74', -6, 0, 6, 0, 3, 3, -3, 3);
      solid(c, '#fff5e3', -6.7, -1.6, 5.8, -0.68, 6, 0.2, -6, 0.2);
      solid(c, '#c63220', -6.8, -1.75, 5.8, -0.82, 5.8, -0.6, -6.7, -1.5);
      rectangle(c, '#eee6d9', -3, -3.6, 6, 3);
      rectangle(c, '#263c4a', -3, -3, 6, 1);
      rectangle(c, '#dededd', 0, -8, 0.21, 5);
      rectangle(c, '#e84326', 0, -8, 1.75, 0.8);
      c.restore();
    }
  }
  constructor(id, total, length) {
    this.id = id;
    this.speed = id === 'speed';
    this.cache = new Map();
    this.boards = new Map((signs[id] || []).map((row) => [row[0], row]));
    if (id === 'tw21') this.boards = tw21Signs;
    if (id === 'ali') this.boards = aliBoards;
    if (id === 'east') this.boards = eastSigns;
    if (id === 'cape') {
      this.boards = capeSigns;
      this.beds = {};
      for (let k = 237; k <= 474; k++)
        this.beds[k] = Array.from({ length: strata.length + 1 }, (_, j) => escarpment(k, j));
      this.colors = [
        strata.map((col) => '#' + col.toString(16)),
        strata.map(
          (col) =>
            '#' +
            col.toString(16).replace(/../g, (z) => Math.round(parseInt(z, 16) * 0.48).toString(16)),
        ),
      ];
    }
    if (id === 'hehuan') this.boards = summitBoards;
    if (id === 'beiyi') this.boards = passSigns;
    if (id === 'west') this.boards = westSigns;
    this.bridges = new Set(bridges[id] || []);
    if (this.speed) {
      const add = (m) => this.boards.set(Math.round((m * total) / length), m);
      add(0);
      add(400);
      for (let m = 500; m <= FINISH; m += 500) add(m);
    }
  }
  mihu(c, P, A, k, night) {
    if (A.d <= 1) return;
    if (k % 6 === 0) {
      const [u, v, z] = P(A, k >= 570 && k <= 594 ? -21 : -12);
      c.globalAlpha = night ? 0.62 : 1;
      c.drawImage(this.blossoms(), u - 5 * z, v - 11 * z, 10 * z, 11 * z);
      c.globalAlpha = 1;
    }
    if (k === 582) {
      const [u, v, z] = P(A, -11.6);
      c.fillStyle = night ? '#424034' : '#817962';
      c.fillRect(u - 6 * z, v - 1.14 * z, 8.4 * z, 1.23 * z);
      c.globalAlpha = night ? 0.7 : 1;
      c.drawImage(
        this.asset('mihu', () => surface(384, 512, mihuStone)),
        u - z * 2,
        v - 6.34 * z,
        4 * z,
        5.38 * z,
      );
      c.globalAlpha = 1;
    } else if (k === 590 || k === 592) {
      const [u, v, z] = P(A, -14);
      c.save();
      c.translate(u, v);
      c.scale(z, z);
      c.fillStyle = night ? '#452518' : '#763920';
      c.fillRect(-4, -1.28, 8, 1.3);
      for (const x of [-3.6, 0, 3.6]) c.fillRect(x - 0.14, -5.3, 0.28, 4.1);
      for (const x of [-3.6, 1.43]) {
        c.fillRect(x, -2.58, 2.17, 0.17);
        for (let j = 0; j < 9; j++) c.fillRect(x + j * 0.25, -2.42, 0.085, 1.18);
      }
      for (let j = 0; j < 6; j++) {
        c.fillStyle = j % 2 ? '#61311e' : '#9b5a32';
        c.fillRect(-1.4, -0.213 * (j + 1), 2.8, 0.213);
      }
      solid(c, '#30383a', -4.72, -5.14, 0, -6.91, 4.72, -5.14);
      c.restore();
    }
  }
  blossoms() {
    return this.asset('sakura', () => surface(512, 512, cherryTree));
  }
  asset(name, make) {
    if (!this.cache.has(name)) {
      if (this.cache.size >= 22) this.cache.delete(this.cache.keys().next().value);
      this.cache.set(name, make());
    }
    return this.cache.get(name);
  }
  // Billboards and structures beyond the shoulder, drawn before the guardrail.
  shipai(c, P, q, k, night) {
    if (q.d < 3 || q.d - 15 * q.dd < 3) return;
    const j = Math.round((k - deckIndex) / 2.4),
      deck = j >= 0 && j < 3 && k === Math.round(deckIndex + 2.4 * j);
    const stone = k === monumentIndex;
    const [x, y, z] = P(q, deck ? -13.2 - j * 0.85 : stone ? -10.3 : -9.15);
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    if (deck) {
      const h = 3.35 + j * 1.45,
        wood = night ? '#523c33' : '#855131',
        beam = night ? '#201e24' : '#422e21';
      for (const d of [-1, 1]) {
        solid(c, beam, 0, 0, 0.55 * d, 0, 3.82 * d, -h, 3.2 * d, -h);
        rectangle(c, beam, d * 2.65 - 0.15, -h, 0.3, h);
      }
      rectangle(c, wood, -4, -h, 8, 0.36);
      for (let i = -2; i <= 2; i++) rectangle(c, beam, i * 1.87 - 0.08, -h - 1.36, 0.16, 1.36);
      for (const a of [0.28, 0.72, 1.19]) rectangle(c, beam, -4, -h - a, 8, 0.106);
      for (let l = 0; l < 14; l++)
        rectangle(c, l % 2 ? wood : beam, -1.27, -h + (l * h) / 14, 2.54, h / 14 + 0.01);
    } else if (stone) {
      rectangle(c, '#605953', -2.25, -1.15, 4.5, 1.15);
      rectangle(c, '#413e35', -1.68, -1.73, 3.36, 0.58);
      c.beginPath();
      c.moveTo(-1.35, -1.73);
      c.lineTo(-1.36, -5.67);
      c.lineTo(-0.68, -6.21);
      c.lineTo(0.71, -6.14);
      c.lineTo(1.22, -5.45);
      c.lineTo(1.34, -1.73);
      c.closePath();
      c.clip();
      c.globalAlpha = night ? 0.63 : 1;
      c.drawImage(
        this.asset('jinmian', () => surface(256, 512, stoneFace)),
        -1.36,
        -6.21,
        2.72,
        4.48,
      );
    } else if (k < 548 || k > 554) {
      c.globalAlpha = night ? 0.62 : 1;
      c.drawImage(
        this.asset('hydrangeas', () => surface(512, 256, hydrangeas)),
        -1.2,
        -1.72,
        2.4,
        1.72,
      );
    }
    c.restore();
  }
  lookout(c, P, q, night) {
    const [x, y, z] = P(q, 13);
    if (z < 0.25 || q.d < 2) return;
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    rectangle(c, night ? '#585365' : '#8e856e', -4, -0.66, 12, 1);
    for (let j = 0; j < 9; j++) rectangle(c, '#344b5c', j * 1.3 - 3, -1.72, 0.1, 1.12);
    for (const h of [1.13, 1.75]) rectangle(c, '#486679', -3, -h, 10.5, 0.1);
    rectangle(c, '#8d6341', -2.6, -1.28, 5.2, 0.62);
    for (const s of [-1, 1]) rectangle(c, '#ab6651', s * 1.62 - 0.18, -4.11, 0.36, 2.86);
    c.drawImage(
      this.asset('stone', () => surface(512, 384, wulingStone)),
      -1.5,
      -3.67,
      3,
      2.25,
    );
    rectangle(c, '#793624', -2.6, -4.19, 5.2, 0.47);
    rectangle(c, '#ad3216', -2.8, -5.23, 5.6, 0.6);
    for (let j = -15; j <= 15; j++) {
      const h = 4.17 + 0.32 * Math.pow(j / 15, 4);
      rectangle(c, j % 2 ? '#c13d17' : '#852c1c', j * 0.2 - 0.1, -5.04, 0.2, 5.04 - h);
      rectangle(c, '#df7d47', j * 0.2 - 0.1, -h, 0.2, 0.12);
    }
    c.restore();
  }
  verge(c, P, q, k, side, night, W, t, quality) {
    const speed = this.speed,
      F = this.id === 'freeway',
      i = k + (side < 0 ? 71 : 0);
    if (q.d < 2) return;
    if (speed) {
      if (k >= 16 && k <= 2110 && (k - 16) % 55 === 0 && side === (k % 2 ? -1 : 1)) {
        const [x, y, z] = P(q, side * (42 + 25 * sin(k * 2)));
        if (x > -23 * z && x < W + 23 * z) turbine(c, x, y, z, k, t, night);
      }
      if (k % 24 === 0) {
        const [x, y, z] = P(q, side * 7.2);
        if (x > -4 * z && x < W + 4 * z) streetLight(c, x, y, z, true, side, night);
      }
      return;
    }
    const urban = F
      ? k < 210 || k > 2240 || (k >= 372 && k < 665) || (k >= 1840 && k < 2110)
      : k < 200 || k > 3743 || (k > 620 && k < 760) || (k > 1420 && k < 1628);
    if (urban && i % (quality === '低' ? 9 : 6) === 0) {
      // The silhouette of Taipei's tower is visible above the shorter west bank.
      const dist = (side < 0 ? 38 : 25) + ((i * 53) % 34);
      const [x, y, z] = P(q, side * dist, -1.1);
      if (x > -10 * z && x < W + 10 * z && q.d + q.dd * side * dist > 2) {
        const style = floor(i / 6) % 3,
          w = (13 + ((i * 13) % 8)) * z,
          h = (10 + ((i * 53) % (k < 160 ? 17 : 32))) * z;
        const image = this.asset('building' + style + night, () => building(style, night));
        c.drawImage(image, x - w / 2, y - h, w, h + z * 4);
      }
    }
    if (k === 112 && side < 0) {
      const [x, y, z] = P(q, -100);
      c.drawImage(
        this.asset('skyline' + night, () => tower(night)),
        x - 8 * z,
        y - 81 * z,
        z * 16,
        z * 82,
      );
    }
    if (side < 0 && k % 16 === 0 && !this.bridges.has(k)) {
      const [x, y, z] = P(q, -7.71);
      if (x > -4 * z && x < W + 4 * z) streetLight(c, x, y, z, false, side, night);
    }
  }
  opposing(c, P, q, far, dir, W, t) {
    if (q.d < 3 || q.d > 235) return;
    for (const [x, interval, velocity, offset] of opposing) {
      const a = dir * (q.k + t * velocity - offset),
        u = loop(-a, interval);
      if (u >= 1) continue;
      const [ax, ay, az] = P(q, x),
        [bx, by, bz] = P(far, x);
      const X = ax + u * (bx - ax),
        Y = ay + u * (by - ay),
        z = az + (bz - az) * u;
      if (X < -2 * z || X > W + 2 * z || z > 160) continue;
      const j = loop(Math.round(a / interval), 6),
        kind = x === -19 && j % 3 === 0 ? 2 : j % 2;
      if (dir > 0) {
        const img = this.asset('front' + kind + '-' + j, () => frontCar(kind, j));
        const length = min(1, z / 15),
          extra = (0.5 + length * 1.6) * z;
        c.drawImage(img, X - 1.35 * z, Y - 3.4 * z, 2.65 * z + extra, 3.4 * z);
      } else {
        const img = this.asset('car' + kind + dir + j, () =>
          surface(112, 136, (g) =>
            drawTraffic(g, 56, 135, 40, { kind, paint: vehiclePaint[j] }, true),
          ),
        );
        c.drawImage(img, X - 1.4 * z, Y - 3.4 * z, 2.8 * z, 3.4 * z);
      }
    }
  }
  east(c, P, A, k) {
    const row = eastBoards.get(k);
    if (row === undefined) return;
    const gate = row < 2;
    if (A.d < 3 || (!gate && A.d + 9.78 * A.dd < 1)) return;
    const [x, y, z] = P(A, gate ? 0 : 9.78);
    const sign = this.asset('east' + k, () =>
      surface(gate ? 1024 : 256, 144, (g) => paintEast(g, k)),
    );
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    for (const s of [-1, 1]) {
      const dx = s * (gate ? 7.84 : 1.29);
      rectangle(
        c,
        '#1b2a3c',
        dx - (gate ? 0.29 : 0.09),
        gate ? -7.85 : -4.04,
        gate ? 0.58 : 0.18,
        gate ? 7.85 : 4.04,
      );
      if (gate) rectangle(c, '#2de0ea', dx - 0.125, -5.56, 0.25, 5.36);
    }
    if (gate) c.drawImage(sign, -8.1, -7.84, 16.2, 2.28);
    else c.drawImage(sign, -1.96, -4.05, 3.92, 2.2);
    c.restore();
  }
  harbor(c, P, q, k, night) {
    if (k === bridgeIndex && q.d > 2) {
      const [x, y, z] = P(q, 34, -16);
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      const stone = night ? '#344053' : '#adb3af';
      solid(
        c,
        night ? '#24323b' : '#535d38',
        195,
        0,
        207,
        -24,
        237,
        -53,
        254,
        -39,
        278,
        -61,
        309,
        0,
      );
      solid(c, night ? '#28354b' : '#615f5b', 195, 0, 205, -23, 229, -19, 256, -34, 309, 0);
      for (let i = 0; i < 8; i++) {
        const t = i * 26;
        rectangle(c, stone, t - 1.64, -12, 3.28, 12);
        c.beginPath();
        c.moveTo(t, -12);
        c.quadraticCurveTo(t + 13, i === 0 || i === 7 ? -40 : -35, t + 26, -12);
        c.strokeStyle = stone;
        c.lineWidth = 3.2;
        c.stroke();
        c.strokeStyle = night ? '#874138' : '#bc4327';
        c.lineWidth = 1.81;
        c.stroke();
      }
      c.restore();
      return;
    }
    if (!ports.includes(k) || q.d + 84 * q.dd < 5) return;
    const [x, y, z] = P(q, 84, -15);
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    rectangle(c, night ? '#1c3240' : '#949490', -40, -4, 72, 5);
    const white = night ? '#7b8798' : '#f0ebdb';
    if (k === ports[2])
      for (const u of [-26, 1]) {
        const orange = night ? '#a85126' : '#e78932';
        for (const s of [-1, 1]) rectangle(c, orange, u + 4 * s, -31, 1.6, 27);
        rectangle(c, orange, u - 9, -32, 30, 1.7);
        rectangle(c, orange, u, -40, 1.55, 9);
        rectangle(c, '#2d4248', u - 9, -34, 6, 3.88);
        rectangle(c, '#42565b', u + 19, -31, 0.41, 9);
        rectangle(c, orange, u + 18, -22, 2.4, 1.8);
        c.lineWidth = 0.48;
        c.strokeStyle = '#424550';
        c.beginPath();
        c.moveTo(u - 9, -33);
        c.lineTo(u + 1, -40);
        c.lineTo(u + 20, -32);
        c.stroke();
      }
    for (let i = 0; i < 5; i++) {
      const a = 4.35 - i * 0.37;
      solid(
        c,
        i % 2 && k !== ports[1] ? '#bd4330' : white,
        24 - a,
        -4 - i * 5,
        24 + a,
        -4 - i * 5,
        23.63 + a,
        -9 - i * 5,
        24.37 - a,
        -9 - i * 5,
      );
    }
    rectangle(c, '#283646', 19, -30, 10, 1.4);
    rectangle(c, '#ffec8d', 21.3, -34, 5.4, 4);
    solid(c, k === ports[1] ? '#0d6758' : '#c33f33', 20, -34, 28, -34, 24, -37);
    for (const x of [-32, -14, 4]) {
      rectangle(c, white, x - 4, -9, 8, 6);
      rectangle(c, '#334556', x - 3, -8, 6, 1.7);
      rectangle(c, '#324450', x - 0.23, -20, 0.46, 11);
      rectangle(c, '#354452', x - 4, -17, 8, 0.45);
      solid(c, '#2482b9', x - 7, -4, x + 7, -4, x + 5, 0, x - 5, 0);
    }
    c.restore();
  }
  shoreline(c, P, A, k, night, t) {
    if (A.d < 1) return;
    if (overBay(k)) {
      if (pvRows.includes(k) && A.d + 22 * A.dd > 5) {
        const [x, y, z] = P(A, 22);
        c.save();
        c.translate(x, y);
        c.scale(z, z);
        rectangle(c, night ? '#242c33' : '#a3aeb4', -6, 1.5, 5, 0.42);
        rectangle(c, '#eda933', -6, 0.5, 5, 0.12);
        for (let j = 0; j < 12; j++)
          rectangle(c, night ? '#101e2a' : '#225674', j * 4.66, 4, 4.5, 1.2);
        c.restore();
      }
      if (pvService.includes(k) && A.d + 22 * A.dd > 5) {
        const [x, y, z] = P(A, 22);
        c.save();
        c.translate(x, y);
        c.scale(z, z);
        rectangle(c, night ? '#384053' : '#d6d6c8', -3, -3.4, 6, 4.85);
        rectangle(c, '#2a7183', -3.35, -3.8, 6.7, 0.42);
        rectangle(c, '#354356', -0.08, -7, 0.16, 3.2);
        rectangle(c, '#ff4526', -0.2, -7.5, 0.4, 0.5);
        for (let j = -1; j <= 1; j++) rectangle(c, '#253543', j * 1.63 - 0.46, -2.9, 1, 2.68);
        c.restore();
      }
      if ((k - bayStart) % 3 === 0)
        for (const side of [-1, 1]) {
          if (A.d + side * 7.78 * A.dd < 1.5) continue;
          const [x, y, z] = P(A, side * 7.78);
          rectangle(
            c,
            night ? '#233f43' : '#306453',
            x - z * 0.065,
            y - z * 1.4,
            z * 0.13,
            z * 0.59,
          );
        }
      if ((k - bayStart) % 12 === 0 && A.d + 7.62 * A.dd > 2) {
        const [x, y, z] = P(A, 7.62);
        c.save();
        c.translate(x, y);
        c.scale(z, z);
        rectangle(c, '#212930', -0.3, -2.64, 0.6, 1.26);
        c.globalAlpha = 0.37 + 0.63 * warningLevel(t);
        for (const h of [-2.31, -1.72]) {
          c.fillStyle = '#ffac10';
          c.beginPath();
          c.arc(0, h, 0.22, 0, 2 * PI);
          c.fill();
        }
        c.restore();
      }
      if (windStations.has(k) && A.d - 7.82 * A.dd > 3) {
        const [x, y, z] = P(A, -7.82);
        c.save();
        c.translate(x, y);
        c.scale(z, z);
        rectangle(c, '#657789', -0.09, -6.59, 0.18, 5.84);
        rectangle(c, '#bfc8d0', -0.32, -2.47, 0.64, 1.03);
        for (let j = 0; j < 5; j++) rectangle(c, '#fd6d25', -0.11, -2.94 - j * 0.38, 0.22, 0.19);
        rectangle(c, '#394a5b', -0.6, -6.62, 1.2, 0.06);
        for (let j = 0; j < 3; j++) {
          const a = cupAngle(t, k) + (j * 2 * PI) / 3;
          c.beginPath();
          c.arc(0.66 * Math.cos(a), -6.59 + 0.08 * Math.sin(a), 0.15, 0, 2 * PI);
          c.fillStyle = '#ff7620';
          c.fill();
        }
        c.restore();
      }
      if (windsocks.has(k) && A.d + 7.88 * A.dd > 3) {
        const [x, y, z] = P(A, 7.88);
        c.save();
        c.translate(x, y);
        c.scale(z, z);
        rectangle(c, '#8796a4', -0.075, -6.82, 0.15, 6.82);
        rectangle(c, '#ef461f', -0.1, -6.9, 0.2, 0.24);
        rectangle(c, '#717d82', -0.41, -6.32, 0.46, 0.07);
        for (let j = 0; j < 5; j++) {
          const u = -0.41 - j * 0.73,
            v = u - 0.73,
            r = 0.48 - 0.052 * j,
            R = r - 0.052,
            a = -6.27 - flutter(t, k, j / 5),
            b = -6.27 - flutter(t, k, (j + 1) / 5);
          solid(c, j % 2 ? '#fffefd' : '#ff4211', u, a - r, v, b - R, v, b + R, u, a + r);
          solid(c, '#36191933', u, a + 0.37 * r, v, b + 0.37 * R, v, b + R, u, a + r);
        }
        c.restore();
      }
    }
    if (k === house && A.d + 29 * A.dd > 7) {
      const [x, y, z] = P(A, 29);
      drawHouse(c, x, y, z, night);
    }
    if (k === guide && A.d + 12.2 * A.dd > 2) {
      const [x, y, z] = P(A, 12.2);
      for (const a of [-2, 1.81])
        rectangle(c, '#69757b', x + a * z, y - 4.68 * z, 0.18 * z, 4.68 * z);
      c.drawImage(
        this.asset('dolphin50', () => surface(512, 176, routePlaque)),
        x - 3.2 * z,
        y - 4.9 * z,
        6.4 * z,
        2.2 * z,
      );
    }
    if (
      k !== 72 &&
      k % 24 === 0 &&
      !(k > 630 && k < 738) &&
      k > 70 &&
      k < 1830 &&
      !(k > 473 && k < 612) &&
      A.d + A.dd * 39 > 8
    ) {
      const [x, y, z] = P(A, 39);
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      rectangle(c, night ? '#40444d' : '#bebdb3', -12, -9, 24, 14);
      rectangle(c, night ? '#242732' : '#3f5359', -10, -7, 20, 1.3);
      rectangle(c, night ? '#465467' : '#386885', -12.5, -9.6, 25, 0.71);
      for (let j = -1; j <= 1; j++)
        rectangle(c, night ? '#161a1f' : '#60666d', 6 * j - 2.4, -4, 4.8, 9);
      if (k % 48 === 0)
        for (let j = 0; j < 2; j++) {
          const offset = -j * 2.65 - 1.65;
          rectangle(c, j ? '#32718b' : '#ba5636', -20, offset, 6, 2.65);
          for (let d = 0; d < 6; d++) rectangle(c, '#060f2133', d - 19.7, offset, 0.23, 2.65);
        }
      c.restore();
    }
    const delta = westTowers.get(k);
    if (delta && A.d + delta * A.dd > 12) {
      const [x, y, z] = P(A, delta);
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      const paint = night ? '#a49d97' : '#e7e8df';
      solid(c, paint, -1.85, 4, 1.85, 4, 0.95, -47, -0.95, -47);
      solid(c, '#1920263d', 0.35, 4, 1.85, 4, 0.95, -47, 0.21, -47);
      rectangle(c, '#fa4932', -0.24, -48.9, 0.48, 0.58);
      c.translate(0, -47);
      c.rotate(t * 0.83 + k);
      for (let j = 0; j < 3; j++) {
        solid(c, paint, -0.4, 0, -1.42, -7, -0.06, -29, 0.54, -29, 0.82, -8, 0.48, 0);
        c.rotate((2 * PI) / 3);
      }
      c.fillStyle = paint;
      c.beginPath();
      c.arc(0, 0, 1.45, 0, 2 * PI);
      c.fill();
      c.restore();
    }
    if (k >= 950 && k < 1810 && k % 2 === 0 && A.d - 12 * A.dd > 3) {
      const [x, y, z] = P(A, -12);
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      solid(c, night ? '#303439' : '#656962', -1, 2, 0.33, -1.6, 1, -1.2, 0.1, 2);
      solid(c, night ? '#46474f' : '#898c88', -1.2, -0.92, -0.6, -1.32, 1.2, 1.6, 0.6, 2.1);
      c.restore();
    }
  }
  portal(c, P, A, k, night) {
    if (this.id === 'taiwan') this.east(c, P, A, k);
    if (A.d < 2) return;
    if (this.id === 'tw21') {
      const atlas = this.asset('street', () => surface(1024, 1536, streetAtlas));
      flatStreet(c, P, A, night, atlas);
      if (k === bendMirror && A.d + 6.23 * A.dd > 1) {
        const [x, y, z] = P(A, 6.23);
        rectangle(c, '#ff7021', x - 0.065 * z, y - 2.93 * z, 0.13 * z, 2.93 * z);
        c.drawImage(
          this.asset('twMirror', () => surface(128, 128, mirrorFace)),
          x - 0.6 * z,
          y - 3.49 * z,
          1.2 * z,
          1.2 * z,
        );
      }
      if (floweringVerge(k)) {
        const side = -8.8 - (k % 3);
        if (A.d + side * A.dd > 1) {
          const [x, y, z] = P(A, side);
          const h = 1.1 + (k % 5) * 0.08;
          c.drawImage(
            this.asset('twFlowers', () => surface(128, 128, flowerBed)),
            x - 1.15 * z,
            y - h * z,
            2.3 * z,
            h * z,
          );
        }
      }
      const marker = kilometrePosts.get(k);
      if (marker && A.d + marker.x * A.dd > 1) {
        const [x, y, z] = P(A, marker.x);
        const face = this.asset(k, () => surface(128, 128, (g) => kilometreFace(g, marker.km)));
        rectangle(c, '#919584', x - z * 0.05, y - 1.38 * z, z * 0.1, z * 1.38);
        c.drawImage(face, x - 0.435 * z, y - 2.28 * z, 0.87 * z, 1.05 * z);
      }
      const row = this.boards.get(k);
      if (row) {
        const exit = k === bridgeExit;
        const side = exit ? -2.48 : 7.85;
        if (A.d + side * A.dd < 1) return;
        const [u, v, z] = P(A, side);
        const label = this.asset(k, () => surface(1024, 288, (c) => tw21Panel(c, row)));
        c.save();
        c.translate(u, v);
        c.scale(z, z);
        if (exit) {
          rectangle(c, '#767b7c', -3.7, -7.79, 0.25, 7.79);
          for (const h of [5.64, 6.92]) rectangle(c, '#636666', -3.57, -h, 3.5, 0.15);
          c.drawImage(label, -1.55, -7.7, 3.1, 2.7);
        } else {
          for (const x of [-1.44, 1.44]) rectangle(c, '#767b7c', x, -2.5, 0.13, 2.5);
          c.drawImage(label, -2.26, -3.18, 4.52, 1.32);
        }
        c.restore();
      }
      return;
    }
    if (this.id === 'freeway' && tollStations.has(k)) {
      const [x, y, z] = P(A);
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      flatToll(c, tollStations.get(k), night);
      c.restore();
      return;
    }
    const bridge = this.bridges.has(k),
      row = this.boards.get(k);
    if ((!bridge && row === undefined) || (A.d < 5 && abs(A.dd) > 0.35)) return;
    const [x, y, z] = P(A);
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    const steel = night ? '#222836' : '#525c64';
    if (bridge) {
      const wall = night ? '#4a5263' : '#bcbcb4';
      for (const s of [-25, 11]) {
        rectangle(c, wall, s - 1, -6.4, 2, 9);
        rectangle(c, steel, s + 0.52, -6.4, 0.5, 9);
        rectangle(c, wall, s - 2, -6.32, 4, 1.2);
      }
      rectangle(c, steel, -74, -7.68, 148, 1.37);
      rectangle(c, wall, -74, -8.55, 148, 1);
      rectangle(c, steel, -74, -8.83, 148, 0.11);
      rectangle(c, steel, -74, -9.1, 148, 0.11);
      for (let i = -48; i < 48; i += 4) rectangle(c, steel, i, -9.1, 0.11, 0.61);
    }
    if (row !== undefined) {
      const speed = this.speed,
        xp = speed ? 7.04 : 7.86,
        h = speed ? 7 : 8.15;
      for (const s of [-xp, xp]) {
        rectangle(c, steel, s - 0.155, -h, 0.31, h);
        rectangle(c, night ? '#2e3643' : '#888e8e', s - 0.28, -1.6, 0.56, 1.6);
        for (let j = 0; j < 3; j++)
          rectangle(c, speed ? '#ff6b22' : '#efb433', s - 0.28, -1.55 + j * 0.36, 0.56, 0.16);
      }
      if (!speed) {
        rectangle(c, steel, -8, -7.94, 16, 0.13);
        c.strokeStyle = steel;
        c.lineWidth = 0.083;
        c.beginPath();
        for (let i = -8; i < 8; i += 1) {
          c.moveTo(i, -5.54);
          c.lineTo(i + 1, -7.84);
          c.moveTo(i, -7.84);
          c.lineTo(i + 1, -5.54);
        }
        c.stroke();
        rectangle(c, steel, -8, -5.52, 16, 0.18);
      }
      const label = this.asset(k, () =>
        this.id === 'ali'
          ? surface(1024, 288, (c) => aliPanel(c, row))
          : this.id === 'east'
            ? surface(1024, 288, (c) => capePanel(c, row, '11'))
            : this.id === 'cape'
              ? surface(1024, 288, (c) => capePanel(c, row))
              : this.id === 'hehuan'
                ? surface(1024, 288, (c) => summitPanel(c, row))
                : this.id === 'beiyi'
                  ? surface(1024, 288, (c) => passPanel(c, row))
                  : this.id === 'west'
                    ? surface(1024, 288, (c) => westPanel(c, row))
                    : speed
                      ? speedBoard(row)
                      : directionBoard(row),
      );
      c.drawImage(
        label,
        speed ? -7.2 : -6.8,
        speed ? -7 : -9.25,
        speed ? 14.4 : 13.6,
        speed ? 1.24 : 3.75,
      );
    }
    c.restore();
  }
}
