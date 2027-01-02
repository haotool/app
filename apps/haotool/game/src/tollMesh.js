import * as T from 'three';
import { tollStations } from './toll47.js';
function marker(c, label) {
  c.fillStyle = '#eeeee8';
  c.fillRect(0, 0, 256, 220);
  c.lineWidth = 6;
  c.strokeStyle = '#323838';
  c.strokeRect(5, 5, 246, 210);
  c.fillStyle = '#1d2625';
  c.textAlign = 'center';
  c.font = 'bold 102px Arial,sans-serif';
  c.fillText('ETC', 128, 98, 225);
  c.font = 'bold 78px Arial,sans-serif';
  c.fillText(label, 128, 190, 222);
}
export function tollMesh(w, { box, Batch, paintTexture }, posts, beam, lights) {
  const labels = new Batch(true),
    silver = 0xb7bec1,
    steel = 0x59636c,
    ivory = 0xe4e1d8;
  const map = paintTexture(512, 224, (c) => {
    for (const label of tollStations.values()) {
      marker(c, label);
      c.translate(256, 0);
    }
  });
  let j = 0;
  for (const [i] of tollStations) {
    const part = (x, y, width, h, d, color, z = 0) =>
      box(w, posts, i + z / 2.5, x, y, width, h, d, color);
    for (const x of [-7.76, 8.08]) {
      part(x, 0, 0.75, 1.6, 1.35, steel);
      part(x, 1.58, 0.46, 6.95, 1.08, silver);
      for (let k = 0; k < 3; k++) part(x, 0.54 + k * 0.37, 0.77, 0.16, 1.36, 0xeeb348);
    }
    part(0.16, 6.2, 16.3, 0.24, 2.4, steel);
    for (const y of [6.49, 7.5, 8.2]) part(0.16, y, 16.3, 0.13, 0.16, silver);
    for (let x = -7; x <= 7; x += 2) {
      beam(w.at(i, x - 1, 6.5), w.at(i, x + 1, 8.26), 0.1, silver);
      part(x - 1, 6.43, 0.084, 1.86, 0.12, steel);
      part(x, 6.37, 0.078, 1.19, 0.08, silver, -1.1);
    }
    part(0.16, 7.36, 16.3, 0.065, 0.06, silver, -1.1);
    part(0.16, 5.34, 16.25, 0.13, 0.17, steel, -0.85);
    for (let x = -6; x <= 6; x += 2) {
      part(x, 5.34, 0.09, 0.94, 0.17, steel, -0.85);
      part(x + 0.29, 5.55, 0.4, 0.35, 0.55, ivory, -0.87);
      part(x + 0.29, 5.58, 0.27, 0.26, 0.19, 0x131a20, -1.21);
      part(x - 0.32, 5.54, 0.42, 0.39, 0.25, steel, -0.85);
      box(w, lights, i - 0.409, x - 0.32, 5.57, 0.34, 0.31, 0.09, 0x384b97);
      part(x, 6.8, 0.68, 0.53, 0.46, ivory, -0.41);
      part(x, 8.23, 0.11, 0.43, 0.14, steel);
      part(x, 8.6, 0.32, 0.21, 0.62, silver, -0.16);
      part(x, 8.59, 0.23, 0.14, 0.13, 0x151b24, -0.49);
      part(x, 5.99, 0.97, 0.16, 0.7, 0x323d44, 0.46);
    }
    const q = (x, y, u, v) => labels.put(w.at(i - 0.539, x, y), 0xffffff, (j + u) * 0.5, v);
    labels.faces(
      q(-5.16, 6.56, 0.005, 0.025),
      q(-2.84, 6.56, 0.995, 0.025),
      q(-2.84, 8.56, 0.995, 0.997),
      q(-5.16, 8.56, 0.005, 0.997),
    );
    j++;
    for (let x = -5.85; x < 6; x += 1) {
      const p = (a, b) => w.at(i + a, x + b, 0.027);
      lights.quad(p(-0.08, 0), p(-0.08, 0.65), p(0.02, 0.65), p(0.02, 0), 0xdadad7);
    }
  }
  labels.add(
    w.group,
    'ETC 46.7 / 53.2',
    new T.MeshBasicMaterial({ map, side: T.DoubleSide, toneMapped: false }),
  );
}
export function flatToll(c, label, night) {
  const steel = night ? '#373e48' : '#737b81',
    metal = night ? '#777e8b' : '#b9bfc5';
  c.fillStyle = steel;
  for (const x of [-7.78, 8.08]) c.fillRect(x - 0.25, -8.4, 0.5, 8.4);
  for (const y of [5.45, 6.42, 7.4, 8.24]) c.fillRect(-7.89, -y, 16.2, y === 6.42 ? 0.25 : 0.13);
  for (let x = -7; x <= 7; x += 2) {
    c.beginPath();
    c.moveTo(x - 1, -6.44);
    c.lineTo(x + 1, -8.27);
    c.lineTo(x + 1, -6.44);
    c.strokeStyle = metal;
    c.lineWidth = 0.12;
    c.stroke();
  }
  for (let x = -6; x <= 6; x += 2) {
    c.fillStyle = metal;
    c.fillRect(x - 0.055, -8.56, 0.11, 3.2);
    c.fillRect(x - 0.36, -7.29, 0.72, 0.56);
    c.fillRect(x + 0.1, -5.95, 0.46, 0.42);
    c.fillRect(x - 0.21, -8.81, 0.42, 0.28);
    c.fillStyle = '#161a21';
    c.fillRect(x + 0.2, -5.86, 0.26, 0.26);
    c.fillStyle = '#364589';
    c.fillRect(x - 0.58, -5.94, 0.44, 0.39);
  }
  c.save();
  c.translate(-5.16, -8.56);
  c.scale(2.32 / 256, 2 / 220);
  marker(c, label);
  c.restore();
}
