import { icon } from './icons.js';
import { vehicles } from './vehicles.js';

// Posters are existing, locally bundled game assets. The vehicle ID remains
// the key used by the garage, drive links and time records.
const filenames = { revuelto: 'hero', 911: 'nine', mx5: 'mx' };
export const poster = ({ id }) => './art/' + (filenames[id] ?? id) + '.webp';
export function nextVehicle(current, offset) {
  return vehicles[(vehicles.indexOf(current) + offset + vehicles.length) % vehicles.length];
}

const position = (vehicle) => String(vehicles.indexOf(vehicle) + 1).padStart(2, '0');
export function hero(vehicle, active) {
  const [engine, power, drive] = vehicle.spec;
  return `<img src="${poster(vehicle)}" alt="">
    <div class="modelFacts">
      <small>${vehicle.make.toUpperCase()}</small>
      <strong>${vehicle.name}</strong>
      <span>${engine} · ${power} · ${drive}</span>
    </div>
    <button class="hot" data-action="car-${vehicle.id}">${vehicle === active ? '使用中' : '選用座駕'}${icon(vehicle === active ? 'check' : 'right')}</button>`;
}

export function showroom(active, preview) {
  const choices = vehicles
    .map(
      (v) =>
        `<button data-action="inspect-${v.id}" aria-pressed="${v === preview}" aria-label="${v.make} ${v.name}${active === v ? '，使用中' : ''}">
      <img alt="" src="${poster(v)}"><span>${v.name}</span>${v === active ? icon('check') : ''}
    </button>`,
    )
    .join('');
  return `<h2>選擇座駕<button data-action="study">Emira 圖鑑</button>
    <button aria-label="隨機預覽車款" data-action="shuffleCar">${icon('shuffle')}<span>隨機選車</span></button></h2>
    <div class="modelStage">
      <div class="modelView" aria-live="polite" aria-atomic="true">${hero(preview, active)}</div>
      <div class="modelNav"><button data-action="previousCar" aria-label="上一輛">${icon('left')}</button>
        <span><b>${position(preview)}</b> / ${vehicles.length}</span>
        <button data-action="nextCar" aria-label="下一輛">${icon('right')}</button></div>
    </div>
    <div class="models" role="group" aria-label="預覽車款">${choices}</div>`;
}

// Changing a preview never reloads the renderer or the scrollable filmstrip.
export function syncPreview(container, active, preview) {
  container.querySelector('.modelView').innerHTML = hero(preview, active);
  container.querySelector('.modelNav b').textContent = position(preview);
  const strip = container.querySelector('.models');
  for (const choice of strip.children) {
    const picked = choice.dataset.action === 'inspect-' + preview.id;
    choice.setAttribute('aria-pressed', String(picked));
    if (picked) choice.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
}
