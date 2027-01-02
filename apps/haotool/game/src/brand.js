// One outline for the home and race UI, the PWA icon and all share cards.
export const mark = [
  [
    '#ff681c',
    'M33 0H167L188 22L162 57H120L157 96H110L78 64Q75 61 68 61L41 96H0L45 39H133Q138 39 141 35L146 28Q149 23 143 23H54Z',
  ],
  [
    '#fff',
    'M172 0H274C293 0 306 16 295 33L262 80Q250 96 228 96H162L135 67H217Q225 67 230 61L251 31Q255 24 247 24H194Z',
  ],
];
export const rdLogo =
  '<svg class="rd" viewBox="0 0 300 96" aria-hidden="true">' +
  mark.map(([color, path]) => '<path fill="' + color + '" d="' + path + '"/>').join('') +
  '</svg>';
