/* global document */
const icons = {
  shuffle: 'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3',
  check: 'M4 12l5 5L20 6',
  location: 'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',

  wind: 'M3 9h11a3 3 0 1 0-3-3M2 13h17a2.5 2.5 0 1 0-2-4M5 17h8a2.5 2.5 0 1 1-2 3',
  star: 'M12 2l3 7 7 .5-5.5 5 2 7L12 18l-6.5 3.5 2-7-5.5-5L9 9z',
  wave: 'M2 11q3-3 6 0t6 0 7 0M2 17q3-3 6 0t6 0 7 0M6 6a6 6 0 0 1 12 0',
  car: 'M3 11l3-6h12l3 6v8h-3v-2H6v2H3zM3 11h18M6 14h2m8 0h2M2 9h2m16 0h2',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  home: 'M2 11 12 3l10 8M5 10v11h5v-7h4v7h5V10',
  restart: 'M4 11a8 8 0 1 1 2 7M4 5v6h6',
  replay: 'M4 11a8 8 0 1 1 2 7M4 5v6h4m3-2 5 4-5 3z',
  reset: 'M3 21 7 3m14 18L17 3m-5 17V8m-3 3 3-4 3 4',
  rail: 'M5 16V6q0-3 3-3h8q3 0 3 3v10q0 2-2 2H7q-2 0-2-2zM5 7h14M5 12h14M12 7v5M8 15h1m6 0h1M9 18l-4 4m10-4 4 4M7 20h10',
  mountain: 'M2 20 10 4l5 10 3-5 5 11H2M7 10l3 2 3-2',
  share:
    'M9 11l7-5m-7 7l7 5M9 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0m0 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  speed: 'M3 18a10 10 0 1 1 18 0H3zm9-4 5-6M5 10l2 1M11 5v2',
  traffic: 'M6 20l3-17m9 17L15 3m-3 17v-3m0-5V9M2 20 6 3m16 17L18 3',
  go: 'M6 4l8 8-8 8M14 4l8 8-8 8',
  flag: 'M4 21V4m0 1c5-4 10 3 16-1v10c-6 4-11-3-16 1m6-11v10m5-9v10M4 10c5-4 10 3 16-1',
  garage: 'M2 10l10-7 10 7M4 9v12h16V9M8 21V11h8v10M8 15h8',
  left: 'M16 5l-7 7 7 7',
  right: 'M8 5l7 7-7 7',
  install: 'M12 3v12M7 8l5-5 5 5M6 11H4v10h16V11h-2',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2c-1 .8-2 1-2 3m0 3h.01',
  tune: 'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9M7 4h4v4H7zm7 6h4v4h-4zm-6 6h4v4h-4z',
  wheel: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M3 10q9-3 18 0M3 12q8 0 8 9m2 0q0-9 8-9M11 12h2',
  gyro: 'M3 9l15-6 4 12-15 6zM5 4l-3 1 1-3m16 18 3-1-1 3',
  rotate: 'M5 9h14v10H5zM3 5q5-5 12-1l2 2m0-4v4h-4M9 16h6',
  slide: 'M6 10l2-5h9l2 5m-13 0h13v5H6zm3 2h1m5 0h1M9 17q0 2-5 2t1 3m11-5q0 2-4 2t1 3',
};
export const icon = (name) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[name] + '"/></svg>';
export function addIcons() {
  for (const el of document.querySelectorAll('[data-icon]'))
    el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
}
