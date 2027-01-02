// One local WebGL capture per course, including the speed test.
export function eventArt(course) {
  const { id } = course;
  return `<span aria-hidden="true" class="eventArt" style="background-image:url(./art/route-${id}.webp)"></span>`;
}

// The two circuit modes share a panorama and have their own instrument or flag.
export function circuitMark(mode) {
  const dial = `<g fill="none" stroke="currentColor">
    <circle cx="80" cy="57" r="40" stroke-width="3"/>
    <circle cx="80" cy="57" r="33" stroke-width="5" stroke-dasharray="1.6 8.77"/>
    <path d="M80 16V8M72 8H88M108 28l6 -6M111 19l6 6" stroke-width="4"/>
    <path d="M94 31a29 29 0 0 0-14-3" stroke-width="4"/>
    </g><circle cx="80" cy="57" r="5"/><path d="M76 55l27 -16 -21 22Z"/>`;
  const flag = `<g transform="translate(38,14)">
    <path d="M0 83V9" fill="none" stroke="currentColor" stroke-width="4"/>
    <path d="M1 9Q21 -1 43 7T87 6V61Q65 70 43 62T1 64Z" stroke="currentColor" stroke-width="2.5" fill="none"/>
    <path d="M1 9Q12 4 22 4V22Q12 22 1 27ZM43 7Q55 11 65 11V29Q55 29 43 25ZM22 22Q32 22 43 25V44Q32 41 22 41ZM65 29Q76 29 87 24V43Q76 48 65 48ZM1 46Q12 41 22 41V59Q12 59 1 64ZM43 44Q55 48 65 48V66Q55 66 43 62Z"/>
    </g>`;
  return `<svg class="circuitMark" viewBox="0 0 160 110" aria-hidden="true">${mode === 'practice' ? dial : flag}</svg>`;
}
