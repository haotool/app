const paths = {
  sound: 'M4 9h4l5-4v14l-5-4H4z M16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6',
  screen: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  pause: 'M8 5v14M16 5v14',
  close: 'M6 6l12 12M6 18 18 6',
  back: 'M20 12H4m7-7-7 7 7 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
  guide: 'M12 6q-5-4-10-1v14q5-3 10 0 5-3 10 0V5q-5-3-10 1v13',
  map: 'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
  play: 'M6 4l14 8-14 8z',
  heart: 'M12 21C-8 9 6-1 12 7 18-1 32 9 12 21Z',
  coin: 'M12 2a10 10 0 1 0 .01 0M12 7l3 5-3 5-3-5z',
  flag: 'M5 22V3q4-2 8 0t8 0v11q-4 2-8 0t-8 0',
  camera: 'M5 8a8 8 0 1 1-1 7M5 3v5h5M12 9v6m-3-3h6',
  trophy: 'M7 3h10v5c0 9-10 9-10 0ZM7 5H2q0 7 6 7m9-7h5q0 7-6 7m-4 3v5m-5 1h10',
  plane: 'M3 13l7-3 1-6q1-4 2 0l1 6 7 3v2l-7-1-1 5 3 2v1l-4-1-4 1v-1l3-2-1-5-7 1z',
  star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
};
export function icon(name: keyof typeof paths) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" class="i ' +
    name +
    '"><path d="' +
    paths[name] +
    '"/></svg>'
  );
}
