// Decorative vector insets are intentionally separate from the measured route plots.
// Their fixed viewBox keeps them legible as the cards change aspect ratio.
const hills =
  '<path opacity=".33" d="M0 82 24 67 36 71 85 39 101 48 146 18 195 61 240 40V130H0Z"/><path opacity=".5" d="M0 107 83 78 112 84 188 45 240 77V130H0Z"/>';
const sea =
  '<path d="M10 88H240V91H10ZM77 98H214V101H77ZM156 109H240V112H156ZM90 117H182V120H90Z"/>';
const sun = '<circle cx="177" cy="53" r="28"/>';
const turbine = '<path d="M0-3 -6-35 -1-45 3-4 33 8 40 16 2 3 1 60H-3V5L-27 26 -38 28Z"/>';
const scenes = {
  rail:
    hills +
    '<g transform="rotate(-9 154 78)"><path d="M14 90H252V94H14ZM18 101H232V104H18Z"/><path fill-rule="evenodd" d="M66 54H130V82H66ZM73 59V70H86V59ZM92 59V70H105V59ZM111 59V70H124V59ZM135 46H172V58H191V46H188V41H204V46H201V58H207V73L220 82H135ZM142 52V65H161V52Z"/><circle cx="151" cy="82" r="7"/><circle cx="190" cy="82" r="7"/></g>',
  traffic:
    '<path d="M4 93V80H52V66H91V32H107V57H127V12H153V68H165V50H182V30H206V75H240V93Z" opacity=".57"/><path d="M125 98H181L234 130H51ZM149 87H164V81H149ZM123 74H140V70H123Z"/><path fill="none" stroke="currentColor" stroke-width="4" d="M16 124 119 98M197 98 240 116"/>',
  wind:
    sea +
    '<g transform="translate(167 38)">' +
    turbine +
    '</g><g transform="translate(104 57) scale(.61)">' +
    turbine +
    '</g><g transform="translate(211 70) scale(.38)">' +
    turbine +
    '</g>',
  stars:
    sea +
    '<path d="M96 22 99 34 111 37 99 40 96 52 93 40 81 37 93 34ZM174 11 180 32 200 38 180 44 174 65 168 44 148 38 168 32ZM212 58 215 65 224 68 215 71 212 80 209 71 200 68 209 65Z"/><path d="M63 79 142 24 68 80Z"/>',
  summit:
    '<path d="M0 113 78 51 95 68 155 15 188 57 206 45 240 81V130H0Z" opacity=".5"/><path d="M113 52 155 15 188 57 162 44 154 55 149 39ZM108 94 240 58V82L169 94 236 124 102 130 197 118Z"/>',
  coast: sun + sea + '<path d="M20 104 84 54 115 66 132 62 149 77 240 85H40Z"/>',
  drift:
    '<g fill="none" stroke="currentColor"><path stroke-width="26" d="M10 142Q157 109 111 85C23 44 218 17 211 61Q209 74 162 81L240 105"/><path stroke="#09172a" stroke-width="3" stroke-dasharray="13 8" d="M10 142Q157 109 111 85C23 44 218 17 211 61Q209 74 162 81L240 105"/></g>',
  speed:
    '<g fill="none" stroke="currentColor"><path stroke-width="10" stroke-dasharray="3 5" d="M58 106A81 81 0 0 1 220 106"/><path stroke-width="3" d="M68 106A71 71 0 0 1 211 106"/></g><path d="M129 99 203 48 144 112Z"/><circle cx="138" cy="105" r="12"/>',
  practice:
    '<g transform="skewX(-9)"><g fill="none" stroke="currentColor"><circle cx="160" cy="74" r="43" stroke-width="6"/><circle cx="160" cy="74" r="33" stroke-dasharray="2 6.6" stroke-width="5"/><path stroke-width="6" d="M160 31V17M148 17H172M190 43 201 32M64 56H105M34 76H98M77 93H108"/></g><path d="M155 70 185 53 163 79Z"/><circle cx="160" cy="74" r="6"/></g>',
  race: '<g transform="translate(100 31) skewX(-19) rotate(-8)"><path d="M0 0H20V20H0ZM40 0H60V20H40ZM80 0H100V20H80ZM20 20H40V40H20ZM60 20H80V40H60ZM0 40H20V60H0ZM40 40H60V60H40ZM80 40H100V60H80ZM20 60H40V80H20ZM60 60H80V80H60Z"/><path d="M-60 0H-8V7H-60ZM-39 40H-9V46H-39ZM-70 55H-18V57H-70Z"/></g>',
};
export function eventArt(id) {
  return '<svg class="eventArt" viewBox="0 0 240 130" aria-hidden="true">' + scenes[id] + '</svg>';
}
